# GUI glow-up — Step 3: calculator pages

Third step of the incremental visual refresh (step 1: tokens, PR #52; step 2: shared chrome, PR #53). This step
makes the eight calculator pages — Ohm's law, Coil wrapping, Wire Wizard, Battery drain, Mod range, E-liquid,
Converter and TCR — look like one product: one panel anatomy, one control style, one way to show units, result
values in Plex Mono, and consistent graph text.

Same constraints as before: no new user-visible strings, no route changes, no calculation changes, WCAG 2.2 AA
minimum. CI no longer runs the accessibility sweep (PR #54), so run `npm run test:a11y:static` locally and the full
`npm run test:a11y` before deployment.

Out of bounds: the coil heat-flux colours (the legacy blue-to-red scale and the black-body alternative were
deliberately restored in `3837ac1`; they are data, not decoration) and the per-state status colours (battery
safety, mixability), which carry meaning.

## Current state (measured 2026-12-16 on master `a2e5ebb`, screenshots with live API results)

The calculators were rebuilt at different times and show two panel families:

| | Coil, E-liquid | Ohm, Battery drain, Mod range, Converter, TCR, Wire Wizard |
| --- | --- | --- |
| Panel heading | 1.15 rem | 1.6 rem (Wire Wizard similar) |
| Panel border | 0.25 rem coloured top border (blue; E-liquid also orange and green per panel) | plain `--se-border` |
| Padding | 1 rem | 1.5 rem |
| Field labels | `--se-muted`, 400 weight | `--se-text`, 700 weight |
| Controls | **no `font: inherit`**: browser default font at ~13.3 px | Plex Sans 16 px via `.se-field` |
| Units | attached unit box after the input | plain text after the input (Wire Wizard: in the label, "(mm)") |

- All eight already use the shared `.se-card` (background, border, radius, shadow), and then each page sets its own
  padding and heading size again (`.ohm-card`, `.battery-card`, `.converter-card`, `.mod-range-*`, `.coil-panel`,
  `.juice-panel`, `.wirewiz-panel`): the same declarations five times over.
- **Bug:** the coil and E-liquid inputs and selects are below 16 px, so iOS Safari zooms the page whenever one gets
  focus, and their text is not Plex.
- Result values use proportional digits almost everywhere; only a few coil, Wire Wizard and power-curve rules set
  `tabular-nums`. Step 1 decided result readouts use Plex Mono with tabular numerals, but the planned utility class
  never landed.
- Headline results are styled per page: Battery drain "6.94 A / 15 A" large, Converter "25.4 mm" large and green,
  Coil "10.1 W · 4.3 V" bold, Mod range guidance values green.
- **Graphs:** SVG text is set as 12 px in viewBox units, which scales down to about 10 px on screen in the Mod range
  power curve. There, the rotated "Power" axis title overlaps the 8.25 W tick label. The Wire Wizard graph's text is
  much larger, so the two graphs look unrelated. The Mod range legend items are bordered boxes that wrap unevenly.
- 5 hardcoded hex colours remain in calculator CSS (Battery drain 2, Wire Wizard 2, Coil 1).

## 1. Panel anatomy *(decision 1)*

One shared panel style, defined once on `.se-card` and its children, and the per-page repeats removed:

- Padding 1.25 rem (phones 1 rem); heading `--se-font-size-h3` (1.375 rem), 600 weight, 1 rem below.
- Plain `--se-border`. The coloured top border goes, except where it carries status meaning (an existing
  `--success` / `--warning` panel variant keeps a full status border, as the Battery safety card has now).
  E-liquid's per-panel colours (blue batch, orange nicotine base, green flavouring) go; its warnings stay as text.
- Field labels: `--se-text`, 600 weight, `--se-font-size-small` + 0.0625 rem (0.9375 rem); help text below fields
  stays `--se-muted` at small size.
- Grid gap between panels: 1.25 rem everywhere (now 1–1.5 rem).

## 2. Controls

- Every input, select and textarea inherits the Plex body font at 1 rem (fixes the coil and E-liquid font and the iOS
  zoom). Number inputs get `font-variant-numeric: tabular-nums` so digits don't jump while typing.
- One control size: 2.75 rem minimum height (44 px, as the header targets), `--se-radius-sm`, `--se-control-border`,
  `--se-body-bg` fill. Today's heights range from ~2 rem (coil) to ~2.7 rem.

## 3. Units *(decision 2)*

One way to show a unit: an attached unit box after the input — the coil and E-liquid pattern — using the existing
`.se-input-with-unit` component, restyled: `--se-subtle-bg` fill, `--se-control-border`, joined to the input with
no gap, unit text `--se-muted`. Ohm, Battery drain and Mod range move their trailing unit text into it; Wire
Wizard's "(mm)" stays in the label (moving it would change translated strings). The unit stays inside the field's
accessible name as now (`aria-labelledby`, per the Oct 24 remediation learning).

## 4. Results

- New `.se-value` utility: Plex Mono, `tabular-nums`, 600 weight. Applied to the result values in key-value lists
  (coil results, Battery drain pack and runtime, Mod range guidance, Wire Wizard results, the E-liquid recipe
  table), not to labels or prose.
- Headline results get one shared style, `.se-headline-value`: Plex Mono, 1.75 rem, 600 weight, `--se-text`.
  Applied to Battery drain's drain/limit, Converter's result, Coil's heat-flux power/voltage line and the Mod range
  slider readout. Colour stays for status only (Battery safety's border, E-liquid's "This can be mixed."), so
  Converter's green result becomes `--se-text`.
- Key-value rows keep their dividers, using `--se-border`.

## 5. Graphs

- SVG text gets a fixed on-screen size: tick labels 0.75 rem, axis titles 0.8125 rem, both Plex Sans with
  `tabular-nums`, set in CSS rather than viewBox units (so they don't shrink with the graph's scale).
- Fix the Mod range overlap: give the y-axis title its own margin so it clears the widest tick label.
- Grid lines `--se-border` at reduced opacity; axes `--se-muted`; series colours via tokens (`--se-info` for the
  main series, `--se-link` for the highlight) instead of literal values.
- Mod range legend: plain inline items (swatch + text) that wrap as a list, instead of bordered boxes; the
  toggle behaviour, if any, is kept (to verify in the code before changing).
- The coil heat-flux scale and the TFR data colours are not touched.

## 6. Layout

No page restructuring (KISS). Only: consistent page-header spacing (eyebrow, h1, description, actions) through the
shared `CalculatorPageHeader`, and the 1.25 rem panel gap. Battery drain's uneven result grid stays as is.

## Files to touch

| File | Change |
| --- | --- |
| `src/shared/styles/components.css` | panel anatomy, controls, unit box, `.se-value`, `.se-headline-value` |
| `src/shared/styles/svg-graph.css`, `src/shared/ui/power-curve-graph.css` (+ `.tsx` for the axis margin) | graph text, colours, legend, overlap fix |
| 8 calculator CSS files | remove repeated panel/heading/control rules; migrate the 5 hex colours |
| calculator `.tsx` files | add `.se-value` / `.se-headline-value` classes; wrap units in `.se-input-with-unit` where they are trailing text |

## Validation

1. `npm run typecheck`, `npm test`, `npm run validate:public`, `npm run build`.
2. `npm run test:a11y:static` locally against the fresh artifact; the full `npm run test:a11y` before deployment
   (calculator pages need the live API).
3. Contrast of every changed pair in both themes.
4. Before/after screenshots of all eight calculators with live results: desktop in both themes and 375 px dark.

## As built (differences from the proposal above)

- Panels use a new `.se-panel` class next to `.se-card`, because `.se-card` is also used by the catalog manager and
  the preview page, which keep their own spacing. Heading rows (`.se-split-heading`, title plus a Reset button)
  carry the 1 rem spacing on the row, not the heading. Mod range's primary result loses its blue border.
- Control styles are a zero-specificity default (`:where(.page-content) ...`), so deliberate page rules still win;
  Wire Wizard's nested wires keep their depth scaling, now including the 2.75 rem minimum height.
- `.se-input-with-unit` is a grid (`minmax(0, 1fr) auto`), not flex: in E-liquid's narrow four-column grid a flex
  input would not shrink, and pushed the "mg/mL" box out of the card.
- Result values: no `.se-value` utility. One rule on `.se-result-list dd` (Battery drain, Mod range) plus page rules
  for the coil rows, the Wire Wizard results box, and the E-liquid and TCR tables. `.se-headline-value` covers Battery
  drain's drain/limit and runtime, Converter's result, Coil's heat-flux line and TCR's sensitivity. Mod range has no
  headline readout; its power-curve readout is Plex Mono at normal size. Mod range's green "upper-range midpoint" row
  stays green, because it matches that marker's colour in the graph.
- Graph text: `SvgGraph` measures its rendered width (ResizeObserver) and publishes viewBox units per CSS pixel as
  `--se-svg-scale`. Label sizes are multiplied by it, clamped to 0.6–1.8: 12 px ticks and 13 px titles on desktop.
  On a phone the graph is still too narrow for that; labels come out at about 9 px there, up from about 5 px, and the
  power curve's axis titles are hidden below 560 px (every tick carries W or Ω). The power curve's left margin is
  80 instead of 58, so "Power" clears the tick labels. Series colours were already tokens, so they are unchanged.
- Wire Wizard graph: the axis title said "Temperature (°C) (Celsius (°C))", and kept saying °C in Fahrenheit. It is
  now the scale string alone ("Celsius (°C)" / "Fahrenheit (°F)"), with no new strings.
- Legend marker toggles are plain items. Inactive ones are struck through, with a faded swatch, instead of fading the
  whole item, which put the text under 4.5:1.
- Hex colours: Battery drain's two status borders and coil's danger tint now use new tokens `--se-success` and
  `--se-danger` (dark: the same values as before; light: #1e8449 / #c0392b, at least 4.7:1 on white). Wire
  Wizard's two are deliberate stronger `--se-muted` overrides for its layered result box (4.5:1), so they stay.
  `.se-button--danger`'s #a94442 now uses `--se-danger` too.
- Contrast measured: unit text on the unit box 5.10 dark / 5.74 light; status borders against the panel 6.80 / 3.74
  (dark success/danger) and 4.72 / 5.44 (light).

## Decisions (agreed with the maintainer 2026-12-16)

1. **Panel style:** the middle ground — 1.375 rem headings, 1.25 rem padding, plain borders; coloured borders only
   for status. E-liquid's per-panel colours go.
2. **Units:** an attached unit box everywhere; Wire Wizard keeps "(mm)" in its labels.

## Out of scope

- Step 4: catalog, compare, encyclopedia (including its TFR graph) and blog long tail.
- Calculation, persistence and API changes; new strings.
