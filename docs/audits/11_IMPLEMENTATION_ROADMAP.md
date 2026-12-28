# Implementation roadmap

Estimates are for one experienced developer and are rough. Each task remains subject to product decisions identified in [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md).

## Milestone 0 — Set the product contract and make checks reliable (1–2 days)

**Objective:** settle conflicting ranking/privacy/history requirements and make standard commands representative.

- **Done for owner profile:** highest-rated is the default Top 40, with New available. Remaining decisions: historical session model, public profile ordering/fields and whether zero is a valid rating.
- Exclude `.claude/worktrees` and `supabase/.temp` from lint and Vitest discovery.
- Document local Supabase startup, environment setup and test cleanup; confirm CI branch protection.

**Acceptance:** decisions recorded in ADR/spec; default lint passes; unit suite runs exactly once and has no unexplained failures with local Supabase running; CI produces same checks. **Risk:** current test suite uses live local services. **Rollback:** revert config/docs-only change.

## Milestone 1 — Privilege and input hardening (2–4 days)

**Objective:** make the service-role boundary reviewable and route contracts explicit.

- Inventory every privileged client use. Verify staging grants, exposed schemas, functions and storage policies.
- Add runtime validation and error handling to rating/friend/search inputs, with bounded query and request sizes.
- Add role tests for private reviews and cross-user mutations; consider RLS defense-in-depth after access model approval.

**Acceptance:** deny tests cover unauthenticated, unrelated user, friend, owner; malformed input returns stable 4xx; no secret in client output. **Risk:** authorization regression. **Rollback:** retain prior handlers behind narrow commits; deploy only after staging checks.

## Milestone 2 — Search baseline and response-time work (3–5 days)

**Objective:** measure then improve search metadata visibility, artwork and relevance.

- Add timings and request/error/cache counters; create 30–50 query benchmark with expected MBIDs.
- Separate metadata from artwork completion; cap concurrency, add shared throttle/cache/coalescing and stale-request cancellation.
- Validate exact/artist/album/misspelling/homonym/edition behavior.

**Acceptance:** report cold/warm first metadata, first image, all images, p50/p95, request counts and top-1/top-5 versus baseline. External provider policy respected. **Risk:** result ordering/cache inconsistency. **Rollback:** keep previous ranking behind a small adapter/flag until evaluated.

## Milestone 3 — Approved domain gaps (estimate after decisions)

**Objective:** add only the accepted diary, visibility and collection requirements.

- If diary approved, design additive session schema and history semantics.
- If release-level collection approved, add release and collection-item entities distinct from conceptual albums.
- Add profile privacy controls only after defining each field's visibility.

**Acceptance:** migrations tested in local and staging; old records remain readable; export/delete behavior documented; tests cover ownership and ranking. **Risk:** data migration and public data leakage. **Rollback:** additive schema first, backfill, then switch reads after verification.

## Milestone 4 — Production readiness (3–6 days)

**Objective:** close launch gaps: restore, accessibility, performance, observability and cost guardrails.

- Verify backup/restore; accessibility pass against WCAG 2.2 AA project target; test production build and Core Web Vitals methodology.
- Establish privacy-conscious dashboards for errors/latency/provider response and cost thresholds.
- Verify current Vercel/Supabase terms, quotas, backups, inactivity and overage controls.

**Acceptance:** documented restore rehearsal, no unresolved high severity findings, CI gates green, budget assumptions and spend alert owners recorded. **Risk:** plan limits or data retention differ from assumptions. **Rollback:** delay launch; no schema rollback without tested recovery plan.

## Later

Personal lists, supporter payments, recommendation systems, analytics and social feeds remain later work unless current users or the business case justify them.
