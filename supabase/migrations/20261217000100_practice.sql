create table public.practice_state (
 id integer primary key check(id=1), revision bigint not null default 0, payload jsonb
);
insert into public.practice_state(id) values(1);
alter table public.practice_state enable row level security;
revoke all on public.practice_state from public,anon,authenticated;
grant select,update on public.practice_state to service_role;
create function public.practice_roster(dept text,roll text) returns text
language sql stable security definer set search_path='' as $$
 select crew from public.members where department=dept and roll_number=roll
$$;
revoke all on function public.practice_roster(text,text) from public,anon,authenticated;
grant execute on function public.practice_roster(text,text) to service_role;
create function public.practice_session() returns boolean language sql stable security definer set search_path='' as $$
 select archive_private.valid_session()
$$;
revoke all on function public.practice_session() from public,anon;
grant execute on function public.practice_session() to authenticated;

-- Register as Before User Created before enabling email signup.
create function public.practice_signup(event jsonb) returns jsonb
language sql immutable set search_path='' as $$
 select case when event->'user'->>'email' ~* '^[^@[:space:]]+@kiit[.]ac[.]in$'
 then '{}'::jsonb else '{"error":{"http_code":403,"message":"KIIT email required"}}'::jsonb end
$$;
revoke all on function public.practice_signup(jsonb) from public,anon,authenticated;
grant execute on function public.practice_signup(jsonb) to supabase_auth_admin;

-- Only the Worker holds the random capability. Never put its value in client code.
create function public.practice_store(capability text, expected bigint default null, replacement jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(capability,'UTF8')),'hex')
    is distinct from '13561a9577e702b7b2fc88af0dea57f979e2d4912bf3c9bb92f0c739d7d34408'
 then raise insufficient_privilege; end if;
 if expected is null then
   select to_jsonb(s) into result from public.practice_state s where id=1;
 else
   update public.practice_state set payload=replacement,revision=revision+1
     where id=1 and revision=expected returning to_jsonb(revision) into result;
 end if;
 return result;
end $$;
revoke all on function public.practice_store(text,bigint,jsonb) from public;
grant execute on function public.practice_store(text,bigint,jsonb) to anon;

