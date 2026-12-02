# Administrator access

Configure Supabase Auth before inviting members. Disable new user signups and anonymous sign-ins, require verified addresses, enable TOTP enrollment and verification, set a minimum password length of 12 and configure production SMTP. Use a 15-minute access-token lifetime and refresh-token rotation. Set Auth rate limits for password, verification and email endpoints. The local config includes these settings. Hosted Auth configuration is managed separately in the Supabase Dashboard.

In Authentication → URL Configuration, set Site URL to your canonical HTTPS origin and allow your exact recovery callback, including `/auth/confirm?next=reset`. Set each Auth email template's action link to the corresponding URL below. For local development use the local Site URL and Inbucket email inbox.

| Email template | Action link |
| --- | --- |
| Invite | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite` |
| Recovery | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` |
| Confirm signup | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup` |

## Provision the first administrator

1. Apply the migrations. In Supabase Authentication → Users, invite the administrator at their society email address. They must open the invite, set a password and confirm their email. For invited viewers, finish here.
2. Copy the invited user's UUID from the Supabase Auth dashboard. In the trusted SQL Editor, run the following, replacing the placeholder with that exact UUID.

```sql
insert into public.user_roles (user_id, role)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, 'admin')
on conflict (user_id) do update set role = excluded.role;
```

3. Visit `/login`, sign in, add the displayed setup key to an authenticator using time-based six-digit codes, then enter a current code. Subsequent sign-ins require the registered authenticator. Administrative data and commands require a confirmed, active, unrevoked database session with a trusted admin role and AAL2.
4. To revoke administration, remove the role through SQL Editor: `delete from public.user_roles where user_id='REPLACE_WITH_AUTH_USER_UUID'::uuid;`. For a compromised account, also terminate sessions and disable the account in the Auth dashboard. Keep administrative recovery and Supabase organization access with trusted society officers.
5. Use Administration → Access to require member sign-in for archive viewing. Only provision trusted members into this invite-only Auth project.

## Manage the archive

Create the event first. Add performers, roles, crews and songs, then add performances. Check **Published in the archive** for records that viewers should see. Performance entry supports existing performers and new identities, multiple songs and multiple roles. A crew's date-specific roster can be copied into dance credits and adjusted. Include both active and former periods in a crew's membership editor.

Editing checks the database timestamp captured when the form opened. If a second administrator updates the same record, copy your pending changes, reload the latest version and reconcile. Move records to Trash to remove them from the public archive. Restore them from the matching collection in Trash. Permanent removal requires a trusted database owner and a separately approved maintenance operation.

## Import and export

Download the CSV header from Administration → Import & export. Enter one row per participant, using the same performance key and identical shared metadata across rows for a single set. The department is `music` or `dance`; published is `true` or `false`. Use ISO dates (YYYY-MM-DD). Enter existing UUIDs or exact case-insensitive names for events, performers, crews, roles and songs. Distinguish duplicate names with a UUID. Separate songs and roles using a vertical bar. Leave unused optional fields blank. Create any missing reference records first.

Preview validates every row and highlights line numbers for corrections. Commit reruns validation, takes a transaction-level write lock and rolls back the entire batch if any row fails. The import workflow rejects a repeated event/department/title combination to prevent retries creating duplicate performances. Use distinct titles to distinguish intentional repeats. The limit is 250 participant rows per batch.

CSV export includes active performance credits. The Excel workbook contains active and deleted archive records and their relational associations. Text cell content is escaped for spreadsheet formula prefixes. These exports support archive operations. Use database and Storage backups for disaster recovery.

Administrator photographs are decoded and re-encoded as WebP. New immutable filenames preserve existing stored photos. Periodically review unreferenced object paths with a trusted storage operator after a database restore or interrupted upload. Preserve any objects required for retained backups.
