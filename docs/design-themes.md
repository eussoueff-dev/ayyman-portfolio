# Design — "Overgrown corridor"

This file describes the current design. Earlier directions are recorded in
[redesign-review.md](redesign-review.md) (editorial, 2026-10-21) and in git history (Y2K collage,
2026-10-29).

## Audit summary (2026-12-16)

- **Stack:** static Astro 7 site, TypeScript, no CSS framework. The React integration and the
  ThreeUI / three / simple-icons packages are installed but no page imports them. Vitest covers
  content invariants; Playwright covers routes, layout, navigation, the résumé and its PDF.
- **Routes:** `/`, `/resume/`, and two generated case studies under `/work/[slug]/`
  (AutoConstruct, Miss-Compete).
- **Content:** `src/data/portfolio.ts` (profile, links, education, awards, current focus) and
  `src/data/case-studies.ts` (two evidence-based case studies). Email, GitHub and LinkedIn are real.
- **Hosting:** the repository's GitHub homepage points at Vercel; there is no host config file,
  so Vercel's Astro auto-detection and the static `dist/` output are kept unchanged.
- **Kept:** routes, data files, résumé page and its checked-in PDF, case-study content, skip link,
  canonical URLs, reduced-motion handling and the no-JavaScript reading path.

## Implementation plan

1. Rewrite the design tokens (forest, olive, cream, off-white, grey, one lime accent), self-host
   Instrument Serif and Instrument Sans, and replace the Y2K styles and components.
2. Floating pill navigation with a sliding active-section indicator and a full-screen mobile menu.
3. Home page sections: hero, about, work, experience, skills, contact, footer. Content comes from
   the data files; anything not yet supplied is shown as an explicit "to be added" placeholder.
4. Hero environment: a small raw-WebGL shader of a corridor of overgrown arches, with light
   shafts, dust and lime arch lines, after the reference video's overgrown train interior (an
   original procedural scene, no photo). Scrolling moves the camera down the corridor. No video
   file, no three.js; one still frame for reduced motion, a CSS fallback without WebGL, lower
   resolution on small screens, paused when off-screen or in a background tab.
5. Motion with GSAP + ScrollTrigger and Lenis smooth scrolling; every animation is skipped under
   `prefers-reduced-motion`, and all content stays visible without JavaScript.
6. Restyle the case-study and résumé pages to the same system (the résumé print sheet and PDF are
   unchanged).
7. Update tests and docs; QA at 320 / 390 / 768 / 1024 / 1440 px.

## Verification (2026-12-16)

- `npm run lint`, `npm run check` (0 errors, 0 warnings, 0 hints), `npm test` (9 unit tests),
  `npm run build` (4 pages) and `npm run test:e2e` (23 Playwright tests) pass.
- Screenshots reviewed at 320, 390, 768, 1024 and 1440 px for the home page, both case studies
  and the résumé, with motion on and with reduced motion. No horizontal overflow at any width.
- Covered by tests: section headings and real contact links, the active-section indicator, the
  mobile menu (Escape, focus return, short viewports), no-JavaScript reading, reduced motion,
  marked placeholders for unconfirmed details, case-study navigation, the résumé PDF and print
  mode, and that every internal link and anchor resolves.
- External links (abbizone.my, Annotation Reviewer, Deriv Shield, the GitHub profile and
  repositories) returned HTTP 200. LinkedIn refuses automated requests (HTTP 999), so its URL is
  carried over unchanged rather than re-checked.
- Console: no errors or warnings from the site. Headless captures log a SwiftShader "GPU stall
  due to ReadPixels" notice, which comes from the screenshot itself.
- Payload: the motion script (GSAP, ScrollTrigger, Lenis) is about 52 kB gzipped; the WebGL scene
  is 9 kB. Screenshots ship as responsive WebP, 4–67 kB each.
