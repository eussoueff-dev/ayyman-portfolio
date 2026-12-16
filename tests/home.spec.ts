import { expect, test } from "@playwright/test";

test("introduces Ayyman with his title and positioning line", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  await expect(page).toHaveTitle("Ayyman Eussoueff — Software Developer");
  await expect(
    page.getByRole("heading", { level: 1, name: "Building the next possibility." }),
  ).toBeAttached();
  const hero = page.locator("#home");
  await expect(hero.getByText("Ayyman Eussoueff", { exact: true })).toBeVisible();
  await expect(
    hero.getByText(
      "I build digital experiences, explore emerging technologies and turn ideas into working products.",
    ),
  ).toBeVisible();
  await expect(hero.getByRole("link", { name: /Explore work/ })).toHaveAttribute("href", "#work");
  await expect(hero.getByRole("link", { name: /Get in touch/ })).toHaveAttribute(
    "href",
    "#contact",
  );
});

test("uses the organic editorial type and palette", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const body = await page.locator("body").evaluate((element) => {
    const styles = getComputedStyle(element);
    return { font: styles.fontFamily, background: styles.backgroundColor };
  });
  expect(body.font).toContain("Instrument Sans");
  expect(body.background).toBe("rgb(8, 17, 12)");
  const heading = await page
    .locator("#about-heading")
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(heading).toContain("Instrument Serif");
});

test("starts the hero scene, or falls back to its CSS backdrop", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator("canvas[data-scene]");
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toHaveAttribute("data-state", /ready|unavailable/);
});

test("keeps the headline readable in forced-colours mode", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const fill = await page
    .locator("#hero-heading")
    .evaluate((element) => getComputedStyle(element).getPropertyValue("-webkit-text-fill-color"));
  expect(fill).not.toBe("rgba(0, 0, 0, 0)");
});
