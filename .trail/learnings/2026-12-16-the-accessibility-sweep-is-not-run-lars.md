---
title: "The accessibility sweep is not run in CI: too slow even on Ubuntu, so it runs locally and before deployment"
author: Lars
date: 2026-12-16
branch: ci/a11y-sweep-scope-ubuntu
id: l-f9b5a27c
scope: repo
status: active
src: agent
touches:
  - ".github/workflows/public-repository-checks.yml"
  - CONTRIBUTING.md
  - tools/build-runs.mjs
  - tools/iis-deployment-slots.test.mjs
---

## Decided
- Lars (2026-12-16): an 8-minute PR check is unacceptable; if the CI speed-ups did not make the accessibility sweep noticeably faster, remove it from CI entirely. They did not (whole job 5 min 34 s against a ~4 min bar), so `npm run test:a11y:static` no longer runs in the `validate` job. Contributors run it locally before a PR that changes pages, styles or translations; the full `npm run test:a11y` still runs before every Cloudflare deployment in the publishing skill.
- The `validate` job moved from windows-latest to ubuntu-latest, which cut `npm test` from 2 min 36 s to about 1 min 36 s. Without the sweep the job takes about 2.5 minutes.

## Tried and ruled out
- Ubuntu plus `--workers=4` for the sweep: 5 min 3 s became 2 min 59 s, still too slow for Lars.
- A path filter that skips the sweep for docs-only changes: only 5 of 55 recent commits would have skipped it. Translations and catalog data render into pages (accessible names, `lang`), so they cannot be filtered out safely.

## Watch out
- Do not add the sweep back to PR checks without asking Lars; the time cost was the reason it went.
- The build's route-contract check calls `pwsh` on non-Windows hosts and `powershell.exe` on Windows. The two IIS broker slot-plan tests run on Windows only, because they compare Windows paths built with the host's path rules.

In the code:
- `.github/workflows/public-repository-checks.yml` (validate job), `tools/build-runs.mjs` (`validateFullBuild`), `tools/iis-deployment-slots.test.mjs` (`onWindows`), `CONTRIBUTING.md` (Accessibility checks).
