# KORUS Practice Hub

Start the local server on port 3240 and open http://localhost:3240/practice/login. The development server uses an isolated local store. No role selector or seeded accounts are available.

## Issue local access

Verify the lead's institutional email, roll number and crew against the roster before issuance. Only approved numeric rolls with the matching rollnumber@kiit.ac.in address qualify. Run `node --experimental-strip-types scripts/practice-lead.mjs` for crew numbers. Then run `node --experimental-strip-types scripts/practice-lead.mjs EMAIL CREW_NUMBER ROLL`. Append `--reset` for a lost or expired password. Issue while no one is modifying the local schedule. Deliver the printed password privately and clear terminal history and scrollback. It expires after 24 hours. The restricted first-login session expires after ten minutes. Changing the password or signing in again invalidates the previous session.

Local data and salted scrypt hashes are in the ignored .tmp/practice-private/store.json. Protect that directory and keep the server on loopback. Removing it erases the local accounts and reservations. This is a development implementation. Do not deploy it as an authentication backend. The separate administrator route still requires Supabase MFA. Hosted access uses Supabase Auth and the approved state record. Test this separately before provisioning real accounts.

## Before enabling real bookings

1. Apply the practice migration to staging. The private calendar is a single versioned JSON document for the three rooms. Conditional revision updates retry conflicting submissions. Monitor document size and read latency as logs, notices and bookings accumulate. Archive old records or normalize the tables before scaling up.
2. Supply PRACTICE_STORE_KEY (a 32-byte random value encoded as hexadecimal whose SHA-256 digest must match the practice_store migration), PRACTICE_JOB_SECRET (long random value), RESEND_API_KEY and PRACTICE_FROM (verified sender) as server-only secrets. Never use public environment variables for these.
3. Keep self-registration disabled. Provision only verified roll numbers. A hosted account requires a confirmed Supabase user and a matching approved lead with its UUID, exact roll-based email, numeric crew index (zero based), passwordReady false and temporaryUntil in epoch milliseconds. Use a unique temporary password and expire it after 24 hours. Revoke existing sessions on reset.  Review the KIIT signup hook against existing admin invitation workflows before any activation.
4. Enable pg_net and Cron. Set Vault secrets practice_origin (HTTPS site origin without trailing slash) and practice_job_secret matching the server secret. Run scripts/practice-schedule.sql. Monitor failed requests, email delivery and retries. The minute job handles reminders, attendance expiry and queued email. Without it, schedule reads can advance attendance but email will not be delivered. Reminders have a five-minute delivery window for job delays.
5. Verify real email registration, admin MFA, lead suspension, cross-department isolation, simultaneous writes, scheduled notifications, cancellations and delivery with test accounts before production. Run node --experimental-strip-types --test tests/practice.test.ts and npm run build locally.

## Defaults

Seven calendar days ahead plus today. Manual approval, recurring reservations off and a 15-minute check-in grace period. Pending requests expire at the scheduled start. Administrators book directly. Dates and times use IST. For closures, move affected reservations first or explicitly preserve or cancel each overlap. Suspended leads can be reapproved after a fresh roster check.
