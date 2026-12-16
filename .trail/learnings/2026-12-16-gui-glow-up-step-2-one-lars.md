---
title: "GUI glow-up step 2: current calculator is a tab, left-aligned calculator strip, blog chrome kept as a tested copy"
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
- Lars chose (2026-12-16) for step 2 of the glow-up: the filled blue pill on the calculator strip is replaced by a tab: the current calculator is page-coloured, outlined in `--se-border` on top and sides and open at the bottom so it joins the page, while the other calculators are plain text links. The blue bar keeps a 3px bottom indicator, because a tab there would open into the calculator strip and suggest the strip belongs to that link; the strip is left-aligned with the content column on desktop; the blog keeps its hand-written copy of the header/footer, brought back in line and guarded by a parity test.
- Phones get a scroll-driven edge fade on the calculator strip (CSS only, no script, no text); browsers without `animation-timeline` keep the plain scrollbar.

## Tried and ruled out
- Rendering the React header in the blog generator: it runs in Node at build time and the header reads the theme, page locale and language switcher from the browser. Not chosen.
- A tab marked by its fill alone: page colour against the strip is 1.14:1 (dark) and 1.09:1 (light), below the 3:1 a state indicator needs. The `--se-border` outline (3.52:1 to 3.85:1) carries the state.
- A 3px underline on the strip (the first version): Lars wanted the current calculator to look like a tab. `--se-primary` would also have failed there in dark (2.65:1).

## Watch out
- Box-shadow indicators disappear in forced-colours mode; the current link needs the underline fallback in the `forced-colors` media block.
- The tab covers the header's bottom border only because the calculator list has `margin-bottom: -1px` and no fixed height; `height: 100%` on the list stops the overlap. The list scrolls, so strip links draw their focus ring inset (`outline-offset: -2px`), or the bottom of the ring is clipped.
- A change to the React header or footer markup must be mirrored in `renderShell`, or the parity test fails.

In the code:
- Tokens `--se-header-*`, `--se-nav-indicator-width`, the tab rules on `.site-nav__calculator-link` and the `se-strip-fade` animation in `src/shared/styles/site-chrome.css`.
- Parity test: `src/blog/chrome-parity.test.tsx` (compares chrome class structure and link labels with `SiteLayout`).
- Spec: `plan/2026-12-16_gui-glowup-step2-shared-chrome.md`.
