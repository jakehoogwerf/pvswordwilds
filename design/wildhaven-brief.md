# Game Brief: Word Wilds 4 — Wildhaven 2: The Lost Lexicon

## In your words
"My aim is to add an expansion to this which will be like pokemon pokopia but for my creatures etc. I'm okay with a big visual step up from the 8bit style also."

Answers to the setup questions (2026-12-04): visual style **3D toy diorama**; learning **answers fuel everything**; connection **separate page, shared save**; first version **bigger** (several biomes, 30+ creatures, houses and decorating from the start).

**v2 request (2026-12-04):** "joinable worlds", and from the wishlist: rich in story and depth so it lasts and students can't rush it; no more "game board piece" creatures; legendaries that feel legendary; varied environments, not just green land. Answers: **visit a friend's island** live with a room code; creatures as **chunky vinyl toys**; length **about a term**; biomes **beach, forest, snowy peaks, volcano and lava, sky islands, swamp, desert**; pace **no daily limit**; no save migration (nobody has played v1 yet).

**Pitch:** Wildhaven Isle has gone quiet and grey: every right answer gives you Word Sparks to bring it back to life, build habitats, and welcome your creatures home.

**Genre:** Cozy island-restoration and habitat-building life sim (3D), powered by curriculum questions. *(provisional)*

**Controls:** Tap or click a tile to walk there; pick a power from the hotbar, then tap a tile to use it. Drag to turn the island, pinch or scroll to zoom. Arrow keys / WASD also walk. *(provisional)*

**Question:** Do students choose to answer extra questions so they can build more?

**Hooks:** The creatures they already caught in Word Wilds come to live on an island they built. Each creature type teaches a power (Spelling → Bloom, Homophones → Splash…). The island is literally greyed out until they answer.

**Intent:** soft or no failure *(you said: cozy, like Pokopia)*

## Look and references
- Look: a toy diorama island on a round plinth: chunky soft-bevelled tile blocks in warm, saturated colour per biome, faded grey where the Hush still holds, and clouds over biomes not yet woken. Creatures are **chunky vinyl toys** built from their Word Wilds art: the outline is traced, smoothed and puffed out into a glossy 3D figure, so they stay exactly recognisable. Guardians wait as stone statues until woken, then glow with an aura. UI is a scrapbook field journal: kraft paper, sticker buttons, washi tape. Day and night cycle, glowing lanterns, fireflies. *(provisional)*
- References: Pokémon Pokopia (genre: restore the land, build habitats, creatures move in) *(you said)*.
- View: 3D · Camera: angled three-quarter view that follows the player, with rotate and zoom.

## First minute
Arrive at a small green clearing on a grey island with your buddy. A sign says the Hush faded everything. Answer a few questions at the Spark Well for your first sparks, use Bloom to turn grey ground green and grow flowers, and four flowers together make a Flower Bed. A sparkle appears; answer questions to befriend the creature that comes, and it moves in.

## Challenge
No losing. A missed question shows the right answer and why, and gives no sparks. Bigger builds cost more sparks; new zones open only when enough of the last one is restored.

## Core loop
- Answer questions → earn Word Sparks
- Spend sparks on powers and crafting → restore and build the island
- The right combinations make habitats → creatures visit; answer questions to befriend them
- New residents teach powers and unlock furniture → bigger builds, new zones

