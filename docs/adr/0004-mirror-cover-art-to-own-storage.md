# Mirror rated covers to own storage

**2026-12-28 update:** Search results keep Cover Art Archive URLs in the album metadata cache. Disgoose copies a cover into Supabase Storage only after a user rates that album. The copy is orientation-corrected, limited to 600 × 600 pixels, and encoded as WebP. This keeps the profile grid independent of Cover Art Archive for rated albums without storing every album a person merely searches.

Ratings and Want to listen entries identify the covers worth retaining. A maintenance script previews which existing cover objects are still in use, then can optimize those covers and remove search-only objects. Before deletion it clears the corresponding storage URLs from album metadata. Search can populate those URLs from Cover Art Archive again without mirroring the image.

If copying a cover after a rating fails, the external URL remains available as a fallback. The rating save does not depend on image storage being available.
