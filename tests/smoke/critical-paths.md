# Critical paths

The paths that must work before a new `index.html` goes live. ✅ means an
automated test covers it (`tests/integration/smoke.spec.js`); ⬜ means it is
checked by hand.

- ✅ The title screen loads with no script errors
- ✅ A new player can make a profile, pick a first buddy and reach the world map
- ✅ Progress is saved on the device and is still there after a reload
- ✅ Word Book, Team, Quests and Bag open and return to the map
- ⬜ A wild encounter: answer questions, fill hearts, befriend the creature
- ⬜ A gym battle can be won and gives a badge
- ⬜ Teacher settings: topics on/off and custom words take effect
- ⬜ Save code: make one on one device and load it on another
- ⬜ Online: join a room, trade, battle a friend (needs the live Supabase project)
- ⬜ Teacher dashboard: class code + PIN shows the class's progress

## Wildhaven (`haven.html`)

- ✅ Loads for a player; sends a visitor with no player back to Word Wilds
- ✅ Spark Well gives sparks for a right answer
- ✅ Bloom, flowers → Flower Bed → visitor befriended → moves in → in the Word Book
- ✅ The island is saved per player
- ✅ Huts: build, add 2 furniture, invite a Word Book creature (checked by hand with a Playwright probe)
- ✅ A Lost Page: wrong answer asks you to reread, right answer saves it (+5 sparks) and shows in the journal
- ✅ Guardian Trial: chapter goals done → shrine → trial → legendary power, legend resident, next biome opens
- ✅ All 9 shrines reachable once their biome is open; 24 pages placed
- ✅ Visiting: open island → code → friend joins → their Bloom changes the host's island and costs their sparks → Visitors' Book (two tabs, `?net=local`)
- ⬜ Visiting over the internet between two devices (needs the class's Supabase settings in `online-config.js`)
- ⬜ Plays smoothly on the class's slowest device (Chromebook / iPad)
