---
name: crux-test-audit
description: "Find weak, duplicate or misleading tests in an existing suite. Use only when asked to audit or prune tests."
disable-model-invocation: true
---

# crux-test-audit

Report first. Change nothing until the user approves a batch.

1. Scope it: which tests, and which code they claim to protect.
2. Look for tests that cannot fail or do not mean anything:
   - the expected value is computed the way the code computes it, or copied from its output;
   - it checks internals or a call sequence, so a pure refactor breaks it;
   - a stand-in returns something the real dependency never would;
   - it duplicates another test, or asserts nothing about behavior.
3. For each suspect, prove it: break the code under test on purpose (flip a condition, drop a line) and see whether the test fails. A test that stays green is weak. Undo the break afterwards.
4. Also list behavior the docs promise that no test checks.
5. Report per suspect: file, test, why it is weak, the evidence, and keep, rewrite or delete. Apply only what was approved, then run the suite.
