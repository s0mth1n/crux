---
name: tdd
description: "Build new behavior test-first, one small slice at a time. Use when asked for test-driven development or red-green work."
---

# tdd

This skill runs its checks at every step on purpose; here that replaces the general habit of running checks once after the last edit.

1. Pick the public boundary you will test at (the interface a caller uses) and say which. Tests go there, never against internals, so a refactor does not break them.
2. Work in vertical slices: one behavior, one failing test, the least code that passes it, then the next. Do not write all the tests first; each test should respond to what the last slice taught you.
3. See the test fail for the right reason before writing code. A test that never failed proves nothing. Name the realistic bug each test catches; do not assert on constants, wording, or that a mock was called.
4. Expected values come from outside the code: a worked example, the spec, a known literal. Never recompute the answer the way the code does, and never paste in what the code printed.
5. Replace a collaborator with a fake only at a true system edge, and make the fake do only what the real one does.
6. When a slice is green, tidy the code, run the whole suite, then start the next slice. Do not add behavior no test asked for.
