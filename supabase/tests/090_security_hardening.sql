-- Disposable synthetic identity; every change is rolled back, including assertion failures.
begin;
create temporary table audit_checks(name text, passed boolean);
insert into auth.users(id,email_confirmed_at,raw_user_meta_data)
values('fe6bf6af-b7e7-42fb-b17f-a3ab341ed301',now(),'{"role":"admin"}');
insert into auth.sessions(id,user_id) values('fe6bf6af-b7e7-42fb-b17f-a3ab341ed302','fe6bf6af-b7e7-42fb-b17f-a3ab341ed301');
select set_config('request.jwt.claims','{"sub":"fe6bf6af-b7e7-42fb-b17f-a3ab341ed301","session_id":"fe6bf6af-b7e7-42fb-b17f-a3ab341ed302","aal":"aal1","role":"authenticated","user_metadata":{"role":"admin"}}',true);
insert into audit_checks select 'Unapproved account and spoofed metadata denied',not public.is_admin() and not (public.browse_members('music')->>'can_view_rolls')::boolean;
insert into public.user_roles values('fe6bf6af-b7e7-42fb-b17f-a3ab341ed301','viewer');
insert into audit_checks select 'Approved viewer can read rolls but cannot administer',(public.browse_members('music')->>'can_view_rolls')::boolean and not public.is_admin();
update public.user_roles set role='admin' where user_id='fe6bf6af-b7e7-42fb-b17f-a3ab341ed301';
insert into audit_checks select 'Admin without MFA denied',not public.is_admin() and not (public.browse_members('music')->>'can_view_rolls')::boolean;
select set_config('request.jwt.claims','{"sub":"fe6bf6af-b7e7-42fb-b17f-a3ab341ed301","session_id":"fe6bf6af-b7e7-42fb-b17f-a3ab341ed302","aal":"aal2","role":"authenticated"}',true);
insert into audit_checks select 'Admin with MFA allowed',public.is_admin() and (public.browse_members('music')->>'can_view_rolls')::boolean;
update auth.users set banned_until=now()+interval '1 day' where id='fe6bf6af-b7e7-42fb-b17f-a3ab341ed301';
insert into audit_checks select 'Banned admin denied',not public.is_admin() and not (public.browse_members('music')->>'can_view_rolls')::boolean;
update auth.users set banned_until=null,email_confirmed_at=null where id='fe6bf6af-b7e7-42fb-b17f-a3ab341ed301';
insert into audit_checks select 'Unconfirmed admin denied',not public.is_admin();
update auth.users set email_confirmed_at=now() where id='fe6bf6af-b7e7-42fb-b17f-a3ab341ed301';
update auth.sessions set not_after=now()-interval '1 second' where id='fe6bf6af-b7e7-42fb-b17f-a3ab341ed302';
insert into audit_checks select 'Expired admin session denied',not public.is_admin();
delete from auth.sessions where id='fe6bf6af-b7e7-42fb-b17f-a3ab341ed302';
insert into audit_checks select 'Revoked admin session denied',not public.is_admin() and not (public.browse_members('music')->>'can_view_rolls')::boolean;
insert into audit_checks select 'Browser cannot assign roles',not has_table_privilege('authenticated','public.user_roles','INSERT,UPDATE,DELETE');
insert into audit_checks select 'Browser cannot read member table directly',not has_table_privilege('authenticated','public.members','SELECT');
insert into audit_checks select 'Browser cannot alter audit history',not has_table_privilege('authenticated','public.audit_logs','INSERT,UPDATE,DELETE');
select name,passed from audit_checks order by name;
do $$ begin
 if exists(select 1 from audit_checks where passed is distinct from true) then
  raise exception 'Security authorization regression';
 end if;
end $$;
rollback;
