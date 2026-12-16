# GUI glow-up — Step 1: design tokens, palette & typography

Incremental visual refresh of Steam Engine's frontend. Direction agreed with the maintainer
(2026-12-16): **option A "refined current"** palette, **IBM Plex** typography, dark theme stays
default, toolbox character with friendlier/modern polish, and the residual WCAG non-text contrast
fixes folded into this step.

This step changes **tokens and shared styles only** — no page logic, no markup changes, no new
user-visible strings (so no locale work). Steps 2–4 (chrome, calculators, long tail) follow later.

## Current state (measured 2026-12-16)

- All tokens live in `src/shared/styles/site-chrome.css`: `:root` (dark default) and
  `:root[data-theme="light"]`.
- Every text foreground/background pair already passes WCAG AA (worst: white on active button
  4.68:1, info on surface 4.53:1). The issue #51 text-contrast failures are fixed in code.
- Still open from #51: `--se-border` is 15%/18% alpha (~1.3–1.6:1), below the 3:1 needed for
  control boundaries (1.4.11); no focus-ring token; flat 0.25rem radius everywhere; Arial stack.
- The blog generator copies `site-chrome.css` into its output, so token changes propagate to the
  blog automatically.

## 1. Palette — refined current (slate neutrals, identity hues kept)

All proposed pairs measured below; text ≥ 4.5:1, UI boundaries ≥ 3:1.

### Dark (default)

| Token | Current | Proposed | Measured |
| --- | --- | --- | --- |
| `--se-body-bg` | `#222` | `#1c2126` | — |
| `--se-surface` | `#303030` | `#252b32` | — |
| `--se-surface-raised` | `#3a3a3a` | `#2e353d` | — |
| `--se-text` | `#fff` | `#eef2f5` | 12.69:1 on surface |
| `--se-muted` | `#adb5bd` | `#a3aeb8` | 6.33:1 on surface |
| `--se-border` | `rgb(255 255 255 / 15%)` | `rgb(255 255 255 / 40%)` | 3.59:1 on surface, 4.08:1 on bg |
| `--se-control-border` | `#999` | `#8b949e` | ≥3:1 on surface |
| `--se-button-active` | `#3579ad` | keep | white text 4.68:1 |
| `--se-button-active-hover` | `#2a6496` | keep | — |
| `--se-button-passive` | `#3a3a3a` | `#2e353d` | text 11.02:1 |
| `--se-button-passive-hover` | `#474747` | `#3a424b` | — |
| `--se-link` | `#00bc8c` | keep | 5.83:1 on surface |
| `--se-link-hover` | `#00efb2` | keep | — |
| `--se-info` | `#3498db` | keep | 4.53:1 on surface |
| `--se-brand-blue` | `#2f6fa8` | keep | white header text 5.30:1 |
| `--se-danger-text` | `#ffb4b4` | keep | 8.46:1 on surface |
| `--se-warning-text` | `#f8c471` | keep | 8.93:1 on surface |
| `--se-subtle-bg` | `rgb(255 255 255 / 7%)` | keep | — |

### Light

| Token | Current | Proposed | Measured |
| --- | --- | --- | --- |
| `--se-body-bg` | `#f4f6f8` | `#f2f5f7` | — |
| `--se-surface` | `#fff` | keep | — |
| `--se-surface-raised` | `#e9eef3` | `#e9eef2` | — |
| `--se-text` | `#212529` | `#1f262c` | 13.98:1 on bg |
| `--se-muted` | `#5d6772` | `#566068` | 5.87:1 on bg |
| `--se-border` | `rgb(0 0 0 / 18%)` | `#7a838c` (solid) | 3.85:1 on white, 3.52:1 on bg |
| `--se-control-border` | `#6c757d` | keep | ~4.7:1 on white |
| `--se-button-active` | `#2f6fa8` | keep | white text 5.30:1 |
| `--se-link` | `#08795e` | keep | 4.91:1 on bg |
| `--se-info` | `#176fa8` | keep | 5.42:1 on surface |
| `--se-danger-text` | `#a12622` | keep | 7.46:1 on surface |
| `--se-warning-text` | `#8a5200` | keep | 6.39:1 on surface |

