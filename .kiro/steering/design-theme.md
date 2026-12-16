# Organic editorial theme

- Palette: deep forest `#08110c`–`#13241a`, dark olive `#1d2215`–`#4d5536`, warm cream `#ece4d2`, paper `#f4f1e9`, muted grey `#535a50`, and a small lime accent `#d8f34a`. Tokens live in `src/styles/global.css`.
- Typography: Instrument Serif (editorial headings, italic emphasis) and Instrument Sans Variable (body, condensed capitals for the hero and contact headlines). Space Mono only on the résumé sheet.
- Surfaces: full-bleed WebGL corridor scene behind dark sections (`src/scripts/scene.ts`), paper panels with large rounded tops, a fine grain overlay. No glassmorphism, glows or heavy gradients.
- Navigation: floating pill bar with a lime indicator for the active section; full-screen menu below 44rem.
- Motion: GSAP + ScrollTrigger + Lenis in `src/scripts/motion.ts`. Pre-animation states apply only under `html.motion`; everything is visible without JavaScript and with reduced motion.
- Content: only facts from `src/data/portfolio.ts`. Missing details show as dashed "to be added" placeholders, never invented.
