# Quality gates

These are proposed objective checks before production launch or a change that touches the relevant boundary.

| Area | Gate |
|---|---|
| Code | `npm run lint` examines maintained source only and passes; no generated/worktree code is linted as application code. |
| Types | `npx tsc --noEmit` passes with strict TypeScript; no broad type-check suppression added to make CI green. |
| Unit/integration | `npm test` passes with local Supabase provisioned; Vitest discovery excludes Playwright and worktree copies; DB fixtures are isolated and repeatable. |
| E2E | `npm run test:e2e` passes against disposable local Supabase/dev server for signup/login, search/rate/grid, and review visibility. |
| Security | All service-role paths have explicit auth/authorization tests. Deployed grants, exposed schemas, RPC privileges and Storage policies are enumerated and checked. Secret absent from client output. |
| Input | Every route validates JSON/query inputs at runtime and returns stable 4xx for malformed/out-of-range/oversized requests. |
| Privacy | Signed-out, unrelated, friend and owner views match approved field-level rules. Cache behavior cannot disclose gated review content. |
| Database | Migrations run from clean state and staging backup; constraints and foreign keys tested; restore rehearsal completed before launch. |
| Search | Fixed benchmark records expected canonical IDs, top-1/top-5, duplicates, artwork coverage, cache hit ratio and cold/warm p50/p95. No invented measurements. |
| Performance | Production-like build; server and browser latency measured separately; field data tracked where available. Targets remain explicit, with environment and percentile defined. |
| Accessibility | Keyboard-only flow, visible focus, labels/errors, contrast, zoom/reflow and screen-reader smoke tests for core flows; WCAG 2.2 AA targeted. |
| Dependencies/supply chain | Review lockfile and dependency audit output; no upgrades without a reason and compatibility check. |
| Deployment | Staging migration and smoke check pass; production environment variables/region/backup/cost alerts verified; rollback/forward-fix plan written. |
| Docs | Product decisions, schema, privacy, runbook, and API behaviors agree with implemented behavior. |
