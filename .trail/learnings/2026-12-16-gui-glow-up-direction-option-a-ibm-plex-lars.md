---
title: "GUI glow-up direction: refined-current palette (option A), IBM Plex, dark default"
author: Lars
date: 2026-12-16
branch: catalog/mods-hadron-mini-20261202
cost: { minutes: 18, tokens: 95000 }
touches:
  - .trail/learnings/2026-10-24-wcag-2-2-aa-audit-and-lars.md
  - src/shared/styles/site-chrome.css
---

## Decided
- Incremental GUI glow-up in four shippable steps: (1) design tokens — palette, typography, shape/spacing, plus the residual WCAG non-text contrast fixes; (2) shared chrome; (3) calculator pages; (4) catalog/compare/encyclopedia/blog long tail. Step 1 spec: `plan/2026-12-16_gui-glowup-step1-design-tokens.md`.
- Palette direction A "refined current": keep the brand blue (`#2f6fa8`) and teal link identity; replace the pure-grey neutrals (`#222`/`#303030`) with slate neutrals (dark: bg `#1c2126`, surface `#252b32`, raised `#2e353d`, text `#eef2f5`; light: bg `#f2f5f7`, text `#1f262c`). Dark stays the default theme.
- Typography: IBM Plex Sans (400/600/700) + IBM Plex Mono (400/600), self-hosted woff2 (OFL, no third-party service), `font-display: swap`. Plex Mono with tabular numerals for result readouts. Non-Latin locales keep system-font fallbacks.
- Shape language: radius tokens (~0.25/0.375/0.5rem), one subtle elevation level for raised surfaces, a consistent `:focus-visible` ring token, 4px-based spacing grid.
- The issue #51 contrast fixes are folded into step 1 instead of a separate pass: `--se-border` rises to >=3:1 (dark: white 40%; light: solid `#7a838c`) plus the focus-ring token, verified by keeping the zero-violation axe sweep at zero.

## Tried and ruled out
- Option B (safety-amber "workbench" accent) and option C (modern neutral minimal accent): ruled out by the maintainer in favour of option A for brand continuity — the site is a toolbox but should look friendlier and modern.

## Watch out
- Issue #51's text-contrast failures are already fixed in code: `--se-brand-blue` `#2f6fa8` measures 5.30:1 with white, and `--se-panel` no longer exists. The Oct 24 audit learning was corrected in place on 2026-12-16; do not re-fix them.
- The blog generator copies `site-chrome.css` into its output, so token changes reach the blog automatically; only the duplicated header/footer markup in `src/blog/generator.ts` needs separate care.
- 20 hardcoded hex colours remain in 7 page CSS files (batt, coil, converter, encyclopedia graph, juice, modrange, wirewiz); migrate the theme-duplicate ones to tokens as each step touches them.
- The glow-up must not add user-visible text: any new string would need every locale per the i18n contract.