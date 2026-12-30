import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("CRON_SECRET is not configured for the keepalive route.");
    return Response.json({ error: "Keepalive is not configured." }, { status: 503 });
  }

  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = createAdminSupabaseClient();
  const results = await Promise.all([
    supabase.from("users").select("id").limit(1),
    supabase.from("ratings").select("id").limit(1),
    supabase.from("friendships").select("id").limit(1),
  ]);

  const failedQuery = results.find(({ error }) => error);
  if (failedQuery?.error) {
    console.error("Supabase keepalive query failed.", failedQuery.error.message);
    return Response.json({ error: "Database keepalive failed." }, { status: 503 });
  }

  return Response.json({ ok: true });
}
