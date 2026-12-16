import { expect, test } from "@playwright/test";

const SECTIONS = [
  { id: "about", heading: "Curiosity turns into creation." },
  { id: "work", heading: "Ideas, made working." },
  { id: "experience", heading: "Experience, so far." },
  { id: "skills", heading: "Tools I reach for." },
  { id: "contact", heading: "Have an idea? Let's build it." },
] as const;

test("renders every homepage section with real contact links", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  await expect(navigation).toBeVisible();
  for (const label of ["Home", "About", "Work", "Experience", "Contact"]) {
    await expect(navigation.getByRole("link", { name: label, exact: true })).toBeVisible();
  }

  for (const section of SECTIONS) {
    const region = page.getByRole("region", { name: section.heading });
    await expect(region).toHaveAttribute("id", section.id);
    await expect(region.getByRole("heading", { level: 2, name: section.heading })).toBeAttached();
  }

  const contact = page.locator("#contact");
  await expect(contact.getByRole("link", { name: /^Email Ayyman/ })).toHaveAttribute(
    "href",
    "mailto:eussoueff@gmail.com",
  );
  await expect(contact.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
    "href",
    "https://github.com/eussoueff-dev",
  );
  await expect(contact.getByRole("link", { name: /LinkedIn/ })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/ayyman-eussoueff-ab446b2b8/",
  );
  await expect(contact.getByRole("link", { name: "Résumé", exact: true })).toHaveAttribute(
    "href",
    "/resume/",
  );
  await expect(page.locator("footer")).toContainText(`© ${new Date().getFullYear()}`);
});

test("marks the section in view in the pill navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  await expect(navigation.getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
    "aria-current",
    "location",
  );

  await navigation.getByRole("link", { name: "Work", exact: true }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(navigation.getByRole("link", { name: "Work", exact: true })).toHaveAttribute(
    "aria-current",
    "location",
  );
  await expect(page.locator("#work")).toBeFocused();
  await expect(navigation.getByRole("link", { name: "Home", exact: true })).not.toHaveAttribute(
    "aria-current",
  );
});

test("opens an accessible menu within narrow and short mobile viewports", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  const menuButton = page.getByRole("button", { name: "Toggle navigation menu" });
  const menuPanel = page.locator("#mobile-navigation");
  await expect(menuButton).toBeVisible();
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  await expect(menuPanel).toBeVisible();

  const mobileWorkLink = menuPanel.getByRole("link", { name: /Work/ });
  await expect(mobileWorkLink).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content, JSON.stringify(dimensions)).toBe(dimensions.viewport);

  await page.keyboard.press("Escape");
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(menuPanel).toBeHidden();
  await expect(menuButton).toBeFocused();

  await menuButton.click();
  await mobileWorkLink.click();
  await expect(page).toHaveURL(/#work$/);
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(menuPanel).toBeHidden();
  await expect(page.locator("#work")).toBeFocused();

  await page.setViewportSize({ width: 320, height: 320 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();

  const shortPanel = page.locator("#mobile-navigation");
  const panelBounds = await shortPanel.boundingBox();
  expect(panelBounds).not.toBeNull();
  expect(panelBounds!.y + panelBounds!.height).toBeLessThanOrEqual(321);

  const menuEmail = shortPanel.getByRole("link", { name: "eussoueff@gmail.com" });
  await menuEmail.scrollIntoViewIfNeeded();
  await expect(menuEmail).toBeVisible();
});

test("opens the menu full-screen after the entrance animation has run", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  // Let the nav's entrance animation finish before opening the menu.
  await page.waitForTimeout(2000);
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();

  const menuPanel = page.locator("#mobile-navigation");
  await expect(menuPanel).toBeVisible();
  await expect
    .poll(async () => (await menuPanel.boundingBox())?.height)
    .toBeGreaterThanOrEqual(843);
  for (const label of ["Home", "About", "Work", "Experience", "Contact"]) {
    await expect(menuPanel.getByRole("link", { name: new RegExp(label) })).toBeInViewport();
  }
});
