# Target architecture

## Direction

Keep the current stack: Next.js App Router + TypeScript + Supabase Auth/Postgres/Storage + Vercel. Use one modular monolith and one primary database. The audit found no evidence that a framework migration, microservices, Kubernetes, dedicated search cluster, or second database would improve this product now.

## Boundaries

- `app/`: routing, server actions/route handlers, presentation. Validate inputs and call explicit use-case functions.
- `lib/auth`, `lib/ratings`, `lib/friendships`, `lib/musicbrainz`, etc.: domain/use-case modules, with provider clients isolated behind small adapters.
- `lib/supabase`: session-bound and privileged clients, server-only imports, and data access. Privileged calls should be easy to search and review.
- `supabase/migrations`: schema changes; add `supabase/tests` for grants/RLS/role behavior when the chosen access model is approved.
- `docs/adr`: decisions for ranking, privacy, history, release modeling, infrastructure and exceptions.

Do not add an abstraction layer or folder until it clarifies an actual boundary. Current `app` + `lib` is adequate for the present size.

## Data model evolution

Preserve `users`, `albums`, `ratings`, `friendships` and stable MB release-group IDs for current behavior. If approved, add `listening_sessions` linked to user and album with listened date, method, optional session score and notes; define how session scores relate to current rating before migration. For collection support, introduce `releases` distinct from `albums` and `collection_items` for copies/format/edition only after scope approval. Add profile visibility settings with explicit field/section rules. Keep current rating uniqueness only if one current evaluation per album remains desired.

## Search

Keep MusicBrainz + Cover Art Archive for now. Search release groups. Make metadata availability independent of artwork completion, cache by canonical IDs, coalesce identical work, bound cover concurrency, respect current external API policy, and collect latency/relevance metrics. PostgreSQL full-text/`pg_trgm` is relevant only if local cached-catalog search becomes a measured requirement; no separate search cluster is recommended yet.

## Security and operations

Use the session-bound Supabase client for user-scoped access where practical. For admin workflows, keep service-role use server-only and put the authorization predicate in a tested data-access/use-case boundary. Verify grants and exposed schemas in staging and production. Add structured, privacy-conscious timing/error telemetry; define backup and restore runbook. Avoid storing secrets in repo and keep staging separate from production.

## Deployment

Retain documented Vercel + EU Supabase deployment pending account/terms audit. CI should test clean installs and migrations in a disposable local Supabase environment. Stage migrations before production. Add preview environment isolation, backup/restore verification, production health/error monitoring, and spend alerts before public scale.
