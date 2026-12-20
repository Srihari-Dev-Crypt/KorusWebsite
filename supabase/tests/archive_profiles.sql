-- Disposable PostgreSQL contract tests. No fixture rows survive ROLLBACK.
begin;
create function pg_temp.fixture_id(n integer) returns uuid language sql immutable as $$
 select ('da7a0000-1111-4222-8333-'||lpad(n::text,12,'0'))::uuid
$$;
create function pg_temp.expect(actual boolean, label text) returns void language plpgsql as $$
begin
 if actual is distinct from true then raise exception 'Public archive contract failed: %', label; end if;
end $$;
grant execute on function pg_temp.fixture_id(integer), pg_temp.expect(boolean,text) to anon;

insert into public.events(id,name,event_date,published) values
(pg_temp.fixture_id(1),'Contract test event','2025-05-23',true),
(pg_temp.fixture_id(2),'Contract test draft event','2025-05-24',false);
insert into public.crews(id,name) values (pg_temp.fixture_id(3),'Contract test ensemble');
insert into public.performers(id,name,departments) values
(pg_temp.fixture_id(4),'Contract test artist',array['music','dance']),
(pg_temp.fixture_id(5),'Contract test artist',array['dance']);
insert into public.crew_memberships(crew_id,performer_id,joined_on,left_on) values
(pg_temp.fixture_id(3),pg_temp.fixture_id(4),'2025-01-01','2025-05-31'),
(pg_temp.fixture_id(3),pg_temp.fixture_id(5),'2025-06-01',null);
insert into public.songs(id,name) values (pg_temp.fixture_id(6),'Contract test track A'),(pg_temp.fixture_id(7),'Contract test track B');
insert into public.performances(id,title,department,event_id,crew_id,published) values
(pg_temp.fixture_id(8),'Contract test live set','music',pg_temp.fixture_id(1),null,true),
(pg_temp.fixture_id(9),'Contract test routine','dance',pg_temp.fixture_id(1),pg_temp.fixture_id(3),true),
(pg_temp.fixture_id(10),'Contract test draft routine','dance',pg_temp.fixture_id(1),pg_temp.fixture_id(3),false),
(pg_temp.fixture_id(11),'Contract test hidden event set','music',pg_temp.fixture_id(2),null,true);
insert into public.performance_participants(id,performer_id,performance_id)
select pg_temp.fixture_id(20+n),pg_temp.fixture_id(4),pg_temp.fixture_id(n) from generate_series(8,11) n;
insert into public.participant_roles(participant_id,role_id)
select pg_temp.fixture_id(28),id from public.roles where name in ('Singer','Guitarist');
insert into public.performance_songs(performance_id,song_id)
select pg_temp.fixture_id(p),pg_temp.fixture_id(s) from generate_series(8,9) p cross join generate_series(6,7) s;

set local role anon;
do $$
declare a jsonb;b jsonb;c jsonb;e jsonb;s jsonb;
begin
 a=public.archive_profile('performers',pg_temp.fixture_id(4));
 b=public.archive_profile('performers',pg_temp.fixture_id(5));
 c=public.archive_profile('crews',pg_temp.fixture_id(3));
 e=public.archive_profile('events',pg_temp.fixture_id(1));
 s=public.archive_stats(event_filter=>pg_temp.fixture_id(1));
 perform pg_temp.expect(a#>>'{profile,music}'='1' and a#>>'{profile,dance}'='1' and a#>>'{profile,events}'='1','unique performance and event counts');
 perform pg_temp.expect(jsonb_array_length(a->'history')=2 and a#>>'{profile,first}'='2025-05-23' and a#>>'{profile,latest}'='2025-05-23','chronological profile boundaries exclude hidden events');
 perform pg_temp.expect(a#>'{profile,roles}'='["Guitarist","Singer"]' and jsonb_array_length(a#>'{profile,songs}')=2,'distinct profile role and song associations');
 perform pg_temp.expect(b#>>'{profile,music}'='0' and b#>>'{profile,dance}'='0' and b#>>'{profile,events}'='0','identically named artists are distinct');
 perform pg_temp.expect(c#>>'{profile,dance}'='1' and jsonb_array_length(c#>'{profile,members}')=2 and c#>>'{history,0,participants,0,id}'=pg_temp.fixture_id(4)::text,'recorded dancer survives membership changes');
 perform pg_temp.expect(c#>>'{profile,members,0,left_on}' is null and c#>>'{profile,members,1,left_on}'='2025-05-31','current and former date intervals');
 perform pg_temp.expect(e#>>'{profile,performers}'='1' and jsonb_array_length(e#>'{profile,crews}')=1 and jsonb_array_length(e#>'{profile,artists}')=1,'event distinct credits');
 perform pg_temp.expect(s->>'performances'='2' and s->>'events'='1' and s->>'performers'='1' and s->>'songs'='2' and s->>'crews'='1','event-scoped dashboard totals');
 perform pg_temp.expect(s#>>'{months,0,name}'='2025-05' and s#>>'{months,0,count}'='2' and s#>>'{active_performers,0,count}'='2' and s#>>'{active_crews,0,count}'='1','rank and chronological chart contracts');
 perform pg_temp.expect(jsonb_array_length(s->'role_distribution')=2 and s#>>'{event_participation,0,count}'='1' and s#>>'{top_songs,0,count}'='2','role, event, song chart contracts');
 perform pg_temp.expect((public.archive_stats(date_from=>'2025-06-01',event_filter=>pg_temp.fixture_id(1))->>'performances')='0','date filters');
 perform pg_temp.expect(jsonb_array_length(public.archive_profile('performers',pg_temp.fixture_id(4),2)->'history')=0,'bounded history pagination');
 perform pg_temp.expect(public.archive_profile('events',pg_temp.fixture_id(2))->'profile'='null'::jsonb and public.archive_profile('events',pg_temp.fixture_id(2))->'history'='[]'::jsonb,'draft event and dependent history hidden');
 perform pg_temp.expect(not exists(select 1 from public.archive_directory where id in (pg_temp.fixture_id(2),pg_temp.fixture_id(10),pg_temp.fixture_id(11))),'public directory filters drafts and draft parents');
end $$;
reset role;
rollback;
