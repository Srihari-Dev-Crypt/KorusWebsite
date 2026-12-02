-- Security-invoker views inherit the caller's table policies. Explicit publication
-- predicates keep the public-facing archive consistent even for signed-in admins.
create view public.archive_history with (security_invoker = true) as
select p.id,p.title,p.department,p.event_id,e.name event_name,e.event_date date,
  case when c.id is not null then jsonb_build_object('id',c.id,'name',c.name) end crew,
  coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name) order by s.name,s.id)
    from public.performance_songs ps join public.songs s on s.id=ps.song_id
    where ps.performance_id=p.id and s.published and s.deleted_at is null),'[]'::jsonb) songs,
  coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'instrument',pp.instrument,'roles',
      coalesce((select jsonb_agg(r.name order by r.name) from public.participant_roles pr join public.roles r on r.id=pr.role_id
        where pr.participant_id=pp.id and r.published and r.deleted_at is null),'[]'::jsonb)) order by a.name,a.id)
    from public.performance_participants pp join public.performers a on a.id=pp.performer_id
    where pp.performance_id=p.id and a.published and a.deleted_at is null),'[]'::jsonb) participants
from public.performances p join public.events e on e.id=p.event_id and e.published and e.deleted_at is null
left join public.crews c on c.id=p.crew_id and c.published and c.deleted_at is null
where p.published and p.deleted_at is null;

create view public.archive_directory with (security_invoker = true) as
select p.id,p.department::text section,p.title name,e.name detail,e.event_date date
from public.performances p join public.events e on e.id=p.event_id
where p.published and e.published and p.deleted_at is null and e.deleted_at is null
union all select a.id,'performers',a.name,array_to_string(a.departments,', '),null::date
from public.performers a where a.published and a.deleted_at is null
union all select e.id,'events',e.name,concat_ws(' · ',nullif(e.category,''),nullif(e.venue,'')),e.event_date
from public.events e where e.published and e.deleted_at is null
union all select c.id,'crews',c.name,c.description,null::date from public.crews c where c.published and c.deleted_at is null
union all select s.id,'songs',s.name,s.artist,null::date from public.songs s where s.published and s.deleted_at is null;

grant select on public.archive_history,public.archive_directory to anon,authenticated;

create function public.archive_profile(item_section text,item_id uuid,page_number integer default 1)
returns jsonb language sql stable security invoker set search_path = '' as $$
with item as (
  select * from public.archive_directory d where d.section=item_section and d.id=item_id
), filtered as materialized (
  select p.id,p.event_id,e.name event_name,e.event_date date,p.department,p.crew_id
  from public.performances p join public.events e on e.id=p.event_id
  where exists(select 1 from item) and e.published and e.deleted_at is null and p.published and p.deleted_at is null and
    case item_section
      when 'performers' then exists(select 1 from public.performance_participants pp where pp.performance_id=p.id and pp.performer_id=item_id)
      when 'crews' then p.crew_id=item_id
      when 'events' then p.event_id=item_id
      when 'songs' then exists(select 1 from public.performance_songs ps where ps.performance_id=p.id and ps.song_id=item_id)
      else p.id=item_id and p.department::text=item_section end
), credited as materialized (
  select distinct a.id,a.name from filtered f join public.performance_participants pp on f.id=pp.performance_id
    join public.performers a on a.id=pp.performer_id where a.published and a.deleted_at is null
), histories as (
  select h.* from (select id from filtered order by date desc,id limit 20 offset ((least(1000000,greatest(1,page_number))-1)*20)) ids
  join public.archive_history h using(id)
), crew_ids as (
  select f.crew_id id from filtered f where f.crew_id is not null
  union select m.crew_id from public.crew_memberships m where item_section='performers' and m.performer_id=item_id
), detail as (
  select i.*,
    case item_section when 'events' then ev.description when 'crews' then cr.description when 'music' then pf.notes when 'dance' then pf.notes end description,
    a.departments,a.photo_path,
    case item_section when 'events' then jsonb_build_array(jsonb_build_object('label','Venue','value',ev.venue),jsonb_build_object('label','Category','value',ev.category),jsonb_build_object('label','Event date','value',to_char(ev.event_date,'DD Mon YYYY')))
      when 'songs' then jsonb_build_array(jsonb_build_object('label','Artist','value',sg.artist))
      when 'dance' then jsonb_build_array(jsonb_build_object('label','Dance style','value',pf.dance_style))
      else '[]'::jsonb end info
  from item i
  left join public.events ev on i.section='events' and i.id=ev.id
  left join public.crews cr on i.section='crews' and i.id=cr.id
  left join public.performers a on i.section='performers' and i.id=a.id
  left join public.songs sg on i.section='songs' and i.id=sg.id
  left join public.performances pf on i.section in ('music','dance') and i.id=pf.id
)
select jsonb_build_object('profile', (select jsonb_build_object(
  'id',d.id,'name',d.name,'description',d.description,'info',d.info,
  'departments',coalesce(to_jsonb(d.departments),'[]'::jsonb),'photo_path',d.photo_path,
  'music',(select count(*) from filtered where department='music'),'dance',(select count(*) from filtered where department='dance'),
  'events',(select count(distinct event_id) from filtered),'performers',(select count(*) from credited),
  'first',(select min(date) from filtered),'latest',(select max(date) from filtered),
  'crews',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name) order by c.name,c.id) from crew_ids ci join public.crews c using(id) where c.published and c.deleted_at is null),'[]'::jsonb),
  'songs',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from (select distinct s.id,s.name from filtered f join public.performance_songs ps on f.id=ps.performance_id join public.songs s on ps.song_id=s.id where s.published and s.deleted_at is null) x),'[]'::jsonb),
  'roles',coalesce((select jsonb_agg(distinct r.name order by r.name) from filtered f join public.performance_participants pp on pp.performance_id=f.id join public.participant_roles pr on pr.participant_id=pp.id join public.roles r on r.id=pr.role_id where item_section='performers' and pp.performer_id=item_id and r.published and r.deleted_at is null),'[]'::jsonb),
  'appearances',coalesce((select jsonb_agg(to_jsonb(x) order by x.date desc,x.id) from (select distinct f.event_id id,f.event_name name,f.date from filtered f where item_section='crews') x),'[]'::jsonb),
  'artists',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from credited x where item_section='events'),'[]'::jsonb),
  'members',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'joined_on',m.joined_on,'left_on',m.left_on) order by m.joined_on desc,a.name) from public.crew_memberships m join public.performers a on m.performer_id=a.id where item_section='crews' and m.crew_id=item_id and a.published and a.deleted_at is null),'[]'::jsonb)
) from detail d),'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.date desc,h.id) from histories h),'[]'::jsonb))
$$;

revoke all on function public.archive_profile(text,uuid,integer) from public;
grant execute on function public.archive_profile(text,uuid,integer) to anon,authenticated;
