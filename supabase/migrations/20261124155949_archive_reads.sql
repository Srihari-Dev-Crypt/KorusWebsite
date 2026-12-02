-- All archive reads execute as the caller and explicitly select published records, including for an administrator browsing public pages.
create index on public.events using gin (to_tsvector('simple',name::text)) where deleted_at is null and published;
create index on public.performers using gin (to_tsvector('simple',name::text)) where deleted_at is null and published;
create index on public.crews using gin (to_tsvector('simple',name::text)) where deleted_at is null and published;
create index on public.songs using gin (to_tsvector('simple',name::text)) where deleted_at is null and published;
create index on public.roles using gin (to_tsvector('simple',name::text)) where deleted_at is null and published;
create index on public.performances using gin (to_tsvector('simple',title::text)) where deleted_at is null and published;
create function public.archive_search(q text,result_limit integer default 12)
returns table(kind text,id uuid,label text,detail text) language sql stable set search_path=pg_catalog,extensions as $$
 with input as (select left(trim(q),160) term), matches as (
 select 'performer'::text kind,v.id,v.name::text label,array_to_string(v.departments,' · ') detail,similarity(v.name,t.term)+case when lower(v.name)=lower(t.term) then 2 else 0 end score
 from public.performers v cross join input t where v.published and v.deleted_at is null and
 (v.name ilike '%'||t.term||'%' or v.name % t.term or to_tsvector('simple',v.name::text) @@ plainto_tsquery('simple',t.term))
 union all
select 'event'::text kind,v.id,v.name::text label,v.event_date::text detail,similarity(v.name,t.term)+case when lower(v.name)=lower(t.term) then 2 else 0 end score
 from public.events v cross join input t where v.published and v.deleted_at is null and
 (v.name ilike '%'||t.term||'%' or v.name % t.term or to_tsvector('simple',v.name::text) @@ plainto_tsquery('simple',t.term))
 union all
select 'crew'::text kind,v.id,v.name::text label,'Dance crew' detail,similarity(v.name,t.term)+case when lower(v.name)=lower(t.term) then 2 else 0 end score
 from public.crews v cross join input t where v.published and v.deleted_at is null and
 (v.name ilike '%'||t.term||'%' or v.name % t.term or to_tsvector('simple',v.name::text) @@ plainto_tsquery('simple',t.term))
 union all
select 'song'::text kind,v.id,v.name::text label,coalesce(v.artist,'Song') detail,similarity(v.name,t.term)+case when lower(v.name)=lower(t.term) then 2 else 0 end score
 from public.songs v cross join input t where v.published and v.deleted_at is null and
 (v.name ilike '%'||t.term||'%' or v.name % t.term or to_tsvector('simple',v.name::text) @@ plainto_tsquery('simple',t.term))
 union all
 select p.department,p.id,p.title,e.name,similarity(p.title,t.term) from public.performances p join public.events e on e.id=p.event_id cross join input t
 where p.published and p.deleted_at is null and e.published and e.deleted_at is null and (p.title ilike '%'||t.term||'%' or p.title % t.term)
 union all
 select 'performer',f.id,f.name,coalesce(r.name::text,pp.instrument),0.3 from public.performers f
 join public.performance_participants pp on pp.performer_id=f.id join public.performances p on p.id=pp.performance_id
 join public.events e on e.id=p.event_id left join public.participant_roles pr on pr.participant_id=pp.id
 left join public.roles r on r.id=pr.role_id and r.published and r.deleted_at is null cross join input t
 where f.published and f.deleted_at is null and p.published and p.deleted_at is null and e.published and e.deleted_at is null
 and (pp.instrument ilike '%'||t.term||'%' or pp.instrument % t.term or r.name ilike '%'||t.term||'%' or r.name % t.term)
 ),dedup as (select distinct on(kind,id) * from matches order by kind,id,score desc,detail)
 select kind,id,label,detail from dedup where length((select term from input))>0 order by score desc,label,id limit greatest(0,least(coalesce(result_limit,12),50))
