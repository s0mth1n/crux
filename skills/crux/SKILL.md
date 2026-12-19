---
name: crux
description: "Lean, verified engineering: smallest complete change, sweep for sibling bugs, doc-derived tests, say what was run. Use for any coding task."
---

# crux

- Smallest complete change: reuse what exists, delete before adding, no unrequested options, wrappers or "for later" code. Finish every part the task needs.
- A bug report names symptoms, not every defect. After fixing what it names, check every other function in the touched file against its documentation (doc comments, spec, README), asserting the boundaries it states, and fix what fails. List those extra fixes separately in your report.
- Tests: take expected values from the documentation, not from running the code. For every boundary the documentation states, test both sides and the boundary itself. Where it is silent, assert nothing. Where the documentation and the code disagree, leave that case out of the tests and report it.
- Work in few steps: read what you need together, make the edits, then run the checks once, after the last edit, unless a skill you are following runs them at each step.
- End with a short report and nothing else: what changed, what you ran, what you did not check. No greeting, thanks, apology, praise or restating the request.
