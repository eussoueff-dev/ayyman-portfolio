import { expect, test } from "@playwright/test";

test("content remains readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Building the next possibility." }),
  ).toBeAttached();
  await expect(page.locator("html")).not.toHaveClass(/motion/);
  await expect(page.locator("#about")).toContainText("Curiosity turns into creation.");
  await expect(page.locator("#about [data-about-panel]")).toHaveCSS("opacity", "1");
  await expect(page.locator("#work")).toContainText("AutoConstruct");
  await expect(page.locator("#contact").getByRole("link", { name: /^Email Ayyman/ })).toBeVisible();
  await page.getByRole("link", { name: "Read AutoConstruct case study" }).click();
  await expect(page.locator("#case-title")).toHaveText("AutoConstruct");
  await expect(page.locator(".case-section").first()).toBeVisible();
  await context.close();
});

test("respects reduced motion and keyboard skip navigation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/motion/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");

  // Revealed content is already in place; marquees and the rotating badge stand still.
  const hidden = await page
    .locator("[data-reveal], [data-hero-in]")
    .evaluateAll(
      (elements) => elements.filter((element) => getComputedStyle(element).opacity !== "1").length,
    );
  expect(hidden).toBe(0);
  for (const selector of [".marquee__track", ".about__badge", ".skills__ticker-track"]) {
    const element = page.locator(selector).first();
    if ((await element.count()) === 0) continue;
    await expect(element, selector).toHaveCSS("animation-name", "none");
  }

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
});
