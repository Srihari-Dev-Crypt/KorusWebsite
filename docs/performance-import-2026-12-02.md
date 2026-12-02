# Performances.docx import

Published on 2 December 2026 after the user confirmed grouping, omitted dates and crew-scoped name matching.

- 8 events, all with unknown dates stored as NULL.
- 37 music performances, merged by event and song.
- 9 dance sets, with Do-U and Navarasa classified as Dance.
- 100 performer identities, 241 participant credits, 50 song records.
- Music and Dance cards link to their separate collections. Each collection groups Event → Crew → Members, followed by linked performances and songs.
- Crew labels belong to performance credits; current roster membership is not used to rewrite historical credits.
- No instruments, vocal roles or membership start dates were inferred.
- Removed the repeated Dixit block and duplicate Bipul credit.
- Retained unspecified tracks as notes, including Ruger, Hip-hop remix, the unidentified South Indian song and Durga Puja songs.

## Event normalization

Induction aliases map to KSAC Induction. MUN/inaugural aliases map to MUN Inauguration. Workshop aliases map to MUN Mega Workshop; flashmob aliases are collected under MUN Flashmob. Other events: India Treck 2026, Hindi Divas, Sharod Agomoni and Chhath Puja. Source document spellings and normalized import working files are retained locally in ignored `test-results/performance-import/`.

## Names retained without a surname

The following could not be reliably matched within their source crew. Following the user's instruction, they remain as first names rather than being attached to an uncertain roster identity:

- Navarasa: Samriddhi (duplicate similar roster names).
- Klavier: Supriyo, Adrish, Aritra, Prithika, Anushka.
- Karwaan: Shreya.
- Individual Music: Adrija.

Clear spelling variations were matched within the source crew, including Akshat Shrivastava, Aditya Cyprian Tigga, Rajanna Banerjee, Katyayani Pandit, Dristi Dutta and Swopnil Sunder. Names and song transliterations can be corrected later from the admin panel.

## Verification

The import committed atomically. Earlier unsuccessful attempts rolled back completely. An existing soft-deleted Test Event was left untouched.

Production database counts match the prepared import, all eight active event dates are NULL, and no dance-crew performance is classified as Music. Two production browser tests passed: department routing/crew credits and mobile/undated-page rendering. All 35 existing live security checks passed after publication. TypeScript and the Cloudflare production build passed before deployment.

Cloudflare version: `780f9bc6-4d55-47b8-8174-afd340c01177`.

The dataset-dependent browser test is opt-in with `TEST_IMPORTED_DATA=true`; ordinary CI does not require production performance data. The import SQL refuses to repeat against an archive containing performances, preventing accidental duplicate imports.
