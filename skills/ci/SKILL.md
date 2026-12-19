---
name: ci
description: "Get failing CI or PR checks green: first real error, one cause at a time. Use when CI or checks fail."
---

# ci

1. Find the branch's PR and list all its checks. That list, not one workflow's runs, is the truth: it includes every required check.
2. If checks are pending, wait for them (watch, stop at the first failure) instead of guessing. If any failed, start there.
3. Open the failed job's log and find the first actionable error, not the last line. Reproduce it locally with the same command when you can.
4. Fix one cause with the smallest safe change. Never skip hooks, disable a check or loosen a test to get green.
5. Push, then list all checks again (the set can change) and repeat.
6. Call a failure pre-existing only if you saw it fail before your first edit. Then if the base fixes it, bring the base in the way the repo usually does; if the base fails too, report it and leave it out of this branch. A flaky failure: re-run once and report the evidence.

Report the failing job and root error, the fixes in order, the current status and the next action.
