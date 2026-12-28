# Cost and scalability

## What is known

`README.md` documents local, staging and production Supabase projects, EU region, and a Vercel production integration. This is repository documentation, not a live check of subscriptions, settings, contract terms, quotas or backup status. Search uses external MusicBrainz and Cover Art Archive; covers are mirrored to Supabase Storage.

### Read-only provider snapshot (2026-12-28)

- Vercel MCP lists the `disgoose` project under team `hamminksolutions-projects`; the team plan field is `hobby`.
- The latest deployment record is `READY`, targets `production`, and references GitHub commit `0852d1452f8924c849b72ab8dcbdfaafc55ae188`, matching the audited repository snapshot. Three recent production deployments were returned.
- The project reports SSO protection enabled for deployments except custom domains, password protection disabled, and default function region `iad1`. This is the configuration reported by the API; reachability and effective access behavior were not tested.
- Active Vercel Firewall configuration includes a valid IP-keyed rate limit on `/api/albums/search` at 20 requests per 60 seconds. Traffic behavior was not load-tested.
- MusicBrainz calls are globally serialized by database reservations at 1.1-second intervals. This protects provider limits but caps aggregate search-provider throughput; measure queue wait and user-visible latency under expected concurrency before scaling.
- The Vercel billing charges endpoint returned `costs_not_found` for the requested 30-day window. This does not establish zero usage or zero cost; account billing totals and quotas remain unverified.
- After the user reactivated production `albumcollectie`, Supabase MCP completed health/security checks and returned the live schema/migrations. Migration `20261228120335_harden_database_and_avatar_storage` was applied and verified. Backup retention and restore readiness remain unverified because those details are not exposed by the available MCP tools.
- A later Supabase CLI check reached both projects: `supabase backups list --project-ref ...` reported no available physical backups and PITR disabled for both. The organization plan and any separate logical/offsite backups were not exposed by this check. [Supabase's current backup guide](https://supabase.com/docs/guides/platform/backups) says database backups exclude Storage object bytes and recommends regular offsite CLI exports for Free projects. Recovery remains unverified.

These observations describe tool-accessible metadata on the audit date. They do not establish plan entitlements, spending limits, actual public reachability, database exposure, or recovery capability.

## Cost position

No defensible numeric 100/1k/10k/100k/1M-user projection can be made from repository contents alone. Registered users do not determine usage: MAU/DAU, searches per session, new albums, cache hit rate, artwork size, profile views, egress, storage retention, and concurrency dominate. Current plan prices and restrictions change and can depend on account/region/contract. No amount is asserted here without verified owner plan details.

## Cost drivers to measure

- Vercel function/edge invocation, build minutes, bandwidth/image optimization, logs and overages.
- Supabase compute, database size, egress, Storage bytes/requests, auth MAU, backups and project count.
- Art mirror storage and public image egress.
- Transactional email after any provider free allowance.
- Sentry event volume and retention.
- Domain and payment processing/VAT if supporter funding is introduced.

## Scenario worksheet

Fill each scenario using actual product assumptions and the current official account plan before committing to a budget.

| Registered users | Required assumptions before price estimate | Capacity evidence |
|---:|---|---|
| 100 | MAU/DAU, average searches/user, average albums/user, average cover bytes | measured local/staging p95, storage/egress |
| 1,000 | same plus peak concurrency and image-cache behavior | sustained production-like load and DB plan |
| 10,000 | search burst rate, active days, cache hit ratio, profile view mix | provider limits + observed CPU/IO/egress |
| 100,000 | provider limits/upgrade thresholds, abuse rate, image CDN strategy | validated scaling and recovery plan |
| 1,000,000 | likely architectural/provider review; active vs registered ratio | capacity test and negotiated/current pricing |

## Zero-cost-first recommendation

Do not add a paid search service or microservice before measured need. Start with current free tiers only after verifying official pricing, commercial-use terms, idle/sleep behavior, backup/restore limits, egress, usage ceilings and overage controls for the owner’s actual plans. Put billing alerts and spend caps where offered. Do not promise zero monthly cost or commercial permission from a free-tier label alone.

## Break-even model

The proposed €2.99/month and €24.99/year prices in the brief are hypotheses. Break-even must include VAT treatment by country, payment processor fees, refunds, hosting, database, image egress, API/license costs, email, monitoring, backups and domain. No revenue calculation is provided because paid-user conversion, tax treatment, and provider bills are unknown. Core features should not be gated until unit economics and legal terms are reviewed.

## Next research inputs

Capture current Vercel/Supabase plans and invoice/usage screens without sharing secrets; verify official terms/pricing URLs on the day of decision; collect a month of search, artwork, egress, DB, auth and active-user metrics; then calculate scenarios with explicit assumptions. See [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md).
