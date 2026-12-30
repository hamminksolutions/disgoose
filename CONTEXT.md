# Disgoose

Music rating platform: users rate albums (1.0–10.0), optionally with a review, and see their taste reflected as a grid of covers on their profile.

## Language

**Album**:
A MusicBrainz release-group whose primary-type is `Album` or `EP`. Each release-group is its own, independently ratable album — there is no merge logic for different editions (e.g. standard vs. deluxe) of what a human would consider "the same album". See [ADR-0001](docs/adr/0001-no-edition-merging.md). Release-groups of other primary-types (Single, Broadcast, Other) — and any with a missing/unrecognized primary-type — are not ratable and never surface in search.
_Avoid_: Release, pressing (that's a release, one level deeper than release-group — not what we mean by "album"); Single (a distinct, excluded release-group type, not a kind of Album)

**Rating**:
One user's evaluation of one album: score (1.0–10.0), listen method, optional review text. One Rating per (user, album) pair — re-rating overwrites the existing Rating, it is not a new entry. Score and listen method are visible to any visitor of the profile; review text is visible only to the rating owner and their Friends (see Friendship).

**Listen method**:
How a user listened to an album: `streaming`, `cd`, `vinyl`, or `other`. Streaming services such as Spotify belong to the single `streaming` category.

**Grid**:
The responsive cover grid on a profile. It initially shows up to 40 Ratings; **Show more albums** appends the next 40. On the owner's profile, **Highest rated** is the default: the database selects the 40 highest scores, breaking ties by the Rating's `created_at` (moment of first rating), newest first. The **New** option selects the 40 most recently first-rated Ratings instead; editing a Rating does not change its position in that order. The public `/profile/[username]` view starts with the 40 newest Ratings and has no sort control. Covers and scores are public to any visitor, regardless of Friendship.
_Avoid_: "recently rated" without specifying created_at vs updated_at; assuming the owner and public grids currently use the same order

**Friendship**:
A mutual relationship between two Users, formed when one sends a Friend Request and the other accepts it. Grants each User visibility into the other's review text on every Rating. Does not affect visibility of the Grid, score, or listen method — those are public regardless of Friendship.
_Avoid_: Follow, Following (asymmetric relationships — not used here, Friendship is always mutual)

**Friend Request**:
A pending, one-directional invitation from one User to another to form a Friendship. Declining a Friend Request or ending an existing Friendship is silent — the other party receives no notification of either. A User cannot send one to themselves. Sending one to a User who already has a pending Friend Request open toward you immediately resolves both into an accepted Friendship, rather than leaving two independent pending rows.

**Owned**:
The physical formats in which a user owns an album: vinyl, CD, and other. Ownership is independent of the Listen method. The Grid marks a Rating as Owned when at least one physical format is owned; All Ratings can show the exact formats.
_Avoid_: inferring ownership from how the album was listened to

**Want to own**:
A private wish attached to a Rating for one physical format (vinyl, CD, or other) the user wants to own. When that same format is marked Owned, the wish is cleared. It is separate from Want to listen, which contains unrated albums.
_Avoid_: Want to listen; a wishlist for unrated albums; multiple wanted formats on one Rating

**Want to listen**:
A private, user-owned queue of albums the user has not rated yet. Items are added from album search results, shown newest first, and can be removed manually. Creating a Rating automatically removes that album from the user's queue. The list is not visible on public profiles.
_Avoid_: treating queued albums as ratings or exposing the private queue through public profile/API views

**Rating insights**:
Public profile summaries derived from the user's existing public scores and cached artist names: counts in ten score bands (1.0–1.9 through 10.0) and the five artists with the most rated albums, with rating count and average score. Artist grouping uses the cached artist display string.

**Activity feed**:
The Social page's newest-first list of dated actions from currently accepted Friends. It starts at the feature launch; it does not backfill older Ratings. Items are read-only and link to the current Rating when it still exists. A newly accepted Friendship only exposes events from its acceptance time onward.

**Rating activity event**:
An immutable record of one Rating save that adds or removes a Rating, changes its score or review, or changes owned physical formats. One save is one event, so a score/review change can include simultaneous ownership changes. Events retain album identity and event-time ranking facts, but not old review text; the feed reads the current review for existing Ratings. Deleting a Rating leaves a removal event with album details.
