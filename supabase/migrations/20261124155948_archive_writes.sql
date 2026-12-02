-- Write access is restricted to the following checked commands. Web roles have no table DML grants.
create function archive_private.require_admin() returns void language plpgsql stable set search_path='' as $$
begin
 if not public.is_admin() then raise exception 'Verified administrator session required' using errcode='42501'; end if;
end $$;
create function archive_private.record_columns(entity text) returns text[] language sql immutable set search_path='' as $$
 select case entity
 when 'performers' then array['name','departments','photo_path','published']
 when 'events' then array['name','event_date','venue','category','description','published']
 when 'crews' then array['name','description','published']
 when 'songs' then array['name','artist','published']
 when 'roles' then array['name','published']
 when 'performances' then array['title','department','event_id','crew_id','dance_style','notes','published']
 end
$$;
create function archive_private.lock_record(entity text,record_id uuid,expected_updated_at timestamptz) returns void language plpgsql set search_path='' as $$
declare current_version timestamptz;
begin
 if archive_private.record_columns(entity) is null then raise exception 'Unknown record type'; end if;
 execute format('select updated_at from public.%I where id=$1 for update',entity) into current_version using record_id;
 if current_version is null or expected_updated_at is distinct from current_version then
   raise exception 'This record changed. Reload and review your edits.' using errcode='40001';
 end if;
end $$;

