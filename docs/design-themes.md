# Portfolio design: Y2K Cyberpunk Brutalist

The portfolio has one design: a Y2K Cyberpunk Brutalist collage built with plain CSS and inline SVG. It replaces the five-theme editorial layout recorded in [the 2026-10-21 redesign review](redesign-review.md).

## Palette and contrast

| Token      | Value     | Use                                               |
| ---------- | --------- | ------------------------------------------------- |
| `--cobalt` | `#001aff` | Accent blocks, banners, glitch bars, hard shadows |
| `--black`  | `#000000` | Text, borders, slabs, nav and footer              |
| `--white`  | `#ffffff` | Page, cards, text on dark and cobalt surfaces     |
| `--slate`  | `#111111` | Cards inside black slabs, résumé body text        |

Muted text is `rgba(0, 0, 0, 0.72)` on light surfaces and `rgba(255, 255, 255, 0.76)` on dark ones, so every computed color stays inside the palette. The older token names (`--paper`, `--color-ink`, `--color-muted`, `--color-accent`, `--color-line`, `--color-line-strong`, `--heading-font`) are kept and remapped in `src/styles/global.css`.

Contrast rules:

- Text on cobalt is always white.
- Text on white is black, or cobalt (8.1:1).
- Cobalt text never sits on black or slate. Dark surfaces (the header, the expertise and contact slabs, the case-study panel, the résumé controls and the footer) set local inverse tokens, so cobalt only appears there as a background block with white text.
- `color-mix()` and named non-palette colors are not used.

`tests/y2k-theme.spec.ts` checks every computed color on all four routes against the palette and reports any cobalt text on a black or slate surface.

## Typography

- `--font-mono`: `"Space Mono", "Courier New", monospace` for micro-copy, nav links, buttons, kickers, chips, facts and typewriter cards.
- `--font-display`: `"Arial Black", "Helvetica Neue", Arial, sans-serif` for uppercase headings.
- `--font-body`: `"Helvetica Neue", Arial, sans-serif` for long paragraphs.

Space Mono is self-hosted from `@fontsource/space-mono@5.3.0` (SIL Open Font License 1.1, see `THIRD_PARTY_NOTICES.md`). `BaseLayout.astro` imports the 400 and 700 weights, and Vite bundles the woff2 files into `dist/_astro`, so the site makes no external font requests.

## Patterns, components and layers

Pattern tokens live in `global.css`: `--halftone` (black dots, `--halftone-size: 10px 10px`), `--halftone-light` (white dots for dark surfaces) and `--checker` (`--checker-size: 16px 16px`). The `.halftone`, `.halftone--light` and `.checker` utilities apply them.

`src/styles/y2k.css` holds the shared primitives: `.y2k-decor`, the fixed `.y2k-backdrop`, `.typewriter-card` (plus `--dark` and `__label` with a blinking caret), `.cobalt-banner` (with a `--tilt` custom property), `.shape-block` and its variants, the `.glitch-portrait` layers, and the SVG sizing. Page layout stays in `home.css`, `case-study.css`, `navigation.css`, `technology-constellation.css` and the scoped style in `resume.astro`.

The inline SVG components are in `src/components/y2k/`:

- `Sparkle.astro`: a 4-point Y2K star (`class`, `size`).
- `OrbitRings.astro`: 1px wireframe orbit rings with `vector-effect="non-scaling-stroke"`.
- `Dove.astro`: a bird silhouette in flight.
- `GlitchPortrait.astro`: the grayscale cutout portrait (`src`, `alt`, `variant` `hero` or `stamp`, `loading`, `fetchpriority`).

Every SVG uses `currentColor` and has `aria-hidden="true"` and `focusable="false"`. Every decorative wrapper carries `.y2k-decor` (`pointer-events: none`) and `aria-hidden="true"`.

Layers use `--z-0` (backdrops and pattern plates), `--z-10` (content and images), `--z-20` (glitch slices, glitch bars and the fixed header) and `--z-30` (sparkles, labels and the skip link). Collage components use `isolation: isolate`, so each 0–30 stack stays local.

`GlitchPortrait` stacks a halftone plate (z-0), the real image in `grayscale(1) contrast(1.15)` with a polygon cutout (z-10), a duplicate `alt=""` image clipped to one horizontal band and shifted sideways (z-20), cobalt bars cut into three horizontal bands by one `clip-path` (z-20), and a slot for z-30 sparkles. The home hero uses the `hero` variant. Each case-study panel shows a small `stamp` variant.

## Motion

The glitch bars, the backdrop orbit, the sparkle twinkle and the typewriter caret animate only inside `@media (prefers-reduced-motion: no-preference)`. The global reduced-motion rule also forces `animation: none`. `src/scripts/reveal.ts` and its fade-in reveal rules are unchanged.

## Print and forced colors

`y2k.css` hides `.y2k-decor` and `.y2k-backdrop` in print and hides `.y2k-decor` under `forced-colors: active`. The forced-colors block in `global.css` maps the palette tokens to system colors, and the hero name uses no filter or transparent text fill.

On `/resume/` the black controls bar, the cobalt frame shadow (inside `@media screen`) and the decorative banner, orbit, sparkle and dove are screen-only. The printed sheet uses `#111` body text, `#000` headings and rules, and black links. Its kicker, section headings and meta lines use Space Mono, and the body stays Arial so the A4 page fits on one page.

## Removed theme switcher

The five-theme switcher, its popover, the motion pause button and the inline no-flash script were removed, and `<html>` no longer has `data-theme` or `data-motion`. Saved `portfolio-theme` and `portfolio-motion` localStorage keys from earlier visits are ignored. Operating-system reduced motion is still honored.

## Résumé PDF

`public/ayyman-eussoueff-resume.pdf` is generated from the `/resume/` print stylesheet. After changing the résumé print styles, run `npm run resume:pdf` and commit the PDF. The script builds the site, renders the page offline in Chrome, and serves fonts, SVG and WebP files with their real content types so Space Mono embeds. To confirm a one-page PDF with Space Mono, run:

```sh
node -e "const b=require('fs').readFileSync('public/ayyman-eussoueff-resume.pdf','latin1');console.log('pages='+(b.match(/\/Type\s*\/Page[^s]/g)||[]).length,'spaceMono='+/SpaceMono/.test(b))"
```

It should print `pages=1 spaceMono=true`.

## Verification

```sh
npm run lint
npm run check
npm test
npm run build
npm run format:check
npx playwright test --reporter=line --workers=2
```

`tests/y2k-theme.spec.ts` covers the single design, the palette and contrast, Space Mono, the home, case-study and résumé graphics, and that every data-file field is rendered. `tests/layout-review.spec.ts` captures the home page, both case studies and the résumé at 320, 390, 768, 1024 and 1440 px, and checks for text overflow and horizontal scrolling.

[ThreeUI provenance](threeui-provenance.md) remains a historical record. Those renderers are not mounted.
