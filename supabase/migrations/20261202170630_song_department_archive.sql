-- Song usage inherits all underlying RLS/publication checks. Shared songs appear once per department.
create view public.archive_song_departments with (security_invoker=true) as
select distinct s.id,'songs'::text section,s.name::text name,s.artist::text detail,null::date date,p.department
from public.songs s
join public.performance_songs ps on ps.song_id=s.id
join public.performances p on p.id=ps.performance_id
join public.events e on e.id=p.event_id
where s.published and s.deleted_at is null and p.published and p.deleted_at is null
and e.published and e.deleted_at is null;
grant select on public.archive_song_departments to anon,authenticated;
