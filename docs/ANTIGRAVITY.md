# KORUS maintainer quick start

Open the repository root and read AGENTS.md. Start by comparing the current
branch with origin/main. The original December handoff patch for PR portraits
and cross-crew booking is incorporated here. Skip that patch on this revision
and its descendants. Keep the owner's recovery package private.

## Reproduce the app

Use Node 24 and npm ci. Follow .github/workflows/verify.yml for an isolated
Supabase stack, test credentials and browser tests. Use .env.example for
the public variable names. Keep .env.local, local practice data, credentials,
database exports and audit notes out of Git. Avoid production writes during setup.

```sh
npm run test:security
node --experimental-strip-types --test tests/practice.test.ts
npm run typecheck
npm run build
```

## Preserve sign-in and data

- Archive administrators use /login and complete authenticator verification.
  Keep the server-side requireAdmin check, database authorization and recovery
  callback at /auth/confirm. See docs/administration.md.
- Crew leads use /practice/login. Keep the approved UUID and roll-based
  address check, first-login password change and server-side room checks.
  The single control exception can book across crews without administrative
  privileges. Administrators enter through /login?next=practice.
  See docs/practice-hub.md and app/api/practice/route.ts.
- Retain the existing Supabase project, Storage policies and Cloudflare
  gallery namespace. Compare hosted migration history with actual schema
  and data before proposing migrations. Never replay seeds during onboarding.
- Check all 13 descriptions and lead portraits on both the home CDs and
  /our-crews. Verify gallery, search, recruitment and protected routes.

## Releases and future domain

GitHub verification and Worker deployment are separate. Preserve wrangler.jsonc,
OpenNext settings, secrets, service bindings and rate limits. Record the active
Worker version before an approved release. Use npm run deploy:cloudflare only
from a clean checkout configured for production.

For a new institutional domain, confirm zone ownership and supported routing
with KIIT first. Keep the current hostname operational. Test HTTPS, Supabase
redirects and email templates, fresh sign-ins, MFA, recovery, booking and
logout on both hosts before announcing the switch. Consult the owner's
private domain and rollback runbook. A code rollback cannot undo data writes.
