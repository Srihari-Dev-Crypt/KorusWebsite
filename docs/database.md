# Database operations and recovery

Apply the migrations in their filename order with `supabase db push` after linking a fresh project. Tables use UUID identities, normalized performance credits and soft deletion. Published records are filtered through RLS. Mutation RPCs require verified administrator sessions with MFA and check record versions. Audit triggers record committed changes. Failed transactions roll back their audit entries along with their writes.

## Verification

Install PostgreSQL client tools and start a disposable local Supabase stack with `supabase start`. Run `npm run test:db`. The runner defaults to port 54322 and refuses remote hosts. Both SQL files wrap their fixtures in rollback transactions. They exercise anonymous write denial, publication visibility, authorization, stale edits, counts, historical memberships, profile linkage and recovery. A failing assertion stops the run.

The SQL suites were executed during implementation on fresh embedded PostgreSQL with Supabase auth and storage interfaces supplied for the test. Actual Supabase authentication, object storage and Realtime integration require a running Supabase stack. See the README for the two-browser Realtime test and deployment rehearsal.

## Backups

Assign backup ownership to a society officer and record the project's recovery requirements. Paid Supabase plans provide daily database backups with plan-dependent retention. Free projects need regular external database exports. Point-in-time recovery is a separately configured capability. Confirm the selected project's retention and restore availability in the dashboard before relying on them. Database backups exclude the actual Storage file contents, so separately back up performer photographs and retain their object paths. See [Supabase backup documentation](https://supabase.com/docs/guides/platform/backups).

Keep encrypted off-site copies of database exports and photographs, with access restricted to recovery operators. Include schema, data, roles, migration history and the deployment configuration. Store secrets in a password manager. CSV and Excel exports contain application records and serve as supplementary exports.

## Restore procedure

1. Suspend administrative changes and record the incident time. Preserve the current database and Storage state before restoring.
2. Select a known-good backup or point in time using the project's supported dashboard recovery workflow. For logical dumps, restore into a separate staging project using PostgreSQL tooling and the provider's restore instructions.
3. Restore the corresponding photograph objects and paths. Review Auth users, role assignments and session revocation. Reconfigure external settings such as SMTP, redirect URLs, environment variables and publication configuration.
4. Confirm migration versions, RLS policies and grants. Exercise public reads, MFA-protected writes, draft privacy, distinct performance totals, historical credits, soft-deletion recovery and two-device synchronization in staging.
5. Point the deployment at the recovered database after validation. Reconcile changes since the backup, then reopen writes. Record the recovery time and any lost records.

Practice restoration periodically. Soft deletion handles accidental record removal through the application. Infrastructure backups handle wider database loss. Permanent deletion is reserved for a trusted database owner after an explicit maintenance review.
