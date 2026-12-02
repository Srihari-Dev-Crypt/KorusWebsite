-- Unknown event dates stay NULL; never substitute a fictional date.
alter table public.events alter column event_date drop not null;
create unique index undated_event_identity on public.events(lower(name))
where deleted_at is null and event_date is null;
alter table public.performance_participants add column crew_label text
check(length(crew_label)<=180);

-- Keep the existing checked writer, including MFA, version and field checks.
do $$
declare definition text; updated text;
begin
 select pg_get_functiondef('archive_private.save_record(text,jsonb,uuid,timestamptz)'::regprocedure) into definition;
 updated:=replace(definition,
 'insert into public.performance_participants(performance_id,performer_id,instrument) values(output_id,performer,nullif(btrim(item->>''instrument''),''''))',
 'insert into public.performance_participants(performance_id,performer_id,instrument,crew_label) values(output_id,performer,nullif(btrim(item->>''instrument''),''''),nullif(btrim(item->>''crew_label''),''''))');
 if updated=definition then raise exception 'Unexpected writer definition'; end if;
 execute updated;
end $$;

create or replace view public.archive_history with (security_invoker = true) as
select p.id,p.title,p.department,p.event_id,e.name event_name,e.event_date date,
 case when c.id is not null then jsonb_build_object('id',c.id,'name',c.name) end crew,
 coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name) order by s.name,s.id)
 from public.performance_songs ps join public.songs s on s.id=ps.song_id
 where ps.performance_id=p.id and s.published and s.deleted_at is null),'[]'::jsonb) songs,
 coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'instrument',pp.instrument,'crew_label',pp.crew_label,'roles',
 coalesce((select jsonb_agg(r.name order by r.name) from public.participant_roles pr join public.roles r on r.id=pr.role_id
 where pr.participant_id=pp.id and r.published and r.deleted_at is null),'[]'::jsonb)) order by a.name,a.id)
 from public.performance_participants pp join public.performers a on a.id=pp.performer_id
 where pp.performance_id=p.id and a.published and a.deleted_at is null),'[]'::jsonb) participants,
 p.notes
from public.performances p join public.events e on e.id=p.event_id and e.published and e.deleted_at is null
left join public.crews c on c.id=p.crew_id and c.published and c.deleted_at is null
where p.published and p.deleted_at is null;
