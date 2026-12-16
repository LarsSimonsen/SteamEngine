# GUI glow-up — Step 4: catalog, compare, encyclopedia and blog (long tail)

Last step of the incremental visual refresh (step 1: tokens, PR #52; step 2: shared chrome, PR #53; step 3:
calculators, PR #55). This step brings the catalog hub, the catalog entry pages (concepts, materials, batteries,
mods), the compare pages, the home, about and privacy pages and the blog into line with the calculators, and
fixes the layout bugs found on the way.

Same constraints: no new user-visible strings, no route or data changes, WCAG 2.2 AA minimum. Run
`npm run test:a11y:static` locally (it is not in CI since PR #54).

## Current state (measured 2026-12-16 on master `60a4a54`, desktop 1366 px both themes and 375 px dark)

- **Eyebrows (kickers) in two colours.** Catalog hub, entry and compare pages use `--se-link` green
  (`.encyclopedia-kicker` and the entry-card category); calculators, home, blog, about and privacy use
  `--se-muted`. The green ones read like links.
- **Page titles in three sizes.** Catalog hub h1 `clamp(2.5rem, 7vw, 4.8rem)` (about 77 px on desktop), entry
  pages `clamp(2rem, 6vw, 3.4rem)`, calculators and blog `clamp(2rem, 5vw, 3rem)` or 2.5 rem.
- **Entry pages are 32 px narrower than everything else.** `.encyclopedia-content { max-width: 68rem }` inside
  `.page-content` (1120 px), so the breadcrumb and content start 16 px right of the header logo and every other
  page's content.
- **Big empty gap on entry pages.** Mod entries (below the power curve, about 300 px) and battery entries (above
  "Research summary"). First guess: the article is a multi-column container (`column-count: 2`) whose children
  all span both columns. (Wrong; see "As built".)
- **Catalog property values** (the Properties table, compare tables) use proportional digits; calculator results
  now use Plex Mono with tabular digits.
- **Material TFR graph** (`material-tfr-graph.css`): tick labels are fixed at 12 viewBox units, which renders at
  about 17 px on desktop. The axis title already uses step 3's on-screen scaling (13 px), so the ticks are larger
  than the title, and the dashed grid looks unlike the other two graphs.
- **Power curve on mod entries**: when the crossover marker is near the left edge, both marker labels are anchored
  to the right of their lines and overlap ("0.4" is hidden under "0.56 Ω" on the AceSmok Ace 50 page). The marker
  colours are hex literals (`#3498db`, `#2ecc71`) in the component.
- **Entry cards** end with "Open entry->" (an ASCII arrow in the markup, `aria-hidden`); the home page uses →.
- **Section headings on entry pages** (Overview, Properties, …) are 1.75 rem with an underline rule, larger than the
  calculator panel headings (1.375 rem).
- **Blog**: already close to the rest (step 2 parity). One content bug, not in this repo: the Nichrome 90 post's
  excerpt starts with leaked CSS (`.wirez270 th, …`). The excerpt comes from that post's `post.json` in the
  private blog content folder.
- The blank gap in blog posts after the third paragraph is the inline ad slot (`min-height: 250px`), by design.

## 1. Eyebrows *(decision 1)*

One eyebrow style everywhere: `--se-muted`, 0.78 rem, 700 weight, 0.12 em tracking, uppercase (the calculator
style). The catalog and compare kickers and the entry-card category label move from green to muted.

## 2. Page titles *(decision 2)*

One h1 scale for every page header: `clamp(2rem, 5vw, 3rem)`, 1.1 line height. The catalog hub's 4.8 rem
display title shrinks to the same as everything else; entry titles go from 3.4 rem to 3 rem.

## 3. Entry page layout

- Drop `.encyclopedia-content`'s `max-width`, so entry content lines up with the header and the other pages.
- Replace the article's multi-column layout with plain block flow (its children already span both columns, and
  the real two-column part is the `.encyclopedia-entry-layout` grid).
