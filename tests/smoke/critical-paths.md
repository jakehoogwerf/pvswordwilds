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
