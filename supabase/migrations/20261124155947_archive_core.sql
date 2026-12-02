create schema archive_private;
revoke all on schema archive_private from public;
grant usage on schema archive_private to anon,authenticated;
create extension if not exists pg_trgm with schema extensions;
create domain archive_private.short_name as text check (length(btrim(value)) between 1 and 240);
create table public.profiles(id uuid primary key references auth.users on delete cascade,created_at timestamptz not null default now());
create table public.user_roles(user_id uuid primary key references auth.users on delete cascade,role text not null check(role in ('viewer','admin')));
create table public.archive_settings(id integer primary key check(id=1),private_mode boolean not null default false);
insert into public.archive_settings(id) values(1);
create table public.archive_revision(id integer primary key check(id=1),revision bigint not null default 0,updated_at timestamptz not null default now());
insert into public.archive_revision(id) values(1);
create table public.audit_logs(id uuid primary key default gen_random_uuid(),actor_id uuid,action text not null,entity text not null,record_id text not null,before_values jsonb,after_values jsonb,created_at timestamptz not null default clock_timestamp(),status text not null default 'committed');
create index on public.audit_logs(created_at desc);
create table public.events(
  id uuid primary key default gen_random_uuid(),
  name archive_private.short_name not null,
  event_date date not null, venue text check(length(venue)<=300), category text not null default 'Society' check(length(category) between 1 and 120),description text check(length(description)<=8000),
  published boolean not null default true, deleted_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default clock_timestamp()
);
create index on public.events using gin (name extensions.gin_trgm_ops) where deleted_at is null;
create table public.performers(
  id uuid primary key default gen_random_uuid(),
  name archive_private.short_name not null,
  departments text[] not null check(cardinality(departments) between 1 and 2 and departments <@ array['music','dance'] and array_position(departments,null) is null), photo_path text check(length(photo_path)<=256 and photo_path ~ '^[a-zA-Z0-9_/-]+\.(jpg|jpeg|webp|png)$'),
  published boolean not null default true, deleted_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default clock_timestamp()
);
create index on public.performers using gin (name extensions.gin_trgm_ops) where deleted_at is null;
create table public.crews(
  id uuid primary key default gen_random_uuid(),
  name archive_private.short_name not null,
  description text check(length(description)<=8000),
  published boolean not null default true, deleted_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default clock_timestamp()
);
create index on public.crews using gin (name extensions.gin_trgm_ops) where deleted_at is null;
create table public.songs(
  id uuid primary key default gen_random_uuid(),
  name archive_private.short_name not null,
  artist text check(length(artist)<=250),
  published boolean not null default true, deleted_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default clock_timestamp()
);
create index on public.songs using gin (name extensions.gin_trgm_ops) where deleted_at is null;
create table public.roles(
  id uuid primary key default gen_random_uuid(),
  name archive_private.short_name not null,
  
  published boolean not null default true, deleted_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default clock_timestamp()
);
create index on public.roles using gin (name extensions.gin_trgm_ops) where deleted_at is null;
create table public.performances(
  id uuid primary key default gen_random_uuid(),
  title archive_private.short_name not null,
  department text not null check(department in ('music','dance')),event_id uuid not null references public.events,crew_id uuid references public.crews,dance_style text check(length(dance_style)<=200),notes text check(length(notes)<=8000),check(department='dance' or (crew_id is null and dance_style is null)),
  published boolean not null default true, deleted_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default clock_timestamp()
);
create index on public.performances using gin (title extensions.gin_trgm_ops) where deleted_at is null;
create index on public.events(event_date desc,id) where deleted_at is null;
create unique index event_identity on public.events(lower(name),event_date) where deleted_at is null;
create unique index crew_identity on public.crews(lower(name)) where deleted_at is null;
create unique index song_identity on public.songs(lower(name),lower(coalesce(artist,''))) where deleted_at is null;
create unique index role_identity on public.roles(lower(name)) where deleted_at is null;
create index on public.performances(event_id);
create index on public.performances(crew_id) where crew_id is not null;
create index on public.performances(department,created_at desc) where deleted_at is null;
create table public.performance_participants(
 id uuid primary key default gen_random_uuid(),performance_id uuid not null references public.performances,performer_id uuid not null references public.performers,instrument text check(length(instrument)<=160),unique(performance_id,performer_id));
