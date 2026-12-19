---
name: review
description: "Review code for real defects in two passes, bugs then structure, each finding verified. Use when asked to review a diff or branch."
---

# review

- Scope: the diff against the base branch, or the files named. Do not edit code.
- Check each changed function against its doc comment, one by one; where it has none, against what its callers expect.
- Run two passes: one for bugs (behavior, boundaries, data loss, security), one for structure (spaghetti growth, ad-hoc conditionals in unrelated flows, state with two owners, files sprawling past ~1000 lines). Merge, dedupe, weight what both passes found.
- Verify every finding against the actual code before you list it: quote the line, trace the path that hits it. A finding you cannot trace is not a finding.
- List only real defects, most severe first: file, location, what is wrong, why it matters, one entry each. No style nits, praise or filler. If you find none, say so and say what you checked.
- Look hard at boundaries (inclusive or exclusive ends, `<` vs `<=`), rounding, state that must be reset, values that span a period, error handling that loses data, and unchecked input.
