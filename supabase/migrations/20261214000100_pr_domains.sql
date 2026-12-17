create table public.pr_domains (
  id integer primary key check(id between 10 and 13),
  department text not null check(department = 'PR'),
  name text not null check(length(trim(name)) between 1 and 100),
  description text not null default '' check(length(description)<=1200),
  leads text not null default '' check(length(leads)<=300),
  logo text not null default '' check(length(logo)<=200000 and
    (logo='' or logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$')),
  revision integer not null default 1
);
alter table public.pr_domains enable row level security;
revoke all on public.pr_domains from public,anon,authenticated;
grant select on public.pr_domains to anon,authenticated;
grant update(name,department,description,leads,logo,revision) on public.pr_domains to authenticated;
create policy pr_domains_read on public.pr_domains for select to anon,authenticated using(true);
create policy pr_domains_edit on public.pr_domains for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
insert into public.pr_domains(id,department,name) values
(10,'PR','Research and Development (RnD)'),(11,'PR','Operations'),
(12,'PR','Broadcasting'),(13,'PR','Graphic Designing');
