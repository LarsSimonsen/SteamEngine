---
title: "Calculator pages share one panel, control and unit style; graph text keeps one on-screen size"
author: Lars
date: 2026-12-16
branch: gui-glowup-step3-calculators
id: l-c95e4c05
scope: repo
status: active
src: agent
touches:
  - src/pages/batt/battery-drain-calculator.tsx
  - src/pages/batt/battery-drain.css
  - src/pages/coil/coil-calculator.tsx
  - src/pages/coil/coil.css
  - src/pages/converter/converter-panel.tsx
  - src/pages/converter/converter.css
  - src/pages/juice/juice.css
  - src/pages/juice/juice.tsx
  - src/pages/modrange/mod-range-calculator.tsx
  - src/pages/modrange/mod-range.css
---

## Decided
- Lars chose (2026-12-16) one panel style for all eight calculators: 1.375 rem headings, 1.25 rem padding, plain borders, coloured borders only for status (Battery safety). E-liquid's per-panel top colours went.
- Lars chose an attached unit box ([ 1.3 | mm ]) for every unit; Wire Wizard keeps "(mm)" in its labels because moving it would change translated strings.
- Result values use Plex Mono with tabular digits; headline results share one style. Colour stays only for status or where it ties a value to a graph marker (Mod range upper-range midpoint).

## Tried and ruled out
- A flex unit box: in E-liquid's four-column grid the input would not shrink and pushed "mg/mL" out of the card. A grid with minmax(0, 1fr) auto works.
- Fading inactive legend toggles with opacity: it drops the text below 4.5:1. Strike-through plus a faded swatch instead.
- Sizing SVG text in viewBox units: it scales with the graph (about 10 px on desktop, 5 px on phones for the power curve).

## Watch out
- Control styles are a zero-specificity default (:where(.page-content) ...). A page rule always wins, so check a page before assuming the shared control style reaches it.
- .se-card is also used by the catalog manager and preview page; panel spacing lives on .se-panel, not .se-card.
- Graph labels are multiplied by --se-svg-scale, which SvgGraph sets from its rendered width (clamped 0.6–1.8). A new graph text rule must use calc(<px> * var(--se-svg-scale, 1)) or it will drift again. Phones still get about 9 px; a taller phone layout for the graphs would be the real fix.
- The coil heat-flux colours and the encyclopedia TFR graph (step 4) were not touched.

In the code: src/shared/styles/components.css (.se-panel, :where controls, .se-input-with-unit, .se-headline-value), src/shared/ui/svg-graph.tsx (useTextScale), src/shared/styles/svg-graph.css, src/shared/ui/power-curve-graph.css, plan/2026-12-16_gui-glowup-step3-calculators.md.
