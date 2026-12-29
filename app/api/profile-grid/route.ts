import { NextRequest, NextResponse } from "next/server";
import { getProfileGrid } from "@/lib/ratings/getProfileGrid";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { findUserByUsername } from "@/lib/users/findUserByUsername";

const PAGE_SIZE = 40;

export async function GET(request: NextRequest) {
  const username = request.nextUrl.searchParams.get("username")?.trim();
  const rawOffset = request.nextUrl.searchParams.get("offset") ?? "";
  const offset = Number(rawOffset);

  if (!username || username.length > 32 || !/^\d+$/.test(rawOffset) || !Number.isSafeInteger(offset)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const profile = await findUserByUsername(username, { supabase });
  if (!profile) {
    return NextResponse.json({ error: "profile_not_found" }, { status: 404 });
  }

  try {
    const page = await getProfileGrid(profile.id, {
      supabase,
      limit: PAGE_SIZE + 1,
      offset,
    });
    return NextResponse.json({
      entries: page.slice(0, PAGE_SIZE),
      hasMore: page.length > PAGE_SIZE,
    });
  } catch {
    return NextResponse.json({ error: "could_not_load_ratings" }, { status: 500 });
  }
}
