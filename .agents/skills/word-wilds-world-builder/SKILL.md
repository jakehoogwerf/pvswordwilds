---
name: word-wilds-world-builder
description: "Build and test Metropolis city streets, district routes, interiors, vehicles, story gates and side quests in Word Wilds."
---

# Word Wilds · World and story

Adapted from the repository's Claude Code Game Studios workflow in `.claude/skills/map-systems/SKILL.md`.

## 1. Inspect

Trace the district list, chapter routes, licence requirements and all travel entry points. Sketch a directed graph with location, prerequisites, activity, reward and exit. Include phone shortcuts, neighbour jobs, canvas edges and story buttons. Walk from the train with $50, no badges and no vehicle. Check every mandatory objective has an accessible prerequisite.

Respect the approved arc through Team Profit, Sunny's betrayal and redemption, and Dr Nought's help. Keep Team Jumble out. Distinguish the 20 central chapters from 40 optional errands.

## 2. Apply

Keep IDs stable across maps, entrances and saved position. Reuse one destination check for walking, fast travel, vehicles and story actions. Test Profit Tower before and after all eight licences. Show unmet requirements with a way back. For each new district add a visible landmark and a local interaction that changes play.

Use elapsed time with a bounded frame delta. Test diagonal motion, collision, resizing and doorway alignment. Clear held keys on blur, release input listeners on exit and stop animation loops when the canvas detaches.

## 3. Verify

Play one legal route, one attempted shortcut and a return trip. Test keyboard arrows, Enter and focus after switching away. Verify reopening a completed quest cannot pay twice. Summarise reachability, unresolved locks and tested paths.
