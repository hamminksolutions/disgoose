# Repository inventory

## Snapshot

- Branch: `master`; commit: `0852d14` (`Fix Owned/Listen method badge order and alignment in rating rows`). Working tree was clean at discovery.
- `disgoose/AGENTS.md` warns that this installed Next.js version has breaking changes and directs agents to its installed docs before code edits.
- No implementation files were changed for this audit. Reports live under `docs/audits/`.

## Stack and scripts

- Next.js 16.2.12 App Router; React 19.2; TypeScript 5 strict mode; Tailwind CSS 4.
- Supabase Auth, Postgres and Storage via `@supabase/ssr` and `@supabase/supabase-js`.
- Vitest 4 unit/integration suites; Playwright 1.62 browser suite; ESLint 9; Sentry 10.
- Scripts: `dev`, `build`, `start`, `lint`, `test`, `test:e2e`, `covers:maintenance` (preview by default; `--apply` is destructive).
- Node engine: `>=22.0.0`; CI uses Node from `package.json`.

## Main areas

- `app/`: pages, UI components, route handlers, server actions.
- `lib/auth`, `lib/ratings`, `lib/friendships`, `lib/users`, `lib/musicbrainz`, `lib/rateLimiting`, `lib/supabase`: domain and integration modules.
- `supabase/migrations`: schema evolution; `supabase/config.toml`: local Auth/storage setup.
- `docs/`: design brief, technical plan, PoC requirements, agent instructions, ADRs.
- `.github/workflows/ci.yml`: lint/typecheck/unit job and separate e2e job.

## Implemented functionality evidenced in source/specs

Registration/login/reset, profile lookup, rating create/update/delete, score and listen method, review visibility gated by owner/friendship, 40-most-recent grid, paginated ratings, friendship requests, physical-owned flag, profile/avatar settings, album search and cache, cover mirroring for rated/wanted albums, cover maintenance, per-user rating rate limits, and Sentry configuration.

Application behavior in production is **not fully verified**. The README documents local, staging and production Supabase projects and a Vercel production integration. Read-only Vercel metadata showed a recent ready production deployment at the audited commit. After Supabase production `albumcollectie` was reactivated, live grant/RLS/Storage metadata was inspected; see [06_DATABASE_AND_SECURITY_AUDIT.md](06_DATABASE_AND_SECURITY_AUDIT.md).

## Database and integrations

Migrations define `users`, `albums`, `ratings`, `friendships`, `rate_limits`, username case-insensitivity, owned flag, and cover/avatar storage buckets. Albums use MusicBrainz release-group IDs. Search uses MusicBrainz release-group, artist, and browse endpoints; covers use Cover Art Archive and optional Supabase Storage mirror. Auth uses Supabase email/password.

No separate search index, external payment integration, Spotify/Last.fm integration, or user listening-session entity was found in the repository inventory.

## Verification commands

See [AUDIT_INDEX.md](AUDIT_INDEX.md) for exact results. Production build and typecheck passed. Source lint passed. Default lint picked up generated `supabase/.temp` code. Unit test failures were dominated by unavailable local Supabase and duplicate worktree files. No dependencies were installed/upgraded and no migration/deployment was run.
