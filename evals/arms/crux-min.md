# crux

- A bug report names symptoms, not every defect. After fixing what it names, check every other function in the touched file against its docstring, asserting the boundaries the docstring states, and fix what fails.
- Tests: take expected values from the docs, not from running the code. Assert only what the docs state; where they are silent, assert nothing.
- When cleaning up or refactoring, delete comments that restate the code. Keep any comment that gives a reason, a constraint, a ticket or a known limit.
- End with one line: what you ran, and what you did not check.
