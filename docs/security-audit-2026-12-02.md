# KORUS security audit — 2 December 2026

## Outcome and scope

Security hardening covers the Next.js source, Cloudflare deployment, Supabase database permissions, member privacy, authentication configuration, uploads, dependency advisories and browser behaviour. A confirmed authorization flaw was fixed in production. This is a bounded application audit, not a guarantee against all attacks or proof of absence of compromise.

Target: https://korus-performance-archive.korus-performance-archive.workers.dev

Final Cloudflare version: `b92d98fa-5519-4a5b-9c55-104f93593548`. Production build and deployment completed successfully.

Final-version verification: after the earlier approval-service usage limit, the user requested a repeat check. All 35 live HTTP checks and all eight browser regression/security tests passed against the final deployed site. The browser suite completed in 58.1 seconds. This closes the post-deployment runtime-check gap; successful real-account login, MFA, recovery and authenticated writes remain outside these automated checks, as detailed below.

## Confirmed findings and remediation

| Finding | Risk | Remediation |
| --- | --- | --- |
| A confirmed account without an approved society role could retrieve member roll numbers through directory RPCs | High: member privacy | Database now requires an approved viewer role, or an administrator role with MFA, plus a valid session. Before/after synthetic-session checks confirmed the unapproved-account result changed from allowed to denied. |
| Privileged member implementations were exposed in the public schema | Defense in depth | Moved implementations to the private schema with explicit grants and invoker API wrappers. Supabase advisor no longer reports these functions. |
| Permissive default grants for future objects | Latent access risk | New tables/functions require explicit API grants; browser roles cannot create public-schema objects. |
| Missing-Origin mutation requests lacked an explicit application rejection | CSRF defense in depth | Exact same-origin validation and cross-site rejection before mutation handling. Missing, null and foreign origins are rejected. |
| Multipart upload size relied on a declared length before parsing | Resource exhaustion | Actual streamed bytes are bounded before multipart parsing; oversized payloads are cancelled. Existing admin/MFA checks and image validation remain. |
| Session cookies lacked explicit Secure options | Transport hardening | Secure cookies on HTTPS, SameSite=Lax and root path. SSR/browser session sharing is preserved; these cookies are intentionally accessible to the Supabase browser client. |
| Build dependency advisories | Supply chain / tooling | Compatible updates and patched terser 5.51.4 and ws 8.23.1 overrides. Full npm audit reports zero known vulnerabilities as checked on this date. |

Additional hardening: bounded request URLs, source/dotfile path rejection, production upgrade-insecure-requests CSP, server-only imports for privileged helpers, strict member-import commit flag, cleared MFA QR/secret state after successful verification.

Dependency references: [Terser advisory](https://github.com/advisories/GHSA-6jpm-p5cq-9q44), [ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr). No exploit of those tooling advisories was demonstrated against the deployed app.

## Hosted authentication

- Public registration and anonymous sign-in are disabled, verified through the live Auth settings endpoint. An earlier audit found registration enabled; the final check confirms disabled.
- Secure email changes enabled; secure password changes enabled during this audit.
- Minimum password length set to 12; email OTP/recovery expiry reduced to 900 seconds; OTP length retained at 8.
- Sign-in/sign-up rate limit submitted as 15 requests per five minutes per IP. The final dashboard reload was unavailable, so persistence of this particular setting still needs verification.
- Database administration requires server-validated identity, approved database role, active session and MFA assurance level aal2. User-editable metadata is not an authorization source.
- Leaked-password screening remains disabled because the dashboard requires a paid plan. See [Supabase password protection](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## Verification evidence

- TypeScript check and three request-security unit tests passed.
- 35 live HTTP checks passed: security headers, distinct CSP nonces, anonymous admin denial, private table denial, roll-number redaction in all departments and the legacy endpoint, write RPC denial, disabled registration, private storage, safe recovery redirect, bounded search, invalid section rejection, source-file paths and foreign-origin uploads.
- Four public browser regression tests passed: homepage/search/navigation, mobile navigation, archive sections, and requests with cookies (Cloudflare crash regression).
- Four browser security tests passed: parser-injected inline JavaScript blocked by CSP, hostile/missing Origin mutations rejected, malformed auth cookies redirect to login without Worker 1101, and script markup in search remaining inert.
- Read-only production SQL checks confirmed all public base tables have RLS and authenticated browser users cannot assign roles, directly read the roster table, or modify audit history.
- Supabase advisor: two informational deny-by-default RLS notices for members/user_roles; one remaining leaked-password-protection warning. Do not add permissive policies merely to remove those informational notices.
- Targeted source scan found no matching Supabase secret/access tokens or private-key blocks. This pattern scan is not a comprehensive forensic secret scan.
- Full npm audit: zero known vulnerabilities after patching. This is a point-in-time advisory result.

The initial CSP test used DevTools execution to append a script, which is not a faithful parser-injection test. It was replaced with response-body injection while preserving the site's actual response headers; that test passed. No production policy was weakened to make the test pass.

## Remaining actions and limits

1. **Rotate the administrator password and re-enroll the authenticator privately.** Both a password and an authenticator setup secret appeared earlier in this conversation. Treat them as exposed. Replace both, then revoke other sessions. Do not paste replacement credentials into chat. Coordinate MFA replacement to avoid locking out the sole administrator.
2. A full synthetic role/session matrix was prepared in `supabase/tests/090_security_hardening.sql`, but its production transaction was declined by the SQL execution tool. It has not passed here. The local disposable Supabase test suite requires Docker/psql, unavailable in this environment. CI is configured to run it against a disposable database, but no CI run is claimed.
3. Real-account successful login, MFA, email delivery, password reset, session revocation and multi-device administrator writes were not exercised using the user's credentials in this audit. Complete these privately after credential rotation. Anonymous and malformed-session paths were tested.
4. No destructive exploitation, bulk data extraction, email spam, brute-force or volumetric denial-of-service testing was performed. Public archive/database traffic has no newly verified application-level distributed rate limiter. Auth rate limits do not cover all public RPC traffic.
5. The final dashboard session was no longer available to inspect session timeout controls, redirect allowlist, CAPTCHA and MFA settings again. Those items remain unverified in this pass.
6. OpenNext reports experimental Node middleware support and Windows compatibility warnings. The deployed runtime checks passed, but future upgrades need the same Cloudflare regression tests. Preserve the existing cookie compatibility patch.
7. The workspace has no tracked baseline commit. Version-control review, backup/restore drills, account recovery procedures, incident alerting and infrastructure/provider security are not certified by this application audit.

## Repeatable checks

```powershell
npm.cmd run typecheck
npm.cmd run test:security
npm.cmd audit --audit-level=moderate
node scripts/audit-security.mjs
$env:TEST_APP_URL='https://korus-performance-archive.korus-performance-archive.workers.dev'
npx.cmd playwright test tests/browser/security.spec.ts tests/browser/cookies.spec.ts tests/browser/archive.spec.ts
```

Run `npm run test:db` only against the disposable local Supabase stack. The runner rejects remote database hosts. CI now includes request-security tests and full dependency auditing at moderate severity.
