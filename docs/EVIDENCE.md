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

## crux 0.3.0 additions (pi harness, NIM nemotron, rep 1, 2026-12-07)

| Rule | Inspired by | Basis |
|---|---|---|
| Evidence before claims: fresh full run, read whole output, count failures, keep run count and spread with a number | superpowers verification-before-completion, pstack explain-the-number | Measured: sp-vbc py 1.00 / js 0.90 on test-writing; explain-the-number 1.00/1.00 on the 14-bug fix task |
| Fix at the highest level that makes the mistake impossible (structure, types/lint, test, docs last) | pstack correct | Measured: 1.00/1.00 on the 14-bug fix task |
| Feature: sketch two shapes, one owner per state, callers know least | pstack architect | Measured: 1.00 feature score with second-leanest code (151 LOC vs 149-165 across 17 skills) |
| Review: two passes (bugs, then structure), merge and weight overlaps | thermos (thermo-nuclear double review) | Measured: 0.93 py / 0.87 js on the 14-bug review task |
| Review: verify every finding against the code before listing | superpowers receiving-code-review | Measured: 1.00/1.00 on the 14-bug review task, the only perfect cross-language score |
| Review: structure pass hunts spaghetti growth, ad-hoc conditionals, two owners per state, 1000-line sprawl | thermo-nuclear-code-quality-review | Measured: 1.00 py / 0.93 js on the 14-bug review task |
| Refactor: collapse one-caller wrappers, shrink state scope, 30-second reader test | pstack minimize-reader-load | Measured: 1.00 refactor score |
| Refactor: move callers and delete the old path in the same wave, no compatibility layers | pstack migrate-callers | Measured: 1.00 refactor score, leanest result (94 LOC) |
| Refactor: delete branches and layers rather than rearrange | thermo-nuclear-code-quality-review, mattpocock improve-codebase-architecture | Measured: both 1.00 refactor score |

Excluded after measurement: pstack no-comments (0.81 refactor, regressed behavior), ponytail-audit (0.00 review both languages), ponytail-debt (0.00 review js), ponytail-gain and self-improve hooks (no code output), pstack interrogate and show-me-your-work (1.00 py but 0.00 js: spent all turns questioning, never wrote findings).

## 0.3.1 (hybrid)
0.3.0 did not beat 0.2.0 on the tests/feature cells (2 reps, NIM-pi: tests py 0.90, js 0.85, feature 0.97; spread between reps 0.10). 0.3.1 restores the 0.2.0 crux-tests skill verbatim and keeps the 0.3.0 additions for review, refactor, bug fixing and evidence-before-claims.

## crux 0.5 (crux6), Dec 8 2026

Model: stealth/tinsel-alpha via pi, OpenRouter. n=5 for hard (12 injected bugs), n=3 for the rest. Mean tokens per run (prompt + completion), score in brackets.

| Task | control | crux 0.3.1 | crux5 | crux 0.5 |
|---|---|---|---|---|
| hard 12-bug fix | 38k (1.0) | 47k (1.0) | 42k (1.0) | 35k (1.0) |
| tests (mutants killed) | 166k (1.0) | 230k (1.0) | 130k (1.0) | 124k (1.0) |
| review (regex score) | 28k (0.33) | 42k (0.54) | 28k (0.29) | 28k (0.54) |
| writing | 15k | 34k | 33k | 22k |

Writing has no reliable quality score, so it is unmeasured. On NVIDIA nemotron-3.5-super (n=3 to 5) crux5 killed 0.77 of mutants on tests vs 0.56 with no skill; fix tasks sit at ceiling with no skill. Small n, one or two models: treat as indicative.

Early-stop guard (crux 0.5.1): adding "write the test file first, never end a turn without a file on disk" to the tests rule. NVIDIA nemotron, tests task, n=5: 0 early stops, mean 0.92 mutants killed, 134k tokens. Same model, no skill: 0.72 with 1 early stop, 206k tokens; crux5: 0.73, 1 early stop, 184k; crux 0.5 without the guard: 0.56, 2 early stops, 106k. Small n, one model.
