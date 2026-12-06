# Where each rule in crux comes from

Rules are written in original words. "Measured" means a head-to-head result on the same task; "mechanism" means no test separated it from the others, but the rule targets a failure that is visible in the task design.

| Rule | Inspired by | Basis |
|---|---|---|
| Read first, list everything the change reaches | ponytail, pstack blast-radius | Measured: ponytail wrote the least code in feature and refactor tasks (80 vs 108 lines refactor, control 108) |
| Smallest complete change, delete before add | ponytail, pstack subtract, thermo-nuclear | Measured (same runs) |
| Check the stated cause against the code | pstack attack-the-premise | Mechanism |
| Run tests, report what was and was not checked | superpowers verification, pstack prove-it | Mechanism (no ceiling separation) |
| Reproduce first, one change at a time, step back after three failures | superpowers debugging, mattpocock diagnosing-bugs, pstack tdd | Mechanism: all bug-fix variants reached ceiling, so no ranking |
| Fix root cause once, grep callers | pstack fix-root-causes, ponytail | Mechanism |
| Sweep neighbouring code for the same fault | issue lists covered 5 of 8 planted bugs; every top run found the rest | Mechanism |
| Spec lines become tests first | superpowers tdd, mattpocock tdd | Mechanism for features |
| Test through the public interface, expected values from spec, both sides of boundaries, would-it-fail check | pstack tdd + test-behavior | Measured: only skill set with 3 of 3 perfect mutant scores in the Python test-writing round |
| Review each function against its doc comment, defects only | mattpocock code-review, superpowers review, pstack review | Measured: these three scored 1.00; ponytail-review (21 entries) and thermo (15) scored no better than reviews with 6 to 7 entries |
| Look for data-loss error handling and unchecked input | thermo-nuclear | Mechanism |
| Refactor: one place per logic, move callers then delete old path, small interface | pstack migrate-callers, mattpocock codebase-design | Mechanism; measured part: smallest refactor results were 70 to 80 lines from the lean skills |
