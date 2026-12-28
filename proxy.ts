import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the Supabase session cookie on app requests. Server Components
 * can only read cookies, not write them (see lib/supabase/server.ts) — this
 * is the one place in the App Router allowed to persist a refreshed token,
 * so it must run before any Server Component tries to read the session.
 */
export async function proxy(request: NextRequest) {
  // Album search serves public catalog metadata and never reads the session.
  if (request.nextUrl.pathname === "/api/albums/search") return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // Do not add logic between createServerClient and this call — any code
  // here runs before the session refresh, defeating the point of the proxy.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
