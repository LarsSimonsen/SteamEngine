---
title: "In contrast themes and live-region checks, compare what is seen and heard, not what is set"
author: Lars
date: 2026-12-17
branch: test/assistive-checks-phase2
id: l-71c0141f
scope: repo
status: active
src: agent
touches:
  - plan/2026-12-16_a11y-automate-at-checks.md
  - src/pages/coil/coil-calculator.tsx
  - src/pages/coil/coil.css
  - src/pages/compare/batteries/battery-comparison.css
  - src/pages/converter/converter-panel.tsx
  - src/pages/encyclopedia/encyclopedia.css
  - src/pages/juice/juice.css
  - src/pages/modrange/mod-range-calculator.tsx
  - src/pages/tcr/tcr-calculator.tsx
  - src/shared/styles/components.css
---

## Decided
- Phase 2 of the #48 automation (2026-12-17) checks announcements by recording live-region text changes with a MutationObserver, zoom as 320 px and 640 px viewports (what 400 % and 200 % zoom of a 1280 px window lay out), text spacing with the WCAG 1.4.12 overrides, and Windows contrast themes with Chrome's forced-colours emulation. All local, in the release gate.

## Tried and ruled out
- Comparing set styles in forced colours: Chrome keeps an author background's alpha (a black at 0.835 over black), so "transparent" and "almost opaque black" differ as strings but look identical. Compare the background actually seen, by colour without alpha.
- A shared forced-colours rule for pressed buttons without !important: the pages' own pressed styles are more specific and win, and forced colours then replace their colours with the plain button look.
- Showing a NumericInput error through a role=alert on the copy inside the label: that copy is aria-hidden to keep it out of the accessible name, and aria-hidden kills the alert. The alert is a portal into document.body instead.

## Watch out
- Chrome emulation does not force SVG fill and stroke, so graph curves keep author colours; check their contrast against the forced background.
- Chrome lays out the content of a closed <details>, so its menu items have real boxes; skip them in geometry checks.
- Forced colours drop box shadows: a focus ring, a selected state or a marker bar drawn only with box-shadow disappears in contrast themes.
- An alert for a calculation error appears as soon as the result arrives, also mid-typing (Mod range); choose test values whose intermediate keystrokes stay valid.

In the code: tests/e2e/assistive-announcements.spec.ts, assistive-zoom.spec.ts, assistive-forced-colors.spec.ts, src/shared/ui/numeric-input.tsx, src/shared/ui/result-announcement.tsx (data-result-summary), src/shared/styles/components.css, plan/2026-12-16_a11y-automate-at-checks.md.
