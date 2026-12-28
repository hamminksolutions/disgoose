# Database and security audit

## Data model

Current schema uses UUID internal IDs, unique MusicBrainz release-group ID, unique username (with generated lowercase/index migration), one rating per `(user_id, album_id)`, score integer 10–100, fixed listen-method check, review length check, `created_at`/`updated_at`, an index for user + creation order, friendship direction/status constraints, and an `owned` rule requiring vinyl/CD. These are sound constraints for the existing simpler product.

Gaps relative to the new brief: no listening session/date/history entity; physical ownership is a boolean and cannot represent multiple releases/copies; no lists; album artist credits are flattened to one text string; no explicit public/private section-level profile setting. Do not silently add those before resolving product conflicts.

## Access model and risk

Server routes use a session-bound client to authenticate, then a service-role client for reads/writes. Domain functions scope update/delete by owner. Rating detail fetches through admin and explicitly returns review text only for owner or accepted friend. The profile grid deliberately avoids review text. This is coherent when every privileged entry point preserves the same checks.

The original migrations granted app tables to `service_role` and left RLS off. The new hardening migration enables RLS as defense-in-depth; server routes still use service-role authorization. Supabase documents that service-role keys bypass RLS. Production configuration checks are not equivalent to a full penetration test.

Avatar policies allow public reads and owner-scoped write/update/delete based on the first storage path segment. Public avatar reads remain the selected MVP assumption. Cover bucket public access is expected for displayed artwork; licensing/use terms remain a product/legal review item.

## Findings

- **High / fixed in production 2026-12-28:** a public `SECURITY DEFINER` rate-limit RPC enabled unauthenticated writes through the Data API. Migration `20261228120335_harden_database_and_avatar_storage` revoked execute from `PUBLIC`, `anon`, and `authenticated`; live checks now show only `service_role` can execute it.
- **Medium / fixed in source:** request bodies and search length are now runtime-validated and bounded.
- **Product scope selected:** preserve existing public grid/summary and owner/friend-gated review visibility; no new per-field privacy setting in this pass.
- **Positive:** ownership predicates, foreign keys/cascades, unique constraints, rating checks, and server-only secret usage patterns are present in inspected code.
- **Unknown:** backup retention/restore, staging grants/policies, connection pooling, query plans, GDPR export flow, and operational log retention were not verified.

## Required verification before launch

1. Repeat the production metadata checks in staging, including exposed schemas and effective privileges for anon/authenticated/service-role for every table/function/storage bucket.
2. Test review visibility as signed-out, unrelated authenticated user, accepted friend, and owner; test rating write/update/delete by a second user.
3. Confirm secret key is absent from client bundle/source and use an appropriate secret key type supported by the deployed Supabase configuration.
4. **Complete:** revoke `increment_rate_limit` execution from `PUBLIC`, `anon`, and `authenticated`; live catalog checks confirm only `service_role` can execute it.
5. Document backups and run a restore rehearsal; test account deletion and export behavior.
6. Confirm profile cache headers cannot serve one user's friend-gated review content to another viewer.

## Live provider verification (2026-12-28, after project reactivation)

Supabase MCP checks reached production `albumcollectie` at `https://tuamyxyezljyddalldzs.supabase.co`. Health, security and performance checks completed. Migration `20261228120335_harden_database_and_avatar_storage` was applied and verified in the live migration list.

### Database grants and RLS

- Before the fix, RLS was **disabled** on `public.albums`, `public.users`, `public.ratings`, `public.friendships`, and `public.rate_limits`.
- Pre-migration SQL privilege checks found no `SELECT`, `INSERT`, `UPDATE` or `DELETE` table privileges for `anon` or `authenticated` on those five tables. `service_role` had the app grants described by the migrations. This conflicted with the Supabase linter's generic detail saying the five tables were fully exposed through anon/authenticated; the direct privilege query did not show that exposure. Do not report direct table access as confirmed.
- Before the fix, any future grant or accidental exposure would have had no row-policy safety net. The app relied on server-side service-role authorization.

Migration `20261228120335_harden_database_and_avatar_storage` enabled RLS on all five app tables. Post-migration checks show RLS enabled, no direct select privilege for `anon`/`authenticated`, and `service_role` retains access and RLS bypass. The RPC now has execute privilege only for `service_role`.

### Security finding: public rate-limit RPC

Pre-migration metadata confirmed `public.increment_rate_limit(text, integer)` was `SECURITY DEFINER` and executable by `anon` and `authenticated` (as well as `service_role`). Its body deletes expired rows and upserts a counter for caller-supplied key/window values, creating abuse/resource-exhaustion and rate-limit-integrity risk. Migration `20261228120335_harden_database_and_avatar_storage` was applied; live checks now show only `service_role` can execute the function. The SQL applied was:

```sql
revoke execute on function public.increment_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.increment_rate_limit(text, integer) to service_role;
```

Supabase also reports leaked-password protection disabled. Enable it as a separate Auth setting review.

### Storage

- Live buckets are `avatars` and `covers`; both are marked public. Public reads match the current product design for artwork and avatars, but confirm avatar visibility remains intentional.
- `storage.objects` has RLS enabled. Before the fix, avatar policies allowed public reads and owner-scoped insert/update under the first path segment matching `auth.uid()`. There was no delete policy, so direct client deletion was unavailable.
- Before the fix, neither bucket had bucket-level file-size or MIME-type restrictions (`NULL` values). The avatar client checked 5 MiB and three source MIME types, but client validation could be bypassed.
- Migration `20261228120335_harden_database_and_avatar_storage` now enforces a 5 MiB maximum and `image/jpeg` storage type on `avatars`, matching the processed JPEG upload. An owner-scoped delete policy was added, and the client removes the previous own avatar after the new URL is saved.
- The migration added `ratings_album_id_idx` to cover the previously unindexed album foreign key.

### Still unknown

The MCP surface does not expose Supabase plan, backup retention or restore status. A later CLI check returned `backups: []` and `pitr_enabled: false` for both production and staging. This establishes that the CLI listed no available physical backups; account plan, possible separate logical/offsite backups and restore readiness remain unverified. RLS and grants were checked in production; query results did not inspect user rows.

The CLI also reached the separate staging project. It is healthy but has no `public` tables, migration history, auth users, Storage buckets or Storage objects. A `supabase db push --dry-run` against staging enumerated all 12 repository migrations. No staging migration was executed, so policy/grant comparisons and route deny cases remain open. See [release readiness](15_RELEASE_READINESS_2026-12-28.md).

## Migration guidance

For diary/release changes, follow the selected MVP assumptions in [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md). Future schema migrations should be exercised against staging before production and include a rollback/forward-fix plan.
