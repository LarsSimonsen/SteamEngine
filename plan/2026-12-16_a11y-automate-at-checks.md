# Automating the assistive-technology checks (#48)

Issue #48 asks for a manual pass with NVDA, Narrator, Magnifier, zoom, contrast themes and the text-spacing
bookmarklet on every page family. Most of that script checks things a browser test can see: the accessibility
tree, focus, layout at large zoom, forced colours, and live-region text. This plan turns those parts into
Playwright tests that run before every release. What is left for a person is a short NVDA listen-through,
which no test can replace.

## Current state

- `tests/e2e/accessibility.spec.ts` runs axe with the WCAG 2.2 A and AA tags on 23 English pages in both
  themes and 14 pages in each of the 25 other locales (396 tests). Since #54 none of it runs in CI; it runs
  locally as the release gate (`npm run test:a11y`), with `tests/e2e/live-api.ts` forwarding API calls. Tests
  tagged `@static` don't call the calculation API and can run on their own (`test:a11y:static`).
- The October audit (#51) did a one-off keyboard walk on 22 pages and a reflow check at 320 px. Neither is a
  test.
- `@playwright/test` is 1.61, so `toMatchAriaSnapshot`, `page.emulateMedia({ forcedColors })`, keyboard
  input and viewport changes are all available. No new dependency is needed for phases 1 and 2.

## Page families and locales

As #48 lists them: home, the eight calculators (`/ohm`, `/coil`, `/wirewiz`, `/batt`, `/modrange`, `/juice`,
`/converter`, `/tcr`), the catalog hub and one detail page of each kind, the three comparison pages, the blog
index and one post, about and privacy. The behaviour checks (keyboard, announcements, zoom, contrast themes,
text spacing) run in English, `/ar` (right to left) and `/nb`. The accessibility-tree snapshots cover every
family in English, plus the eight calculators in `/ar`. English-only pages run in English only.

## Phase 1: structure and keyboard (`tests/e2e/assistive-structure.spec.ts`)

1. **Accessibility tree snapshots** stand in for NVDA's headings, landmarks and form-field lists. For each
   family in English and each calculator in `/ar`, `expect(page.locator("body")).toMatchAriaSnapshot()` against a committed snapshot of the
   landmarks, the heading outline and every form control with its name and role. Snapshots are taken with
   results present, since calculators render their result panels after the first calculation. They change
   only when the page structure changes; an intended change is accepted with `--update-snapshots` and reviewed
   in the diff like any other.
2. **Heading outline rules** that a snapshot alone would not enforce: exactly one `h1`, no skipped levels, and
   every landmark named once.
3. **Keyboard-only completion.** For each calculator, change the main inputs with the keyboard only (Tab,
   type, arrow keys on selects and sliders, Enter or Space on buttons) and check that:
   - the result changes;
   - focus is always visible (a non-zero outline or box shadow on `document.activeElement`) and on screen;
   - the Tab order follows the visual order (each stop's top or left edge does not jump backwards within a
     panel);
   - dialogs (battery and mod managers, the API error dialog) take focus, keep it, close on Escape and
     give it back.

### Phase 1 as built (2026-12-16)

- `tests/e2e/assistive-structure.spec.ts`, with the page lists in `assistive-pages.ts` and the page setup shared
  with the axe sweep in `page-setup.ts`. 76 tests, about 11 seconds.
- **Snapshots** come from `ariaSnapshot()` filtered to what a screen reader's lists show: landmarks, headings,
  form controls, buttons, live regions, tables (name only) and links in the header, navigation and footer. Text,
  options, URLs and in-text links are left out, so content and catalog changes don't break them. 27 snapshots
  (every family in English, the calculators in `/ar`) in `assistive-structure.spec.ts-snapshots/`, without the
  platform suffix (`snapshotPathTemplate` in `playwright.config.ts`).
- The catalog hub and the blog index get the heading and landmark rules but no snapshot, because their headings
  grow with the catalog and the blog.
- **Landmark rule:** exactly one top-level banner, main and contentinfo; landmarks of the same role must all
  be named, with different names.
- **Focus order rule:** within one panel, focus may move down, along a row, or up into the next column; moving
  up without moving forward in the reading direction fails. Positions are page coordinates, since the page
  scrolls between stops.
