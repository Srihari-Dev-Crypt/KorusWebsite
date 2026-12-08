create table public.recruitment_draft (
 id integer primary key check(id=1),
 headline text not null check(length(trim(headline)) between 1 and 90),
 body text not null check(length(trim(body)) between 1 and 280),
 revision integer not null default 1
);
create table public.recruitment_published (
 id integer primary key check(id=1),
 headline text not null check(length(trim(headline)) between 1 and 90),
 body text not null check(length(trim(body)) between 1 and 280),
 enabled boolean not null default false,
 announcement_version integer not null default 1,
 published_at timestamptz not null default now()
);
alter table public.recruitment_draft enable row level security;
alter table public.recruitment_published enable row level security;
revoke all on public.recruitment_draft,public.recruitment_published from public,anon,authenticated;
grant select on public.recruitment_draft to authenticated;
grant select on public.recruitment_published to anon,authenticated;
create policy recruitment_admin_read on public.recruitment_draft for select to authenticated using ((select public.is_admin()));
create policy recruitment_public_read on public.recruitment_published for select to anon,authenticated using (enabled or (select public.is_admin()));
insert into public.recruitment_draft values(1,'WE ARE RECRUITING SOON!','Your next stage. Your next crew. Stay tuned.',1);
insert into public.recruitment_published(id,headline,body,enabled) select id,headline,body,true from public.recruitment_draft;

create function archive_private.manage_recruitment(command text,expected_revision integer,new_headline text default null,new_body text default null,reannounce boolean default false)
returns integer language plpgsql security definer set search_path='' as $$
declare draft public.recruitment_draft;
begin
 perform archive_private.require_admin();
 select * into draft from public.recruitment_draft where id=1 for update;
 if expected_revision is distinct from draft.revision then raise exception 'Announcement changed. Reload before saving.' using errcode='40001'; end if;
 if command='save' then
  if new_headline is null or new_body is null or length(trim(new_headline)) not between 1 and 90 or length(trim(new_body)) not between 1 and 280 then raise exception 'Invalid announcement'; end if;
  update public.recruitment_draft set headline=trim(new_headline),body=trim(new_body) where id=1;
 elsif command='publish' then
  update public.recruitment_published set headline=draft.headline,body=draft.body,enabled=true,
   announcement_version=announcement_version+case when reannounce then 1 else 0 end,published_at=clock_timestamp() where id=1;
 elsif command='off' then
  update public.recruitment_published set enabled=false where id=1;
 else raise exception 'Invalid command'; end if;
 update public.recruitment_draft set revision=revision+1 where id=1 returning revision into expected_revision;
 return expected_revision;
end $$;
revoke all on function archive_private.manage_recruitment(text,integer,text,text,boolean) from public,anon,authenticated;
grant execute on function archive_private.manage_recruitment(text,integer,text,text,boolean) to authenticated;
create function public.manage_recruitment(command text,expected_revision integer,new_headline text default null,new_body text default null,reannounce boolean default false)
returns integer language sql security invoker set search_path='' as $$ select archive_private.manage_recruitment(command,expected_revision,new_headline,new_body,reannounce) $$;
revoke all on function public.manage_recruitment(text,integer,text,text,boolean) from public,anon,authenticated;
grant execute on function public.manage_recruitment(text,integer,text,text,boolean) to authenticated;
create trigger recruitment_draft_audit after update on public.recruitment_draft for each row execute function archive_private.audit_change();
create trigger recruitment_published_audit after update on public.recruitment_published for each row execute function archive_private.audit_change();
create trigger recruitment_revision after update on public.recruitment_published for each statement execute function archive_private.notify_revision();
