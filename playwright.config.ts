import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // The suite shares one local Supabase and MusicBrainz rate limit. Keep the
  // CI run deterministic instead of contending for those shared services.
  workers: 1,
  timeout: 60_000,
  retries: 0,
  reporter: "list",
  use: {
    // Matches supabase/config.toml's [auth] site_url — Supabase's own
    // signup/reset email links redirect here after verifying, so the dev
    // server under test must run on this exact port.
    baseURL: "http://127.0.0.1:3000",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Launch Next directly so Playwright owns the server process on Windows,
    // instead of leaving npm's child process behind during teardown.
    command: "node node_modules/next/dist/bin/next dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
