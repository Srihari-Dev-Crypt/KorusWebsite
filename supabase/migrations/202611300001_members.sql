create table public.members (
 id uuid primary key default gen_random_uuid(),
 department text not null check(department in ('music','dance','pr')),
 name text not null check(length(btrim(name)) between 1 and 160),
 roll_number text not null check(length(btrim(roll_number)) between 1 and 80),
 crew text not null default '' check(length(crew)<=180),
 role text not null default '' check(length(role)<=180),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default clock_timestamp(),
 unique(department,roll_number)
);
alter table public.members enable row level security;
revoke all on public.members from public,anon,authenticated;
create function public.member_directory(selected_department text, search_term text default '', page_number integer default 1)
returns table(id uuid,department text,name text,crew text,role text,roll_number text,total bigint)
language sql stable security definer set search_path='' as $$
 select m.id,m.department,m.name,m.crew,m.role,
 case when archive_private.valid_session() then m.roll_number else null end,
 count(*) over()
 from public.members m
 where archive_private.can_read() and m.department=selected_department
 and (search_term='' or m.name ilike '%'||replace(replace(replace(search_term,'\','\\'),'%','\%'),'_','\_')||'%')
 order by m.name,m.id limit 50 offset (greatest(1,least(page_number,100000))-1)*50
$$;
create function public.import_members(records jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare r jsonb; n integer=0;
begin
 if not public.is_admin() then raise insufficient_privilege; end if;
 if jsonb_typeof(records)<>'array' or jsonb_array_length(records)>1000 then raise exception 'Invalid batch'; end if;
 perform pg_advisory_xact_lock(817461);
 for r in select value from jsonb_array_elements(records) loop
 insert into public.members(department,name,roll_number,crew,role)
 values(r->>'department',btrim(r->>'name'),upper(btrim(r->>'roll_number')),coalesce(r->>'crew',''),coalesce(r->>'role',''))
 on conflict(department,roll_number) do update set name=excluded.name,crew=excluded.crew,role=excluded.role,updated_at=clock_timestamp();
 n=n+1;
 end loop;
 return n;
end $$;
revoke all on function public.member_directory(text,text,integer),public.import_members(jsonb) from public,anon,authenticated;
grant execute on function public.member_directory(text,text,integer) to anon,authenticated;
grant execute on function public.import_members(jsonb) to authenticated;
create trigger trace_write after insert or update on public.members for each row execute function archive_private.audit_change();
create trigger signal_change after insert or update on public.members for each statement execute function archive_private.notify_revision();

