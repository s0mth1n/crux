---
name: crux-fix
description: "Fix a bug with the crux method: reproduce, fix the root cause once, then sweep neighbouring code for the same kind of fault. Use for bug reports and failing tests."
---

# crux-fix

1. Reproduce: run or write the smallest check that fails for the reported reason.
2. Grep every caller of the code you will touch. Fix the root cause once, in the shared code. A guard that hides bad state is not a fix.
3. The report may be incomplete. Read the neighbouring code for the same kind of fault: range ends (inclusive or exclusive), `<` vs `<=`, rounding, caches or state not reset, periods that span a month or year end.
4. Re-run the failing check and the full suite. Report what you ran and what you did not check.
