---
name: debug
description: "Find the root cause of a non-obvious bug: flaky or intermittent failures, regressions, slowdowns, or a fix that did not work."
---

# debug

This skill runs its checks at every step on purpose; here that replaces the general habit of running checks once after the last edit.

1. **Build the loop before theorising.** Get one command that fails on this bug: a failing test, a script over a saved input, a fixture diff, a replayed request, a harness around one function, a loop of random inputs, or a bisection over commits. Run it and see it fail. Then make it faster, make it assert the actual symptom, and make it deterministic (pin time, seed randomness). If no loop is possible, say so, list what you tried, and ask for the missing access or artifact.
2. **Intermittent bugs:** raise the failure rate (repeat 100 times, add load, narrow the timing window) until it is reliable. For a race, wait on the real condition with a timeout, never a fixed sleep.
3. **Read the whole error and trace.** Check what changed lately: diff, dependencies, config, environment.
4. **Hypotheses.** Write three to five, each with a prediction that would prove it wrong. Test the likeliest with one probe, changing one thing per run. After three failed fixes, stop, return to the symptom, question your assumptions, and tell the user.
5. **Fix the root cause once.** First write "root cause: X because Y", Y a mechanism you saw; without it, a guard at the crash site, swallowed error, type ignore, retry, longer timeout, weakened test or special case for the failing input is a symptom patch. Search for the same pattern elsewhere, keep the loop as a regression test (revert the fix to watch it fail, then restore), remove your probes, and run the full suite.

Anything you show or save (commands, logs, captured requests) has secrets replaced with `<REDACTED>`; keep credentials in the environment.

Report the cause, the evidence, the fix and what you checked.
