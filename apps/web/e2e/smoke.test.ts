import { expect, test } from "@playwright/test";

test("unprefixed paths redirect to a locale", async ({ request }) => {
  const response = await request.get("/blog", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/(?:en|tr)\/blog$/u);
});

// The home page is the house: the list pages moved for good to its rooms, in the same language.
const moved = [
  ["/en/portfolio", "/en#projects"],
  ["/tr/portfolyo", "/tr#projects"],
  ["/en/blog", "/en#writing"],
  ["/tr/blog?cursor=x", "/tr#writing"],
  ["/en/blog/category/engineering", "/en#writing"],
  ["/tr/blog/tag/x", "/tr#writing"],
  ["/en/contact", "/en#contact"],
  ["/tr/iletisim", "/tr#contact"],
] as const;

for (const [from, to] of moved) {
  test(`${from} moved to ${to}`, async ({ request }) => {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toBe(to);
    expect(response.headers()["cache-control"]).toContain("public");
  });
}

test("a post's tape plays from the moment the page opens", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/en/blog/edge-first-architecture");
  const counter = page.locator(".deck [data-counter]");
  await expect(counter).not.toHaveText("0:00", { timeout: 5000 });
});

test("the feed is served under its locale", async ({ request }) => {
  const response = await request.get("/en/rss.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/rss+xml");
});

test("unknown pages answer 404 with a heading", async ({ page }) => {
  const response = await page.goto("/en/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a seeded post renders its article", async ({ page }) => {
  const response = await page.goto("/en/blog/edge-first-architecture");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Edge-first architecture on Workers",
    })
  ).toBeVisible();
});

test("the motion switch turns motion off before the next paint", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/en");
  const toggle = page.getByRole("button", { name: /Switch the set off/u });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveClass(/\bcalm\b/u);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bcalm\b/u);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});

test("the site is day until night is chosen, and keeps the choice", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/en");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/u);
  const night = page.getByRole("button", { exact: true, name: "Night" });
  await night.click();
  await expect(night).toHaveAttribute("aria-pressed", "true");
  await expect(html).toHaveClass(/\bdark\b/u);

  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/u);
  await expect(night).toHaveAttribute("aria-pressed", "true");
});

test("the admin sign-in page is reachable without a session", async ({
  page,
}) => {
  await page.goto("/en/admin");
  await expect(
    page.getByRole("heading", { level: 1, name: "Sign in" })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with GitHub" })
  ).toBeVisible();
});

const consolePaths = [
  "/en",
  "/tr",
  "/en/blog/edge-first-architecture",
  "/tr/blog/uc-oncelikli-mimari",
] as const;

for (const path of consolePaths) {
  test(`${path} loads without console errors or CSP violations`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        problems.push(message.text());
      }
    });
    page.on("pageerror", (error) => problems.push(error.message));

    await page.goto(path);
    await page.waitForLoadState("load");
    expect(problems).toEqual([]);
  });
}
