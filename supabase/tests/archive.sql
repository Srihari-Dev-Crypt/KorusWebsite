-- Run only against a disposable database after migrations. All fixture changes are rolled back.
begin;
create function pg_temp.check_archive(ok boolean, message text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'Archive test failed: %',message; end if; end $$;
create function pg_temp.must_deny(statement text) returns void language plpgsql as $$
begin
 begin execute statement; exception when insufficient_privilege then return; end;
 raise exception 'Expected permission denied: %',statement;
end $$;
grant execute on function pg_temp.check_archive(boolean,text), pg_temp.must_deny(text) to anon, authenticated;
insert into auth.users(id,email_confirmed_at) values('48772def-5db2-4917-aefb-f8de54ab0001',now());
insert into auth.sessions(id,user_id) values('48772def-5db2-4917-aefb-f8de54ab0002','48772def-5db2-4917-aefb-f8de54ab0001');
insert into public.user_roles values('48772def-5db2-4917-aefb-f8de54ab0001','admin');
set local role anon;
do $$begin
 perform pg_temp.must_deny('insert into public.performers(name,departments) values (''Test'',array[''music''])');
 perform pg_temp.must_deny('update public.events set name=''Test''');
 perform pg_temp.must_deny('delete from public.events');
 perform pg_temp.must_deny('select * from public.audit_logs');
 perform pg_temp.must_deny('select public.save_record(''roles'',''{"name":"Test"}'')');
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"48772def-5db2-4917-aefb-f8de54ab0001","session_id":"48772def-5db2-4917-aefb-f8de54ab0002","aal":"aal1"}',true);
do $$begin
 perform pg_temp.check_archive(public.has_admin_role() and not public.is_admin(),'MFA required');
 perform pg_temp.must_deny('select public.save_record(''roles'',''{"name":"Test"}'')');
 perform pg_temp.must_deny('update public.user_roles set role=''admin''');
 perform pg_temp.must_deny('delete from public.audit_logs');
end $$;
select set_config('request.jwt.claims','{"sub":"48772def-5db2-4917-aefb-f8de54ab0001","session_id":"48772def-5db2-4917-aefb-f8de54ab0002","aal":"aal2"}',true);
do $$
declare
  event uuid; player uuid; duplicate_player uuid; crew uuid; first_song uuid; next_song uuid; music_id uuid; dance_id uuid; draft_id uuid; v timestamptz; stats jsonb; detail jsonb; credits jsonb; roles jsonb; before_events bigint;
