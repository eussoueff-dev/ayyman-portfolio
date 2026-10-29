import { expect, test, type Page } from "@playwright/test";

import { CASE_STUDIES } from "../src/data/case-studies";
import { PORTFOLIO } from "../src/data/portfolio";

const ROUTES = ["/", "/work/autoconstruct/", "/work/miss-compete/", "/resume/"] as const;

const missingText = async (page: Page, expected: readonly string[]) => {
  const text = await page.evaluate(() => (document.body.textContent ?? "").replace(/\s+/g, " "));
  return expected.filter((value) => !text.includes(value.replace(/\s+/g, " ").trim()));
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("single Y2K design", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    const html = page.locator("html");
    expect(await html.getAttribute("data-theme"), route).toBeNull();
    await expect(page.locator(".theme-switcher"), route).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Change design theme" }), route).toHaveCount(0);
  }
});

test("palette only and no cobalt text on dark surfaces", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    const offenders = await page.evaluate(() => {
      const ALLOWED = ["0,0,0", "255,255,255", "17,17,17", "0,26,255"];
      const PATTERN = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/;
      const SKIP = "astro-dev-toolbar, img, picture, script, style";
      const parse = (value: string) => {
        const match = PATTERN.exec(value);
        if (!match) return null;
        return {
          rgb: `${match[1]},${match[2]},${match[3]}`,
          alpha: match[4] === undefined ? 1 : Number(match[4]),
        };
      };
      const describe = (element: Element) =>
        `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${
          typeof element.className === "string" && element.className
            ? `.${element.className.trim().split(/\s+/).join(".")}`
            : ""
        }`;
      const found: string[] = [];

      for (const element of Array.from(document.body.querySelectorAll("*"))) {
        if (element.closest(SKIP)) continue;
        const style = window.getComputedStyle(element);
        const values: [string, string][] = [
          ["color", style.color],
          ["background-color", style.backgroundColor],
        ];
        for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
          if (parseFloat(style[`border${side}Width`]) > 0) {
            values.push([`border-${side.toLowerCase()}-color`, style[`border${side}Color`]]);
          }
        }
        if (element instanceof SVGElement) {
          for (const property of ["fill", "stroke"] as const) {
            const value = style[property];
            if (value !== "none" && !value.startsWith("url(")) values.push([property, value]);
          }
        }
        for (const [property, value] of values) {
          const parsed = parse(value);
          if (!parsed || !ALLOWED.includes(parsed.rgb)) {
            found.push(`${describe(element)} ${property}: ${value}`);
          }
        }

        const color = parse(style.color);
        if (color && color.rgb === "0,26,255" && color.alpha === 1) {
          let ancestor: Element | null = element;
          while (ancestor) {
            const background = parse(window.getComputedStyle(ancestor).backgroundColor);
            if (background && background.alpha > 0) {
              if (background.rgb === "0,0,0" || background.rgb === "17,17,17") {
                found.push(`${describe(element)} cobalt text on dark`);
              }
              break;
            }
            ancestor = ancestor.parentElement;
          }
        }
      }
      return found;
    });
    expect(offenders, route).toEqual([]);
  }
});

test("white focus ring on cobalt and black surfaces", async ({ page }) => {
  const targets = [
    { route: "/", selectors: [".hero-bottom a", ".contact-email", ".site-footer a"] },
    { route: "/work/autoconstruct/", selectors: [".case-next a", ".site-footer a"] },
    { route: "/resume/", selectors: [".resume-back", ".resume-print"] },
  ];
  for (const { route, selectors } of targets) {
    await page.goto(route);
    await page.keyboard.press("Tab");
    for (const selector of selectors) {
      const target = page.locator(selector).first();
      await target.focus();
      expect(await target.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
      await expect(target, `${route} ${selector}`).toHaveCSS("outline-color", "rgb(255, 255, 255)");
    }
  }
});

test("Space Mono micro-copy", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of ROUTES) {
    await page.goto(route);
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [
        document.fonts.check('12px "Space Mono"'),
        document.fonts.check('700 12px "Space Mono"'),
      ];
    });
    expect(loaded, route).toEqual([true, true]);

    const microCopy =
      route === "/resume/"
        ? [".site-nav__links a", ".resume-kicker"]
        : [
            ".site-nav__links a",
            ".section-heading__meta",
            route === "/" ? ".eyebrow" : ".case-kicker",
          ];
    for (const selector of microCopy) {
      await expect(page.locator(selector).first(), `${route} ${selector}`).toHaveCSS(
        "font-family",
        /Space Mono/,
      );
    }
  }
});

