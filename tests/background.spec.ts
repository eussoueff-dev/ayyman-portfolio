import { expect, test } from "@playwright/test";

test("content remains readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Ayyman Eussoueff", level: 1 })).toBeVisible();
  await expect(page.locator("#work")).toContainText("AutoConstruct");
  await expect(page.getByRole("link", { name: "Email Ayyman" })).toHaveAttribute(
    "href",
    "mailto:eussoueff@gmail.com",
  );
  await page.getByRole("link", { name: "Read AutoConstruct case study" }).click();
  await expect(page.locator("#case-title")).toHaveText("AutoConstruct");
  await context.close();
});

test("respects reduced motion and keyboard skip navigation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("main h1")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await expect(page.locator("iframe, canvas")).toHaveCount(0);
  const backdropOrbit = page.locator(".y2k-backdrop .y2k-orbit");
  await expect(backdropOrbit).toHaveCSS("animation-name", "none");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await expect(backdropOrbit).not.toHaveCSS("animation-name", "none");
});