create index on public.performance_participants(performer_id,performance_id);
create table public.participant_roles(participant_id uuid not null references public.performance_participants on delete cascade,role_id uuid not null references public.roles,primary key(participant_id,role_id));
create index on public.participant_roles(role_id);
create table public.performance_songs(performance_id uuid not null references public.performances,song_id uuid not null references public.songs,primary key(performance_id,song_id));
create index on public.performance_songs(song_id,performance_id);
create table public.crew_memberships(id uuid primary key default gen_random_uuid(),crew_id uuid not null references public.crews,performer_id uuid not null references public.performers,joined_on date not null,left_on date check(left_on>=joined_on),unique(crew_id,performer_id,joined_on));
create index on public.crew_memberships(performer_id);
create unique index one_open_membership on public.crew_memberships(crew_id,performer_id) where left_on is null;
insert into public.roles(name) values ('Lead Vocalist'),('Backing Vocalist'),('Singer'),('Guitarist'),('Bassist'),('Drummer'),('Keyboardist'),('Percussionist'),('Instrumentalist'),('Rapper'),('Beatboxer'),('Music Producer'),('Other');
create function archive_private.valid_session() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.sessions s join auth.users u on u.id=s.user_id
   where s.id=nullif(auth.jwt()->>'session_id','')::uuid and u.id=auth.uid() and u.email_confirmed_at is not null
     and (u.banned_until is null or u.banned_until<=now()) and (s.not_after is null or s.not_after>now()))
$$;
create function archive_private.admin_role() returns boolean language sql stable security definer set search_path='' as $$
 select archive_private.valid_session() and exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin')
$$;
create function public.has_admin_role() returns boolean language sql stable set search_path='' as $$ select archive_private.admin_role() $$;
create function public.is_admin() returns boolean language sql stable set search_path='' as $$
 select coalesce(auth.jwt()->>'aal'='aal2',false) and archive_private.admin_role()
$$;
create function archive_private.can_read() returns boolean language sql stable security definer set search_path='' as $$
 select not private_mode or archive_private.valid_session() from public.archive_settings where id=1
$$;
create function archive_private.new_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id) values(new.id); return new; end $$;
create trigger provision_profile after insert on auth.users for each row execute function archive_private.new_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

-- Publish only the invalidation signal. Unpublishing and deletion also invalidate open viewers.
create function archive_private.notify_revision() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if current_setting('korus.revised',true) is distinct from 'yes' then
   update public.archive_revision set revision=revision+1,updated_at=clock_timestamp() where id=1;
   perform set_config('korus.revised','yes',true);
 end if;
 return null;
end $$;
create function archive_private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare before_row jsonb; after_row jsonb; rec jsonb;
begin
 if tg_op <> 'INSERT' then before_row=to_jsonb(old); end if;
 if tg_op <> 'DELETE' then after_row=to_jsonb(new); end if;
 rec=coalesce(after_row,before_row);
 insert into public.audit_logs(actor_id,action,entity,record_id,before_values,after_values)
 values(auth.uid(),tg_op,tg_table_name,coalesce(rec->>'id',rec->>'user_id',rec->>'participant_id',rec->>'performance_id'),before_row,after_row);
 return null;
end $$;
create function archive_private.touch_row() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=greatest(clock_timestamp(),old.updated_at+interval '1 microsecond'); return new; end $$;

