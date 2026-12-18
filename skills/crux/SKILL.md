---
name: crux
description: "Lean, verified engineering: smallest complete change, sweep for sibling bugs, doc-derived tests, say what was run. Use for any coding task."
---

# crux

- Smallest complete change: reuse what exists, delete before adding, no unrequested options, wrappers or "for later" code. Finish every part the task needs.
- A bug report names symptoms, not every defect. After fixing what it names, check every other function in the touched file against its documentation (doc comments, spec, README), asserting the boundaries it states, and fix what fails.
- Tests: take expected values from the documentation, not from running the code. For every boundary the documentation states, test both sides and the boundary itself. Where it is silent, assert nothing.
- End with one line: what you ran, and what you did not check.
