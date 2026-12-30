import { NextRequest, NextResponse } from "next/server";
import { getRatingDetail } from "@/lib/ratings/getRatingDetail";
import { updateRating } from "@/lib/ratings/updateRating";
import { deleteRating } from "@/lib/ratings/deleteRating";
import type { ListenMethod } from "@/lib/ratings/upsertRating";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ratingsRateLimitResponse } from "../rateLimitGuard";
import { readJsonObject } from "@/lib/http/readJsonObject";
import { isPhysicalFormat, type PhysicalFormat } from "@/lib/ratings/physicalFormat";

const LISTEN_METHODS: ListenMethod[] = ["streaming", "cd", "vinyl", "other"];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidReviewText(value: unknown): value is string | null | undefined {
  return value === undefined || value === null || (typeof value === "string" && value.length <= 2000);
}

function isValidPhysicalFormats(value: unknown): value is PhysicalFormat[] {
  return Array.isArray(value) && value.every(isPhysicalFormat) && new Set(value).size === value.length;
}

async function getCurrentUser(supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Public: score/listen method/album are visible to anyone, review text is
  // gated by ownership/Friendship inside getRatingDetail itself.
  const user = await getCurrentUser(await createServerSupabaseClient());

  const { id } = await params;
  const detail = await getRatingDetail(id, user?.id ?? null, {
    supabase: createAdminSupabaseClient(),
  });
  if (!detail) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ rating: detail });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(await createServerSupabaseClient());
  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "invalid_rating_id" }, { status: 400 });
  }

  const body = await readJsonObject(request);
  const allowedFields = new Set(["score", "listenMethod", "reviewText", "ownedFormats", "wantToOwnFormat"]);
  if (
    !body ||
    Object.keys(body).length === 0 ||
    Object.keys(body).some((key) => !allowedFields.has(key)) ||
    (body.score !== undefined &&
      (typeof body.score !== "number" ||
        !Number.isInteger(body.score) ||
        body.score < 10 ||
        body.score > 100)) ||
    (body.listenMethod !== undefined &&
      (typeof body.listenMethod !== "string" ||
        !LISTEN_METHODS.includes(body.listenMethod as ListenMethod))) ||
    !isValidReviewText(body.reviewText) ||
    (body.ownedFormats !== undefined && !isValidPhysicalFormats(body.ownedFormats)) ||
    (body.wantToOwnFormat !== undefined && body.wantToOwnFormat !== null && !isPhysicalFormat(body.wantToOwnFormat))
  ) {
    return NextResponse.json({ error: "invalid_request_body" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const rateLimitResponse = await ratingsRateLimitResponse(user.id, { supabase: admin });
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const rating = await updateRating(id, user.id, body, { supabase: admin });
    return NextResponse.json({ rating });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update rating" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(await createServerSupabaseClient());
  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const { id } = await params;
  try {
    await deleteRating(id, user.id, { supabase: createAdminSupabaseClient() });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not delete rating" },
      { status: 400 }
    );
  }
}
