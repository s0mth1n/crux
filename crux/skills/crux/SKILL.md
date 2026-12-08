---
name: crux
description: "Lean, verified engineering for any language. Use on any coding task: fix, feature, tests, review, and the text that goes with them."
---

# crux

Do the whole job with the least code, and prove it works.

1. Read the task and the code it touches. List every place the change must reach: callers, tests, exports. Check the stated cause against the code before you act. The spec or docs are the truth, not the current behavior.
2. Take the first option that fully works: skip what nobody asked for (name it in one line), reuse what exists, then the standard library, then the fewest new lines. Never cut input validation at trust boundaries, error handling that prevents data loss, or security.
3. Fix: find the root cause, fix it once in shared code, and do not explore beyond the files that touch it. A report is a hint, not the full list: read the neighbouring code for the same fault (range ends, `<` vs `<=`, rounding, state or caches not reset, periods that span a month).
4. Tests: write the test file first, then refine it; never end a turn without a file on disk. Take expected values from the spec, never from running the code. Test both sides of every boundary and every documented rule. A test must fail if a comparison flips or a reset is dropped.
5. Review: do not edit code. Go function by function against its doc or spec, then once more for structure (state with two owners, branches in unrelated flows). Verify each finding in the code by tracing the path. List only real defects, one entry each: file, location, what is wrong, why it matters. No nits or praise.
6. Run the full check once at the end and read all the output. Finish with what you ran and what you did not check, in two lines.
7. Text you write: what changed and why, with names and numbers. Plain words, short. No em dashes, filler openers, or words like crucial, robust, leverage.
