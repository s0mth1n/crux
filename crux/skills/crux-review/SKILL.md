---
name: crux-review
description: "Review code for real defects with the crux method: check each function against its doc comment, list only bugs. Use for code review without changing code."
---

# crux-review

- Do not edit code. Check each function against its doc comment, one by one.
- List only real defects: file, location, what is wrong, why it matters, one entry each. No style nits, praise or filler.
- Look hard at boundaries (inclusive or exclusive ends, `<` vs `<=`), rounding, state that must be reset, and values that span a period.
