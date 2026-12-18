---
name: crux-retro
description: "Review a session or period for what to change in the agent's environment: missing checks, slow navigation, bloated instructions. Use when asked for a retro or lessons learned."
---

# crux-retro

Read the actual session, or the commits and logs of the period named. Do not speculate.

Look for:
- Time spent finding files: add a short pointer where the agent looked first.
- Mistakes an automated check could have caught: add or wire the lint, type or test. For a mechanical rule, build the check instead of writing prose about it.
- Instructions that change nothing, or files grown too big: delete them, or move detail into docs the instruction file points to.
- Expensive or repeated tool calls, and information the agent lacked.

Rank findings by what they cost. For each give the evidence from the session, the smallest fix and where it goes. Present them; apply only if asked.
