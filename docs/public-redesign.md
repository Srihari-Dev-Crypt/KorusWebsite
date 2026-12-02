# Public redesign — Backstage editorial

The public site uses a simple header, photo-led homepage, visual performance/event listings, and compact member lists. The legacy shell remains in use for `/admin`; public CSS is scoped under `.public-site`.

## Photography

Originals remain in `D:\Korus Website Photos`. Web exports are in `public/images/korus` and contain no source EXIF metadata. The Music/Dance/stage/classical exports use the camera's embedded JPEG previews from the ARW originals (1080 or 1616 pixels across after correcting orientation). The other exports use the supplied full-size JPEGs, resized to 1800–2000 pixels. No generative edits were applied.

- `guitar.webp`: DSC04832, corrected orientation; Music section and homepage.
- `dance.webp`: DSC05065; Dance section and homepage.
- `stage.webp`: DSC05038; Events section cover.
- `crew.webp`: DSC08420; crew archive cover.
- `community.webp`: DSC08677; homepage collective feature.
- `collective.webp`: DSC08782; Members and performer archive covers.
- `classical.webp`: DSC05844, prepared for a future relevant feature; not assigned to a named crew or event without metadata.

Category covers illustrate the society. Individual records use their own data; no unrelated photograph is presented as documentary evidence for a record. Original photo exports can replace the embedded-preview assets later without changing URLs.

## Verification

Run `npm run typecheck` and the production Cloudflare build. `scripts/verify-public-redesign.cjs` checks public routes, responsive widths, image decoding, mobile navigation, search, member privacy, filtered return links where a matching record exists, and anonymous admin redirection. `scripts/verify-members.cjs` and `scripts/verify-pr-members.cjs` cover populated member filters, search/reset and independent browser contexts.

The browser suite's archive and cookie tests cover keyboard search, recovery UI, route rendering, 404s, and requests containing cookies. Live MFA completion and privileged admin writes require an authenticated session and must not be reported as verified solely from these anonymous tests.
