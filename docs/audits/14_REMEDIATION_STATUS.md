# Remediation status

**Updated:** 2026-12-28

## Applied and verified in production

- Migration `20261228120335_harden_database_and_avatar_storage` enabled RLS on the five app tables, restricted `increment_rate_limit` execution to `service_role`, added an avatar-only 5 MiB/JPEG bucket limit, added owner-scoped avatar deletion, and indexed `ratings.album_id`.
- Live checks confirmed RLS is enabled, `anon`/`authenticated` cannot directly select from app tables, only `service_role` can execute the rate-limit RPC, and the avatar bucket limits/policy/index exist.
- Migration `20261228125721_rate_limit_musicbrainz` added a server-only, RLS-protected global request-slot table and RPC. Production checks confirmed anon/authenticated cannot execute it, service_role can, and consecutive reservations are spaced 1.1 seconds apart.

## Implemented in the working tree

- Bounded JSON parsing and runtime validation for rating and friend-request API bodies; a 200-character search query limit.
- Search responds after MusicBrainz metadata plus a batched cache lookup; bounded background cover hydration runs through Next.js `after()`.
- Search UI aborts superseded requests and ignores stale responses.
- Avatar replacement removes the prior own object; client and Storage both enforce the avatar size/type limits.
- ESLint/Vitest exclude generated Supabase metadata and agent worktree copies.
- Authenticated JSON data export is available from Settings.
- MusicBrainz API calls reserve shared database-backed slots 1.1 seconds apart, satisfying the documented one-request-per-second source-IP policy with a small margin.
- Transient slot RPC failures are retried up to three times. MusicBrainz 429/503 responses honor `Retry-After`, apply exponential backoff before reserving a fresh shared slot, and provider requests have an 8-second timeout.
- The owner profile now defaults to the actual top 40 scores, selected before the database limit; New still shows the 40 most recently first-rated albums. Public profiles still show newest; see [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md).

## Verification

- `npm run lint`: passed.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed.
- `npm test`: 119 passed across 26 files after the partial artist search changes. The local Supabase database was reset successfully with both migrations.
- All seven Playwright specs reported passed with `--workers=1`, including MusicBrainz-backed search. With the default seven workers, two rating specs timed out. The serialized run did not terminate after the final passing spec because Playwright web-server cleanup hung; E2E concurrency and process teardown remain to fix.
- Vercel production deployment `dpl_F9j2J77yvEteEH1Punc6KtdU5NVH` is `READY` and has aliases `disgoose.vercel.app` and `disgoose-hamminksolutions-projects.vercel.app`. It was created from the current local source files. See [production search checks](05_SEARCH_AND_API_AUDIT.md) for the generic ListenBrainz ranking and latency measurements.
- Production search logs showed repeated MusicBrainz 503 responses after the first retry implementation. The retry delay was being applied after slot reservation, allowing another request to overtake. The latest code waits before reserving the next shared slot. A direct `/api/albums/search?q=Radiohead` request then returned 200 with 11 albums and no retry warning.
- `/rate` returns 200 when fetched without an app session but renders the login route. The authenticated browser UI itself was not inspected because the computer-use browser host was unavailable.

## Remaining work outside the available interfaces

- Supabase backup plan/retention and restore rehearsal; the MCP surface does not expose them.
- Supabase leaked-password protection; the available MCP tools do not expose the Auth security setting and the dashboard browser host was unavailable.
- Vercel billing charges returned `costs_not_found`; current usage, overage controls and exact quotas remain unverified.
- Staging database grant/policy checks and authenticated/anonymous route deny-case tests.
- Stable parallel E2E execution and Playwright web-server teardown, production search/performance measurements, accessibility review and artwork licensing review.

The verification entries above describe the original remediation pass, not the later source-upload deployments. For current operational priorities, see [15_RELEASE_READINESS_2026-12-28.md](15_RELEASE_READINESS_2026-12-28.md).

## Follow-up verification, 2026-12-29

