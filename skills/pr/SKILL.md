---
name: pr
description: "Open, clean up or answer review on a pull request: branch, focused commits, a PR a reviewer can follow."
---

# pr

## Open a PR

1. Put the work on a new branch cut from the latest base; carry uncommitted work over, never discard it. One change set per branch.
2. Make focused commits; each one builds and passes on its own. Group by dependency order: schema or API, core logic, wiring, surface, tests.
3. Run the full check before pushing. Do not push if it fails or if you did not run it.
4. Write the PR for a reader who has not seen the work: what changed and why, the files that matter, risk and rollout, and the evidence (commands run, results). Follow the repo's PR template and contributing guide if it has them. Separate generated or mechanical files from logic. No filler.
5. Report the branch name, the PR link and what you checked.

## Make an existing PR easier to review

Find what slows a reviewer: noisy or fixup commits, a stale description, unrelated changes, mechanical and logic changes mixed, missing tests. Propose the plan first. Rewrite history only if asked or agreed, and never push a rewrite whose final tree differs from the original: compare tree hashes before and after.

## Isolate and finish the work

For work that should not touch the current tree, use a separate worktree or checkout on its own branch and confirm the tests pass there before changing anything. When the work is done and the full check passes, offer the choices: merge locally, open a PR, keep the branch, or discard it. Discard only on explicit confirmation, after listing what would be lost.

## Answer review comments

1. Collect every review and discussion comment. Group by severity and by what action each needs.
2. Check each against the code before acting. If the reviewer is right, fix it at the root. If not, reply with the evidence (the line, the test, the doc), politely and briefly. Do not agree to a change you have not verified.
3. Reply to each thread once it is handled, saying what changed. List the open questions that need the reviewer.
4. Re-run the full check after the fixes.
