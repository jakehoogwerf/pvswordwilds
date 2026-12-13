---
name: word-wilds-playtester
description: "Run targeted Playwright smoke tests, regression checks, save migration verification or bug reproduction for Word Wilds 2D and Metropolis."
---

# Word Wilds · Gameplay QA

Adapted from the repository's Claude Code Game Studios workflow in `.claude/skills/regression-suite/SKILL.md`.

## 1. Inspect

Inspect package.json, playwright.config.js and tests/integration. Map each affected rule to a named test and mark coverage as covered, partial or missing. Prioritise save loss, wrong answers, duplicate rewards and blocked story transitions. Use synthetic profiles and a fresh browser context.

With dependencies available, run node --check metropolis.js and npx playwright test tests/integration/metropolis.spec.js. Run npm run smoke for boot changes and npm test for cross-game changes. Inspect configured projects before selecting one. If Chromium or local files are blocked, document the limitation and distinguish a local HTTP or routed test from the repository suite.

## 2. Apply

Verify a locked profile, teacher override on and off, a real graduate, the local-only shortcut and return to campus. Exercise one incorrect answer through hints, one correct payment, a career switch, a fusion round trip, the eight-licence tower gate and the finale. Check export, import, re-entry and separate profiles.

Keep deterministic fixtures for reproducibility. Also vary the random stream and solve questions independently. A fixed first answer can hide scoring bugs. Capture page errors and repeat enter/exit to detect stale callbacks.

## 3. Verify

Report the tested revision, browser, viewport, command, outcome and untested cases. For a failure include smallest reproducible steps, expected and actual state, and a regression assertion. Distinguish local checks, pending CI and completed CI.
