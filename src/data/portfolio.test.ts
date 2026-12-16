import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { CASE_STUDIES } from "./case-studies";
import { NAVIGATION, PORTFOLIO } from "./portfolio";

const WORK_ASSETS = path.resolve(__dirname, "../assets/work");

describe("portfolio content", () => {
  it("contains only Ayyman's verified public identity and links", () => {
    expect(PORTFOLIO.profile).toMatchObject({
      name: "Ayyman Eussoueff",
      title: "Software Developer",
      status: "Developer in progress",
      location: "Kuala Lumpur, Malaysia",
      institution: "Politeknik Ungku Omar",
      availability: "Open to work and internships",
      positioning:
        "I build digital experiences, explore emerging technologies and turn ideas into working products.",
    });
    expect(PORTFOLIO.links).toEqual({
      email: "mailto:eussoueff@gmail.com",
      github: "https://github.com/eussoueff-dev",
      linkedin: "https://www.linkedin.com/in/ayyman-eussoueff-ab446b2b8/",
      site: "https://ayyman.my",
    });
  });

  it("navigates to the five homepage sections with unique anchors", () => {
    expect(NAVIGATION.map(({ label }) => label)).toEqual([
      "Home",
      "About",
      "Work",
      "Experience",
      "Contact",
    ]);
    const hrefs = NAVIGATION.map(({ href }) => href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.every((href) => /^\/#[a-z][a-z-]*$/.test(href))).toBe(true);
    expect(NAVIGATION.every(({ href, section }) => href === `/#${section}`)).toBe(true);
  });

  it("lists the three featured projects in order", () => {
    expect(PORTFOLIO.projects.map(({ title }) => title)).toEqual([
      "AutoConstruct",
      "ABBIZONE",
      "Java User Registration System",
    ]);
  });

  it("leaves unconfirmed details empty rather than inventing them", () => {
    const [, abbizone, java] = PORTFOLIO.projects;
    expect(abbizone?.role).toBeNull();
    expect(abbizone?.contributions).toBeNull();
    expect(java?.role).toBeNull();
    expect(java?.repository).toBeNull();
    expect(java?.live).toBeNull();
    expect(java?.image).toBeNull();
    expect(java?.stack).toEqual(["Java", "Java Swing", "NetBeans"]);

    const weride = PORTFOLIO.experience.find(({ organization }) =>
      organization.startsWith("WeRide"),
    );
    expect(weride).toMatchObject({
      role: "Annotation Corrector — Video Annotation",
      organization: "WeRide Malaysia Sdn Bhd",
      period: null,
    });
  });

  it("points every project screenshot at a file that exists", () => {
    const images = [...PORTFOLIO.projects, ...PORTFOLIO.experiments].flatMap(({ image }) =>
      image === null ? [] : [image],
    );
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      expect(fs.existsSync(path.join(WORK_ASSETS, image)), image).toBe(true);
    }
  });

  it("links only to case studies that exist", () => {
    const studies = new Set(CASE_STUDIES.map(({ href }) => href));
    const linked = [...PORTFOLIO.projects, ...PORTFOLIO.experiments]
      .map(({ caseStudy }) => caseStudy)
      .filter((href) => href !== null);
    expect(linked.length).toBeGreaterThan(0);
    for (const href of linked) expect(studies.has(href), href).toBe(true);
  });

  it("ties every skill to a project or marks it as coursework, without percentages", () => {
    const evidence = new Set([
      ...PORTFOLIO.projects.map(({ title }) => title),
      ...PORTFOLIO.experiments.map(({ title }) => title),
      "WeRide",
      "Every project",
      "Exploring",
    ]);
    for (const group of PORTFOLIO.skills) {
      for (const item of group.items) {
        expect(item.name).not.toMatch(/\d+\s*%/);
        for (const source of item.evidence) expect(evidence.has(source), source).toBe(true);
      }
    }
  });

  it("keeps the verified case studies, awards and résumé links", () => {
    expect(CASE_STUDIES.map(({ title, slug, href }) => ({ title, slug, href }))).toEqual([
      { title: "AutoConstruct", slug: "autoconstruct", href: "/work/autoconstruct/" },
      { title: "Miss-Compete", slug: "miss-compete", href: "/work/miss-compete/" },
    ]);
    expect(PORTFOLIO.achievements.map(({ organization }) => organization)).toEqual([
      "APEX 2026 · Applied Project Excellence Exhibition",
      "ICE II JTMK 2026",
      "SIC-16 2026 · UiTM Perlis",
    ]);
    expect(PORTFOLIO.resumeUrl).toBe("/resume/");
    expect(PORTFOLIO.resumePdfUrl).toBe("/ayyman-eussoueff-resume.pdf");
  });
});
