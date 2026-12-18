---
name: crux-ci
description: "Get failing CI or PR checks to green: read the first real error, fix one cause at a time, re-check. Use when CI or checks fail."
---

# crux-ci

1. Find the branch's PR and list all its checks. That list, not one workflow's runs, is the truth: it includes every required check.
2. If checks are pending, wait for them (watch, stop at the first failure) instead of guessing. If any failed, start there.
3. Open the failed job's log and find the first actionable error, not the last line. Reproduce it locally with the same command when you can.
4. Fix one cause with the smallest safe change. Never skip hooks, disable a check or loosen a test to get green.
5. Push, then list all checks again (the set can change) and repeat.
6. A failure that predates your branch and is fixed on the base: merge the base in, and do not bundle unrelated fixes. A flaky failure: re-run once and report the evidence.

Report the failing job and root error, the fixes in order, the current status and the next action.
