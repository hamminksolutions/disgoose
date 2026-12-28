# Specification reconciliation

This table records the original audit conflict. The owner profile now defaults to the 40 highest-rated albums; see [13_OPEN_DECISIONS.md](13_OPEN_DECISIONS.md) for the remaining public-profile choice.

## Existing source of truth

`CONTEXT.md`, `docs/02-technisch-plan.md`, `docs/03-poc-requirements-claude-code.md`, five ADRs, and design notes define a small rating platform. The current domain calls an album a MusicBrainz release group with primary type Album or EP. Editions are separate and intentionally not merged (ADR-0001). One current rating per user/album is overwritten on re-rating. At the original audit, the grid contained 40 most recently first-rated items; the owner profile now defaults to highest-rated. Reviews are visible to owner and accepted friends; score and listen method are public.

## Material conflicts with the new brief

| Topic | Existing decision | New brief | Reconciliation required |
|---|---|---|---|
| Top 40 | Originally 40 newest ratings by `created_at` | 40 highest-rated albums, deterministic ties | Resolved for owner profile; public profile still uses newest and needs a product choice. |
| Listening history | A single current rating row; re-rating overwrites. No listening-session history | Multiple dated listening sessions and historical session ratings | Blocking domain/schema decision. Preserve current rating and add session history, or retain current simple model. |
| Re-rating history | `updated_at` changes but score history is not stored | Historical ratings must not be overwritten | Specify whether each rating edit is an event, a diary session, or a separate history record. |
| Physical collection | `owned` boolean on a rating, only for vinyl/CD | Multiple owned copies/editions and release/pressing distinctions | Existing representation does not meet full collection requirements. Decide whether this is a later release-aware feature. |
| Public profiles | PoC explicitly excludes logged-out profile links; current `CONTEXT.md` makes grid public | Public profiles when owner permits | Decide default visibility, settings, and migration behavior. |
| Review visibility | Owner and mutual friends only; friendship exists as an access gate | User-set profile privacy, with profile diary/collection visibility | Define per-section and per-field privacy. Keep friend review rule only if desired. |
| Album search | No manual album entry; release groups; no edition merge | Search conceptual albums and distinguish releases for collection | Mostly compatible, but different editions remain independently rateable by current ADR. |
| Ranking layout | Fixed 5×8 grid | Desktop 8×5 and mobile 4×10 | Compatible geometry; orientation wording equivalent, responsive details need acceptance tests. |
| Infrastructure | Vercel + EU Supabase documented as chosen | Zero-cost-first, no uncontrolled usage billing | Need current plan/terms/usage audit; existing choice is not proof of free or commercial suitability. |

## New requirements not in current scope

Diary sessions and listening dates; release/pressing-level collection with multiple copies; personal lists; robust fuzzy/alias search; a benchmark corpus and measured relevance/latency; formal security/privacy and accessibility gates; backup/recovery; workload cost models; supporter revenue scenarios. Most are later milestones, not reasons to rewrite.

## Outdated or uncertain statements

The technical plan's claim that Claude Code is strongest for Next.js because of training data is not stable evidence. See [MODEL_SELECTION.md](MODEL_SELECTION.md). Provider-policy claims in the same file about Spotify access dated February 2026 need fresh verification before they inform product decisions. This audit did not rely on that claim.
