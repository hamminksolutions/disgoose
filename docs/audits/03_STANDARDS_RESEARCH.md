# Standards and research notes

**Checked:** 2026-12-28. Sources below are official standards, framework, database or API documentation. This list is scoped to the findings surfaced by repository inspection; it is not a complete formal compliance certification.

| Source | Type | Relevant guidance | Applicability |
|---|---|---|---|
| [Next.js production checklist](https://nextjs.org/docs/app/guides/production-checklist) | Official framework guidance | Validate auth/authorization inside each server action; use server-only data access; consider rate limits; verify env vars, CSP, image optimization, accessibility and production build. | Directly relevant to routes using the service-role key and to launch readiness. |
| [Next.js project structure](https://nextjs.org/docs/app/getting-started/project-structure) | Official framework convention | App Router permits flexible project layout; route/page file conventions matter. | Keep current `app` + `lib` while modules remain understandable; no prescribed rewrite structure. |
| [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Official platform security guidance | Grants and policies both matter; exposed tables should be secured. Service role bypasses RLS. | Production exposure/grants must be checked because the app uses admin access for user data. |
| [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys) | Official platform security guidance | Secret/service-role keys are privileged and must stay server-side; app server must check authorization. | Review all service-role callers, secret scope and route authorization. |
| [OWASP ASVS](https://asvs.owasp.org/) | Formal security verification standard | Version 5.0.0 provides requirements for app and API controls. | Use selected ASVS requirements as a release checklist; do not claim certification. |
| [MusicBrainz API rate limiting](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting) | Official API policy | Meaningful contactable User-Agent is required; source IP rate is currently around one request/sec and can return 503. | Implemented a service-role-only database scheduler that reserves slots 1.1 seconds apart across app instances. Production RPC permissions and spacing were verified. |
| [MusicBrainz API search](https://musicbrainz.org/doc/MusicBrainz_API/Search) | Official API docs | Search syntax and supported entity fields must be followed. | Verify query syntax and ranking tests against current docs; code does use release-group endpoint. |
| [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Accessibility standard | Perceivable, operable, understandable, robust requirements. | Add keyboard, focus, contrast and screen-reader checks to UI acceptance criteria. |
| [Core Web Vitals](https://web.dev/articles/vitals) | Web performance guidance | Field metrics and percentiles matter; lab checks complement real-user data. | Current app has no measured field baseline; proposed targets must remain targets until measured. |
| [PostgreSQL current docs](https://www.postgresql.org/docs/current/) | Database documentation | Constraints, indexes, query planning, transaction behavior are primary tools. | Existing constraints are useful; inspect deployed schema and EXPLAIN with safe representative data before tuning. |

## Project standards recommended

- Keep the existing modular monolith and feature-oriented domain folders.
- Validate all untrusted route input at runtime; TypeScript casts are not validation.
- Make service-role use server-only and require explicit authorization at each route/action.
- Add SQL checks and tests for data invariants; verify grants, exposed schema, RLS and storage policies in deployed environments.
- Make lint/typecheck/test/build pass from a documented clean local setup and in CI.
- Benchmark external search separately from local page/rating operations; record cache state, request count, and p50/p95.
- Meet WCAG 2.2 AA as a project target, verified per interaction and page rather than inferred from lint.
- Keep migrations forward-only and test against local/staging before production; define backup and restore checks before launch.

## Research limitation

Current provider pricing, quota, commercial-use, inactivity, backup and overage terms are account-plan dependent and volatile. The repository does not provide active-plan data. They are listed as unresolved in [10_COST_AND_SCALABILITY.md](10_COST_AND_SCALABILITY.md), rather than guessed.
