---
name: crux-fix
description: "Fix a bug with the crux method: reproduce, fix the root cause at the highest level that prevents it, then sweep neighbouring code for the same kind of fault. Use for bug reports and failing tests."
---

# crux-fix

1. Reproduce: run or write the smallest check that fails for the reported reason.
2. Grep every caller of the code you will touch. Fix the root cause once, in the shared code, at the highest level that makes the mistake impossible: structure first, then types or a lint whose error names the fix, then a test. A guard that hides bad state is not a fix; a doc nobody reads is last.
3. The report may be incomplete. Read the neighbouring code for the same kind of fault: range ends (inclusive or exclusive), `<` vs `<=`, rounding, caches or state not reset, periods that span a month or year end.
4. Re-run the failing check fresh and the full suite, and read the whole output. Report what you ran and what you did not check.
