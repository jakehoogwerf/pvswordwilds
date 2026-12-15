---
name: word-wilds-game-developer
description: "Implement or review Word Wilds 2D game changes involving university travel, city state, scripts, profiles or save migration."
---

# Word Wilds · Game integration

Adapted from the repository's Claude Code Game Studios workflow in `.claude/skills/map-systems/SKILL.md`.

## 1. Inspect

Read CLAUDE.md for the static web setup. Start at index.html and follow the actual script tags, action table and map entry into metropolis.js. Keep index.html and online-config.js at the root and check relative assets on both file URLs and a GitHub Pages project path. Keep changes on the requested branch and leave the separate 3D game alone unless requested.

List each change's producer, consumers and persistent fields. Resolve cycles before rendering UI. For instance, a lab chapter that requires two companions needs a repeatable way to acquire a second companion before that chapter.

## 2. Apply

Keep city state in save.metro and call persist() on completed changes. Initialise missing fields independently, preserving zero, false, earned badges and stable identifiers. Treat imported saves as untrusted. Validate bounds and enum values before indexing arrays, and render player text with textContent or the game's escape function.

Trace showMap(), showUniMap(), metroAllowed() and enterMetro(). Apply the same gate to visibility and entry. Graduation uses save.chapters.u6, early access uses settings.metroAccess, and a developer shortcut must stay local. Return to the same player and campus with keyboard, audio and timers cleaned up.

## 3. Verify

Verify a pre-expansion save, a partial city save, two separate profiles and an encodeSave()/decodeSave() round trip. Compare team, Word Coins, chapters and city balances. Check a fresh profile cannot bypass graduation. Report changed paths, any migration and the checks actually run.
