import { after, NextRequest, NextResponse } from "next/server";
import { readJsonObject } from "@/lib/http/readJsonObject";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { persistAlbumCover } from "@/lib/musicbrainz/persistAlbumCover";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_FIELDS = new Set(["mbReleaseGroupId"]);

async function getUser() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

function parseAlbumIds(value: string | null): string[] | null {
  if (!value) return null;
  const ids = [...new Set(value.split(","))];
  if (ids.length > 50 || ids.some((id) => !UUID_PATTERN.test(id))) return null;
  return ids;
}

export async function GET(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const ids = parseAlbumIds(request.nextUrl.searchParams.get("mbReleaseGroupIds"));
  if (!ids) return NextResponse.json({ error: "invalid_album_ids" }, { status: 400 });
  if (ids.length === 0) return NextResponse.json({ savedIds: [], ratedIds: [] });

  const admin = createAdminSupabaseClient();
  const { data: albums, error: albumsError } = await admin
    .from("albums")
    .select("id, mb_release_group_id")
    .in("mb_release_group_id", ids);
  if (albumsError) return NextResponse.json({ error: "could_not_load_album_status" }, { status: 500 });

  const albumIds = (albums ?? []).map((album) => album.id);
  if (albumIds.length === 0) return NextResponse.json({ savedIds: [], ratedIds: [] });

  const [{ data: saved, error: savedError }, { data: rated, error: ratedError }] = await Promise.all([
    admin.from("want_to_listen").select("album_id").eq("user_id", user.id).in("album_id", albumIds),
    admin.from("ratings").select("album_id").eq("user_id", user.id).in("album_id", albumIds),
  ]);
  if (savedError || ratedError) {
    return NextResponse.json({ error: "could_not_load_album_status" }, { status: 500 });
  }

  const releaseGroupById = new Map((albums ?? []).map((album) => [album.id, album.mb_release_group_id]));
  return NextResponse.json({
    savedIds: (saved ?? []).map(({ album_id }) => releaseGroupById.get(album_id)).filter(Boolean),
    ratedIds: (rated ?? []).map(({ album_id }) => releaseGroupById.get(album_id)).filter(Boolean),
  });
}

export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const body = await readJsonObject(request);
  if (!body || Object.keys(body).some((key) => !ALLOWED_FIELDS.has(key)) ||
    typeof body.mbReleaseGroupId !== "string" || !UUID_PATTERN.test(body.mbReleaseGroupId)) {
    return NextResponse.json({ error: "invalid_request_body" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: album, error: albumError } = await admin
    .from("albums")
    .select("id, cover_url")
    .eq("mb_release_group_id", body.mbReleaseGroupId)
    .maybeSingle();
  if (albumError || !album) return NextResponse.json({ error: "album_not_found" }, { status: 404 });

  const { data: existingRating, error: ratingError } = await admin
    .from("ratings")
    .select("id")
    .eq("user_id", user.id)
    .eq("album_id", album.id)
    .maybeSingle();
  if (ratingError) return NextResponse.json({ error: "could_not_check_rating" }, { status: 500 });
  if (existingRating) return NextResponse.json({ error: "album_already_rated" }, { status: 409 });

  const { error } = await admin.from("want_to_listen").upsert(
    { user_id: user.id, album_id: album.id },
    { onConflict: "user_id,album_id", ignoreDuplicates: true }
  );
  if (error) return NextResponse.json({ error: "could_not_add_album" }, { status: 500 });
  after(async () => {
    await persistAlbumCover(body.mbReleaseGroupId as string, album.cover_url as string | null, { supabase: admin });
  });
  return NextResponse.json({ saved: true });
}

export async function DELETE(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const body = await readJsonObject(request);
  if (!body || Object.keys(body).some((key) => !ALLOWED_FIELDS.has(key)) ||
    typeof body.mbReleaseGroupId !== "string" || !UUID_PATTERN.test(body.mbReleaseGroupId)) {
    return NextResponse.json({ error: "invalid_request_body" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: album, error: albumError } = await admin
    .from("albums")
    .select("id")
    .eq("mb_release_group_id", body.mbReleaseGroupId)
    .maybeSingle();
  if (albumError) return NextResponse.json({ error: "could_not_load_album" }, { status: 500 });
  if (!album) return NextResponse.json({ removed: true });

  const { error } = await admin.from("want_to_listen").delete().eq("user_id", user.id).eq("album_id", album.id);
  if (error) return NextResponse.json({ error: "could_not_remove_album" }, { status: 500 });
  return NextResponse.json({ removed: true });
}
