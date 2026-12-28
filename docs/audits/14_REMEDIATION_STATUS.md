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

## Follow-up verification, 2026-12-28 23:35 CET

- The application code changes above are in local commits `4cf4747` and `3b71f3e`; the operational audit and benchmark are committed separately. GitHub authentication blocks the push; `origin/master` remains at `0852d14`. Consequently, the current production deployment and GitHub CI do not verify these commits.
- After serializing Playwright's shared local services and starting Next directly, the complete E2E run passed 9/9 and exited cleanly outside the Windows process sandbox. The run exposed a real comma-decimal score regression; add/edit input and its accessible label were fixed and retested. Lint, TypeScript, 122 unit tests and the production build also passed.
- The Supabase CLI can inspect staging, unlike the production-bound MCP connection. Staging is healthy but has no application schema, users or Storage data. A read-only migration dry-run lists all 12 repository migrations; none was applied to staging in this follow-up.
- `supabase backups list` returned no physical backups and PITR disabled for both projects. No restore was attempted. Current account plan and any separate offsite backup remain unverified.
- A controlled 5-case/2-pass public-search smoke returned 10 HTTP 200 responses and 10 matching canonical-ID expectations. Full measurements await the pushed code; see the release-readiness checklist and the saved smoke report.