- The repository is synced through commit `9129b20`; the production deployment for that SHA is `READY` and serves `disgoose.vercel.app`.
- The GitHub Actions run for `9129b20` completed with the E2E job passing. Lint and TypeScript passed, but Supabase CLI setup failed and skipped local Supabase startup and unit tests. The workflow was pinned to Supabase CLI `2.110.0` and pushed with `ce53cb9`. GitHub Actions run [52482814606](https://github.com/hamminksolutions/disgoose/actions/runs/52482814606) passed both jobs, including CLI setup, `supabase start`, unit tests and E2E.
- Staging project `albumcollectie-staging` is healthy. All 12 repository migrations were applied there and `supabase migration list` confirms every local migration is also present remotely. Read-only SQL verified RLS on the six app tables; `anon` and `authenticated` have no direct SELECT, and `service_role` does. The rate-limit RPC is executable only by `service_role`. There are no table policies, consistent with the server-only service-role access model. Application route deny cases remain unverified because staging has no test users.
- Production Supabase still reports leaked-password protection disabled. The available Supabase MCP tools do not expose the Auth security setting. Backup inspection previously found no physical backups and PITR disabled for production and staging; this follow-up did not create or restore a backup because no restore source or paid backup authorization is available.
- The full 43-case search benchmark ran twice against the production alias with a four-second gap between requests. First pass: 2 HTTP 502s, 36/43 expectations passed, client p50/p95 2046/4603 ms. Repeat pass: no HTTP errors, 38/43 passed, client p50/p95 405/1947 ms. Duplicate result IDs were zero. Several expected results remain outside the configured rank window or missing, including `frank o`, `dark side of the moon`, `tame`, and `impala`; `currents` failed on the repeat pass. See [the full raw report](search-benchmark-2026-12-29.json). The runner does not measure browser paint/image loads or expose cache-hit ratio.
- The Cover Art Archive describes images as being collected for archival purposes, says to use them at your own risk, and asks users to respect artist and label rights. That is not a blanket reuse license for Disgoose's mirrored copies. Artwork rights clearance remains unresolved; see [Cover Art Archive policy](https://musicbrainz.org/doc/Cover_Art_Archive/).
- The Vercel billing charges endpoint still returned `costs_not_found`; current usage, overages and exact account quotas remain unknown. No accessibility review was completed in this pass.

## Follow-up fixes, 2026-12-29

- Search now uses exact canonical album IDs from the local ListenBrainz snapshot for title and artist/title queries. Artist-name ranking treats a one-letter final token as an in-progress prefix, so `frank o` puts Frank Ocean first. Popular queries return a known partial result during MusicBrainz outages instead of an upstream 502; the artist lookup and no-result paths now return after bounded waits with retry status and continue cache warming in the background.
- The search field now has an accessible name and visible keyboard focus. Search progress and partial/unavailable states are exposed as live status messages. A retry control appears when artist discovery is temporarily incomplete.
- Lint, TypeScript, unit tests (122/122), and production build pass locally. Playwright passed 9/9, including account flows, friend/stranger review visibility and search fallback; its Windows web-server cleanup hung after the final test and was stopped.
- GitHub Actions run [52482814606](https://github.com/hamminksolutions/disgoose/actions/runs/52482814606) passed both `Lint, typecheck, and test` and `e2e` jobs for commit `ce53cb995aef78972689bb43160323aba0a7c61c`.
- The full 43-case local benchmark ran twice. Both passes had 0 HTTP errors and 42/43 expectations passed; the only miss was `neptunes` while MusicBrainz was returning 503 and that artist is absent from the bundled snapshot. Client p50/p95 were 1849/1881 ms on first pass and 1842/1873 ms on repeat; the repeat no-result case returned in 1.86 s with a clear partial/unavailable state. See [the local benchmark](search-benchmark-local-2026-12-29.json). The deployed `ce53cb9` production benchmark is recorded below; a final local Tame Impala ordering adjustment is pending deployment.
- Supabase leaked-password protection is still off. The user approved enabling it, but the available MCP has no Auth config write operation and the browser dashboard opened a separate GitHub sign-in that is not authenticated. No credentials were entered.
- Supabase Free does not automatically make daily database backups; daily backups require Pro or above. PITR is a paid hourly add-on outside the spend cap. No plan change or paid add-on was made. A production database/Storage backup and restore rehearsal still need an approved destination/plan. See [Supabase backup guidance](https://supabase.com/kb/faqs/platform/free-plan-backups) and [PITR billing](https://supabase.com/docs/guides/platform/manage-your-usage/point-in-time-recovery).
- The Cover Art Archive policy still provides no blanket reuse license for artwork mirrored by Disgoose. Artwork rights remain unresolved and no rights claim is inferred from CAA availability. Full keyboard/focus/contrast/screen-reader review, dashboard cost visibility and staging route checks with separate test accounts also remain open.
- After `ce53cb9` deployed, the full production benchmark had 0 HTTP errors; 42/43 expectations passed on the first pass and 41/43 on repeat. The remaining miss was Tame Impala's *The Slow Rush* at rank 11 for `tame`/`impala`. A final local ordering fix puts both Tame Impala albums at ranks 1 and 2; deployment and production verification of this last adjustment are pending. See [the post-fix production report](search-benchmark-2026-12-29-postfix.json).

## Follow-up verification, 2026-12-28 23:35 CET

- The application code changes above are in local commits `4cf4747` and `3b71f3e`; the operational audit and benchmark are committed separately. GitHub authentication blocks the push; `origin/master` remains at `0852d14`. Consequently, the current production deployment and GitHub CI do not verify these commits.
- After serializing Playwright's shared local services and starting Next directly, the complete E2E run passed 9/9 and exited cleanly outside the Windows process sandbox. The run exposed a real comma-decimal score regression; add/edit input and its accessible label were fixed and retested. Lint, TypeScript, 122 unit tests and the production build also passed.
- The Supabase CLI can inspect staging, unlike the production-bound MCP connection. Staging is healthy but has no application schema, users or Storage data. A read-only migration dry-run lists all 12 repository migrations; none was applied to staging in this follow-up.
- `supabase backups list` returned no physical backups and PITR disabled for both projects. No restore was attempted. Current account plan and any separate offsite backup remain unverified.
- A controlled 5-case/2-pass public-search smoke returned 10 HTTP 200 responses and 10 matching canonical-ID expectations. Full measurements await the pushed code; see the release-readiness checklist and the saved smoke report.
