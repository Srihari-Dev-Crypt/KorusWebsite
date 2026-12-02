# KORUS · The Performance Archive

A Next.js application for a college music and dance society. Public pages cover performances, performer profiles, events, crews, songs and analytics. The administrator workspace handles credits, publication, imports, recovery and audit history. The repository starts with predefined music roles and an empty society archive.

## Run locally

Use Node.js 24 LTS, npm and Git. Run `npm ci`, copy `.env.example` to `.env.local`, fill in the two public Supabase settings, then run `npm run dev`. Open [localhost:3000](http://localhost:3000). An installation without database settings renders the interface with an offline indicator and disables sign-in.

For a disposable database on your computer, install Docker and the Supabase CLI. In this directory run `supabase start`. The CLI applies the tracked migrations. Use its API URL and publishable key in `.env.local` and restart Next.js. Local Studio and email inbox URLs appear in `supabase status`. Keep administrative and service keys out of Next.js environment variables.

## Set up the cloud database

1. In the Supabase Dashboard, create a project owned by the society. Choose a nearby region, generate a database password and save it in the society's password manager. Save the project reference from Project Settings.
2. Sign in with `supabase login`, run `supabase link --project-ref YOUR_PROJECT_REF` in this repository, review `supabase db push --dry-run`, then run `supabase db push`. Confirm with `supabase migration list`. Use a fresh project for the initial migration.
3. Enable the Data API for the public schema. The migrations install RLS, explicit grants, record-management functions, private photo storage and the aggregate views. Verify the `supabase_realtime` publication includes `public.archive_revision`. Each transaction signals a revision and each client refreshes its current page. Audit rows and private payloads stay out of the subscription.
4. In Authentication enable email/password, email confirmation and authenticator app (TOTP) enrollment and verification. Disable new user signups, anonymous sign-ins and unused providers. Set a password minimum of 12 characters, configure production SMTP, review sign-in/recovery rate limits and set the session policies supported by your plan.
5. Set the Auth Site URL to the canonical HTTPS deployment origin. Allow that origin's `/auth/confirm` callback. For local development also allow `http://localhost:3000/auth/confirm`. Configure the recovery email template link as `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`. Use `type=invite` in invitation emails. These links work across browser sessions.
6. Under Connect, copy the project URL and **publishable** key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. These values are used by the browser and server. RLS and verified authentication authorize access.

## Provision the first administrator

Invite a known society officer through Authentication → Users. Have them accept the email, set their password, and confirm ownership. Copy their UUID from their verified Auth user record. A trusted database operator can now run the following in the project SQL Editor, substituting that UUID:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users
where id = '<verified-user-uuid>'::uuid and email_confirmed_at is not null
on conflict (user_id) do update set role = excluded.role;
```

Verify that one row was affected. The officer signs in at `/login`, enrolls their authenticator using the displayed setup key and enters a current six-digit code. Privileged actions check the verified account, live session, trusted role and MFA assurance level. To withdraw access, remove the role through the SQL Editor and revoke the user's sessions. For private viewing, invite and verify society members and enable private mode in administrator settings. Membership access in private mode is based on an authenticated, confirmed society account. Keep public signup disabled.

## Deploy to Vercel

1. Create a private GitHub repository owned by the society. Commit this directory, add that repository as the Git remote and push the main branch. The supplied ignore rules exclude local keys, generated build output and test results.
2. In Vercel choose **Add New → Project**, import the repository, select the **Next.js** preset, and use the repository root. Use Node.js 24, install with `npm ci` and build with `npm run build`.
3. Set both public environment variables for Production before building. Set Preview to a separate Supabase staging project if preview deployments are enabled. Run migrations for each target project.
4. Deploy. Under Project Settings → Domains add the society domain. Apply the DNS records Vercel displays, wait for verification and HTTPS, then update Supabase's Auth URL settings and email templates to that origin.
5. Open a signed-out window and check published collections, search and anonymous admin-route redirection. Sign in as an administrator, verify MFA, publish an event and test recovery before inviting the society.

## Verification

```sh
npm run typecheck
npm run build
npm audit --omit=dev
npx playwright install chromium
npm run test:browser
```

The browser suite covers the dashboard, search shortcut, theme persistence, responsive navigation, archive pages, login and the custom missing-page state. It launches the production server by default. Set `TEST_APP_URL` to exercise an existing local server. Set `CHROMIUM_EXECUTABLE` to use an installed Chromium binary.

Use a disposable Supabase stack for integration tests. Run the SQL suite described in [database operations](docs/database.md). To enable the two-browser Realtime test, supply the local publishable key and URL plus `TEST_LOCAL_SERVICE_KEY` in the **test process only**. The test refuses a non-loopback database, creates a uniquely identified event, disconnects one viewer, edits the event and checks both sessions converge. The fixture remains in that disposable database. The GitHub Actions workflow provisions this stack for each run.

For a device-level rehearsal, open the same events page on two devices, wait for **Live updates**, then add and publish an event through the admin workspace. Confirm both lists update, disconnect one device, edit the event, reconnect and confirm the revision and last sync time advance. Repeat with a soft deletion and restore. Verify a draft stays hidden from the signed-out session.

## Structure and design

| Location | Responsibility |
| --- | --- |
| `app/`, `components/` | Server-rendered routes, archive UI, accessible search, analytics and shared navigation |
| `app/admin/` | MFA-protected editing, bulk data workflows, audit, settings and recovery |
| `lib/`, `proxy.ts` | Typed queries, validated mutations, session refresh and request security |
| `supabase/migrations/` | Versioned normalized schema, authorization, audit triggers and aggregate queries |
| `supabase/tests/`, `tests/browser/` | Database assertions and browser scenarios |

DM Sans handles navigation and tabular content. Barlow Condensed gives the overview its concert-poster headline. Fonts and editorial photography are served locally. Cover images depict the collection categories and carry no performer or event attribution. The color theme is the only archive preference stored in localStorage.

See [database operations and disaster recovery](docs/database.md) for database-level verification and restoration. Provider references: [Supabase Auth with Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs), [Supabase backups](https://supabase.com/docs/guides/platform/backups), [Vercel custom domains](https://vercel.com/docs/domains/working-with-domains/add-domain).

## Visual assets

Editorial covers use [concert vocalist](https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f), [microphone](https://images.unsplash.com/photo-1516280440614-37939bbacd81) and [stage audience](https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3) photography from Unsplash, and [dance photography](https://www.pexels.com/photo/1701194/) from Pexels. Asset terms are available from [Unsplash](https://unsplash.com/license) and [Pexels](https://www.pexels.com/license/).
`nAdministrator workflows and import conventions are documented in [administration](docs/administration.md).