## Goal & fail state
- Goal: the story. Keeper Wren of the Lighthouse Library asks you to bring the Great Lexicon home. Eight biomes in a ring, then the Heart: Sunny Meadow → Driftwood Beach → Whisperwood → Mirewood Swamp → Frostpeak → Ember Crater → Sunscorch Dunes → Skyreach Isles → the Heart Grove.
- The island is 162 tiles across (2.25× the first 72-tile map: three times v3's land). Islands saved on an older map are rebuilt on load, keeping sparks, powers, pages, guardians, Story Stones, caches and creatures (who move to camp).
- Getting about (v4):
  - **Landscape:** rolling hills (meadow, woods, beach, dunes), seven rivers winding from the middle to the sea with little waterfalls, and dirt paths from camp to every shrine and round the ring. Walking on a path is about 1.7× faster.
  - **Bounce mushrooms:** 3 pairs in each ring biome. Walking routes use them automatically, flinging you across rivers and up hills.
  - **Story Stones:** one at camp and one by every shrine. Walking past one wakes it; tap any woken stone to travel to another.
  - **Landmarks:** one per biome (Great Oak, Story Arch, Moon Toadstool, Old Watchtower, Frost Spire, Dragon's Rest, W Pyramid), each with a hidden spark cache behind it. More caches sit by one bounce mushroom in each biome (+5 ✦ each).
  - **Speed:** only visible blocks are drawn, and blocks use one bevel segment, so the bigger map draws about 2 million triangles.
- Biomes still asleep are dark, with a purple mist wall along their edge. A Lost Page still under grey ground or sand has a gold twinkle over it, so children know where to Bloom.
- Each chapter: wake 15% of the biome (20% for the Heart; lower than v2's 60% so the bigger biomes take about the same number of Blooms), make 2 habitats there, have 2–3 creatures living there, and find its 3 Lost Pages. Each page is a short story passage with a reading question; most pages sit behind a puzzle that needs the previous guardian's legendary power (book bridges over water, ink through fog, a song through thorns, moonsteps up pillars, and so on).
- Then the **Guardian Trial**: a cinematic quiz at the shrine (8–12 questions, 5–9 right needed). Runes break on right answers; the guardian roars and the camera shakes on wrong ones. Winning wakes the guardian (a legendary resident), sends a wave of colour across the biome, flies a lap of the island, teaches a legendary power, joins the Word Book and opens the next biome. Losing costs nothing but a 10-spark retry.
- The ninth guardian, Everwyrm, ends the story; the island stays open to keep building.
- Fail: none. Length: about a term (9 chapters, 24 pages, 9 trials) with no daily cap.

## Features
- [x] 3D island with 8 biomes in a ring + the Heart Grove; sky isles reached by a wind stair; lava, snow, ice, mud, dunes, clouds; per-biome trees, water and weather
- [x] Story: prologue, 9 chapters with goals, Keeper Wren, 24 Lost Pages with reading questions, ending
- [x] 9 Guardian Trials, each teaching a legendary power (Shelf Bridge, Ink Tide, Dawnsong, Starstep, Tri-Bridge, Dig Engine, Sunburst, Wordfall, Rainbow)
- [x] Chunky vinyl-toy creatures and guardians
- [x] Visit a friend's island live with a 4-letter code: walk together, use your own sparks and powers on their island (the host's game checks every change), emotes, a Visitors' Book
- [x] v5 fun: word fishing (hear a spelling word, catch its letter-fish in order; a golden word at night; Fish Log in the journal)
- [x] v5 fun: raft rides down the six long rivers from their docks, popping bubbles of one word class (nouns, verbs, adjectives)
- [x] v5 fun: creatures nap at night, wave when you come by, and love a pat or a snack; take one along as a companion that sniffs out caches and Lost Pages
- [x] v5 fun: a daily surprise, the same for the whole class (from the date): meteor shower, Rainbow Day (double Spark Well), travelling merchant (rare craft plans), lost baby to walk home (joins the Word Book)
- [x] v5 fun: wardrobe of hats and backpack colours unlocked by playing, photo mode postcards, and Keeper Wren's 1–5 star rating
- [ ] Word Sparks from adaptive questions (the main game's bank, progress and teacher topics)
- [ ] 8 powers taught by creature types (Bloom, Splash, Sprout, Stonework, Shape, Glow, Craft, Count)
- [ ] 13 habitats from combinations of tiles and items; creatures visit and are befriended with questions
- [ ] Residents: 200+ possible creatures as 3D standees; befriended ones join the Word Book
- [ ] Workshop crafting: furniture and huts; Word Book creatures invited to huts
- [ ] Resident requests and zone unlocks; saved per player

## Your systems
- powers and sparks · in the slice
- habitats and residents · in the slice
- crafting and huts · in the slice
- zones · in the slice
- requests · thin stand-in

## Keep
-

## Avoid
- Copying Pokopia's characters, places or look: this is Word Wilds' own world *(guessed)*

## Out of scope
- Trading or battling inside Wildhaven; visits change only the host's island, and nothing is stored online

## Build order (v1 done; v2 below)
1. The island, walking, sparks, Bloom, and the first habitat with a creature moving in
2. All powers, crafting, huts, the rest of the habitats
3. Zones, requests, Heart Grove, polish
4. v2: biomes ring, story and pages, guardian trials and legendary powers, vinyl creatures, island visits
5. v5: fishing, rafts, living creatures and companions, daily surprises, dress-up and postcards (tuning in `haven/data.js`: FISH_*, WORD_CLASSES, EVENTS, HATS, BAGS, RARE_*). Test a surprise with `haven.html?event=meteor|rainbow|merchant|baby`
6. v6: adapts to each explorer: after tricky answers (under 60% of the last 12, or the main game's history until there are 5 here) Wildhaven reads questions and pages aloud, offers three choices, lights up the Lost Page sentence with the answer, gives a 💡 next-letter hint on letter tiles, shows ghost letters with no decoy fish when fishing, needs one fewer right answer to befriend (with one more try) and in trials (with one more courage), and halves the trial retry cost. At 85%+ fishing adds decoys. The main game already picks easier or harder questions per topic. Teachers can fix the level in the journal's Island tab; the main game's "read every question aloud" setting is honoured. Tuning: `HELP` in `haven/data.js`
7. v8 graphics pass (threejs-aaa-graphics-builder): cut-card chamfered tiles with a paper grain, swaying grass tufts on awake meadow, clouds drawn as one instanced mesh a zone, tiny props cast no real shadow, a 1024 shadow map on touch devices. Draw calls 1,396 → 765 and triangles 2.1M → 0.92M at 1280×720 (`window.__THREE_GAME_DIAGNOSTICS__`)
8. v9: a pulsing ring in the explorer's own colour under their feet; a ring of light ripples out from every big burst (waking land, building); still props are merged into one mesh per material. Draw calls 765 → 525 (desktop), 620 → 458 (tablet)
9. v10: the explorer is now Word Wilds' young wizard (the main game's own hero), modelled in Blender from its sprite with the blender-image-to-3d skill (`assets/models/CH_Wizard/`) and loaded as `haven/models/wizard.glb` (three.js GLTFLoader in `haven/vendor/loaders/`). Robe and hat take the player's colour, the belt takes the wardrobe's bag colour, wardrobe hats replace the wizard hat; if the model cannot load, the old explorer is drawn
10. v11: the wizard walks: hands swing, boots step and the hat sways while moving, and breathes gently when standing (code-driven in `World.animateWizard`, no rig)
11. v12: Letterpup is the first buddy modelled in Blender (`assets/models/CR_Letterpup/`, `haven/models/letterpup.glb`): it holds its B book, wags its tail and flops its paper ears; shiny pups are hue-turned like the sprite. Other creatures stay puffy cards, and Letterpup falls back to its card if the model cannot load
12. v13: Commakit (comma tail swishes, raised paw beckons) and Nounlet (ears flop, leaf flutters) join Letterpup as Blender-modelled buddies (`assets/models/CR_Commakit/`, `CR_Nounlet/`); the three starter buddies are all 3D now. Moving parts are a table in `haven/world.js` (`BUDDY_PIVOTS`)

---
**Who it's for / what they feel:** Pre-primary to Year 6 students in one class; calm pride in an island that is theirs.