- Section headings (`.encyclopedia-card h2`) at `--se-font-size-h3` (1.375 rem), 600 weight, keeping the rule
  below. Same scale as the calculator panels.

## 4. Values

Property values in the entry Properties tables and the compare tables in Plex Mono with tabular digits (as the
calculator results). Labels, units and prose stay Plex Sans.

## 5. Graphs

- TFR graph: drop the 12 px tick size so the shared on-screen scaling applies (ticks 12 px, title 13 px), and use
  solid grid lines at the power curve's opacity, so the three graphs match.
- Power curve: when both marker labels would sit on the same side, drop the crossover label one line lower so they
  don't overlap. Marker colours via tokens (`--se-info`, `--se-success`) instead of hex literals.

## 6. Small fixes

- Entry-card arrow: `->` → `→`, as on the home page (it is `aria-hidden` markup, not a translated string).
- Home: the blog and catalog promo cards align their content to the top, so the two eyebrows line up.

## Files to touch

| File | Change |
| --- | --- |
| `src/pages/encyclopedia/encyclopedia.css` | eyebrows, h1, width, block flow, section headings, value font |
| `src/pages/encyclopedia/material-tfr-graph.css` | tick size, grid |
| `src/pages/encyclopedia/encyclopedia-hub.tsx` | arrow |
| `src/shared/ui/power-curve-graph.tsx` / `.css` | marker label collision, marker colour tokens |
| `src/pages/compare/**` styles | value font, eyebrow |
| `src/pages/home/home.css` | promo card alignment, eyebrow if needed |

## Validation

1. `npm run typecheck`, `npm test`, `npm run validate:public`, `npm run build`.
2. `npm run test:a11y:static` against the fresh artifact.
3. Contrast of changed pairs in both themes (the eyebrow muted text on body background).
4. Before/after screenshots: home, catalog hub, one entry of each type, compare, blog index and post, about,
   privacy; desktop in both themes and 375 px dark.

## As built (differences from the proposal above)

- **The empty gaps were not a layout bug.** Measured with live API data, they are the ad slot reserved at
  the start of `.encyclopedia-entry-full` (`min-height: 250px`, so the page doesn't jump when an ad loads), the
  same as the inline slot in blog posts. The multi-column article was still removed, because every child but one
  plain link line already spanned both columns, but that changes nothing visible.
- **Page titles:** one token for every page. `--se-font-size-h1` is now `clamp(2rem, 5vw, 3rem)` (it was
  2.75 rem at most), and the per-page font sizes are gone: catalog hub 4.8 rem, entries 3.4 rem, blog posts
  3.2 rem, Battery drain, Converter, Mod range and Ohm's law 2.5 rem, Wire Wizard 2.4 rem, and the five pages that
  repeated the token's new value. Coil's compact 1.85 rem title on narrow phones stays.
- **Values:** `shared/ui/numeric-value.ts` decides whether a displayed value is a number, optionally with a short
  unit ("1.45", "14–15", "3000 mAh"). Those cells get `.se-numeric-value` (Plex Mono, tabular digits) in entry
  Properties tables and compare tables; words ("Full resistance curve", "Unknown", "1S1P") stay in Plex Sans.
- **Marker labels:** when the crossover label would share a side with the midpoint label, it drops below the
  curve (`dy="2.2em"`). Marker colours are `var(--se-info)` / `var(--se-success)` via `style`, because SVG
  presentation attributes don't resolve `var()`. In light theme this also raises the green label from about 2:1 to
  4.7:1 on white.
- **Compare:** its eyebrow is muted too, and the warning notice border uses `--se-alert-warning-text` instead of
  #d58512.

## Decisions (agreed with the maintainer 2026-12-16)

1. **Eyebrow colour:** muted grey everywhere; green stays for links.
2. **Catalog hub title:** the same size as every other page.

## Out of scope

- The Nichrome 90 excerpt (private blog content, a separate fix).
- Catalog data, routes, translations; the coil heat-flux colours.
