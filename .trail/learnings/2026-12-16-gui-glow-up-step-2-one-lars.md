---
title: "GUI glow-up step 2: one underline current-page style, left-aligned calculator strip, blog chrome kept as a tested copy"
author: Lars
date: 2026-12-16
branch: gui-glowup-step2-shared-chrome
id: l-96b23ff0
scope: repo
status: active
src: agent
touches:
  - src/blog/generator.ts
  - src/shared/styles/site-chrome.css
  - src/shared/ui/breadcrumbs.css
  - src/shared/ui/site-footer.tsx
---

## Decided
- Lars chose (2026-12-16) for step 2 of the glow-up: one current-page style on both header bars (3px bottom indicator, top-rounded tab), replacing the filled blue pill on the calculator strip; the strip is left-aligned with the content column on desktop; the blog keeps its hand-written copy of the header/footer, brought back in line and guarded by a parity test.
- Phones get a scroll-driven edge fade on the calculator strip (CSS only, no script, no text); browsers without `animation-timeline` keep the plain scrollbar.

## Tried and ruled out
- Rendering the React header in the blog generator: it runs in Node at build time and the header reads the theme, page locale and language switcher from the browser. Not chosen.
- `--se-primary` as the strip's indicator colour: 2.65:1 on `--se-surface-raised` in the dark theme, below 3:1. Dark uses `--se-info` (3.93:1); light keeps `--se-primary` (4.54:1).

## Watch out
- Box-shadow indicators disappear in forced-colours mode; the current link needs the underline fallback in the `forced-colors` media block.
- A change to the React header or footer markup must be mirrored in `renderShell`, or the parity test fails.

In the code:
- Tokens `--se-header-*`, `--se-nav-indicator`, `--se-nav-indicator-width` and the `se-strip-fade` animation in `src/shared/styles/site-chrome.css`.
- Parity test: `src/blog/chrome-parity.test.tsx` (compares chrome class structure and link labels with `SiteLayout`).
- Spec: `plan/2026-12-16_gui-glowup-step2-shared-chrome.md`.
