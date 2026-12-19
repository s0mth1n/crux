---
name: delegate
description: "Split independent tasks across subagents or parallel sessions safely. Use when asked to delegate or parallelize."
---

# delegate

- Delegate only independent work: separate files or subsystems, no shared state, no result needed before another can start. Related problems, or work on the same files, stays with one worker.
- Give each worker a brief that stands alone: the goal, the files it owns, the constraints, how to check its work, what to return. Paste what it needs; it has not seen this conversation.
- Keep the plan, the decisions and the integration for yourself. Run workers in parallel only when they cannot collide; otherwise in order.
- Treat each result as a claim. Read the diff, run the checks, look for overlap, then merge. A worker saying "done" is not done. If one is blocked, change something (context, task size, plan or model); never resend the same brief.
- If you have no way to delegate, do the tasks one at a time from the same briefs.
