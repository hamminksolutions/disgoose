import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getActivityFeed } from "@/lib/social/getActivityFeed";

const PAGE_SIZE = 20;

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "not_authenticated" }, { status: 401 });

  const rawOffset = Number(request.nextUrl.searchParams.get("offset") ?? "0");
  const offset = Number.isInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  try {
    const rows = await getActivityFeed(user.id, {
      supabase: createAdminSupabaseClient(),
      offset,
      limit: PAGE_SIZE + 1,
    });
    return NextResponse.json({ items: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE });
  } catch {
    return NextResponse.json({ error: "could_not_load_activity" }, { status: 500 });
  }
}
