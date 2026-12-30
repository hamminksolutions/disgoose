import { after, NextRequest, NextResponse } from "next/server";
import { upsertRating, type ListenMethod } from "@/lib/ratings/upsertRating";
import { readJsonObject } from "@/lib/http/readJsonObject";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ratingsRateLimitResponse } from "./rateLimitGuard";
import { isPhysicalFormat, type PhysicalFormat } from "@/lib/ratings/physicalFormat";
import { persistAlbumCover } from "@/lib/musicbrainz/persistAlbumCover";

const LISTEN_METHODS: ListenMethod[] = ["streaming", "cd", "vinyl", "other"];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isValidReviewText(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || (typeof value === "string" && value.length <= 2000);
}

function isValidPhysicalFormats(value: unknown): value is PhysicalFormat[] {
  return Array.isArray(value) && value.every(isPhysicalFormat) && new Set(value).size === value.length;
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  const rateLimitResponse = await ratingsRateLimitResponse(user.id, { supabase: admin });
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const body = await readJsonObject(request);
  const allowedFields = new Set(["mbReleaseGroupId", "score", "listenMethod", "reviewText", "ownedFormats", "wantToOwnFormat"]);
  if (
    !body ||
    Object.keys(body).some((key) => !allowedFields.has(key)) ||
    typeof body.mbReleaseGroupId !== "string" ||
    !UUID_PATTERN.test(body.mbReleaseGroupId) ||
    typeof body.score !== "number" ||
    !Number.isInteger(body.score) ||
    body.score < 10 ||
    body.score > 100 ||
    typeof body.listenMethod !== "string" ||
    !LISTEN_METHODS.includes(body.listenMethod as ListenMethod) ||
    !isValidReviewText(body.reviewText) ||
    (body.ownedFormats !== undefined && !isValidPhysicalFormats(body.ownedFormats)) ||
    (body.wantToOwnFormat !== undefined && body.wantToOwnFormat !== null && !isPhysicalFormat(body.wantToOwnFormat))
  ) {
    return NextResponse.json({ error: "invalid_request_body" }, { status: 400 });
  }

  const { mbReleaseGroupId, score, listenMethod, reviewText, ownedFormats, wantToOwnFormat } = body as {
    mbReleaseGroupId: string;
    score: number;
    listenMethod: ListenMethod;
    reviewText?: string | null;
    ownedFormats?: PhysicalFormat[];
    wantToOwnFormat?: PhysicalFormat | null;
  };

  // Search (ticket #3) already caches every result into `albums`, so the
  // row exists by the time a user picks it from search results — this
  // just resolves the client-facing mb_release_group_id to the internal id.
  const { data: album, error: albumError } = await admin
    .from("albums")
    .select("id, mb_release_group_id, cover_url")
    .eq("mb_release_group_id", mbReleaseGroupId)
    .single();
  if (albumError || !album) {
    return NextResponse.json({ error: "album_not_found" }, { status: 404 });
  }

  try {
    const rating = await upsertRating(
      { userId: user.id, albumId: album.id, score, listenMethod, reviewText, ownedFormats, wantToOwnFormat },
      { supabase: admin }
    );
    after(async () => {
      await persistAlbumCover(mbReleaseGroupId, album.cover_url as string | null, { supabase: admin });
    });
    return NextResponse.json({ rating });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save rating" },
      { status: 400 }
    );
  }
}
