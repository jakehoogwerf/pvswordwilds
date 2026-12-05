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
| Wildhaven: no player | `haven.html` with no player sends you to Word Wilds first |
| `@boot` Wildhaven loads | the 3D island, Keeper Wren's prologue, chapter 1 goals, tool tray, zone and sparks for a new player |
| Wildhaven: Spark Well | a right answer gives 3 sparks |
| Wildhaven: flower bed | Bloom + flowers make a habitat; the visitor is befriended, moves in and is added to the main game's Word Book |
| Wildhaven: Lost Page | read a page, a wrong answer asks you to reread, the right one saves it and earns 5 sparks |
| Wildhaven: getting about | a bounce mushroom pair is a one-hop route, a spark cache gives 5 sparks, waking two Story Stones lets you travel between them |
| Wildhaven: old save | an island saved on a smaller map is rebuilt on the 162-tile map with its progress, and gets the raft rivers and docks |
| Wildhaven: Guardian Trial | finishing chapter 1 readies Catalogue; its trial asks spelling; winning teaches Shelf Bridge and opens the beach |
| Wildhaven: letter tiles | a spelling question is built from letter tiles (with undo) and earns sparks |
| Wildhaven: evolving | a resident whose 3rd request is met evolves and joins the Word Book |
| Wildhaven: reachability | every guardian shrine can be walked to, and all 24 Lost Pages are placed |
| Wildhaven: saving | the island comes back after a reload |
| Wildhaven: visiting | two tabs (`?net=local`): a friend joins with the code, blooms the host's ground with their own sparks, gifts sparks, opens the Friendship Chest together and signs the Visitors' Book |
| Wildhaven: extra help | after mostly wrong answers the Spark Well shows three choices, a wrong Lost Page answer lights up the sentence with the answer, the journal says "extra help", and choosing Standard brings back four choices |
| Wildhaven: fishing, merchant, raft | tapping water opens Word Fishing and catching the word's letters in order pays 2 sparks; the merchant sells a rare plan that appears in the Workshop; a raft ride pops a right bubble and lands you ashore; map markers stay over their tile while they bob |
| Wildhaven: creatures and wardrobe | at night a resident naps and a fallen star pays 3 sparks; pat, snack (1 spark) and take-along work; the companion sniffs a nearby cache; an unlocked hat goes on, a locked one can't, and photo mode makes a PNG postcard |
| Wildhaven: lost baby | the lost baby follows you to camp, pays 12 sparks and joins the Word Book |
| Wildhaven button | the main game's world menu opens Wildhaven |

Wildhaven reads the main game's code from `index.html`, so it only runs from a web
address. Its tests serve the repo's files through Playwright itself (`serveSite`
in `helpers.js`), and draw the 3D island with Chrome's software WebGL. In those
tests the questions are replaced with one whose answer the test knows.

Every test fails if the page throws any uncaught script error.

The tests **block** Google Fonts, the supabase-js CDN and `*.supabase.co`, so they
never need the network and never write to the real class database. Online play,
trading and the teacher dashboard are therefore **not covered**.

## Folders

- `tests/integration/`: the Playwright tests (`*.spec.js`) and `helpers.js`
- `tests/smoke/critical-paths.md`: the paths a release must not break
- `production/qa/evidence/`: screenshots kept as evidence
