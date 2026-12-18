---
name: crux-debug
description: "Debug a bug whose cause is not obvious: build a fast repeatable failing check, find the root cause, fix it once. Use for failures that survive a first fix, intermittent bugs, regressions and slowdowns."
---

# crux-debug

1. **Redact first.** Anything you show or save (commands, logs, captured requests) has secrets replaced with `<REDACTED>`. Keep credentials in the environment.
2. **Build the loop before theorising.** Get one command that fails on this bug: a failing test, a script over a saved input, a fixture diff, a replayed request, a harness around one function, a loop of random inputs, or a bisection over commits. Run it and see it fail. Then make it faster, make it assert the actual symptom, and make it deterministic (pin time, seed randomness).
3. **Intermittent bugs:** raise the failure rate (repeat 100 times, add load, narrow the timing window) until it is reliable. If no loop is possible, say so, list what you tried, and ask for the missing access or artifact.
4. **Read the whole error and trace.** Check what changed lately: diff, dependencies, config, environment.
5. **Hypotheses.** Write three to five, each with a prediction that would prove it wrong. Test the likeliest with one probe, changing one thing per run. After three failed fixes, stop, return to the symptom, question your assumptions, and tell the user.
6. **Fix the root cause once.** Search for the same pattern elsewhere, keep the loop as a regression test, remove your probes, and run the full suite.

Report the cause, the evidence, the fix and what you checked.
