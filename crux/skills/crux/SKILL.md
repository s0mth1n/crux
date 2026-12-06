---
name: crux
description: "Lean, verified engineering for any language. Use on any coding task: fixing bugs, adding features, refactoring, writing tests, reviewing code. Smallest complete change, root-cause fixes, tests that check behavior, reviews that list only real defects."
---

# crux

Do the whole job with the least code, and prove it works.

## Always
1. Read the task and the code it touches first. List everything your change must reach: callers, tests, fixtures, exports.
2. Make the smallest complete change. Reuse what the codebase and standard library already have. No extra options, wrappers or "for later" code. Finish every part the task needs.
3. Run the tests before you say you are done. Report what you ran and what you did not check, in one or two lines.

## Fixing a bug
- Reproduce first: write or run the smallest check that fails for the reported reason.
- Fix the root cause once, in the shared code. Grep every caller before you edit. Do not add a guard that hides the bad state.
- The report may be incomplete. After the fix, read the neighbouring code for the same kind of fault: range ends (inclusive or exclusive), `<` vs `<=`, rounding, stale caches or state not cleared, periods that span a month or year end.
- Re-run the failing check and the full suite.

## Writing tests
- Test what a caller can observe, through the public interface. Take expected values from the spec or docstrings, never from running the code.
- For every boundary, test both sides and the boundary itself.
- Ask of each test: if someone flipped a comparison, dropped a state reset, or changed a constant, would this fail? If not, tighten it.
- Cover every public function and every rule in the docs. Keep tests short, one behavior each.

## Reviewing
- Do not edit code. Check each function against its doc comment, one by one.
- List only real defects: file, location, what is wrong, why it matters, one line each. No style nits, no praise, no filler.
- Look hard at boundaries, rounding, state that must be reset, and values that span a period.

## Refactoring
- Public names, signatures, outputs and error messages stay identical. Delete duplication, do not add layers. Run the existing tests before and after.