$$;
create function public.archive_stats(date_from date default null,date_to date default null,event_filter uuid default null,department_filter text default null,performer_filter uuid default null,crew_filter uuid default null)
returns jsonb language sql stable set search_path='' as $$
 with visible_events as materialized (select * from public.events where published and deleted_at is null and (date_from is null or event_date>=date_from) and (date_to is null or event_date<=date_to) and (event_filter is null or id=event_filter)),
 selected as materialized (
  select p.id,p.department,p.crew_id,p.event_id,e.event_date,e.name event_name from public.performances p
  join visible_events e on e.id=p.event_id where p.published and p.deleted_at is null
    and (department_filter is null or p.department=department_filter)
    and (crew_filter is null or (p.crew_id=crew_filter and exists(select from public.crews c where c.id=crew_filter and c.published and c.deleted_at is null)))
    and (performer_filter is null or exists(select from public.performance_participants pp join public.performers f on f.id=pp.performer_id where f.published and f.deleted_at is null and pp.performance_id=p.id and f.id=performer_filter))
 ), credits as materialized (
   select s.*,pp.id participant_id,f.id performer_id,f.name performer_name from selected s
   join public.performance_participants pp on pp.performance_id=s.id join public.performers f on f.id=pp.performer_id and f.published and f.deleted_at is null
 ), months as (select to_char(event_date,'YYYY-MM') name,count(*) count,count(*) filter(where department='music') music,count(*) filter(where department='dance') dance from selected group by 1 order by 1),
 active_performers as (select performer_id id,performer_name name,count(distinct id) count from credits group by performer_id,performer_name order by count desc,name,performer_id limit 10),
 active_crews as (select c.id,c.name,count(*) count from selected s join public.crews c on c.id=s.crew_id and c.published and c.deleted_at is null group by c.id order by count desc,c.name,c.id limit 10),
 top_songs as (select t.id,t.name,count(*) count from selected s join public.performance_songs ps on ps.performance_id=s.id join public.songs t on t.id=ps.song_id and t.published and t.deleted_at is null group by t.id order by count desc,t.name,t.id limit 10),
 role_distribution as (select r.name,count(*) count from credits c join public.participant_roles pr on pr.participant_id=c.participant_id join public.roles r on r.id=pr.role_id and r.published and r.deleted_at is null where c.department='music' group by r.id order by count desc,r.name),
 event_participation as (select event_name name,event_date,count(distinct performer_id) count from credits group by event_id,event_name,event_date order by event_date desc,event_id limit 24),
 filter_state as (select date_from is null and date_to is null and event_filter is null and department_filter is null and performer_filter is null and crew_filter is null unfiltered)
 select jsonb_build_object(
 'performers',case when unfiltered then (select count(*) from public.performers where published and deleted_at is null) else (select count(distinct performer_id) from credits) end,
 'events',case when department_filter is null and performer_filter is null and crew_filter is null then (select count(*) from visible_events) else (select count(distinct event_id) from selected) end,
 'performances',(select count(*) from selected),'music',(select count(*) from selected where department='music'),'dance',(select count(*) from selected where department='dance'),
 'crews',case when unfiltered then (select count(*) from public.crews where published and deleted_at is null) else (select count(distinct c.id) from selected s join public.crews c on c.id=s.crew_id where c.published and c.deleted_at is null) end,
 'songs',case when unfiltered then (select count(*) from public.songs where published and deleted_at is null) else (select count(distinct t.id) from selected s join public.performance_songs ps on ps.performance_id=s.id join public.songs t on t.id=ps.song_id where t.published and t.deleted_at is null) end,
 'months',coalesce((select jsonb_agg(to_jsonb(v)) from months v),'[]'::jsonb),
 'active_performers',coalesce((select jsonb_agg(to_jsonb(v)) from active_performers v),'[]'::jsonb),
 'active_crews',coalesce((select jsonb_agg(to_jsonb(v)) from active_crews v),'[]'::jsonb),
 'top_songs',coalesce((select jsonb_agg(to_jsonb(v)) from top_songs v),'[]'::jsonb),
 'role_distribution',coalesce((select jsonb_agg(to_jsonb(v)) from role_distribution v),'[]'::jsonb),
 'event_participation',coalesce((select jsonb_agg(to_jsonb(v)) from event_participation v),'[]'::jsonb)
 ) from filter_state
$$;
revoke all on function public.archive_search(text,integer),public.archive_stats(date,date,uuid,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.archive_search(text,integer),public.archive_stats(date,date,uuid,text,uuid,uuid) to anon,authenticated;
