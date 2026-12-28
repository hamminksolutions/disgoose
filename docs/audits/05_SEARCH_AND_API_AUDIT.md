# Search and API audit

## Generic relevance and popularity

MusicBrainz supplies the catalog and official release status for the regular search. ListenBrainz supplies artist discovery from its aggregate charts, plus live listener counts for MusicBrainz artist and release-group IDs in the result set. The sitewide list can supply a likely artist that the release-group text index would otherwise miss. The request asks MusicBrainz for those artists and their most-listened albums alongside normal title, credit and artist matches.

A precise name, title, or artist/title match ranks before a weaker one. Among similarly matching artists the ranking considers unique ListenBrainz listeners, with sitewide plays as a secondary signal. Among comparable editions it considers unique album listeners. Broad names give multiple matching artists room in the first results. Fallback results use published ListenBrainz top albums for matching artists or existing Disgoose catalog entries if the full search is unavailable. The ListenBrainz fallback checks the artist credit and album or EP type. The official-release status filter is available on the MusicBrainz path.

Artist discovery and fast fallback use a generated sitewide snapshot of 992 artists and 964 albums and EPs. The snapshot reports a source update on 2026-10-25. Regenerate it with `node scripts/refresh-search-popularity.mjs`. It contains no curated artists or query exceptions. The ListenBrainz community and the size of its chart limit discovery coverage. Artists outside it can still rank using individual ListenBrainz counts when MusicBrainz finds their releases. Aggregates come from ListenBrainz. See [ListenBrainz popularity](https://listenbrainz.readthedocs.io/en/latest/users/api/popularity.html) and [sitewide statistics](https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html).

Production deployment `dpl_F9j2J77yvEteEH1Punc6KtdU5NVH` returned HTTP 200 using the popularity fallback for `Frank` (2.98 s, Ocean, Sinatra and Zappa in the first three results), `Frank O` (1.56 s, only Frank Ocean among returned artists), `Bowie` (1.91 s, David Bowie first), `Impala` (1.59 s, Tame Impala first), and `Jackson` (2.36 s, Michael Jackson first and Janet Jackson second). The Jackson 5 did not appear in that fallback response. Fallback verifies the common discovery path during slow provider responses. It does not establish full discography coverage or a performance percentile.

## Previous approach

## Partial artist names

The fast local results are keyed by MusicBrainz artist identity, with artist-name words and prefixes matching the same entry. `Tame`, `Impala` and `Tame Impala` therefore share the same five verified studio albums. An ambiguous query such as `Frank` shows one representative release per matching featured artist before additional albums. The full catalog lookup uses one release-group request with artist IDs for these matches and asks MusicBrainz for albums and EPs with an official release. Other partial artist matches rank ahead of title substrings, while exact title and artist/title combinations retain priority.

Production deployment `dpl_3DJZ2EhRbgpsTrh4hJmB84vNUdd6` returned HTTP 200 for `Frank`, `Tame`, `Impala`, and `OK Computer`. The first three results for `Frank` were Frank Sinatra, Frank Ocean and Frank Zappa. `Tame` and `Impala` each returned all five studio albums in about 1.54 seconds, with *Currents* and *The Slow Rush* first. Those three queries used the featured fallback. `OK Computer` used the full catalog and ranked the Radiohead album first.

## Search improvements on 2026-12-28

- The old production search returned nine albums for `jackson`, only four with a stored cover URL. Unrelated releases titled “Jackson” led the results. The production connector took around 18 seconds to receive that response. Its `Thriller` request took around 27 seconds and received 502. These timings include connector overhead and are individual observations.
- The new search uses one MusicBrainz release-group lookup with separate artist and title clauses. An exact artist and title pair ranks above a tribute that contains the same words in its title. For the ambiguous `jackson` query, the three requested artists enter the candidate set by MusicBrainz artist ID. If the full query takes longer than 750 ms or fails, the response shows the verified albums *Thriller*, *ABC* and *Control*. An in-progress catalog lookup can still warm the cache for the next search. The general ranking has no global popularity signal.
- Normalized queries reuse MusicBrainz results for one hour. Public catalog searches skip session refresh. New album metadata is written in one batch before the response, so saving a rating does not race artwork retrieval. `Server-Timing` reports how long the server spent preparing the result. If the catalog is unavailable or takes more than 1.8 seconds and the local album cache has matches, search can return those with a clear label while the full lookup continues.
- Search results and the rating form prefer a mirrored cover. When a mirror is unavailable, the browser loads a 250px Cover Art Archive preview as the image comes into view. Missing images show a placeholder. Profile and rating covers continue to use Supabase Storage mirrors.
- For future ranking work, measure expected artist and album results in the first five positions for ambiguous surnames, exact album titles, aliases and uncommon artists. A prominence signal from aggregated Disgoose ratings or a licensed metadata source would reduce the need for query-specific preferences.

Production deployment `dpl_1gXeL8h28bpwgD1ewDL2qqSkhUD3` was verified through the public search API from the Frankfurt edge. `jackson` returned *Thriller*, *ABC* and *Control* in that order with three mirrored covers (HTTP 200, 1.13 s server time, 2.08 s round trip). `Michael Jackson Thriller` returned the original first using the local catalog (HTTP 200, 2.22 s server time). `OK Computer` returned Radiohead first with 10 mirrored covers across 11 results (HTTP 200, 2.02 s server time). An earlier run with a successful MusicBrainz cache fill measured 0.40 s round trip on a repeated `OK Computer` request. These are spot checks. The browser preview was verified locally using an intercepted cover response, and all three showcased albums returned JPEG previews from Cover Art Archive.

## Current flow

`RateForm` submits a query to `GET /api/albums/search`. The route reuses cached search candidates or performs a single MusicBrainz release-group search. It reads stored covers and inserts missing album metadata in batches. Next.js `after()` schedules cover mirroring after the response, with up to 25 results and five concurrent workers. A later search can retry a missing mirror. The browser can display a preview during the first search.

## What is verified

- Search targets MusicBrainz release-groups, not individual releases.
- Code filters invalid or unratable primary types and deduplicates results by MusicBrainz ID.
- `USER_AGENT` includes app/version and contact information.
- The API returns without waiting for artwork. A Cover Art Archive preview can appear on the first search. Stored covers become available on later searches as mirroring completes.
- Background cover work is bounded to 25 results per request, with five concurrent workers.
- MusicBrainz requests reserve globally shared slots through a service-role-only Supabase RPC, spaced 1.1 seconds apart. This avoids parallel server instances each independently exceeding the provider's source-IP rate policy.
- Client search remains submit-driven and now aborts prior requests and ignores stale responses.
- Search input is trimmed and capped at 200 characters. Active Vercel Firewall config confirms a valid IP-keyed rule on `/api/albums/search` at 20 requests per 60 seconds. Traffic behavior was not load-tested.

## Remaining latency questions (not measured)

The first request for a query still depends on MusicBrainz availability and rate limiting. Response p50/p95, thumbnail load time, provider errors and cache hit rate require a broader measurement run.

A production smoke request for `Radiohead` returned 502 repeatedly when MusicBrainz returned 503. The first retry version reserved its next slot before waiting for `Retry-After`, which allowed another request to overtake. The current version waits before reserving, retries 429/503 and transient slot failures, and caps each upstream request at eight seconds. A direct production API request then returned 200 with 11 albums. The authenticated `/rate` browser flow remains unverified from this environment.

## Relevance strengths and limitations

The release-group entity and Album/EP filter match the product definition. Artist and title matches enter the same candidate set. General results depend on text match and metadata about a release group. Same-name artists, unfamiliar aliases, spelling errors and the best ordering within an artist's discography still need a relevance benchmark.

## Recommended design

1. Compare catalog time and image load time on cold and warm searches. Measure cache hits before considering request coalescing.
2. Build 30–50 expected-result examples for relevance. Include artist-only, album-only, misspellings, homonyms, compilation, reissue, non-Latin, niche and no-result cases. Track top-1/top-5, duplicates, latency and artwork separately.

## Measurement plan

For at least 30–50 fixed queries, record cold/warm p50 and p95 for metadata visible, first cover, all visible covers, total API response, request count, MB errors, cover coverage and cache hit rate. Test production-like build and controlled concurrency, separately from client network/paint time. Do not query production repeatedly or exceed provider rate limits. Search quality should be judged against expected canonical release-group IDs, not subjective screenshots alone.

## API input note

The search route trims and caps `q` at 200 characters. Rating and friend-request bodies are read with a 16 KiB bound and runtime type/range validation. Provider timeout behavior and explicit control-character handling remain follow-ups.
