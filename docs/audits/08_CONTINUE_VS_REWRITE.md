# Continue vs rewrite

## Decision

Recommend **Option B: incremental refactoring**, with **Option C: partial replacement** only if a measured subsystem cannot meet requirements after bounded fixes. Confidence: **high** that a full rewrite is not justified; **medium** on exact implementation effort because product decisions and production access are unresolved.

## Evidence

- The app already implements auth, rating, profile/grid, all-ratings, friendship visibility, album search/cache, cover mirroring, account deletion, rate limits, tests, and CI.
- Build and TypeScript checks pass. Source lint passes when generated trees are excluded.
- Search already has an intentional MB release-group integration and artist-first ranking ADR.
- The current issues are localized and reversible: lint/test scope, search blocking on artwork, validation gaps, and unresolved product semantics.
- The highest security concern is a verification gap around service-role trust boundary and deployed DB configuration, not evidence that the whole app is unusable.

## Weighted matrix

Weights favor preservation, security, and delivery of working product. Score 1 (poor) to 5 (strong). A score is a comparative judgment; uncertainty is named rather than disguised as precision.

| Criterion | Weight | A Continue as-is | B Incremental refactor | C Partial replacement | D Rewrite |
|---|---:|---:|---:|---:|---:|
| Existing functionality retained | 20% | 5 | 5 | 4 | 1 |
| Architecture/maintainability | 15% | 2 | 4 | 4 | 3 |
| Security/data confidence | 15% | 2 | 4 | 4 | 3 |
| Search behavior/performance | 15% | 2 | 4 | 5 | 3 |
| Testability/reliability | 10% | 2 | 4 | 4 | 3 |
| Scalability and infrastructure fit | 5% | 3 | 4 | 4 | 4 |
| Time/cost to useful MVP | 10% | 5 | 4 | 2 | 1 |
| Regression/migration risk | 10% | 4 | 4 | 2 | 1 |
| **Weighted score / 5** | **100%** | **3.25** | **4.20** | **3.75** | **2.35** |

Scores for options C and D are especially uncertain because no measured cost estimate or production data model review exists. A rewrite gets low preservation and high migration/regression costs because the existing app has meaningful working behavior.

## Counterarguments

- The current use of service-role access without RLS is a meaningful architectural risk. It can be addressed with route audits, deployed privilege verification, and defense-in-depth without replacing the UI or domain.
- Test and lint commands currently fail. These are configuration/environment defects with small bounded fixes, not proof the testable domain should be discarded.
- Search ranking may remain imperfect. First define a dataset and measure. A dedicated search subsystem is premature until PostgreSQL/local ranking or MusicBrainz integration fails measured needs.
- A rewrite could simplify architecture if the future product expands dramatically, but the diary/release requirements are not yet approved and can be added incrementally.

## Effort

First confidence milestone (resolve requirements, establish local verification, inspect staging grants, instrument search): approximately **1–2 focused weeks**. MVP alignment and security/performance follow-up: approximately **3–6 focused developer-weeks**, with low confidence and no claim that this guarantees production launch. A complete rewrite would also need to reproduce all existing working flows and data migration, likely adding substantial effort and risk; no precise estimate is supportable yet.
