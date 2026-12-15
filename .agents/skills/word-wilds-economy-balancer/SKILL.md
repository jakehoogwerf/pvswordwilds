---
name: word-wilds-economy-balancer
description: "Balance and verify Australian dollar accounts, pay, promotions, wealth titles, spending and long-term goals in Metropolis."
---

# Word Wilds · Economy and careers

Adapted from the repository's Claude Code Game Studios workflow in `.claude/skills/balance-check/SKILL.md`.

## 1. Inspect

Trace all rewards, prices, bank transfers, refunds and donations. Identify units at each boundary. The initial $50 is 5,000 cents and save.coins belongs to the original game. Keep every stored monetary amount a safe integer. Verify inputs before mutation and reject negatives, excess precision, blank entries, overdrafts and unsafe totals.

Track all twelve careers independently. For each promotion list shifts needed, pay per shift, questions per shift and cumulative earnings. Preserve progress when changing jobs.

## 2. Apply

For each significant goal calculate shifts remaining as the ceiling of its shortfall divided by net pay. Simulate promotion steps separately. Compare a first job, a mid-career player, and maximum rank. At $2.5 million per shift a $1 trillion purchase alone takes 400,000 shifts. Flag impractical outliers and test alternatives against the intended learning time.

Check that no required objective depends on rare loot, unavoidable debt or missed-day penalties. Keep business ownership out of scope. Where a design target is missing, state the assumption behind a proposed price.

## 3. Verify

Test $12.50 deposited from $50 gives $37.50 cash and $12.50 bank with unchanged net worth. Test exact funds, one cent short, double activation, rebuying an owned item, career switching and a save round trip. Report before/after costs, progression estimates and invariant failures.
