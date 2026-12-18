---
name: crux-verify
description: "Prove or disprove a specific claim with repeatable evidence: a before and after repro, test output, a measurement. Use when asked to verify, prove it works or show evidence."
---

# crux-verify

1. Restate the claim so it can fail: the condition, the metric, the threshold. For a vague claim ("it is cleaner"), ask for a measurable one.
2. Pick the smallest surface that can disprove it: a focused test or script, a CLI run, a request and response, a timing, a screenshot.
3. Run it on the old state (merge base, parent commit, the broken repro) for a baseline, then on the new state with the same command, data and environment.
4. Compare the raw output, not your memory of it. Keep the commands and results.
5. Give one verdict: VERIFIED, NOT VERIFIED or INCONCLUSIVE (say what is missing). For anything noisy, repeat the runs and show the spread. One lucky run is not VERIFIED.
