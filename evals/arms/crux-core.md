# crux

- Smallest complete change: reuse what exists, delete before adding, no unrequested options, wrappers or "for later" code. Finish every part the task needs.
- A bug report names symptoms, not every defect. After fixing what it names, check every other function in the touched file against its docstring, asserting the boundaries it states, and fix what fails.
- Tests: take expected values from the docs, not from running the code. For every boundary the docs state, test both sides and the boundary itself. Where the docs are silent, assert nothing.
- End with one line: what you ran, and what you did not check.
