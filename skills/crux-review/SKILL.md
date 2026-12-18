---
name: crux-review
description: "Review code for real defects with the crux method: two passes (bugs, then structure), every finding verified against the code, defects only. Use for code review without changing code."
---

# crux-review

- Do not edit code. Check each function against its doc comment, one by one.
- Run two passes: one for bugs (behavior, boundaries, data loss, security), one for structure (spaghetti growth, ad-hoc conditionals in unrelated flows, state with two owners, files sprawling past ~1000 lines). Merge, dedupe, weight what both passes found.
- Verify every finding against the actual code before you list it: quote the line, trace the path that hits it. A finding you cannot trace is not a finding.
- List only real defects: file, location, what is wrong, why it matters, one entry each. No style nits, praise or filler.
- Look hard at boundaries (inclusive or exclusive ends, `<` vs `<=`), rounding, state that must be reset, values that span a period, error handling that loses data, and unchecked input.
