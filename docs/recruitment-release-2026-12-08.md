# Recruitment announcement — 2026-12-08

Implemented backstage-pass teaser, public header/mobile reopening, per-browser versioned dismissal, private draft/preview, quiet publication, explicit reannouncement and disable controls.

Public data is limited to the enabled published headline, body and announcement version. Draft reads require a verified admin; writes use an admin-checked RPC with optimistic revision checks. The public endpoint is not cached. Visible clients refresh on archive updates, focus and a 30-second fallback.

Validation: production build and TypeScript passed; three local browser tests passed; three request-security tests passed. Database privilege checks reject anonymous draft reads, anonymous RPC execution and direct authenticated writes. A transaction verified unauthorized RPC rejection.

Limitation: authenticated admin save/publish end-to-end verification could not run because there was no active admin session. The attempted transactional admin test aborted before making changes. No admin credentials or MFA bypass were introduced.

Dismissal is per browser. Clearing site storage or using another device may show the announcement again. Only published public content is stored by the browser.
