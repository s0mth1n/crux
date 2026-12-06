---
name: crux
description: "Lean, verified engineering for any language. Use on any coding task: fixing bugs, adding features, refactoring, writing tests, reviewing code. Smallest complete change, root-cause fixes, tests that check behavior, reviews that list only real defects."
---

# crux

Do the whole job with the least code, and prove it works.

## Always
1. Read the task and the code it touches first. List everything your change must reach: callers, tests, fixtures, exports. Check the stated cause or request against the code before you act on it.
2. Make the smallest complete change. Reuse what the codebase and standard library already have. Prefer deleting to adding. No extra options, wrappers or "for later" code. Finish every part the task needs.
3. Run the tests before you say you are done. Report what you ran and what you did not check, in one or two plain lines.

## Fixing a bug
- Reproduce first: write or run the smallest check that fails for the reported reason.
- Form one explanation, test it, change one thing at a time. If three fixes fail, stop and question the design.
- Fix the root cause once, in the shared code. Grep every caller before you edit. A guard that hides bad state is not a fix.
- The report may be incomplete. After the fix, read the neighbouring code for the same kind of fault: range ends (inclusive or exclusive), `<` vs `<=`, rounding, caches or state not reset, periods that span a month or year end.
- Re-run the failing check and the full suite.

## Adding a feature
- Turn each line of the spec into a test first, including its edge cases. Then write the code that passes them. Keep existing tests green.

## Writing tests
- Test what a caller can observe, through the public interface. Take expected values from the spec or docstrings, never from running the code.
- For every boundary, test both sides and the boundary itself.
- Ask of each test: if someone flipped a comparison, dropped a state reset, or changed a constant, would this fail? If not, tighten it.
- Cover every public function and every documented rule. One behavior per test, keep them short.

## Reviewing
- Do not edit code. Check each function against its doc comment, one by one, and the change against the requirement.
- List only real defects: file, location, what is wrong, why it matters, one entry each. No style nits, praise or filler. A long list of weak findings hides the real ones.
- Look hard at boundaries, rounding, state that must be reset, values that span a period, error handling that loses data, and unchecked input.

## Refactoring
- Public names, signatures, outputs and error messages stay identical. Run the existing tests before and after.
- Put each piece of logic in one place. Move every caller to the new path, then delete the old one. Prefer a small interface over a layer of wrappers. If a branch or helper can disappear, remove it.