begin
 perform pg_temp.check_archive(public.is_admin(),'verified MFA administrator');
 event:=public.save_record('events','{"name":"DB fixture event","event_date":"2026-10-11"}');
 player:=public.save_record('performers','{"name":"Fixture Musician","departments":["music","dance"]}');
 duplicate_player:=public.save_record('performers','{"name":"Fixture Musician","departments":["dance"]}');
 crew:=public.save_record('crews',jsonb_build_object('name','DB fixture crew','memberships',jsonb_build_array(jsonb_build_object('performer_id',player,'joined_on','2026-01-01'))));
 first_song:=public.save_record('songs','{"name":"DB fixture song 1"}'); next_song:=public.save_record('songs','{"name":"DB fixture song 2"}');
 select jsonb_agg(id) into roles from public.roles where name in ('Singer','Guitarist');
 credits:=jsonb_build_array(jsonb_build_object('performer_id',player,'instrument','Mandolin','role_ids',roles));
 music_id:=public.save_record('performances',jsonb_build_object('event_id',event,'title','Music fixture','department','music','participants',credits,'song_ids',jsonb_build_array(first_song,next_song)));
 dance_id:=public.save_record('performances',jsonb_build_object('event_id',event,'title','Dance fixture','department','dance','crew_id',crew,'participants',jsonb_build_array(jsonb_build_object('performer_id',player),jsonb_build_object('performer_id',duplicate_player))));
 draft_id:=public.save_record('performances',jsonb_build_object('event_id',event,'title','Hidden fixture','department','music','participants',credits,'published',false));
 stats:=public.archive_stats(event_filter=>event);
 perform pg_temp.check_archive((stats->>'performances')::int=2 and (stats->>'events')::int=1 and (stats#>>'{active_performers,0,count}')::int=2,'distinct performances and events with multiple music roles and songs');
 detail:=public.archive_profile('performers',player);
 perform pg_temp.check_archive((detail#>>'{profile,music}')::int=1 and (detail#>>'{profile,dance}')::int=1 and (detail#>>'{profile,events}')::int=1,'performer profile distinct totals');
 perform pg_temp.check_archive((select count(*) from public.archive_search('Mandoln') where id=player)=1,'typo-tolerant instrument search');
 perform pg_temp.check_archive((select count(*) from public.archive_search('guitar') where id=player)=1,'role search');
 select updated_at into v from public.crews where id=crew;
 perform public.save_record('crews',jsonb_build_object('memberships',jsonb_build_array(jsonb_build_object('performer_id',player,'joined_on','2026-01-01','left_on','2026-11-01'))),crew,v);
 perform pg_temp.check_archive(exists(select from public.performance_participants where performance_id=dance_id and performer_id=player),'membership change preserves credits');
 begin
   perform public.save_record('crews','{"description":"stale"}',crew,v);
   raise exception 'Stale update accepted';
 exception when serialization_failure then null; end;
 select updated_at into v from public.performances where id=music_id;
 perform public.trash_record('performances',music_id,v);
 perform pg_temp.check_archive((public.archive_stats(event_filter=>event)->>'performances')::int=1,'soft deletion');
 select updated_at into v from public.performances where id=music_id;
 perform public.trash_record('performances',music_id,v,true);
 perform pg_temp.check_archive((public.archive_stats(event_filter=>event)->>'performances')::int=2,'restoration');
 select count(*) into before_events from public.events;
 begin
   perform public.import_records('[{"entity":"events","payload":{"name":"Rolled back","event_date":"2024-02-13"}},{"entity":"events","payload":{"name":""}}]');
   raise exception 'Invalid import accepted';
 exception when check_violation or not_null_violation then null; end;
 perform pg_temp.check_archive((select count(*) from public.events)=before_events,'atomic import rollback');
 perform public.merge_performers(duplicate_player,player,(select updated_at from public.performers where id=duplicate_player),(select updated_at from public.performers where id=player));
 perform pg_temp.check_archive((select count(*) from public.performance_participants where performance_id=dance_id)=1,'identity merge removes duplicate credits');
 perform pg_temp.check_archive((select count(*) from public.audit_logs where entity='performances' and actor_id=auth.uid())>=3,'database-generated audit trail');
 perform set_config('korus.test_hidden',draft_id::text,true);
 perform set_config('korus.test_event',event::text,true);
end $$;
reset role;
select set_config('request.jwt.claims','{}',true);
set local role anon;
do $$begin
 perform pg_temp.check_archive(not exists(select from public.performances where id=current_setting('korus.test_hidden')::uuid),'draft hidden by table policy');
 perform pg_temp.check_archive(exists(select from public.events where id=current_setting('korus.test_event')::uuid),'public event available');
 perform pg_temp.check_archive(not exists(select from public.performance_participants where performance_id=current_setting('korus.test_hidden')::uuid),'draft associations hidden');
end $$;
reset role;
update public.archive_settings set private_mode=true;
set local role anon;
do $$begin perform pg_temp.check_archive(not exists(select from public.events),'private mode blocks anonymous reads'); end $$;
reset role;
delete from auth.sessions where id='48772def-5db2-4917-aefb-f8de54ab0002';
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"48772def-5db2-4917-aefb-f8de54ab0001","session_id":"48772def-5db2-4917-aefb-f8de54ab0002","aal":"aal2"}',true);
do $$begin
 perform pg_temp.check_archive(not public.is_admin(),'revoked session');
 perform pg_temp.must_deny('select public.set_private_mode(false)');
 perform pg_temp.check_archive(not exists(select from public.events),'revoked member denied private data');
end $$;
rollback;
select '1..1';
select 'ok 1 - KORUS archive authorization, integrity and recovery assertions';
