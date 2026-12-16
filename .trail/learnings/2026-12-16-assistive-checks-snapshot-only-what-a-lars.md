---
title: "Assistive checks snapshot only what a screen reader lists, and a few Chrome focus quirks are handled on purpose"
author: Lars
date: 2026-12-16
branch: test/assistive-checks-phase1
id: l-7b3c7b4c
scope: repo
status: active
src: agent
touches:
  - ".agents/skills/steam-engine-cloudflare-pages-publishing/SKILL.md"
  - package.json
  - playwright.config.ts
  - src/pages/tcr/tcr-calculator.test.tsx
  - src/pages/tcr/tcr-calculator.tsx
  - tests/e2e/accessibility.spec.ts
---

## Decided
- Lars chose (2026-12-16) to automate most of the #48 assistive-technology pass as local Playwright checks in the release gate (npm run test:a11y), not in CI; NVDA speech via Guidepup only as a time-boxed trial; accessibility-tree snapshots for every page family in English plus the eight calculators in /ar.
- Snapshots are a filtered ariaSnapshot(): landmarks, headings, form controls, buttons, live regions, table names and links in header/navigation/footer only. Full ARIA snapshots include every option, URL and in-text link, so catalog additions and copy edits would break them. The catalog hub and blog index get no snapshot for the same reason.

## Tried and ruled out
- Judging Tab order from viewport coordinates: the page scrolls between stops, so positions must be page coordinates (rect + scrollY).
- Requiring focus to stay on dialog elements on every Tab: after a native modal dialog's last control Chrome moves focus to its own toolbar (the page sees document.body), then back. That is correct; only focus on a page element outside the dialog is a failure.

## Watch out
- Chrome does not scroll a read-only <textarea> into view when Tab focuses it (an editable one is scrolled). The TCR CSV box scrolls itself in on focus; any new read-only textarea needs the same.
- An <aside> used for a note becomes a second, unnamed complementary landmark next to the ad slot; use a paragraph or div for notes.

In the code: tests/e2e/assistive-structure.spec.ts, tests/e2e/assistive-pages.ts, tests/e2e/page-setup.ts, playwright.config.ts (snapshotPathTemplate without platform suffix), src/pages/tcr/tcr-calculator.tsx, plan/2026-12-16_a11y-automate-at-checks.md.
