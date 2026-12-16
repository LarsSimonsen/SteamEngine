---
title: Blank gaps on catalog entries and blog posts are reserved ad slots; page titles all use one h1 token
author: Lars
date: 2026-12-16
branch: gui-glowup-step4-long-tail
id: l-75b5c7ed
scope: repo
status: active
src: agent
touches:
  - src/blog/blog.css
  - src/pages/about/about.css
  - src/pages/batt/battery-drain.css
  - src/pages/coil/coil.css
  - src/pages/compare/batteries/battery-comparison.css
  - src/pages/compare/comparison-section.tsx
  - src/pages/converter/converter.css
  - src/pages/encyclopedia/encyclopedia-hub.tsx
  - src/pages/encyclopedia/encyclopedia-page.tsx
  - src/pages/encyclopedia/encyclopedia.css
---

## Decided
- Lars chose (2026-12-16) muted grey eyebrows on every page (green is for links) and one title size for every page, the catalog hub included. --se-font-size-h1 is clamp(2rem, 5vw, 3rem); pages don't set their own h1 font-size.
- Catalog values that are numbers (with an optional short unit) are set in Plex Mono with tabular digits, as calculator results; words stay in Plex Sans.

## Tried and ruled out
- Blaming the entry article's multi-column layout for the ~300 px blank gaps on mod and battery entries. They are the ad slot at the start of .encyclopedia-entry-full (min-height 250px, reserved so the page doesn't jump), like the inline slot in blog posts. The gaps only show with live API data; the browser pane can't reach the API (CORS), so measure with a Playwright script that proxies /api with the production origin.

## Watch out
- SVG presentation attributes (fill="...", stroke="...") don't resolve var(); pass token colours through style.

In the code: src/shared/ui/numeric-value.ts, src/shared/styles/site-chrome.css (--se-font-size-h1), src/pages/encyclopedia/encyclopedia.css, src/shared/ui/power-curve-graph.tsx, plan/2026-12-16_gui-glowup-step4-long-tail.md.
