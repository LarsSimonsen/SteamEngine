# GUI glow-up — Step 2: shared chrome

Second step of the incremental visual refresh (direction: `plan/2026-12-16_gui-glowup-step1-design-tokens.md`,
merged as PR #52). This step polishes what every page shares: the header (brand bar + calculator strip), the
footer, the breadcrumbs, and the blog's hand-written copy of that chrome.

Same constraints as step 1: no new user-visible strings (no locale work), no route or link changes (so no
`SITE-STRUCTURE.md` / route-contract changes), WCAG 2.2 AA minimum with the axe sweep kept at zero.

## Current state (measured 2026-12-16 on the step 1 build, `04ab9b4`)

- **Header** (`src/shared/ui/site-header.tsx`, rules in `src/shared/styles/site-chrome.css`): a brand-blue bar
  (logo left; Catalog, Blog, theme toggle, About, language switcher right) over a `--se-surface` calculator strip.
  The strip is right-aligned on desktop, so the tool links sit far from where page content starts.
- **Two "current page" treatments:** the blue bar marks the current link with a dark overlay plus a white inset
  underline; the calculator strip marks it with a filled `--se-primary` pill and its own one-off shadow.
- **Hardcoded colours:** 8 `rgb()` values in the chrome rules bypass the step 1 tokens (overlays 18 %/22 %, the
  85 % white underline, the strip's top border, the pill shadow).
- **Mobile (375 × 812):** header is 154 px (19 % of the viewport). The calculator strip shows 343 of its 649 px;
  the only cue that more tools exist is a thin scrollbar. All header targets are 44 px (meets 2.5.5 AAA); keep it.
- **Footer** (`site-footer.tsx`): muted text, no separation from the page above; the home link is plain, the
  Privacy link underlined; the translation-review note and the localhost-only "Purge cache" button share one
  `space-between` row.
- **Breadcrumbs** (`src/shared/ui/breadcrumbs.css`): `/` separators, 0.9 rem text, 0.6 rem gaps, 2.5 rem bottom
  margin — off the step 1 scale (small text 0.875 rem, 0.25 rem grid).
- **Blog shell** (`renderShell` in `src/blog/generator.ts`): duplicated header/footer markup in English. It has
  already drifted: no Privacy link in the footer, and the blog page's current link renders differently from the
  React header. No test ties the two together.

## 1. Header

- **Tokens for the bar overlays:** add `--se-header-hover-bg` (`rgb(0 0 0 / 22%)`), `--se-header-current-bg`
  (`rgb(0 0 0 / 18%)`) and `--se-header-indicator` (`rgb(255 255 255 / 85%)`), and use them in place of the
  hardcoded values (both themes share the brand blue, so one value each). The strip's top border is dropped
  (the blue-to-surface edge already separates the bars) and the pill shadow goes with the pill.
- **Current page** *(decision 1)*: the blue bar marks it with a 3 px bottom indicator (white) on the current
  tint. On the calculator strip the current calculator is a tab: page-coloured (`--se-body-bg`), outlined on
  top and sides in `--se-border`, open at the bottom, label in 600 weight; the other calculators are plain text
  links with a `--se-subtle-bg` hover tint. The list hangs 1px over the header's bottom border so the tab paints
  over it and joins the page. The tab fill alone is 1.14:1 (dark) / 1.09:1 (light) against the strip, so the
  outline carries the state (1.4.11): 3.59:1 / 3.85:1 on the strip, 3.76:1 / 3.52:1 on the page. Strip links
  draw their focus ring inset, because the scrolling list would clip an outer ring at the bottom. The blue bar
  keeps the indicator instead of a tab: a tab there would open into the calculator strip and suggest the strip
  belongs to that link. Forced-colours mode drops box-shadows and backgrounds, so there the current link also
  gets an underline.
- **Strip alignment** *(decision 2)*: left-align the calculator strip with the page content column
  (`min(100% - 2rem, 1120px)`) on desktop.
- **Mobile overflow cue:** fade the strip's trailing edge with a `mask-image` gradient while more links remain,
  using a CSS scroll-driven animation (`animation-timeline: scroll(inline)`), so it needs no JS and no text.
  Browsers without scroll-driven animations (Firefox today) keep the current scrollbar-only look. The existing
  "scroll the current calculator into view" effect stays as is.
- **Mobile height:** tighten the bar's vertical padding (0.55 rem → 0.375 rem) and the strip's (0.25 rem →
  0.125 rem) without shrinking any target below 44 px. Expected saving ~10 px; a sticky header is out of scope
  (it would cover focused content, 2.4.11, and needs scroll-padding work on every page).

## 2. Footer

- Separate it from the page: `border-top: 1px solid var(--se-border)` and `--se-surface` background, full width,
  content in the same 1120 px column.
- One link style: both the home and Privacy links in `--se-muted`, underlined, `--se-text` on hover. They are
  stand-alone links, not links in running text.
- Layout: home + Privacy grouped on the left (gap 1rem), the translation-review note on its own line under them
  when present, the localhost "Purge cache" button on the right. No markup change beyond a wrapping element for
  the link group.

## 3. Breadcrumbs

- Move to the step 1 scale: 0.875 rem text, 0.5 rem gaps, 2 rem bottom margin.
- Separators in `--se-muted` (already `aria-hidden`), current item in `--se-text` with 600 weight so it reads as
  "you are here" instead of another muted crumb. Keep `/` as the separator (no new glyph, no icon dependency).

## 4. Blog shell

*(decision 3)* Keep the hand-written markup in `generator.ts` (it runs in Node at build time; rendering the
React header there would need a browser-free path through `readTheme`, `pageLocale` and the language switcher),
and bring it back in line:

- add the Privacy link (`href="/privacy"`, existing English string) to the blog footer;
- mirror the footer's new link-group wrapper and the header's current-page indicator classes;
- add a `generator.test.ts` case that compares the blog shell's chrome class structure (header, nav, footer
  elements and their classes) against `SiteLayout` rendered with `renderToStaticMarkup`, so the next drift
  fails a test instead of shipping.

## Files to touch

| File | Change |
| --- | --- |
| `src/shared/styles/site-chrome.css` | header tokens, current indicator, strip alignment and overflow cue, mobile padding, footer |
| `src/shared/ui/breadcrumbs.css` | scale, separator and current-item styling |
| `src/shared/ui/site-footer.tsx` | wrapper element for the link group (no new text) |
| `src/blog/generator.ts` | Privacy link, footer wrapper, header classes |
| `src/blog/generator.test.ts` | chrome-parity test |
| `src/shared/ui/site-layout.test.tsx` | adjust for the footer wrapper if a selector depends on it |

## Validation

1. `npm run typecheck`, `npm test`, `npm run validate:public`.
2. `npm run build:cloudflare`, then `npm run test:a11y:static`; the full `npm run test:a11y` before any deployment.
3. Contrast check of every new indicator, border and text pair in both themes (≥ 3:1 UI, ≥ 4.5:1 text).
4. Browser inspection in both themes at 1366 px and 375 px: home, one calculator, catalog concept page
   (breadcrumbs), blog index, a non-English locale with the translation-review note, and the language dropdown.

## Decisions (agreed with the maintainer 2026-12-16)

1. **Current page:** the filled calculator pill goes. The calculator strip marks the current calculator
   as a tab that opens into the page; the blue bar uses a bottom indicator.
2. **Calculator strip alignment on desktop:** left, with the page content column.
3. **Blog shell:** keep the duplicated markup, bring it in line, and add a parity test; rendering the React
   header in the generator was not chosen.

## Out of scope

- Sticky header (see §1).
- Step 3: calculator layouts, result panels in Plex Mono, SVG graphs.
- Step 4: catalog / compare / encyclopedia / blog content styling.