alter table public.events enable row level security;
revoke all on public.events from public,anon,authenticated;
alter table public.performers enable row level security;
revoke all on public.performers from public,anon,authenticated;
alter table public.crews enable row level security;
revoke all on public.crews from public,anon,authenticated;
alter table public.songs enable row level security;
revoke all on public.songs from public,anon,authenticated;
alter table public.roles enable row level security;
revoke all on public.roles from public,anon,authenticated;
alter table public.performances enable row level security;
revoke all on public.performances from public,anon,authenticated;
alter table public.performance_participants enable row level security;
revoke all on public.performance_participants from public,anon,authenticated;
alter table public.participant_roles enable row level security;
revoke all on public.participant_roles from public,anon,authenticated;
alter table public.performance_songs enable row level security;
revoke all on public.performance_songs from public,anon,authenticated;
alter table public.crew_memberships enable row level security;
revoke all on public.crew_memberships from public,anon,authenticated;
alter table public.archive_settings enable row level security;
revoke all on public.archive_settings from public,anon,authenticated;
alter table public.user_roles enable row level security;
revoke all on public.user_roles from public,anon,authenticated;
alter table public.profiles enable row level security;
revoke all on public.profiles from public,anon,authenticated;
alter table public.archive_revision enable row level security;
revoke all on public.archive_revision from public,anon,authenticated;
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public,anon,authenticated;
grant select on public.events to anon,authenticated;
grant select on public.performers to anon,authenticated;
grant select on public.crews to anon,authenticated;
grant select on public.songs to anon,authenticated;
grant select on public.roles to anon,authenticated;
grant select on public.performances to anon,authenticated;
grant select on public.performance_participants to anon,authenticated;
grant select on public.participant_roles to anon,authenticated;
grant select on public.performance_songs to anon,authenticated;
grant select on public.crew_memberships to anon,authenticated;
grant select on public.archive_settings to anon,authenticated;
grant select on public.archive_revision to anon,authenticated;
grant select on public.profiles to authenticated;
grant select on public.audit_logs to authenticated;
create trigger trace_write after insert or update or delete on public.events for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.performers for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.crews for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.songs for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.roles for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.performances for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.performance_participants for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.participant_roles for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.performance_songs for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.crew_memberships for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.archive_settings for each row execute function archive_private.audit_change();
create trigger trace_write after insert or update or delete on public.user_roles for each row execute function archive_private.audit_change();
create trigger signal_change after insert or update or delete on public.events for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.performers for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.crews for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.songs for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.roles for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.performances for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.performance_participants for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.participant_roles for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.performance_songs for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.crew_memberships for each statement execute function archive_private.notify_revision();
create trigger signal_change after insert or update or delete on public.archive_settings for each statement execute function archive_private.notify_revision();
create trigger touch_updated before update on public.events for each row execute function archive_private.touch_row();
create trigger touch_updated before update on public.performers for each row execute function archive_private.touch_row();
create trigger touch_updated before update on public.crews for each row execute function archive_private.touch_row();
create trigger touch_updated before update on public.songs for each row execute function archive_private.touch_row();
create trigger touch_updated before update on public.roles for each row execute function archive_private.touch_row();
create trigger touch_updated before update on public.performances for each row execute function archive_private.touch_row();
create policy settings_read on public.archive_settings for select to anon,authenticated using(true);
create policy revision_read on public.archive_revision for select to anon,authenticated using(true);
create policy profile_read on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy audit_read on public.audit_logs for select to authenticated using((select public.is_admin()));
create policy published_read on public.events for select to anon,authenticated using (
 (select public.is_admin()) or ((select archive_private.can_read()) and published and deleted_at is null)
);
create policy published_read on public.performers for select to anon,authenticated using (
 (select public.is_admin()) or ((select archive_private.can_read()) and published and deleted_at is null)
);
create policy published_read on public.crews for select to anon,authenticated using (
 (select public.is_admin()) or ((select archive_private.can_read()) and published and deleted_at is null)
);
create policy published_read on public.songs for select to anon,authenticated using (
 (select public.is_admin()) or ((select archive_private.can_read()) and published and deleted_at is null)
);
create policy published_read on public.roles for select to anon,authenticated using (
 (select public.is_admin()) or ((select archive_private.can_read()) and published and deleted_at is null)
);
create policy published_read on public.performances for select to anon,authenticated using (
 (select public.is_admin()) or ((select archive_private.can_read()) and published and deleted_at is null and exists(select 1 from public.events e where e.id=event_id))
);
create policy association_read on public.performance_participants for select to anon,authenticated using (exists(select 1 from public.performances p where p.id=performance_id) and exists(select 1 from public.performers f where f.id=performer_id));
create policy association_read on public.participant_roles for select to anon,authenticated using (exists(select 1 from public.performance_participants p where p.id=participant_id) and exists(select 1 from public.roles r where r.id=role_id));
create policy association_read on public.performance_songs for select to anon,authenticated using (exists(select 1 from public.performances p where p.id=performance_id) and exists(select 1 from public.songs s where s.id=song_id));
create policy association_read on public.crew_memberships for select to anon,authenticated using (exists(select 1 from public.crews c where c.id=crew_id) and exists(select 1 from public.performers f where f.id=performer_id));
revoke all on all functions in schema archive_private from public,anon,authenticated;
grant execute on function archive_private.can_read(),archive_private.admin_role() to anon,authenticated;
revoke all on function public.is_admin(),public.has_admin_role() from public,anon,authenticated;
grant execute on function public.is_admin() to anon,authenticated;
grant execute on function public.has_admin_role() to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('performer-photos','performer-photos',false,3145728,array['image/jpeg','image/png','image/webp']);
create policy portrait_read on storage.objects for select to anon,authenticated using (
 bucket_id='performer-photos' and ((select public.is_admin()) or exists(select 1 from public.performers p where p.photo_path=storage.objects.name and p.published and p.deleted_at is null))
);
create policy portrait_create on storage.objects for insert to authenticated with check (
 bucket_id='performer-photos' and (select public.is_admin()) and name ~ '^[a-zA-Z0-9_/-]+\.(jpg|jpeg|webp|png)$'
);
alter publication supabase_realtime add table public.archive_revision;
