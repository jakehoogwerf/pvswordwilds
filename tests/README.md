# Word Wilds tests

Set up 2026-12-04 by `/test-setup`.

Word Wilds is one static `index.html` (plus `online-config.js`) at the repo root,
served by GitHub Pages with no build step. The tests open that file straight from
disk in a real browser (Playwright + Chromium). There is no Vitest or unit-test
layer: the game's code is inline in the page, so there is nothing to import.

## Run them

```bash
npm ci                                   # once: installs @playwright/test
npx playwright install chromium          # once per computer, if no browser yet
npm test                                 # every test, tablet and laptop screen sizes
npm run smoke                            # only the @boot tests (quickest check)
```

GitHub Actions runs `npm test` on every push to `main` and every pull request
(`.github/workflows/tests.yml`).

## What is covered

| Test | Checks |
|------|--------|
| `@boot` title screen | page loads, the three title buttons show, no script errors |
| `@boot` new player | New player → name → intro → pick a buddy → world map |
| save survives reload | the new profile is still there after a page reload |
| main menus | Word Book, Team, Quests and Bag open and return to the map |

Every test fails if the page throws any uncaught script error.

The tests **block** Google Fonts, the supabase-js CDN and `*.supabase.co`, so they
never need the network and never write to the real class database. Online play,
trading and the teacher dashboard are therefore **not covered**.

## Folders

- `tests/integration/`: the Playwright tests (`*.spec.js`) and `helpers.js`
- `tests/smoke/critical-paths.md`: the paths a release must not break
- `production/qa/evidence/`: screenshots kept as evidence
