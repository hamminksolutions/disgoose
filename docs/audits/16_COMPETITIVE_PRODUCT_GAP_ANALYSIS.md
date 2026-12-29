# Competitive product gap analysis

**Purpose:** compare Disgoose with established film and music catalog products to identify practical product opportunities. Sources below are official product/help pages. This is a feature comparison, not a usability or implementation-quality audit.

**“Radio Music” assumption:** I interpret this as **Rate Your Music (RYM)**. If a different site was intended, that row should be revisited.

## Product patterns

| Product | First-party product features relevant to Disgoose |
|---|---|
| **Letterboxd** | A film diary and social discovery product: record films watched, rate/review/tag them, feature favorites, follow friends, keep a watchlist, and create public or private lists. Paid tiers add personal annual/all-time stats, activity filters, streaming availability filters, watchlist alerts, and list cloning. [About Letterboxd](https://support.letterboxd.com/hc/en-us/articles/15178651705231-What-is-Letterboxd) · [Lists and watchlist](https://support.letterboxd.com/hc/en-us/articles/15179317247247-What-are-lists-for) |
| **Rate Your Music (RYM)** | RYM’s official Sonemic project page documents music charts with filters for genre/subgenre, mood/theme/lyrical descriptors, language, release type, label and popularity; daily charts; saved/bookmarked charts; improved search; song charts; and song recommendations based on track ratings. The page labels features already available on RYM. [Sonemic project progress](https://sonemic.com/) |
| **IMDb** | Profiles gather public activity including ratings, reviews, lists, Watchlist, check-ins, polls and badges; users can control privacy and compare public ratings. Ratings Insights visualize a user’s rating distribution across score, interest category and release year. IMDb also offers custom lists and Top Picks recommendations informed by ratings and Watchlist activity, with explanations of the titles used as signals. [Your Profile FAQ](https://help.imdb.com/article/imdb/general-information/faq-for-the-your-profile-feature/GJSRJTR7G24USEPC) · [Lists FAQ](https://help.imdb.com/article/imdb/track-movies-tv/lists-faq/GNQMN47VZSE7KW38) · [What to Watch FAQ](https://help.imdb.com/article/imdb/discover-watch/recommended-for-you-faq/GPZ2RSPB3CPVL86Z) |
| **Discogs** | A collection-centered music database: users catalog the exact physical release they own, using pressing details such as catalog number, identifiers and images. A separate Wantlist tracks releases they want, with alerts when copies are offered for sale. Search and browse work across artist, label and specific releases; lists can group releases, artists or labels. [Collection feature](https://support.discogs.com/hc/en-us/articles/360007331534-How-Does-The-Collection-Feature-Work) · [Search and database](https://support.discogs.com/hc/en-us/articles/360003622014-How-To-Browse-Search-In-The-Database) · [Wantlist](https://support.discogs.com/hc/en-us/articles/360007331594-How-Does-The-Wantlist-Feature-Work) · [Lists](https://support.discogs.com/hc/en-us/articles/360001567973-How-To-Make-A-List) |

## Where Disgoose currently sits

The repository describes Disgoose as a focused album-rating app: one current 1.0–10.0 rating per user and album, an optional review, a listen method, and an `owned` flag for physical media. Profiles show album covers; the profile grid initially shows up to 40 albums. Ratings are paginated, and mutual friendships gate review text. Albums use MusicBrainz release-group identity. The repository inventory did not find listening sessions, lists, a watch/want list, personalized recommendations, or a social activity feed. See [repository inventory](01_REPOSITORY_INVENTORY.md), [gap analysis](07_GAP_ANALYSIS.md), and [CONTEXT.md](../../CONTEXT.md).

| Capability | Disgoose now | Comparator pattern / gap |
|---|---|---|
| Rate and review albums | Core feature; single current rating per album | Strong base. RYM also uses ratings/reviews as inputs to broader charts/discovery; IMDb surfaces rating insights. |
| Profile and activity | Cover grid, rating list, profile summary, friendship-gated review text | No distinct chronological listening diary, activity stream or personal rating analytics are documented. |
| Organize albums | Profile’s top-40 grid and all-ratings list | No custom user lists or “want to listen” queue are documented. |
| Social discovery | Mutual friendships; social page | No documented follow/activity feed, taste comparison, or friend-driven discovery. |
| Physical ownership | `owned` boolean on a rating for vinyl/CD | Useful lightweight signal, but not a catalog of exact editions, multiple copies or collection condition. Discogs’ collection is release/pressing-level. |
| Discovery and metadata | MusicBrainz release-group search and cached album/cover data | No documented personalized recommendations, rich genre/descriptor charts, or release-level cataloging. RYM and Discogs show the value of deep filtering and metadata; these are larger investments. |

## Suggested priority

1. **Personal listening diary and rating history — high value, foundational.** Let people record repeat listens over time while keeping a clear current/overall rating. Letterboxd’s central diary model shows how a log can make an otherwise static ratings profile feel active. This requires a deliberate data-model decision because Disgoose currently overwrites a user’s rating for an album instead of storing sessions or rating history.
2. **Custom lists — high value, moderate scope.** Examples: “favorite live albums”, “best of 2026”, or “albums for a road trip”. Support public/private visibility and adding an album from its page or rating flow. This is a direct, familiar organizing feature across Letterboxd, IMDb, RYM and Discogs.
3. **Compact taste/profile insights — medium-high value, moderate scope.** Start with simple user-level summaries derived from existing ratings (rating distribution, decade/year, and top artists/genres where metadata is reliable). IMDb demonstrates the profile value of understandable rating insights; avoid charts that imply stronger metadata coverage than exists.
4. **Friend activity and taste comparison — medium value, moderate scope.** A small feed of new ratings/reviews and a “both rated” comparison would make existing mutual friendships more useful. Keep review visibility consistent with current friendship privacy rules.
5. **Want-to-listen queue — medium value, low-to-moderate scope.** A user-owned saved album list addresses “what next?” without requiring a full recommendation system. Discogs’ Wantlist and Letterboxd’s Watchlist validate the utility of separating intent from completed ratings.
6. **Personalized recommendations — potentially high value, higher cost and cold-start risk.** Begin with transparent rules from the user’s ratings and friends’ ratings; show why an album was suggested. RYM’s rating-based recommendations and IMDb’s explained Top Picks are useful patterns. Defer until enough usage and metadata exist to evaluate relevance.
7. **Pressing-level collection — lower priority for this app’s current identity, high scope.** Add only if users consistently need to track exact editions, formats, and duplicate copies. Disgoose’s release-group model intentionally treats an album rather than a specific pressing; Discogs models that deeper catalog problem.

## Recommendation

Prioritize **lists**, then decide whether a **listening diary/history** is part of Disgoose’s core identity before changing the rating data model. Add lightweight profile insights after confirming the necessary album metadata is available. The broader feed, recommendations, and pressing-level inventory are attractive but should follow clear user demand and a defined privacy/data model.