test("home graphics", async ({ page }) => {
  await page.goto("/");
  for (const selector of [
    "svg.y2k-orbit",
    "svg.y2k-sparkle",
    "svg.y2k-dove",
    ".glitch-portrait__bars",
    ".typewriter-card",
    ".cobalt-banner",
    ".halftone",
    ".checker",
  ]) {
    expect(await page.locator(selector).count(), selector).toBeGreaterThan(0);
  }

  const notHidden = await page
    .locator("svg.y2k-orbit, svg.y2k-sparkle, svg.y2k-dove")
    .evaluateAll((svgs) =>
      svgs
        .filter((svg) => svg.getAttribute("aria-hidden") !== "true")
        .map((svg) => svg.getAttribute("class")),
    );
  expect(notHidden).toEqual([]);

  await expect(page.locator(".glitch-portrait__image").first()).toHaveCSS(
    "filter",
    /grayscale\(1\)/,
  );

  await page.setViewportSize({ width: 390, height: 844 });
  const facts = page.locator(".fact");
  await expect(facts).toHaveCount(4);
  for (const fact of await facts.all()) {
    await expect(fact).toBeVisible();
  }
});

test("case study and résumé graphics", async ({ page }) => {
  await page.goto("/work/autoconstruct/");
  for (const selector of [
    ".glitch-portrait__bars",
    "svg.y2k-orbit",
    ".cobalt-banner",
    ".typewriter-card",
  ]) {
    expect(await page.locator(selector).count(), `autoconstruct ${selector}`).toBeGreaterThan(0);
  }

  await page.goto("/resume/");
  for (const selector of ["svg.y2k-orbit", "svg.y2k-sparkle"]) {
    expect(await page.locator(selector).count(), `resume ${selector}`).toBeGreaterThan(0);
  }
  await page.emulateMedia({ media: "print" });
  const visibleDecor = await page
    .locator(".y2k-decor")
    .evaluateAll((elements) =>
      elements
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => element.getAttribute("class")),
    );
  expect(visibleDecor).toEqual([]);
  expect(await page.locator(".y2k-decor").count()).toBeGreaterThan(0);
});

test("renders all data-file content", async ({ page }) => {
  const { profile } = PORTFOLIO;
  const home = [
    ...profile.name.split(" "),
    profile.title,
    profile.tagline,
    profile.availability,
    profile.location,
    profile.studyStatus,
    ...profile.biography,
    ...PORTFOLIO.facts.flatMap((fact) => [fact.label, fact.value]),
    ...PORTFOLIO.expertise.flatMap((area) => [
      area.number,
      area.title,
      area.summary,
      ...area.focus,
    ]),
    ...PORTFOLIO.featuredProjects.flatMap((project) => [
      project.title,
      project.type,
      project.status,
      project.role,
      project.summary,
      ...project.stack,
    ]),
    ...PORTFOLIO.education.flatMap((entry) => [
      entry.period,
      entry.title,
      entry.organization,
      entry.description,
    ]),
    ...PORTFOLIO.achievements.flatMap((entry) => [
      entry.title,
      entry.organization,
      entry.description,
    ]),
    ...PORTFOLIO.now.flatMap((entry) => [entry.number, entry.title, entry.description]),
    PORTFOLIO.links.email.replace("mailto:", ""),
  ];
  await page.goto("/");
  expect(await missingText(page, home), "/").toEqual([]);

  for (const study of CASE_STUDIES) {
    const expected = [
      study.title,
      study.type,
      study.status,
      study.role,
      study.intro,
      study.repositoryNote,
      study.mark,
      ...study.links.map((link) => link.label),
      ...study.facts.flatMap((fact) => [fact.label, fact.value]),
      ...study.stack,
      ...study.sections.flatMap((section) => [
        section.number,
        section.eyebrow,
        section.heading,
        ...section.paragraphs,
        ...("bullets" in section ? section.bullets : []),
      ]),
    ];
    await page.goto(study.href);
    expect(await missingText(page, expected), study.href).toEqual([]);
  }
});
