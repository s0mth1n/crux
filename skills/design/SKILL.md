---
name: design
description: "Design the shape of a non-trivial change before coding: types, signatures, module boundaries. Use only when asked to design or architect something."
disable-model-invocation: true
---

# design

1. Trace every part of the system the change touches: callers, data, tests, configuration.
2. Sketch two different shapes (types, signatures, module boundaries), not two variations of one. Say what each makes easy and what each makes hard.
3. Choose the one where each piece of state has one owner, callers need to know the least, and the interface is small. Prefer the shape that deletes branches and layers over one that rearranges them. If the plain standard fix is already right, say so and use it.
4. Make scripts, migrations and data jobs safe to rerun: act on current state, write to a temp path, then rename.
5. Plan the move: every caller onto the new path and the old one deleted, with no compatibility layer unless something outside the repo depends on it. With many callers or outside users, stage it as the migrate skill does (expand, migrate, contract).
6. State the decision and the reason in a few lines. Keep the sketch with the code, in a comment or note, only if a later reader needs it.

Stop and ask when two shapes differ on a requirement only the user can settle.
