# Spotify listening history file import

Research for [Establish the Spotify file-import facts](https://github.com/hamminksolutions/disgoose/issues/50), checked 31 December 2026.

## Findings

**Extended Streaming History is the best candidate for a first music-only file import.** Spotify documents account-lifetime scope, a UTC end time, played milliseconds, and a typed track URI. Its ordinary Account data package covers the past year and documents fewer fields for individual listening rows. Actual coverage, serialization, permitted reuse, and overlap behavior still need separate checks. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/)

### Export variants

| Variant | What Spotify documents | Implication for the importer |
| --- | --- | --- |
| Extended Streaming History | History during the life of the account. Rows can describe audio, video, and podcasts. Documented details include UTC end time, played milliseconds, track/artist/album names, music track URI, podcast metadata and episode URI, and playback flags. | Start with this variant as the candidate. Validate actual schemas and show the earliest and latest successfully imported records. A timestamp range alone does not establish uninterrupted coverage. |
| Account data | Streaming history for the past year, including UTC end time, creator and item names, and played milliseconds. This history field list does not document a track URI. The same package bundles other files, including unrelated account data. | Use a separate variant detector. Reject it as unsupported for an Extended-only first release or later use a distinct name-based import path with explicit match uncertainty. |
| Technical Log Information | Operational and troubleshooting data. | Exclude it from music import. |

[Spotify export documentation and package descriptions](https://support.spotify.com/us/article/understanding-your-data/)

Spotify publishes field descriptions and refers users to the accompanying Extended history readme. The public page supplies neither a versioned serialization contract nor a guarantee that every row has every field. Treat exact keys, filenames, file grouping, date syntax, nullability, and flags as adapter assumptions until representative approved exports and their readmes have been checked. Detect supported JSON by validated content instead of trusting a filename. Treat ZIP support as a separate packaging decision. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/)

### Row meaning and coverage

- Use the source UTC end time as an end-time observation. Retain the source precision and make the display time zone explicit. A day boundary does not change the underlying record. Compute neither a start time nor an offline playback time from the end time alone. Spotify documents an additional offline timestamp where applicable, without establishing how that field relates to the row end time across export variants. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/)
- Played milliseconds represent the amount of time attributed to a row by the provider. A short play can supply known time. Treat an explicitly supplied zero, an unknown duration, and invalid input separately. Keep unknown duration outside totals of known minutes and visible in coverage counts. Catalog duration and completed-play criteria are separate product concepts. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/)
- A typed track URI identifies a Spotify catalog resource. The published export fields do not include a stable identifier for an individual listening occurrence. Keep provider identity separate from any MusicBrainz recording or release match. Title, artist and album can aid a match, with uncertain versions kept distinguishable. Use validated music identifiers or other verified type evidence to select eligible music. Classify podcast, audiobook and video-only records separately where supported, and hold ambiguous media types out of music totals pending a variant decision. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/) · [Spotify URIs and IDs](https://developer.spotify.com/personal/documentation/web-api/concepts/spotify-uris-ids)
- History can carry private-session and playback flags. Decide with the user-facing import controls whether verified private-session rows are included. Keep track/creator/album facts, provider and provenance, time and duration only as needed. Discard unrelated account files and unnecessary data such as username, IP, country, user agent and device details before persistence. Avoid storing raw imports in logs or analytics. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/) · [GDPR, Articles 5 and 25](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng)

### Replay and overlap

The following is a candidate design for the import contract. It follows from the documented event fields and lack of a published occurrence ID. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/)

