# Open decisions

## Product assumptions for this implementation pass

To keep fixes compatible with the shipped app, this pass preserves current behavior and defers the newer brief's incompatible product additions:

1. **Top 40:** the owner profile now defaults to 40 highest-rated albums, with a **New** option for the 40 most recently first-rated. The public profile still shows 40 newest; decide whether it should mirror the owner view.
2. **Diary:** defer multiple listening sessions; one mutable rating per album remains the MVP model.
3. **Zero score:** keep the existing 1.0–10.0 range; 0 remains invalid.
4. **Profiles:** retain the current public grid and public rating summary with review text visible to owners and accepted friends; no per-field privacy switch in this pass.
5. **Collection:** retain the existing owned boolean; separate copies/releases/pressings are deferred.
6. **Album identity:** retain the ADR's release-group identity and keep deluxe/reissue release groups separate.

## Blocking operational/security work

7. Production grants/RLS/Storage were hardened and verified; repeat metadata checks in staging and run route deny-case verification.
8. Confirm production backup retention and complete a restore rehearsal.
9. Confirm which current Vercel/Supabase plans, commercial terms, quotas, spend controls and overage behavior are acceptable.
10. Decide acceptable global MusicBrainz request policy and whether a shared cache/throttle is required for serverless instances.
11. Active Vercel config confirms a valid IP-based 20/minute rule for `/api/albums/search`; traffic behavior still needs load verification before setting a capacity target.
12. Confirm avatar and cover access expectations and artwork use terms.

## Non-blocking follow-ups

13. Review search benchmark examples and expected canonical IDs.
14. The authenticated JSON export is implemented; decide retention for logs/telemetry and review export coverage against the final data inventory.
15. Establish launch and supporter feature economics after real use metrics exist.

The assumptions above are the selected scope for this pass; later product changes can reopen them with explicit requirements. Database security item 7 and backup item 8 remain launch-critical.
