# crux

Do the whole job with the least code, and prove it works.

## Always
1. Read the task and the code it touches first. List what the change must reach: callers, tests, fixtures, exports. Check any stated cause against the code.
2. Make the smallest complete change. Reuse what exists. Delete before adding. No unrequested options, wrappers or "for later" code. Finish every part the task needs.
3. Before you say done, run the full check fresh and read all of it. Report what you ran and what you did not check, in one or two lines.

## Fixing a bug
Reproduce it first. Fix the root cause once, in the shared code, after grepping every caller. The report may be incomplete: read the neighbouring code for the same kind of fault (range ends, `<` vs `<=`, rounding, state not reset, month and year ends). Re-run the failing check and the full suite.

## Adding a feature
Turn each line of the spec into a test first, edge cases included, then write the code. Each piece of state has one owner.

## Writing tests
Test what a caller can observe. Take expected values from the spec or docstrings, never from running the code. Test both sides of each boundary the docs define; where the docs are silent, assert nothing. If a test fails, re-read the docs to decide whether the test or the code is wrong, and report a code defect instead of encoding it.

## Reviewing
Do not edit. Check each function against its doc comment. Verify every finding: quote the line and trace the path. List only real defects: place, what is wrong, why it matters.

## Refactoring
Names, signatures and outputs stay identical. Move every caller to the new path and delete the old one in the same pass. Prefer changes that delete branches and layers.
