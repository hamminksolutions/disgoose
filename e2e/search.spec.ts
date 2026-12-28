import { expect, test } from "@playwright/test";
import { login, registerAndConfirm, uniqueUser } from "./helpers";

const albumId = "b84ee12a-09a5-4fd9-a02a-8cf1dcf88898";
const cover = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL5sAAAAASUVORK5CYII=",
  "base64"
);

test("an uncached album has a cover preview on the first search", async ({ page }) => {
  const user = uniqueUser();
  await registerAndConfirm(page, user);
  await login(page, user);

  await page.route("**/api/albums/search?*", (route) => route.fulfill({ json:
    new URL(route.request().url()).searchParams.get("mode") === "artists"
      ? { artists: [], partial: false }
      : { albums: [{ mbReleaseGroupId: albumId, title: "OK Computer", artist: "Radiohead", coverUrl: null }] },
  }));
  await page.route(`https://coverartarchive.org/release-group/${albumId}/front-250`, (route) =>
    route.fulfill({ contentType: "image/png", body: cover })
  );

  await page.goto("/rate");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder("Search for an album…").fill("ok computer");
  await page.getByRole("button", { name: "Search", exact: true }).click();

  const result = page.getByRole("button", { name: "OK Computer Radiohead" });
  const image = result.locator("img");
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBe(1);

  await result.click();
  await expect(page.getByRole("button", { name: "Save rating" })).toBeVisible();
  await expect(page.locator(`img[src$="${albumId}/front-250"]`)).toBeVisible();
});

test("artist results remain usable when the album search provider returns 503", async ({ page }) => {
  const user = uniqueUser();
  await registerAndConfirm(page, user);
  await login(page, user);

  await page.route("**/api/albums/search?*", (route) => {
    const mode = new URL(route.request().url()).searchParams.get("mode");
    if (mode === "artists") return route.fulfill({ json: {
      artists: [{ id: "253bfe58-d68a-4f96-9b7a-70d977cbf66d", name: "The Neptunes" }], partial: false,
    } });
    if (mode === "discography") return route.fulfill({ json: {
      albums: [{ mbReleaseGroupId: albumId, title: "A Sample Album", artist: "The Neptunes", coverUrl: null }],
      nextOffset: null,
    } });
    return route.fulfill({ status: 502, json: { error: "search_failed" } });
  });

  await page.goto("/rate");
  await page.getByPlaceholder("Search for an album…").fill("neptunes");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("button", { name: "The Neptunes · Albums" })).toBeVisible();
  await expect(page.getByRole("button", { name: "A Sample Album The Neptunes" })).toBeVisible();
  await expect(page.getByText("Couldn't search right now.")).toHaveCount(0);
});