1. Make retry of the same accepted import idempotent per Disgoose user. A replay grants zero extra counts and minutes. A different filename or row order must not create another copy of the same history.
2. For verified overlap between snapshots belonging to the same Spotify account and compatible, validated formats, compare exact normalized tuples of UTC end time, typed music identifier and played duration, with recorded precision. Preserve multiplicity. For example, two indistinguishable records in one snapshot stay two after reimport. A comparable overlapping snapshot with a third such record adds at most one. Validate the snapshot assumption before applying this rule.
3. An exact tie can be either a repeated occurrence or an overlapping export row. For absent or weak identifiers, coarse time, revised metadata or duration, disjoint batches and unverified account association, surface uncertainty. Do not silently drop events based on broad time buckets, title-only matching or near matches. The export can include an account username, while Spotify separately documents a different immutable account identifier for API account linking. Keep raw usernames out of stored listening data. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/) · [Spotify URIs and IDs](https://developer.spotify.com/personal/documentation/web-api/concepts/spotify-uris-ids)
4. Import-derived and sync-derived evidence must stay attributable to their origin. Import replay, matching a song across catalogs, and judging whether a vinyl log or another provider represents the same listening occurrence are separate decisions. Defer cross-source coalescing until each source's timestamps, identifiers and duration are established.

## Terms and privacy boundary

Spotify offers a user-initiated data download. A user-supplied file import is technically distinct from retrieving history with Spotify credentials. The December 2026 Developer Terms apply to Spotify Platform access. Their definition of Spotify Content extends beyond material retrieved from the API, so the exact terms applicable to a file-only import and later mixed API/file product require review. The published Developer Policy restricts analysis for deriving listening metrics and integration with content from other services when applicable. Spotify's December 8 announcement says new developers must comply from signup and the updated terms and policy apply to existing developers from January 7, 2027. [Spotify export documentation](https://support.spotify.com/us/article/understanding-your-data/) · [Spotify Developer Terms](https://developer.spotify.com/business/documentation/terms) · [Spotify Developer Policy](https://developer.spotify.com/business/documentation/policy) · [Spotify transition announcement](https://developer.spotify.com/personal/blog/2026-12-08-updates-to-spotify-for-developers)

In the EU, GDPR Article 20 is a qualified right to receive and transmit personal data. EU guidance includes qualifying activity data, distinguishes it from derived profiles, and explains the receiving controller's responsibility. The right is subject to its statutory conditions and the rights of others. For Disgoose, document the lawful basis, limited purpose, user notice and controls, retention and deletion before real files are enabled. Ask counsel whether any Spotify confirmation or permission is required for the proposed import, retention and mixed-source listening view. Qualifying portability leaves those product questions open. [GDPR, Articles 5, 6, 13 and 20](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng) · [WP29 portability FAQ on receiving controllers and observed data](https://ec.europa.eu/information_society/newsroom/image/document/2016-51/wp242_annex_en_40854.pdf)

## Synthetic validation matrix

Use invented records and a fixture schema explicitly labelled synthetic. Keep the final adapter contract open until representative approved files have been inspected.

| Scenario | Expected validation outcome |
| --- | --- |
| Extended-looking rows with track URI, UTC end and 75,000 played milliseconds | Detect music and persist the source end time. Contribute 75 seconds with provenance. Add a midnight boundary case and a daylight-saving display test. |
| Short skipped play, explicit zero, unknown duration, negative or malformed duration | Preserve known positive time. Distinguish zero and unknown. Report invalid data without using the track's length to fill it in. |
| Typed non-music URI, ambiguous item type, and local or unavailable track without a stable URI | Exclude confirmed non-music from music totals. Hold ambiguous media apart. For verified music without a reliable catalog match, keep usable source time and report it as unmapped. |
| Extended vs ordinary history, technical logs, malformed JSON, unknown fields and optional ZIP container | Distinguish the format and unrelated files. Reject unsupported input with a clear outcome. Validate resource limits and isolation for archives if ZIP becomes supported. |
| Same file retried, renamed or reordered, two exact occurrences in a verified snapshot, overlapping snapshot, uncertain account | Replay adds zero. Preserve demonstrated multiplicity. Report ambiguity when comparable format, snapshot coverage, or account identity is uncertain. |
| Offline row, private-session flag, sensitive fields and an unrelated Playlists or Account file | Retain only selected evidence and flags needed for the chosen policy. Never guess offline time. Discard irrelevant files and sensitive fields. |
| Source data covers only some dates or has uncertain precision | Show the observed bounds, unknown coverage and counts of unsupported, invalid, unmapped and duration-unknown rows. |

## What remains to establish

- Approved representative exports for each proposed layout, including the bundled readme. Confirm exact keys and filename-independent classification, time precision, missing URI and duration behavior, media/path variants, historical and regional schema changes, and offline/private semantics.
- An approved comparison of overlapping exports from the same account. Verify preserved multiplicity, corrections, snapshot bounds and how partial exports should be distinguished. The proposed tuple is a matching aid whose collision cases need tests.
- Review of the applicable terms for file-only processing and for combining it with any future Spotify Platform or other provider data, including retention, derived statistics and any required written Spotify confirmation. Keep real files out of development until review and sample handling are agreed.
