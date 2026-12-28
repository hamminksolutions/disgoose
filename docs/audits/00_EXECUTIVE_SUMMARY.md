# Executive summary

This is the original audit snapshot. For the later implemented search/profile changes and current operational priorities, see [15_RELEASE_READINESS_2026-12-28.md](15_RELEASE_READINESS_2026-12-28.md).

## Current state

Disgoose is an existing Next.js 16.2.12, React 19, TypeScript, Tailwind 4, Supabase/Postgres application. It has account flows, album ratings and reviews, a 40-item profile grid, an all-ratings list, friend requests, profile/avatar settings, MusicBrainz search, Cover Art Archive image mirroring, rate limits, Sentry wiring, unit tests, Playwright tests, and CI configuration. It is not a blank starter.

The repository code baseline is commit `0852d14`; audit documents are untracked. After fixes, lint, TypeScript and production build pass. Unit tests show 82 failures/29 passes because local Supabase is unreachable; Vitest no longer scans `.claude/worktrees` copies.

## Recommendation

**Continue with incremental refactoring. Do not rewrite.** The current stack matches the product and is already integrated with Supabase/Vercel. Search has a deliberate release-group and artist-first strategy, and the domain has tests and ADRs. A rewrite would discard working auth, ratings, friendship access rules, migrations, and UI without evidence it would be cheaper or safer.

Keep the Next.js + TypeScript + Supabase/Postgres + Vercel modular monolith. First fix verification boundaries and establish working local checks. Then harden the service-role trust boundary, validate request payloads, and measure/improve search behavior.

## Main findings

1. **High / fixed in production:** a `SECURITY DEFINER` rate-limit RPC had been executable by `anon` and `authenticated`, allowing unauthenticated counter writes. The production hardening migration revoked those rights and enabled RLS on the five app tables; live checks confirmed the new state. Route deny-case tests in staging remain open.
2. **Product gap:** the owner profile now defaults to the 40 highest-rated albums, resolving that part of the brief. Historical listening/rating behavior (history versus one mutable rating per album) remains a product decision; the public profile still shows 40 newest.
3. **Medium:** `/api/albums/search` blocks its response on cover retrieval/mirroring. New results can trigger up to 25 concurrent cover lookups and per-result database operations after the MusicBrainz calls. The client starts a search only on submit, with no debounce/cancellation. Actual latency remains unmeasured.
4. **Medium:** route JSON bodies use TypeScript casts rather than runtime validation; malformed JSON and wrong types are not consistently handled at the route boundary.
5. **Medium / partially fixed:** lint and Vitest discovery now exclude generated/worktree trees. Local Supabase was unreachable, so 82 tests failed and 29 passed; this does not establish that the business logic itself is defective.
6. **Positive:** build/typecheck/lint pass; the code uses release groups, filters ratable album/EP types, includes an informative MusicBrainz User-Agent, has explicit ADRs, and now includes an authenticated JSON data export.

## Roadmap and effort

An MVP that reconciles requirements, verifies production data access, fixes check reliability, and improves the current experience is an estimated **3–6 focused developer-weeks**, with low confidence because production schema, UX acceptance, and external search baseline are unavailable. This is not a rewrite estimate. First milestone: lock product decisions, make lint/test repeatable from a clean checkout, then verify every privileged data route and the deployed database's actual exposure/grants.

## Hosting and financial path

Read-only Vercel inspection found the `disgoose` project on a team whose API plan field is `hobby`; the latest production deployment is `READY` at the audited commit. Vercel billing charges returned `costs_not_found`, so usage, quotas and cost were not established. Supabase production `albumcollectie` was hardened and verified; backup and restore readiness remain unknown. A zero-recurring-cost guarantee or user-count capacity claim would be unsupported. See [10_COST_AND_SCALABILITY.md](10_COST_AND_SCALABILITY.md) for the dated snapshot.

## Model

Use **Codex with GPT-6.3 Astra at high reasoning effort** for this broad audit, security review and cross-module work. Use **GPT-6.2 Sol** for bounded routine tickets after scope and acceptance criteria are clear. Claude Opus 5.6 is a credible alternative if the owner prefers the documented Claude Code workflow. Details and sources: [MODEL_SELECTION.md](MODEL_SELECTION.md).

## Audit limits and next decisions

The Vercel project and deployment metadata were inspected. Production grants, RLS and Storage metadata are now verified; the public `SECURITY DEFINER` RPC needs attention, and backup retention/restore remains unverified. No real search queries were benchmarked, and no field performance data exists in the inspected repository. Resolve ranking and historical diary requirements, confirm whether public profiles are intended for v1, and close the RPC and recovery checks before calling the application production-ready. See [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md).
