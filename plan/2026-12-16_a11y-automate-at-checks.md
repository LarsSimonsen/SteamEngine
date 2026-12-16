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

## What stays manual

A listen-through with NVDA and Firefox on English Ohm's law, Coil wrapping, Battery drain, one catalog entry
and one comparison page, plus `/ar/coil`, about 15 minutes. It is for what no test can judge: a correct but
confusing label, too much chatter, or an order that feels wrong. Findings become new sub-issues of #51.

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
