---
name: verify
description: "Run code to settle whether a claim about it is true, old state against new. Use for: is that true, check it, did the fix work, is it faster."
---

# verify

1. Restate the claim so it can fail: the condition, the metric, the threshold. For a vague claim ("it is cleaner"), pick a measurable stand-in yourself and say which; ask only if no reasonable one exists.
2. Pick the smallest surface that can disprove it: a focused test or script, a CLI run, a request and response, a timing, a screenshot.
3. For a claim about a change, run it on the old state (merge base, parent commit, the broken repro) for a baseline, then on the new state with the same command, data and environment. Check the old state out in a separate worktree so uncommitted work is untouched.
4. Compare the raw output, not your memory of it. Keep the commands and results.
5. Give one verdict: VERIFIED, NOT VERIFIED or INCONCLUSIVE (say what is missing). For anything noisy, repeat the runs and show the spread. One lucky run is not VERIFIED.
