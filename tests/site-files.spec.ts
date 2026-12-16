import { expect, test } from "@playwright/test";

test("serves a branded 404 page that leads back into the site", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/This path is\s+overgrown\./);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);

  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("publishes robots.txt pointing at the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain("User-agent: *");
  expect(body).toContain("Sitemap: https://ayyman.my/sitemap.xml");
});

test("lists every public page in the sitemap, and each one loads", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].flatMap(([, url]) =>
    url ? [url] : [],
  );

  expect(urls).toEqual(
    expect.arrayContaining([
      "https://ayyman.my/",
      "https://ayyman.my/work/autoconstruct/",
      "https://ayyman.my/work/miss-compete/",
      "https://ayyman.my/resume/",
    ]),
  );
  for (const url of urls) {
    const page = await request.get(new URL(url).pathname);
    expect(page.status(), url).toBe(200);
  }
});
