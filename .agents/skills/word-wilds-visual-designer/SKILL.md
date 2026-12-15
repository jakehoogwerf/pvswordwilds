---
name: word-wilds-visual-designer
description: "Improve Word Wilds 2D UI, city presentation, SVG or canvas artwork, animation, accessibility and performance on school laptops."
---

# Word Wilds · Visual design

Adapted from the repository's Claude Code Game Studios workflow in `.claude/skills/perf-profile/SKILL.md`.

## 1. Inspect

Inspect the active screen and shared selectors in index.html and the styles scoped to #metro. Capture the starting layout at a laptop viewport and a narrow touch viewport. Identify the main action, the information a child needs, and the route back. Compare with surrounding Word Wilds menus before changing shared UI.

## 2. Apply

Use a clear heading, readable prices, visibly distinct controls, accessible names and keyboard focus. Keep critical information visible without relying on colour, sound or animation. Test long names, trillion-dollar balances, bank input errors and a focused dialogue at 200% zoom. Preserve a tap alternative to dragging and respect reduced motion for both CSS and canvas.

Prefer reusable original SVG or canvas assets. Check silhouettes at actual display size. On streets and animated menus cache static geometry and sprites, avoid repeated DOM writes per frame, and stop animation and sound on close.

## 3. Verify

Compare screenshots before and after. Measure frame timing during travel and after repeated reopenings. Check resource growth, clipped labels, contrast, input focus and return navigation. Separate measured costs from predictions. Report tested dimensions and any device coverage gaps.
