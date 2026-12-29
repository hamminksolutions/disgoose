"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ListenMethod } from "@/lib/ratings/upsertRating";
import { RatingFields } from "../RatingFields";
import { normalizeSearchText } from "@/lib/musicbrainz/relevance";

type Album = {
  mbReleaseGroupId: string;
  title: string;
  artist: string;
  coverUrl: string | null;
};
type Artist = { id: string; name: string };

function artistIntent(value: string) {
  return normalizeSearchText(value).replace(/^the /, "");
}

function AlbumCoverImage({ album }: { album: Album }) {
  const previewUrl = `https://coverartarchive.org/release-group/${encodeURIComponent(
    album.mbReleaseGroupId
  )}/front-250`;
  const [usePreview, setUsePreview] = useState(!album.coverUrl);
  const [failed, setFailed] = useState(false);
  const src = usePreview ? previewUrl : album.coverUrl;

  if (!src || failed) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className="h-full w-full object-cover"
      onError={() => {
        if (!usePreview && album.coverUrl !== previewUrl) {
          setUsePreview(true);
        } else {
          setFailed(true);
        }
      }}
    />
  );
}

export function RateForm({ initialAlbum = null }: { initialAlbum?: Album | null }) {
  const router = useRouter();
  const searchRequestRef = useRef<AbortController | null>(null);
  const artistRequestRef = useRef<AbortController | null>(null);
  const discographyRequestRef = useRef<AbortController | null>(null);
  const searchTokenRef = useRef(0);
  const activeArtistRef = useRef<Artist | null>(null);

  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searchPartial, setSearchPartial] = useState<"popular" | "cached" | "unavailable" | null>(null);
  const [results, setResults] = useState<Album[] | null>(null);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [activeArtist, setActiveArtist] = useState<Artist | null>(null);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [loadingDiscography, setLoadingDiscography] = useState(false);
  const [discographyFailed, setDiscographyFailed] = useState(false);
  const [artistSearchPartial, setArtistSearchPartial] = useState(false);
  const [isFindingArtists, setIsFindingArtists] = useState(false);

  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(initialAlbum);
  const [savedAlbumIds, setSavedAlbumIds] = useState<Set<string>>(() => new Set());
  const [ratedAlbumIds, setRatedAlbumIds] = useState<Set<string>>(() => new Set());
  const [wantListPendingId, setWantListPendingId] = useState<string | null>(null);
  const [wantListError, setWantListError] = useState<string | null>(null);
  const [score, setScore] = useState(5);
  const [listenMethod, setListenMethod] = useState<ListenMethod>("streaming");
  const [owned, setOwned] = useState(false);
  const [reviewText, setReviewText] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      searchRequestRef.current?.abort();
      artistRequestRef.current?.abort();
      discographyRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!results || results.length === 0) {
      setSavedAlbumIds(new Set());
      setRatedAlbumIds(new Set());
      return () => { active = false; };
    }
    const ids = results.map(({ mbReleaseGroupId }) => mbReleaseGroupId);
    void fetch(`/api/want-to-listen?mbReleaseGroupIds=${encodeURIComponent(ids.join(","))}`)
      .then(async (response) => {
        if (!response.ok) return null;
        return await response.json() as { savedIds: string[]; ratedIds: string[] };
      })
      .then((body) => {
        if (!active || !body) return;
        setSavedAlbumIds(new Set(body.savedIds));
        setRatedAlbumIds(new Set(body.ratedIds));
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [results]);

  async function toggleWantToListen(album: Album) {
    const isSaved = savedAlbumIds.has(album.mbReleaseGroupId);
    setWantListPendingId(album.mbReleaseGroupId);
    setWantListError(null);
    try {
      const response = await fetch("/api/want-to-listen", {
        method: isSaved ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mbReleaseGroupId: album.mbReleaseGroupId }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        if (body?.error === "album_already_rated") {
          setRatedAlbumIds((current) => new Set(current).add(album.mbReleaseGroupId));
          setWantListError("You have already rated that album.");
        } else {
          setWantListError("Could not update your list. Please try again.");
        }
        return;
      }
      setSavedAlbumIds((current) => {
        const next = new Set(current);
        if (isSaved) next.delete(album.mbReleaseGroupId);
        else next.add(album.mbReleaseGroupId);
        return next;
      });
    } catch {
      setWantListError("Could not update your list. Please try again.");
    } finally {
      setWantListPendingId(null);
    }
  }

  async function loadDiscography(artist: Artist, offset: number, token: number) {
    discographyRequestRef.current?.abort();
    const controller = new AbortController();
    discographyRequestRef.current = controller;
    setLoadingDiscography(true);
    setDiscographyFailed(false);
    try {
      const params = new URLSearchParams({ q: artist.name, mode: "discography", artistId: artist.id, offset: String(offset) });
      const response = await fetch(`/api/albums/search?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Discography unavailable");
      const body = await response.json() as { albums: Album[]; nextOffset: number | null };
      if (searchTokenRef.current !== token || discographyRequestRef.current !== controller) return;
      setResults((previous) => offset === 0 ? body.albums : [
        ...(previous ?? []), ...body.albums.filter((album) => !previous?.some((old) => old.mbReleaseGroupId === album.mbReleaseGroupId)),
      ]);
      setSearchPartial(null);
      setNextOffset(body.nextOffset);
    } catch (error) {
      if (searchTokenRef.current === token && discographyRequestRef.current === controller &&
        !(error instanceof DOMException && error.name === "AbortError")) setDiscographyFailed(true);
    } finally {
      if (discographyRequestRef.current === controller) {
        discographyRequestRef.current = null;
        setLoadingDiscography(false);
      }
    }
  }

  function openArtist(artist: Artist, token = searchTokenRef.current) {
    activeArtistRef.current = artist;
    setActiveArtist(artist);
    setSearchFailed(false);
    setNextOffset(null);
    setResults((previous) => previous?.filter((album) => normalizeSearchText(album.artist) === normalizeSearchText(artist.name)) ?? []);
    setSearchPartial(null);
    void loadDiscography(artist, 0, token);
  }

  async function loadArtists(q: string, token: number) {
    artistRequestRef.current?.abort();
    const controller = new AbortController();
    artistRequestRef.current = controller;
    setIsFindingArtists(true);
    try {
      const params = new URLSearchParams({ q, mode: "artists" });
      const response = await fetch(`/api/albums/search?${params}`, { signal: controller.signal });
      if (!response.ok) throw new Error("Artists unavailable");
      const body = await response.json() as { artists: Artist[]; partial: boolean };
      if (!Array.isArray(body.artists)) throw new Error("Invalid artists response");
      if (searchTokenRef.current === token) {
        setArtists(body.artists);
        setArtistSearchPartial(body.partial);
        const exact = body.artists.find((artist) => artistIntent(artist.name) === artistIntent(q));
        if (exact && !activeArtistRef.current) openArtist(exact, token);
      }
    } catch (error) {
      if (searchTokenRef.current === token && !(error instanceof DOMException && error.name === "AbortError"))
        setArtistSearchPartial(true);
    } finally {
      if (artistRequestRef.current === controller) {
        artistRequestRef.current = null;
        setIsFindingArtists(false);
      }
    }
  }

  async function runSearch(q: string) {
    searchRequestRef.current?.abort();
    artistRequestRef.current?.abort();
    discographyRequestRef.current?.abort();
    const token = ++searchTokenRef.current;
    activeArtistRef.current = null;
    const controller = new AbortController();
    searchRequestRef.current = controller;
    setIsSearching(true);
    setSearchFailed(false);
    setResults(null);
    setSearchPartial(null);
    setArtists([]);
    setActiveArtist(null);
    setNextOffset(null);
    setArtistSearchPartial(false);
    setDiscographyFailed(false);
    void loadArtists(q, token);
    try {
      const res = await fetch(`/api/albums/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        if (searchRequestRef.current === controller && !activeArtistRef.current) {
          setSearchFailed(true);
          setResults(null);
        }
        return;
      }
      const body = await res.json();
      if (searchRequestRef.current === controller && !activeArtistRef.current) {
        setResults(body.albums as Album[]);
        setSearchPartial(body.partial === "popular" || body.partial === "cached" || body.partial === "unavailable"
          ? body.partial : null);
        const suggestions = (body.artists ?? []) as Artist[];
        setArtists((existing) => existing.length ? existing : suggestions);
        const exact = suggestions.find((artist) => normalizeSearchText(artist.name) === normalizeSearchText(q));
        if (exact) openArtist(exact, token);
      }
    } catch (error) {
      if (
        searchRequestRef.current === controller &&
        !activeArtistRef.current &&
        !(error instanceof DOMException && error.name === "AbortError")
      ) {
        setSearchFailed(true);
        setResults(null);
      }
    } finally {
      if (searchRequestRef.current === controller) {
        searchRequestRef.current = null;
        setIsSearching(false);
      }
    }
  }

  async function handleSave() {
    if (!selectedAlbum) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mbReleaseGroupId: selectedAlbum.mbReleaseGroupId,
          score: Math.round(score * 10),
          listenMethod,
          owned,
          reviewText: reviewText.length > 0 ? reviewText : null,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setSaveError(body?.error ?? "Could not save rating");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setSaveError("Could not save rating");
    } finally {
      setSaving(false);
    }
  }

  if (selectedAlbum) {
    return (
      <div className="flex flex-col gap-[16px]">
        <button
          type="button"
          onClick={() => setSelectedAlbum(null)}
          className="self-start text-[13px] text-text-muted"
        >
          ← Back to search
        </button>

        <div className="flex gap-[12px] rounded-lg bg-surface p-[12px]">
          <div className="aspect-square w-[64px] shrink-0 overflow-hidden rounded-md bg-surface-raised">
            <AlbumCoverImage
              key={`${selectedAlbum.mbReleaseGroupId}:${selectedAlbum.coverUrl ?? ""}`}
              album={selectedAlbum}
            />
          </div>
          <div>
            <p className="font-heading text-[15px] font-semibold text-text-primary">
              {selectedAlbum.title}
            </p>
            <p className="text-[13px] text-text-secondary">{selectedAlbum.artist}</p>
          </div>
        </div>

        <RatingFields
          score={score}
          onScoreChange={setScore}
          listenMethod={listenMethod}
          onListenMethodChange={setListenMethod}
          owned={owned}
          onOwnedChange={setOwned}
          reviewText={reviewText}
          onReviewTextChange={setReviewText}
        />

        {saveError && (
          <p className="text-[13px] text-accent" role="alert">
            {saveError}
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-md bg-accent px-[16px] py-[10px] text-[14px] font-semibold text-canvas disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save rating"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[14px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim().length > 0) runSearch(query.trim());
        }}
        className="flex gap-[8px]"
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={200}
          aria-label="Search albums or artists"
          placeholder="Search for an album…"
          className="flex-1 rounded-md border border-border bg-canvas px-[12px] py-[10px] text-[14px] text-text-primary outline-none focus:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <button
          type="submit"
          className="rounded-md bg-accent px-[16px] py-[10px] text-[14px] font-semibold text-canvas"
        >
          Search
        </button>
      </form>

      {(isSearching || isFindingArtists) && (
        <p className="text-[13px] text-text-muted" role="status" aria-live="polite">
          {isFindingArtists ? "Finding artists…" : "Searching…"}
        </p>
      )}

      {artists.length > 0 && (
        <div className="flex flex-col gap-[7px]">
          <p className="text-[13px] text-text-muted">Artists</p>
          <div className="flex flex-wrap gap-[7px]">
            {artists.map((artist) => (
              <button key={artist.id} type="button" onClick={() => openArtist(artist)}
                className={`rounded-md border px-[10px] py-[7px] text-[13px] ${activeArtist?.id === artist.id
                  ? "border-accent text-accent" : "border-border text-text-secondary"}`}>
                {artist.name} · Albums
              </button>
            ))}
          </div>
          {artistSearchPartial && <p className="text-[12px] text-text-muted">More artists may be available; search again to retry.</p>}
        </div>
      )}

      {artistSearchPartial && artists.length === 0 && !isFindingArtists && (
        <p className="text-[12px] text-text-muted" role="status" aria-live="polite">
          Artist search is temporarily limited. Try again shortly.{" "}
          <button type="button" className="text-accent underline underline-offset-2"
            onClick={() => void loadArtists(query.trim(), searchTokenRef.current)}>
            Retry artist search
          </button>
        </p>
      )}

      {activeArtist && <p className="text-[13px] text-text-muted" role="status">
        Albums by {activeArtist.name}{loadingDiscography ? " · Loading discography…" : ""}
      </p>}
      {discographyFailed && activeArtist && <button type="button" className="self-start text-[13px] text-accent"
        onClick={() => void loadDiscography(activeArtist, nextOffset ?? 0, searchTokenRef.current)}>
        Couldn&apos;t load more albums. Retry
      </button>}

      {wantListError && <p className="text-[12px] text-accent" role="alert">{wantListError}</p>}

      {searchFailed && (
        <div className="flex items-center justify-between rounded-md border border-border bg-surface px-[12px] py-[10px]" role="alert">
          <p className="text-[13px] text-text-secondary">
            {artists.length ? "Album results are unavailable. Choose an artist or retry."
              : isFindingArtists ? "Album results are unavailable. Looking for artists…" : "Couldn&apos;t search right now."}
          </p>
          <button
            type="button"
            onClick={() => runSearch(query.trim())}
            className="text-[13px] text-accent"
          >
            Retry
          </button>
        </div>
      )}

      {!isSearching && !searchFailed && searchPartial !== "unavailable" && !loadingDiscography && !discographyFailed && results !== null && results.length === 0 && (
        <p className="text-[13px] text-text-muted">{activeArtist ? `No albums found for ${activeArtist.name}.` : `No albums found for “${query}”.`}</p>
      )}

      {!isSearching && !searchFailed && searchPartial && (
        <p className="text-[13px] text-text-muted" role="status">
          {searchPartial === "popular" ? "Showing popular albums by matching artists."
            : searchPartial === "cached" ? "Showing albums already in Disgoose."
              : "Search sources are temporarily unavailable."}
          {searchPartial !== "unavailable" && " Search again to check for more."}
          {searchPartial === "unavailable" && " Please try again shortly."}
        </p>
      )}

      {!isSearching && results && results.length > 0 && (
        <ul className="flex flex-col gap-[8px]">
          {results.map((album) => (
            <li key={album.mbReleaseGroupId} className="flex items-center gap-[8px] rounded-lg bg-surface p-[8px] hover:bg-surface-raised sm:gap-[10px] sm:p-[10px]">
              <button type="button" onClick={() => setSelectedAlbum(album)} className="flex min-w-0 flex-1 items-center gap-[10px] text-left">
                <div className="aspect-square w-[44px] shrink-0 overflow-hidden rounded-md bg-surface-raised">
                  <AlbumCoverImage
                    key={`${album.mbReleaseGroupId}:${album.coverUrl ?? ""}`}
                    album={album}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[14px] text-text-primary">{album.title}</p>
                  <p className="truncate text-[12.5px] text-text-secondary">{album.artist}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void toggleWantToListen(album)}
                disabled={ratedAlbumIds.has(album.mbReleaseGroupId) || wantListPendingId === album.mbReleaseGroupId}
                aria-pressed={savedAlbumIds.has(album.mbReleaseGroupId)}
                className={`shrink-0 rounded-full border px-[10px] py-[7px] text-[11px] font-semibold sm:px-[12px] sm:text-[12px] ${savedAlbumIds.has(album.mbReleaseGroupId)
                  ? "border-accent text-accent" : "border-border text-text-secondary"} disabled:opacity-50`}
              >
                {ratedAlbumIds.has(album.mbReleaseGroupId) ? "Rated" : wantListPendingId === album.mbReleaseGroupId ? "Saving…" : savedAlbumIds.has(album.mbReleaseGroupId) ? "On list" : "Want to listen"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {activeArtist && nextOffset !== null && !loadingDiscography && !discographyFailed && (
        <button type="button" className="rounded-md border border-border px-[12px] py-[9px] text-[13px] text-text-primary"
          onClick={() => void loadDiscography(activeArtist, nextOffset, searchTokenRef.current)}>
          Load more albums
        </button>
      )}
    </div>
  );
}