- **Modal dialogs:** after the last control, Chrome moves focus to its own toolbar (the page sees the body)
  and then back into the dialog. That counts as staying in the dialog; landing on a page element does not.
- **Found and fixed on TCR:** the Wire Wizard note was an unnamed `<aside>` (a second, unnamed complementary
  landmark next to the ad slot); it is now a paragraph. The read-only CSV box was not scrolled into view when
  Tab focused it, a Chrome behaviour for read-only text areas, so in Arabic focus went below the fold; it now
  scrolls itself into view on focus.
- **Proven by breaking things on purpose:** an h2 turned into h4, focus outlines removed from the Ohm's law
  fields, the Values fields shown in reverse order, the manager dialogs not returning focus, and the Values
  region losing its name each failed the expected tests in every locale, and nothing else.
- `npm run test:assistive` runs the new specs; `npm run test:a11y` (the release gate) runs them with the axe
  sweep. None of it runs in CI.

## Phase 2: announcements, zoom, contrast themes and text spacing

1. **Announcements** (`assistive-announcements.spec.ts`). After a keyboard edit, the shared result
   announcement (#36) holds exactly one short summary, it changes only after typing stops, and it is empty on
   page load. An invalid value puts a text error next to the field and ties it to the field with
   `aria-describedby` (#34). A calculation error is announced once (#38's double-announcement case). These
   tests read the live regions' text; they check what is offered to a screen reader, not what it says.
2. **Zoom and reflow** (`assistive-zoom.spec.ts`). Each family at a 320 CSS px viewport and at 1280 px with
   200 % and 400 % zoom: no horizontal page scrolling, no element clipped by its container (`scrollWidth` vs
   `clientWidth` on text containers, as in the E-liquid fix in #57), and the main controls still reachable.
   This also covers Magnifier, which only enlarges what the page already does at those sizes.
3. **Windows contrast themes** (`assistive-forced-colors.spec.ts`). With
   `page.emulateMedia({ forcedColors: "active" })` in dark and light, check that focus indicators, pressed
   toggle buttons, the calculator tab, comparison differences and graph lines are still distinguishable
   (computed outline, border or a system colour differs from the background). Run axe in that mode too.
4. **Text spacing** (in the zoom spec). Inject the WCAG 1.4.12 overrides (line height 1.5, paragraph spacing
   2 em, letter spacing 0.12 em, word spacing 0.16 em) and apply the same clipping check.

Tests that don't call the API get the `@static` tag, as in the axe sweep (see decision 1 on CI).

### Phase 2 as built (2026-12-17)

- Three specs, 185 tests, about 55 seconds together; `npm run test:a11y` runs them with the rest (657 tests).
  None is tagged `@static`: none of it runs in CI, so the tag would mean nothing here.
- **Announcements** (`assistive-announcements.spec.ts`, 72 tests: the calculators in English, `/ar` and `/nb`).
  A MutationObserver records every live region's text as it changes, nested regions separately, alerts added
  with text included. On load: nothing for two seconds after the network settles. After typing a valid value one
  key at a time (at least two keys): nothing while typing, then exactly one announcement, which is the result
  summary, at least 900 ms after the last key; the test waits up to 10 s for the live API. TCR
  has no summary (its results are a table), so it only must not announce more than once. After an invalid value
  and Tab, both straight away and after a two-second pause (which lets the page calculate and commit the value):
  the field is `aria-invalid` and described by visible text, that text is announced once, and no result summary
  is announced. A note that the results keep the last valid value may follow the error. The recorder starts
  after the page has loaded and follows text changes, so an alert shown by toggling `hidden` or a class would
  not be seen; none of the calculators does that today.
- **Zoom, reflow and text spacing** (`assistive-zoom.spec.ts`, 87 tests: every family in English and the
  calculators in `/ar`, at 320 px and 640 px wide and with the WCAG 1.4.12 overrides at 1280 px). Fails when the
  page scrolls sideways, when visible content runs off the screen, is cut off by a clipping ancestor or spills
  out of its own box (a word too long for it), or is cut off at the bottom of a box that clips. A deliberate
  line clamp (the catalog card summaries, with an ellipsis) is allowed. Content inside a container that scrolls on its own is allowed;
  visually hidden text and the content of a closed `<details>` (which Chrome lays out) are skipped.
- **Contrast themes** (`assistive-forced-colors.spec.ts`, 26 tests: the calculators, the catalog hub, a material
  entry and the three comparisons with two entries chosen, in a dark and a light theme). Compares what forced
  colours leave of an element's look (colour, the background actually seen, weight, decoration, borders,
  outline): a pressed toggle against the nearest unpressed one (switches that name their state, and legend
  toggles, are left out), the current calculator tab against another,
  a differing comparison row's header against a matching one. Graph curves need 3:1 against the background and
  must differ from each other within a graph. Every Tab stop up to the footer needs an outline, since forced
  colours drop box shadows; an outline on the field's label or parent counts. Axe runs in the same mode.
- **Fixed, found by these checks:**
  - Mod range made its whole results panel a live region, so it was read out on load and with every change,
    and its "Calculating…" note was a status announced on every key press.
  - Number inputs that show their own error text (Wire Wizard and others using `NumericInput` directly) never
    announced it; the error now also goes to an alert outside the field's label.
  - Coil wrapping calculated with values above a field's maximum, so an invalid wire diameter announced a
    result for it; values above the maximum now leave the results on the last valid value.
  - The Converter's error and TCR's temperature-list error were not tied to their fields. The Converter also
    calculated a value again when it committed it after a pause, so an error was announced twice.
  - A number field kept its error after the page put a valid value back (Coil's target resistance).
  - Coil's length maxima were millimetres in inches too, so 1 in (25.4 mm) passed a 5 mm limit.
  - A result that arrived after an earlier summary had been announced was never announced.
  - The result summary did not restart its wait when typing went on without the results changing.
  - Long source domains overflowed catalog entries at 320 px; a long Coil result label was squeezed under
    its value with text spacing; the E-liquid "Percentage" heading spilled out of its column.
  - In contrast themes, selected toggle buttons (Wire Wizard views and units, catalog filters) looked like the
    others, and comparison differences lost their marker bar (a box shadow).
- **Proven on deliberately broken pages:** the fixes above failed the checks before they were made. Injected
  faults that failed as expected: a clipping field, a heading pushed off screen, a label cut off inside its box,
  focus shown only by a box shadow, a faint graph curve, and the current calculator tab unmarked. No graph draws
  two curves at once today, so the "curves look the same" rule has not met a real case.
- **Not fixed, outside these checks:** Mod range shows a calculation error as an alert as soon as the result
  for a value arrives, also for a value the user is still typing; TCR's error messages are English only, and its
  base-resistance and calculation errors are not tied to a field. Calculators calculate as you type, so when a
  value goes over a maximum, the results stay on the last valid prefix (typing 12 into a 5 mm field leaves the
  results at 1 mm) while the field shows the error.

## Phase 3: NVDA speech trial (optional)

[Guidepup](https://github.com/guidepup/guidepup) drives NVDA on Windows from Playwright (`@guidepup/playwright`
gives tests an `nvda` fixture) and records what NVDA speaks. It needs NVDA installed and a real desktop
session, is slower than the other tests, and Narrator has no equivalent.

- First, a time-boxed trial on fraktal: install the current `@guidepup/setup` and `@guidepup/playwright`,
  check that they work with the installed NVDA and Playwright 1.61, and run one flow. If it doesn't work
  reliably within that time box, drop this phase; phases 1 and 2 stand on their own.
- If it works: three flows only, Ohm's law, Battery drain and one comparison page, as #48 lists for Narrator.
  Check that the spoken output contains the expected field names, the result summary once, and the error
  text. Put them in their own `npm run test:nvda`, run by hand before releases that change those pages, not
  in the release gate.

### Phase 3 as built (2026-12-19)

- The trial worked on fraktal, with the same speech on repeated runs. `tests/nvda/speech.nvda.spec.ts` has 3 tests,
  about a minute together, under `playwright.nvda.config.ts` (one worker, a visible Chromium). `npm run test:nvda`
  runs them; neither `test:e2e` nor `test:a11y` includes them.
- **Versions:** `@guidepup/playwright` 0.19.1 with `@guidepup/guidepup` 0.41. Later `@guidepup/playwright`
  releases need Playwright 1.62.1 or newer. Guidepup drives its own NVDA build (2026.3.2), downloaded by
  `npx @guidepup/setup install nvda` to `%LOCALAPPDATA%\guidepup`, not the installed NVDA; `setup` does nothing
  on Windows.
- **Checks:** Ohm's law: the first two headings, then Voltage is read with its name, a valid value's summary is
  spoken once, and after an invalid value and Tab the error is spoken once, the next field (Current, 1.68 A
  against a step of 0.1) is not read as invalid, and going back reads Voltage as invalid with its error. Battery
  drain: the same on Output power. Battery comparison: NVDA finds the Electrical table, and moving between
  cells reads the row header going down and each battery's name going across.
- **How it drives NVDA:** typing through Guidepup (`nvda.type`, `nvda.press`) sent Num Lock messages instead of
  digits and Tab left the page, so input goes through Playwright's keyboard. Guidepup records speech only while
  one of its own commands runs, so page actions are wrapped in `nvda.capture()`, which must not call `nvda`
  inside it (the commands share one queue, so it waits forever). Table cells are moved with Ctrl+Alt+arrows
  through `nvda.perform`.
- **Found and fixed:**
  - An error in a number field was spoken twice by NVDA: once as the focused field's changed description and
    once by the alert. The DOM checks of phase 2 see one change, so they passed. The error is now linked as the
    description only after focus has left the field (`useErrorDescription` in `numeric-input.tsx`); coming back
    to the field reads it.
  - Chrome reported a number field whose value is off its step (a calculated 0.74 with step 0.1) as an invalid
    entry, so after an error in Voltage NVDA called Current invalid too. `NumericInput` now always sets
    `aria-invalid`, `false` when its own checks pass; the step only sets arrow-key increments.
  - Both checks failed against the code without the fixes.
- **Heard, not changed:** Ohm's law errors read "Voltage greater 0" (the text is "Voltage > 0"); comparison rows
  that differ read "Rated capacity(Differs)".

## What stays manual

A listen-through with NVDA and Firefox on English Ohm's law, Coil wrapping, Battery drain, one catalog entry
and one comparison page, plus `/ar/coil`, about 15 minutes. It is for what no test can judge: a correct but
confusing label, too much chatter, or an order that feels wrong. Findings become new sub-issues of #51.

Not done with #48 (2026-12-19): a first attempt showed that it needs someone who uses a screen reader regularly,
so it moved to #63. That attempt found one problem, #62: Firefox ignores `aria-invalid="false"` and reads a
calculated value that is off the field's step as an invalid entry.

## Files

- New: `tests/e2e/assistive-structure.spec.ts`, `assistive-announcements.spec.ts`, `assistive-zoom.spec.ts`,
  `assistive-forced-colors.spec.ts`, and shared page lists and helpers in `tests/e2e/assistive-pages.ts`
  (reusing `routeToLiveApi` and the theme setup from `accessibility.spec.ts`).
- New: committed aria snapshots under `tests/e2e/assistive-structure.spec.ts-snapshots/`.
- `package.json`: `test:assistive` (all the new specs), and `test:a11y` extended to run them, so the release
  gate in the Cloudflare publishing skill covers them without a new step.
- `.agents/skills/steam-engine-cloudflare-pages-publishing/SKILL.md`: one line saying the gate now includes
  the assistive checks.
- Phase 3 only: `@guidepup/playwright` as a dev dependency and `test:nvda`.
- #48's description: replace the manual script with the automated checks and the short listen-through.

## Validation

- Each new spec passes against a fresh `build:cloudflare` artifact.
- Each check is shown to catch a real fault by breaking it on purpose once: remove a heading level, hide a
  focus outline, make the E-liquid table overflow again (the #57 case), and drop a forced-colours border.
- The full release gate (`test:a11y`) stays under about 3 minutes locally; if it grows past that, narrow the
  zoom and forced-colours runs to the page families that differ in layout.

## Decisions (agreed with the maintainer 2026-12-16)

1. **CI:** local only. The new checks join the release gate (`npm run test:a11y`); none of them run in CI,
   which stays as fast as it is since #54.
2. **Phase 3:** try Guidepup with a time box, and drop it if it isn't reliable.
3. **Snapshot scope:** every page family in English, plus the eight calculators in `/ar` (about 30
   snapshots). The behaviour checks still run in English, `/ar` and `/nb`.

## Out of scope

- JAWS (paid; not in #48), VoiceOver on macOS and mobile screen readers.
- The archived `/old` calculators and third-party ad content, as in #51.
- The accessibility statement (#50); it can cite these tests once they exist.
