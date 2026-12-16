import { expect, test } from "@playwright/test";

test("shows the featured projects with real links and marked placeholders", async ({ page }) => {
  await page.goto("/");
  const work = page.locator("#work");

  const autoconstruct = work.locator("article#autoconstruct");
  await expect(autoconstruct.getByRole("heading", { name: "AutoConstruct" })).toBeVisible();
  await expect(autoconstruct).toContainText("PDF document reading");
  await expect(
    autoconstruct.getByRole("link", { name: "Read AutoConstruct case study" }),
  ).toHaveAttribute("href", "/work/autoconstruct/");
  await expect(autoconstruct.getByRole("link", { name: /abbizone\.my/ }).first()).toHaveAttribute(
    "href",
    "https://abbizone.my/",
  );
  await expect(autoconstruct).toContainText("Private team repository");

  const abbizone = work.locator("article#abbizone");
  await expect(abbizone).toContainText("Role to be added");
  await expect(abbizone).toContainText("Contributions to be added");

  const java = work.locator("article#java-user-registration");
  await expect(java).toContainText("Java Swing");
  await expect(java).toContainText("NetBeans");
  await expect(java).toContainText("Repository link to be added");
  await expect(java).toContainText("Screenshot to be added");
  await expect(java).toContainText("No live demo");

  const experiments = page.locator("[data-experiments]");
  await expect(
    experiments.getByRole("link", { name: /Annotation Reviewer/ }).first(),
  ).toHaveAttribute("href", "https://eussoueff-dev.github.io/annotation-reviewer/");
  await expect(page.locator("#experience")).toContainText("WeRide Malaysia Sdn Bhd");
  await expect(page.locator("#experience")).toContainText("Dates to be added");
  await expect(page.locator("#awards")).toContainText("APEX 2026");
});

test("lists skills without percentage bars", async ({ page }) => {
  await page.goto("/");
  const skills = page.locator("#skills");
  for (const group of ["Frontend", "Backend & data", "Tools", "AI"]) {
    await expect(skills.getByRole("heading", { name: group, exact: true })).toBeVisible();
  }
  expect(await skills.innerText()).not.toMatch(/\d+\s*%/);
  await expect(skills.locator("progress, meter, [role='progressbar']")).toHaveCount(0);
});

for (const slug of ["autoconstruct", "miss-compete"]) {
  test(`${slug} retains its complete case study and navigation`, async ({ page }) => {
    await page.goto(`/work/${slug}/`);
    await expect(page.locator(".case-section")).toHaveCount(slug === "autoconstruct" ? 6 : 5);
    await expect(page.locator(".case-repository")).toContainText("Private");
    await expect(
      page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", {
        name: "Work",
        exact: true,
      }),
    ).toHaveAttribute("aria-current", "location");
    await page.getByRole("link", { name: "Back to selected work" }).click();
    await expect(page).toHaveURL(/\/#work$/);
  });
}
