# Disgoose repository audit

**Audit date:** 2026-12-28
**Repository:** `disgoose`, branch `master`, commit `0852d14`
**Working tree:** remediation changes are present locally and uncommitted. The current source was deployed to Vercel production from a source-file upload; no Git push was made.

The check counts and deployment IDs below are the original audit snapshot. Later search/profile changes and current operational priorities are in [15_RELEASE_READINESS_2026-12-28.md](15_RELEASE_READINESS_2026-12-28.md).

This is a repository and configuration audit. Read-only Vercel deployment metadata and live Supabase production schema/security metadata were inspected. Vercel billing and Supabase backup/restore details remain unavailable. Findings label those limits explicitly.

## Reports

| File | Contents | Status |
|---|---|---|
| [00_EXECUTIVE_SUMMARY.md](00_EXECUTIVE_SUMMARY.md) | State, leading findings, recommendation | Complete; provider snapshot added |
| [01_REPOSITORY_INVENTORY.md](01_REPOSITORY_INVENTORY.md) | Stack, repository, Git, checks | Complete |
| [02_SPECIFICATION_RECONCILIATION.md](02_SPECIFICATION_RECONCILIATION.md) | Product conflicts and existing decisions | Complete |
| [03_STANDARDS_RESEARCH.md](03_STANDARDS_RESEARCH.md) | Official standards and applicability | MusicBrainz shared request spacing implemented; cost/provider quota research remains open |
| [04_CODE_AUDIT.md](04_CODE_AUDIT.md) | Evidence-backed findings | Complete for inspected paths; not a penetration test |
| [05_SEARCH_AND_API_AUDIT.md](05_SEARCH_AND_API_AUDIT.md) | Search flow, bottlenecks, measurement gaps | Shared provider throttling implemented; runtime metrics not measured |
| [06_DATABASE_AND_SECURITY_AUDIT.md](06_DATABASE_AND_SECURITY_AUDIT.md) | Schema, access model, security review | Production RPC/RLS/Storage fixes applied and verified; staging and backups remain open |
| [07_GAP_ANALYSIS.md](07_GAP_ANALYSIS.md) | Requirement status and priority | Complete at audit level |
| [08_CONTINUE_VS_REWRITE.md](08_CONTINUE_VS_REWRITE.md) | Weighted option comparison | Complete with uncertain scores marked |
| [09_TARGET_ARCHITECTURE.md](09_TARGET_ARCHITECTURE.md) | Recommended direction | Complete |
| [10_COST_AND_SCALABILITY.md](10_COST_AND_SCALABILITY.md) | Cost model and missing inputs | Partial; provider metadata checked, billing/limits/backups unresolved |
| [11_IMPLEMENTATION_ROADMAP.md](11_IMPLEMENTATION_ROADMAP.md) | Ordered work and acceptance criteria | Complete |
| [12_QUALITY_GATES.md](12_QUALITY_GATES.md) | Proposed release checks | Complete |
| [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md) | Product and operational decisions | Complete |
| [14_REMEDIATION_STATUS.md](14_REMEDIATION_STATUS.md) | Applied fixes, verification and remaining blockers | Original remediation snapshot; later changes linked |
| [15_RELEASE_READINESS_2026-12-28.md](15_RELEASE_READINESS_2026-12-28.md) | Current operational work for the existing app | Active checklist; no new product features |
| [16_COMPETITIVE_PRODUCT_GAP_ANALYSIS.md](16_COMPETITIVE_PRODUCT_GAP_ANALYSIS.md) | Competitor feature patterns and prioritized product opportunities | Complete; first-party sources |
| [MODEL_SELECTION.md](MODEL_SELECTION.md) | Coding model recommendation | Complete; current official sources checked |

## Check results

- `npx tsc --noEmit`: passed.
- `npm run build`: passed.
- `npm run lint`: passed after excluding generated Supabase metadata and `.claude/worktrees`.
- `npm test`: 119 passed (26 files) after the partial artist search changes.
- All seven Playwright tests reported passed with `--workers=1`. The default seven-worker run timed out two rating specs; the serialized run did not exit cleanly after its final passing test because web-server teardown hung, so suite cleanup remains to fix.
- No live album search benchmark or browser field-data performance test was run.

## Severity summary

The immediate high-risk area is the trust boundary: server routes use a service-role Supabase client, so authorization in application code remains the primary guard. A production migration enabled RLS on the five app tables and revoked anonymous/authenticated execution of the rate-limit RPC; live grants confirm only service_role has table/RPC access. Route deny cases still need staging verification. The public rating detail endpoint returns public fields and gates review text in application code.

Search now returns metadata before cover work, bounds background cover tasks, aborts stale browser requests, and reserves globally spaced MusicBrainz request slots in the database. Production search latency/relevance and external-search E2E still need measurement in an environment with MusicBrainz access.