create function archive_private.save_record(entity text,payload jsonb,record_id uuid,expected_updated_at timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 allowed text[]:=archive_private.record_columns(entity);
 cols text; vals text; modifies text; output_id uuid; performer uuid; part uuid; item jsonb; key text;
 permitted text[]; deleted timestamptz;
begin
 perform archive_private.require_admin();
 if allowed is null or jsonb_typeof(payload) is distinct from 'object' then raise exception 'Invalid record'; end if;
 permitted:=allowed;
 if entity='performances' then permitted:=permitted||array['participants','song_ids']; end if;
 if entity='crews' then permitted:=permitted||array['memberships']; end if;
 if exists(select from jsonb_object_keys(payload) k where not(k=any(permitted))) then raise exception 'Unrecognized record fields'; end if;
 select string_agg(format('%I',k),','),string_agg(format('x.%I',k),','),string_agg(format('%1$I=x.%1$I',k),',')
 into cols,vals,modifies from unnest(allowed) k where payload ? k;
 if record_id is null then
   if cols is null then raise exception 'Record fields are required'; end if;
   execute format('insert into public.%1$I(%2$s) select %3$s from jsonb_populate_record(null::public.%1$I,$1) x returning id',entity,cols,vals)
   into output_id using payload;
 else
   perform archive_private.lock_record(entity,record_id,expected_updated_at);
   execute format('select deleted_at from public.%I where id=$1',entity) into deleted using record_id;
   if deleted is not null then raise exception 'Restore this record before editing it'; end if;
   execute format('update public.%1$I t set %2$s from jsonb_populate_record(null::public.%1$I,$1) x where t.id=$2 returning t.id',entity,coalesce(modifies,'updated_at=t.updated_at'))
   into output_id using payload,record_id;
 end if;

 if entity='performances' then
   if exists(select 1 from public.performances p join public.events e on e.id=p.event_id left join public.crews c on c.id=p.crew_id where p.id=output_id and (e.deleted_at is not null or c.deleted_at is not null)) then raise exception 'Archived event or crew'; end if;
   if payload ? 'participants' or record_id is null then
     if jsonb_typeof(payload->'participants') is distinct from 'array' or jsonb_array_length(payload->'participants') not between 1 and 500 then raise exception 'Select 1 to 500 participants'; end if;
     delete from public.performance_participants where performance_id=output_id;
     for item in select value from jsonb_array_elements(payload->'participants') loop
       performer:=nullif(item->>'performer_id','')::uuid;
       if performer is null then
         performer:=archive_private.save_record('performers',jsonb_build_object('name',coalesce(item->>'name',item#>>'{performer,name}'),'departments',coalesce(item->'departments',item#>'{performer,departments}',jsonb_build_array(payload->>'department'))),null,null);
       end if;
       if not exists(select from public.performers where id=performer and deleted_at is null) then raise exception 'Unknown performer'; end if;
       insert into public.performance_participants(performance_id,performer_id,instrument) values(output_id,performer,nullif(btrim(item->>'instrument'),'')) returning id into part;
       for key in select jsonb_array_elements_text(coalesce(item->'role_ids','[]')) loop
         if not exists(select from public.roles where id=key::uuid and deleted_at is null) then raise exception 'Unknown role'; end if;
         insert into public.participant_roles values(part,key::uuid);
       end loop;
     end loop;
   end if;
   if payload ? 'song_ids' then
     delete from public.performance_songs where performance_id=output_id;
     for key in select jsonb_array_elements_text(payload->'song_ids') loop
       if not exists(select from public.songs where id=key::uuid and deleted_at is null) then raise exception 'Unknown song'; end if;
       insert into public.performance_songs values(output_id,key::uuid);
     end loop;
   end if;
 end if;
 if entity='crews' and payload ? 'memberships' then
   if jsonb_typeof(payload->'memberships')<>'array' then raise exception 'Invalid memberships'; end if;
   delete from public.crew_memberships where crew_id=output_id;
   for item in select value from jsonb_array_elements(payload->'memberships') loop
     performer:=(item->>'performer_id')::uuid;
     if not exists(select from public.performers where id=performer) then raise exception 'Unknown member'; end if;
     if exists(select 1 from public.crew_memberships cm where cm.crew_id=output_id and cm.performer_id=performer
       and daterange(cm.joined_on,cm.left_on,'[]') && daterange((item->>'joined_on')::date,nullif(item->>'left_on','')::date,'[]')) then raise exception 'Membership periods overlap'; end if;
     insert into public.crew_memberships(crew_id,performer_id,joined_on,left_on) values(output_id,performer,(item->>'joined_on')::date,nullif(item->>'left_on','')::date);
   end loop;
 end if;
 return output_id;
end $$;
create function public.save_record(entity text,payload jsonb,record_id uuid default null,expected_updated_at timestamptz default null)
returns uuid language sql set search_path='' as $$ select archive_private.save_record(entity,payload,record_id,expected_updated_at) $$;

create function archive_private.trash_record(entity text,record_id uuid,expected_updated_at timestamptz,restore boolean)
returns void language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
 perform archive_private.require_admin();
 perform archive_private.lock_record(entity,record_id,expected_updated_at);
 execute format('update public.%I set deleted_at=case when $2 then null else clock_timestamp() end where id=$1 and (deleted_at is not null)=$2',entity) using record_id,restore;
 get diagnostics changed=row_count;
 if changed<>1 then raise exception 'Record state changed'; end if;
end $$;
create function public.trash_record(entity text,record_id uuid,expected_updated_at timestamptz,restore boolean default false)
returns void language sql set search_path='' as $$ select archive_private.trash_record(entity,record_id,expected_updated_at,restore) $$;
create function archive_private.set_private_mode(enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform archive_private.require_admin();
 update public.archive_settings set private_mode=enabled where id=1;
end $$;
create function public.set_private_mode(enabled boolean) returns void language sql set search_path='' as $$ select archive_private.set_private_mode(enabled) $$;

-- Imports use stable event identity, title and department for duplicate detection. Ordinary performances can share an event.
create function archive_private.import_records(records jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare item jsonb; data jsonb; imported integer:=0;
begin
 perform archive_private.require_admin();
 if jsonb_typeof(records) is distinct from 'array' or jsonb_array_length(records) not between 1 and 1000 then raise exception 'Import 1 to 1000 records at a time'; end if;
 lock table public.performances in share row exclusive mode;
 for item in select value from jsonb_array_elements(records) loop
   data:=item->'payload';
   if item->>'entity'='performances' and exists(select from public.performances p where p.event_id=(data->>'event_id')::uuid and p.department=data->>'department' and lower(p.title)=lower(data->>'title') and p.deleted_at is null) then
     raise exception 'A performance with this title, event and department already exists';
   end if;
   perform archive_private.save_record(item->>'entity',data,null,null);
   imported:=imported+1;
 end loop;
 return imported;
end $$;
create function public.import_records(records jsonb) returns integer language sql set search_path='' as $$ select archive_private.import_records(records) $$;
create function archive_private.merge_performers(source_id uuid,target_id uuid,source_version timestamptz,target_version timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare old_part public.performance_participants; matching public.performance_participants; crew uuid; periods datemultirange; period daterange;
begin
 perform archive_private.require_admin();
 if source_id=target_id then raise exception 'Select two different performers'; end if;
 -- Serialize changes to both identities in a consistent order.
 perform id from public.performers where id in (source_id,target_id) order by id for update;
 perform archive_private.lock_record('performers',source_id,source_version);
 perform archive_private.lock_record('performers',target_id,target_version);
 if exists(select from public.performers where id in (source_id,target_id) and deleted_at is not null) then raise exception 'Select active performers'; end if;

 update public.performances set updated_at=clock_timestamp() where id in
   (select performance_id from public.performance_participants where performer_id=source_id);
 for old_part in select * from public.performance_participants where performer_id=source_id loop
   select * into matching from public.performance_participants where performance_id=old_part.performance_id and performer_id=target_id;
   if found then
     insert into public.participant_roles select matching.id,role_id from public.participant_roles where participant_id=old_part.id on conflict do nothing;
     update public.performance_participants set instrument=case when matching.instrument is null then old_part.instrument
       when old_part.instrument is null or old_part.instrument=matching.instrument then matching.instrument
       else concat_ws(', ',matching.instrument,old_part.instrument) end where id=matching.id;
     delete from public.performance_participants where id=old_part.id;
   else
     update public.performance_participants set performer_id=target_id where id=old_part.id;
   end if;
 end loop;
 for crew in select distinct crew_id from public.crew_memberships where performer_id=source_id loop
   update public.crews set updated_at=clock_timestamp() where id=crew;
   select range_agg(daterange(joined_on,left_on,'[]')) into periods from public.crew_memberships where crew_id=crew and performer_id in (source_id,target_id);
   delete from public.crew_memberships where crew_id=crew and performer_id in(source_id,target_id);
   for period in select unnest(periods) loop
     insert into public.crew_memberships(crew_id,performer_id,joined_on,left_on) values(crew,target_id,lower(period),upper(period)-1);
   end loop;
 end loop;
 update public.performers t set departments=array(select distinct unnest(t.departments||s.departments)),photo_path=coalesce(t.photo_path,s.photo_path)
 from public.performers s where t.id=target_id and s.id=source_id;
 update public.performers set deleted_at=clock_timestamp() where id=source_id;
end $$;
create function public.merge_performers(source_id uuid,target_id uuid,source_version timestamptz,target_version timestamptz)
returns void language sql set search_path='' as $$ select archive_private.merge_performers(source_id,target_id,source_version,target_version) $$;

revoke all on function archive_private.require_admin(),archive_private.record_columns(text),archive_private.lock_record(text,uuid,timestamptz) from public,anon,authenticated;
revoke all on function public.save_record(text,jsonb,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.save_record(text,jsonb,uuid,timestamptz) to authenticated;
revoke all on function archive_private.save_record(text,jsonb,uuid,timestamptz) from public,anon,authenticated;
grant execute on function archive_private.save_record(text,jsonb,uuid,timestamptz) to authenticated;
revoke all on function public.trash_record(text,uuid,timestamptz,boolean) from public,anon,authenticated;
grant execute on function public.trash_record(text,uuid,timestamptz,boolean) to authenticated;
revoke all on function archive_private.trash_record(text,uuid,timestamptz,boolean) from public,anon,authenticated;
grant execute on function archive_private.trash_record(text,uuid,timestamptz,boolean) to authenticated;
revoke all on function public.set_private_mode(boolean) from public,anon,authenticated;
grant execute on function public.set_private_mode(boolean) to authenticated;
revoke all on function archive_private.set_private_mode(boolean) from public,anon,authenticated;
grant execute on function archive_private.set_private_mode(boolean) to authenticated;
revoke all on function public.import_records(jsonb) from public,anon,authenticated;
grant execute on function public.import_records(jsonb) to authenticated;
revoke all on function archive_private.import_records(jsonb) from public,anon,authenticated;
grant execute on function archive_private.import_records(jsonb) to authenticated;
revoke all on function public.merge_performers(uuid,uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.merge_performers(uuid,uuid,timestamptz,timestamptz) to authenticated;
revoke all on function archive_private.merge_performers(uuid,uuid,timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function archive_private.merge_performers(uuid,uuid,timestamptz,timestamptz) to authenticated;
