---
title: "NVDA speech checks with Guidepup, and what NVDA hears that the DOM checks don't"
author: Lars
date: 2026-12-19
branch: test/nvda-guidepup-trial
id: l-668cfce0
scope: repo
status: active
src: agent
touches:
  - "src/shared/ui/numeric-input.tsx#useErrorDescription"
  - "src/shared/ui/form-fields.tsx#NumericField"
  - package.json
---

## Decided
- Lars chose (2026-12-19) to run the phase 3 NVDA trial on fraktal, not treskverk: treskverk is the living-room HTPC, NVDA there would need von_v's console session (SSH sessions have no desktop) and would speak through the AVR. The trial worked, so `npm run test:nvda` exists; it is run by hand, not in `test:a11y` or CI.
- `@guidepup/playwright` stays on 0.19.x while the repo is on Playwright 1.61: 0.20 and later need Playwright 1.62.1 or newer.
- Number fields always set `aria-invalid` (false when our own checks pass). Without it Chrome exposes a value off the input's `step` (a calculated 0.74 with step 0.1) as an invalid entry, and NVDA reads it so. Our validation ignores step on purpose.
- An error that appears while its field has focus (Enter, or the field's own blur handler on Tab) is linked with `aria-describedby` only once focus has moved on (`useErrorDescription`). NVDA reads a description that changes on the focused field by itself, so with the alert it was spoken twice. The alert stays, because other screen readers do not read description changes.

## Tried and ruled out
- Typing with Guidepup's `nvda.type` and `nvda.press`: digits came out as "num lock on" and Tab left the page. Input goes through Playwright's keyboard.
- Reading `nvda.spokenPhraseLog()` after page actions: Guidepup records only while one of its own commands runs, so live-region speech was missing. Wrap page actions in `nvda.capture()`.
- Moving the field's alert out of its `<label>` (as NumericInput does): NVDA still spoke the error twice. The description change was the cause, not the label.

## Watch out
- Never call `nvda.*` inside `nvda.capture()`: Guidepup's commands share one queue, so the run hangs until the test timeout.
- The phase 2 DOM announcement checks count page changes, not speech, so they passed with both bugs above. Changes to how fields announce errors should also be run through `npm run test:nvda`.
- NVDA reads ">" as "greater"; the spec's `asSpoken` maps page text to NVDA's default symbol speech.