## 2. Typography — IBM Plex, self-hosted

- **Families:** IBM Plex Sans 400/600/700 (UI + body), IBM Plex Mono 400/600 (numeric readouts,
  code-like output). OFL license → ship `woff2` in the repo under `src/assets/fonts/`
  (latin + latin-ext subsets); no third-party font service, no consent implications.
- **Loading:** `@font-face` blocks in `site-chrome.css` with `font-display: swap`; the blog
  generator copies that file, so the blog picks it up automatically.
- **Stacks:**
    - `--se-font-sans: "IBM Plex Sans", Arial, Helvetica, sans-serif` (existing fallbacks kept;
      non-Latin locales — Arabic, CJK, etc. — fall through to system fonts naturally).
    - `--se-font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, Consolas, monospace`.
      Replace the hardcoded stacks in `src/pages/tcr/tcr.css` and the `!important` override in
      `src/pages/wirewiz/wirewiz.css` with `var(--se-font-mono)`.
- **Scale:** base 1rem / 1.6 line-height; h1 `clamp(2rem, 5vw, 2.75rem)` / 1.2; h2 1.75rem;
  h3 1.375rem; small text 0.875rem. Headings and buttons weight 600; 700 reserved for display.
- **Numbers:** `font-variant-numeric: tabular-nums` for result readouts; applying Plex Mono to
  actual result panels is step 3 — only the token and utility class land here.

## 3. Shape & spacing tokens

- Radius: `--se-radius-sm: 0.25rem`, `--se-radius-md: 0.375rem`, `--se-radius-lg: 0.5rem`;
  migrate the ad-hoc 0.2/0.35/0.4/0.45/0.5rem radii in shared CSS to these.
- Elevation: `--se-shadow-1` (subtle, raised surfaces) and `--se-shadow-2` (menus, dialogs);
  replaces the one-off menu shadow.
- Focus: `--se-focus` (dark `#00bc8c`, light `#08795e`) plus a global
  `:focus-visible { outline: 2px solid var(--se-focus); outline-offset: 2px; }` rule, removing
  any inconsistent per-component outlines.
- Spacing: document the existing 0.25rem grid as the standard; no new spacing tokens unless a
  step needs one (KISS).

## 4. Accessibility fixes folded into this step

- `--se-border` ≥ 3:1 as tabulated above (closes the 1.4.11 finding from issue #51).
- Consistent focus indicator (above).
- The axe sweep must stay at zero violations — it is the regression guard.

## Files to touch

| File | Change |
| --- | --- |
| `src/shared/styles/site-chrome.css` | new token values, `@font-face`, font/scale/focus/shape tokens |
| `src/shared/styles/foundation.css` | focus-visible rule, radius/shadow migrations |
| `src/shared/styles/components.css` | radius/shadow migrations |
| `src/assets/fonts/` | new: Plex Sans/Mono woff2 + `OFL.txt` |
| `src/pages/tcr/tcr.css`, `src/pages/wirewiz/wirewiz.css` | mono stack → `var(--se-font-mono)` |
| 7 page CSS files with hardcoded hex (batt, coil, converter, encyclopedia graph, juice, modrange, wirewiz — 20 occurrences) | migrate theme duplicates to tokens where they exist; keep genuinely page-specific colors |

## Validation

1. `npm run typecheck`, `npm test`, `npm run validate:public`.
2. `npm run build:cloudflare`, then `npm run test:a11y:static` (CI subset) and, before any
   deployment, the full `npm run test:a11y`.
3. Visual inspection of representative pages in **both themes** (home, one calculator, catalog,
   blog) per the AGENTS.md browser-inspection rule.
4. No new user-visible strings → no locale/i18n work, no route changes.

## Branch note

Current branch is `catalog/mods-hadron-mini-20261202` (unrelated). Implementation should start
from a fresh branch off `master` — confirm before switching.

## Out of scope (later steps)

- Step 2: shared chrome polish (header/nav/footer markup, breadcrumbs, the duplicated blog shell).
- Step 3: calculator page layouts, result panels in Plex Mono, SVG graph styling.
- Step 4: catalog / compare / encyclopedia / blog long tail.