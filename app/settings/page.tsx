import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AvatarUpload } from "../AvatarUpload";
import { DeleteAccountButton } from "../DeleteAccountButton";
import { TopNav } from "../TopNav";

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const admin = createAdminSupabaseClient();
  const { data: profile } = await admin
    .from("users")
    .select("username, avatar_url")
    .eq("id", user.id)
    .single();

  return (
    <>
      <TopNav
        username={profile?.username ?? user.email ?? "Account"}
        avatarUrl={profile?.avatar_url ?? null}
      />
      <main className="flex flex-1 justify-center p-[16px]">
        <div className="flex w-full max-w-2xl flex-col gap-[28px] py-[28px]">
          <h1 className="font-heading text-[22px] font-bold text-text-primary">Settings</h1>

          {profile?.username && (
            <AvatarUpload
              userId={user.id}
              username={profile.username}
              initialAvatarUrl={profile.avatar_url}
            />
          )}

          <section className="flex flex-col gap-[8px]">
            <h2 className="font-heading text-[18px] font-bold text-text-primary">Your data</h2>
            <p className="text-[13px] text-text-secondary">
              Download your account details, ratings, reviews, and friendship records as JSON.
            </p>
            <a
              href="/api/account/export"
              className="self-start rounded-md border border-border px-[16px] py-[10px] text-[14px] font-semibold text-text-primary"
            >
              Download my data
            </a>
          </section>

          <section className="flex flex-col items-start gap-[10px] rounded-xl border border-red-500/30 bg-surface p-[16px]">
            <h2 className="font-heading text-[18px] font-bold text-text-primary">Danger zone</h2>
            <p className="text-[13px] text-text-secondary">
              Permanently delete your account, ratings, reviews, and friendships.
            </p>
            <DeleteAccountButton />
          </section>
        </div>
      </main>
    </>
  );
}
