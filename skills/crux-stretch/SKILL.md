---
name: crux-stretch
description: "Turn a modest request into a bold, checkable one: a big measurable target, an invariant that must hold, a proof bar. Use only when asked to push harder or 10x something."
disable-model-invocation: true
---

# crux-stretch

A small ask gets a small result; a large ask with a hard guard forces real redesign. This skill rewrites the ask. It does not do the work.

1. Take the task from the user's words, or their last request. Look at the real code, numbers or history first, so the new target rests on measurements.
2. Name the modest result the current wording would settle for.
3. Pick the lever on the same axis, not new scope: a metric far beyond tuning (latency, cost, size, build time); deleting half or more while keeping behavior; turning every past case (each past bug, each endpoint) into a permanent automated check; or listing the hidden invariants and proving them or finding a counterexample.
4. State the invariant that cannot break (no behavior change, zero regressions, every caller still works) so the push cannot win by cutting corners.
5. State the proof bar: the measurement, test run, diff size or counterexample search that shows success. Also state the honest floor: if the full target hits a real wall, what evidence shows the true limit, so the work ends on a verified result and not a faked one.
6. Write the new ask in one block the user can run: the target (a number or "every"), the baseline, the invariant, the proof bar.

Stop after the rewrite and offer to run it. Do not start work unprompted. Ban vague goals ("world-class", "much better"); every target is a number or a universal.
