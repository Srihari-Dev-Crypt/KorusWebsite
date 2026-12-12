create table public.crew_profiles (
  id integer primary key check(id between 1 and 9),
  department text not null check(department in ('Music','Dance')),
  name text not null check(length(trim(name)) between 1 and 100),
  description text not null default '' check(length(description)<=1200),
  leads text not null default '' check(length(leads)<=300),
  logo text not null default '' check(length(logo)<=200000 and
    (logo='' or logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$')),
  revision integer not null default 1
);
alter table public.crew_profiles enable row level security;
revoke all on public.crew_profiles from public,anon,authenticated;
grant select on public.crew_profiles to anon,authenticated;
grant update(name,department,description,leads,logo,revision) on public.crew_profiles to authenticated;
create policy crew_profiles_read on public.crew_profiles for select to anon,authenticated using(true);
create policy crew_profiles_edit on public.crew_profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.crew_profiles(id,department,name) values
(1,'Music','Individual Music'),(2,'Music','Karwaan'),(3,'Music','Klavier'),(4,'Music','Infinity Melody'),
(5,'Dance','Demons of Underground (DoU)'),(6,'Dance','The Ensemble Crew (TEC)'),
(7,'Dance','Navarasa'),(8,'Dance','K-Kube'),(9,'Dance','Individual Dance');
