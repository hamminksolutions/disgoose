# Gap analysis

Effort is a rough focused-development estimate, not a commitment. “Not verified” means repository evidence cannot establish deployed/runtime behavior.

| ID | Requirement | Source | Current implementation | Status | Gap / impact | Priority / effort |
|---|---|---|---|---|---|---|
| G-01 | Auth and account management | Existing spec | Supabase email auth, reset, delete flows and tests | Partially implemented | Local integration checks could not run; production behavior not verified | P1, 1–2d verification |
| G-02 | Album lookup by release group | Existing spec | MB search + cache + artist-first logic | Partially implemented | No measured relevance corpus; global request behavior unclear | P1, 3–5d |
| G-03 | Fast visible search results | New brief | Metadata returns first; cover lookup/mirroring scheduled with bounded Next.js `after()` work | Fixed in source | First-time covers appear after background cache completes and on a later search | Verification/measurement |
| G-04 | Top 40 highest-rated albums | New brief | Owner grid now defaults to the 40 highest scores selected before the limit; **New** shows 40 newest. Public grid still shows 40 newest. | Implemented for owner profile | Public sort behavior differs from owner view | P2, product decision |
| G-05 | Historical listening diary | New brief | Single current rating, no session table | Deferred by chosen MVP assumption | One mutable rating remains the MVP model | Deferred; multi-day domain change |
| G-06 | Current rating 0–10 with tenths | Both | Integer tenths, 10–100 check | Fully implemented | Preserve the shipped 1.0 minimum; 0 remains invalid | Resolved assumption |
| G-07 | Physical copies/editions | New brief | One `owned` bool on rating | Partially implemented | Cannot represent multiple formats/copies/releases | P2, 1–3w if MVP |
| G-08 | Personal lists | New brief later | Not found | Missing | Later feature | P3, defer |
| G-09 | Public/private profiles | New brief | Public grid and summaries, owner/friend-gated review text | Partial; current behavior retained | Per-field privacy controls deferred | Deferred |
| G-10 | Route payload validation | Quality/security | 16 KiB bounded JSON-object parsing and runtime field/range checks on rating/friend routes; 200-char search limit | Fixed in source | Staging/runtime deny cases still need verification | Verification |
| G-11 | DB privacy / RLS | Security | Production migration enabled RLS on five tables and restricted rate-limit RPC to service_role; direct anon/auth table grants absent | Fixed in production; staging verification open | Repeat grant/policy checks in staging and validate route deny cases | P0, verification |
| G-12 | Reproducible lint | Quality | ESLint ignores generated Supabase metadata and worktree copies | Fixed; lint passes | None in current check | Closed |
| G-13 | Reliable test suite | Quality | Vitest ignores worktree copies; local Supabase reset and available | Fixed for current unit suite | 113/113 unit tests pass; search E2E still needs provider network access | Closed for unit suite; E2E separate |
| G-14 | E2E behavior | Quality | All 7 specs report pass with one worker; 2 rating specs time out at 7-worker default and cleanup hangs after serialized run | Partially verified | Stabilize parallel provider-backed searches and Playwright webServer teardown | P1, 1d |
| G-15 | Accessibility | New brief | No documented audit evidence | Not verified | Need keyboard/focus/contrast/screen-reader checks | P2, 2–5d |
| G-16 | Performance budgets | New brief | No field or benchmark data | Not verified | Can't certify search or Core Web Vitals | P2, 3–5d baseline |
| G-17 | Backups/restore | Production readiness | No evidence in repository | Not verified | Data recovery readiness unknown | P1, 1–2d |
| G-18 | Cost/free-tier viability | Financial brief | Provider choices documented, no current plan audit | Not verified | No cost projection can be substantiated | P2, 1–3d research |
| G-19 | CI | Existing spec | GitHub Actions lint/typecheck/test + e2e | Partially implemented | Job likely affected by lint defaults; branch protection not checked | P1, <1d |
| G-20 | Data export/GDPR | New brief | Authenticated JSON export now includes account fields, ratings/reviews and friendship records | Implemented in source | Retention and deletion/export policy still needs an operational review | Verification |

## Preserve / refactor / postpone

- **Preserve:** domain modules, MB release-group identity, migrations, tests, ADRs, rating flows, friendship review gate, cover mirror and UI components.
- **Refactor:** lint/test boundaries, request validation, search latency/rate behavior, privilege verification, and test environment reliability.
- **Replace only if evidence demands:** none currently identified.
- **Postpone:** payments, advanced stats, social feed, recommendation engine, extra search infrastructure, and release-level collection until product decisions and usage justify them.
