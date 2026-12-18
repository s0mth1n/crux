---
name: crux-design
description: "Design the shape of a non-trivial change before coding: types, signatures, module boundaries. Use only when asked to design or architect something."
disable-model-invocation: true
---

# crux-design

1. Trace every part of the system the change touches: callers, data, tests, configuration.
2. Sketch two different shapes (types, signatures, module boundaries), not two variations of one. Say what each makes easy and what each makes hard.
3. Choose the one where each piece of state has one owner, callers need to know the least, and the interface is small. Prefer the shape that deletes branches and layers over one that rearranges them.
4. Move every caller to the new path and delete the old one in the same change. No compatibility layer unless something outside the repo depends on it.
5. State the decision and the reason in a few lines. Keep the sketch with the code, in a comment or note, only if a later reader needs it.

Stop and ask when two shapes differ on a requirement only the user can settle.
