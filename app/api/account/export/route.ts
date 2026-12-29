import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const PAGE_SIZE = 500;

export async function GET() {
  const sessionClient = await createServerSupabaseClient();
  const {
    data: { user },
  } = await sessionClient.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "not_authenticated" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();
  const { data: profile, error: profileError } = await admin
    .from("users")
    .select("id, username, created_at, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    return NextResponse.json({ error: "export_unavailable" }, { status: 500 });
  }

  const ratings = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from("ratings")
      .select(
        "id, score, listen_method, review_text, owned, created_at, updated_at, albums(mb_release_group_id, title, artist)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      return NextResponse.json({ error: "export_unavailable" }, { status: 500 });
    }
    ratings.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
  }

  const friendships = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from("friendships")
      .select("id, requester_id, addressee_id, status, created_at")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
      .order("created_at", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      return NextResponse.json({ error: "export_unavailable" }, { status: 500 });
    }
    friendships.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
  }

  const wantToListen = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await admin
      .from("want_to_listen")
      .select("created_at, albums(mb_release_group_id, title, artist)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      return NextResponse.json({ error: "export_unavailable" }, { status: 500 });
    }
    wantToListen.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
  }

  const exportedAt = new Date().toISOString();
  const payload = {
    exportedAt,
    account: {
      id: user.id,
      email: user.email ?? null,
      username: profile?.username ?? null,
      createdAt: profile?.created_at ?? user.created_at,
      avatarUrl: profile?.avatar_url ?? null,
    },
    ratings,
    wantToListen,
    friendships,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="disgoose-data-${exportedAt.slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}