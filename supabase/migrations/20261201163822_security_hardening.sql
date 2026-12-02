-- Approved membership is separate from authentication. Never trust user_metadata.
create function archive_private.society_member() returns boolean
language sql stable security definer set search_path='' as $$
 select archive_private.valid_session() and exists (
   select 1 from public.user_roles where user_id=auth.uid()
   and (role='viewer' or (role='admin' and auth.jwt()->>'aal'='aal2'))
 )
$$;
revoke all on function archive_private.society_member() from public,anon,authenticated;

create or replace function archive_private.can_read() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce((select not private_mode or archive_private.society_member()
 from public.archive_settings where id=1),false)
$$;

-- Preserve API contracts while moving privileged implementations out of the exposed schema.
alter function public.browse_members(text,text,text,integer) set schema archive_private;
alter function public.member_directory(text,text,integer) set schema archive_private;
alter function public.import_members(jsonb) set schema archive_private;

create or replace function archive_private.browse_members(selected_department text, selected_crew text default '', search_term text default '', page_number integer default 1)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; permitted boolean:=archive_private.society_member();
begin
 if selected_department is null or selected_department not in ('music','dance','pr')
 or selected_crew is null or length(selected_crew)>180
 or search_term is null or length(search_term)>100
 or page_number is null or page_number not between 1 and 100000 then
   raise exception 'Invalid directory filters' using errcode='22023';
 end if;
 with allowed as (
  select m.* from public.members m where archive_private.can_read() and m.department=selected_department
 ), filtered as (
  select * from allowed m where (selected_crew='' or selected_crew=any(string_to_array(case when selected_department='pr' then m.role else m.crew end,', ')))
  and (search_term='' or position(lower(search_term) in lower(m.name))>0)
 ), paged as (
  select id,name,crew,role,case when permitted then roll_number else null end as roll_number
  from filtered order by name,id limit 50 offset (page_number-1)*50
 ), crews as (
  select c as name,count(*) as count from allowed cross join lateral unnest(string_to_array(case when selected_department='pr' then role else crew end,', ')) c where c<>'' group by c order by c
 )
 select jsonb_build_object('rows',coalesce((select jsonb_agg(p) from paged p),'[]'::jsonb),
 'total',(select count(*) from filtered),'crews',coalesce((select jsonb_agg(c) from crews c),'[]'::jsonb),
 'can_view_rolls',permitted) into result;
 return result;
end $$;

create or replace function archive_private.member_directory(selected_department text, search_term text default '', page_number integer default 1)
returns table(id uuid,department text,name text,crew text,role text,roll_number text,total bigint)
language sql stable security definer set search_path='' as $$
 select x.id,selected_department,x.name,x.crew,x.role,x.roll_number,(d.value->>'total')::bigint
 from (select archive_private.browse_members(selected_department,'',search_term,page_number) value) d
 cross join lateral jsonb_to_recordset(d.value->'rows') as x(id uuid,name text,crew text,role text,roll_number text)
$$;

create or replace function archive_private.import_members(records jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare r jsonb; n integer:=0;
begin
 perform archive_private.require_admin();
 if jsonb_typeof(records) is distinct from 'array' or jsonb_array_length(records) not between 1 and 1000
 or octet_length(records::text)>2000000 then raise exception 'Invalid batch' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(817461);
 for r in select value from jsonb_array_elements(records) loop
  if jsonb_typeof(r) is distinct from 'object' or nullif(btrim(r->>'roll_number'),'') is null
  or exists(select from jsonb_object_keys(r) k where k not in ('department','name','roll_number','crew','role')) then
   raise exception 'Invalid member' using errcode='22023';
  end if;
  insert into public.members(department,name,roll_number,crew,role)
  values(r->>'department',btrim(r->>'name'),upper(btrim(r->>'roll_number')),coalesce(r->>'crew',''),coalesce(r->>'role',''))
  on conflict(department,roll_number) do update set name=excluded.name,crew=excluded.crew,role=excluded.role,updated_at=clock_timestamp();
  n:=n+1;
 end loop;
 return n;
end $$;

create function public.browse_members(selected_department text,selected_crew text default '',search_term text default '',page_number integer default 1)
returns jsonb language sql stable security invoker set search_path='' as $$
 select archive_private.browse_members(selected_department,selected_crew,search_term,page_number)
$$;
create function public.member_directory(selected_department text,search_term text default '',page_number integer default 1)
returns table(id uuid,department text,name text,crew text,role text,roll_number text,total bigint)
language sql stable security invoker set search_path='' as $$
 select * from archive_private.member_directory(selected_department,search_term,page_number)
$$;
create function public.import_members(records jsonb) returns integer
language sql security invoker set search_path='' as $$ select archive_private.import_members(records) $$;
revoke all on function public.browse_members(text,text,text,integer),public.member_directory(text,text,integer),public.import_members(jsonb) from public,anon,authenticated;
revoke all on function archive_private.browse_members(text,text,text,integer),archive_private.member_directory(text,text,integer),archive_private.import_members(jsonb) from public,anon,authenticated;
grant execute on function public.browse_members(text,text,text,integer),public.member_directory(text,text,integer),archive_private.browse_members(text,text,text,integer),archive_private.member_directory(text,text,integer) to anon,authenticated;
grant execute on function public.import_members(jsonb),archive_private.import_members(jsonb) to authenticated;

-- New migrations must opt into API exposure instead of inheriting broad grants.
alter default privileges for role postgres in schema public revoke all on tables from anon,authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon,authenticated;
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke execute on functions from anon,authenticated;
revoke create on schema public from public,anon,authenticated;
