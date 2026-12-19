# crux evals

Measures whether a rule set helps a coding agent, on tasks with deterministic graders (no LLM judge).

## Cells

| Cell | Agent does | Score |
|---|---|---|
| fix | Fix a billing-period module that has 8 planted bugs; the report names only 2 | hidden test groups passing / 8 |
| tests | Write tests for the correct module | planted bugs (mutants) the tests catch; 0 if they fail on correct code, unless they fail only where the code disagrees with its docs (`docfix.json`), in which case they are graded against the doc-true code |
| review | Review the buggy module, write `findings.json` | F1 of planted bugs found vs false positives |
| feature | Add `next_billing_date` (has a month-end drift trap) | hidden tests passing / 7; 0 if existing tests break |
| refactor | Remove duplication in `pricing.py` | behavior tests passing / 3, times duplication removed (full at half the lines, 0 untouched) |

Fixtures exist for Python (`fixtures/py`) and JavaScript (`fixtures/js`); the unslop cell is listed in `tasks.mjs`.

## Run

```bash
node evals/selftest.mjs                      # graders must score scaffold ~0 and reference solutions ~1
node evals/run.mjs --harness claude --model haiku --arms none,crux-0.3.1 --reps 3
node evals/report.mjs evals/results/*.jsonl
node evals/rescore.mjs evals/results/*.jsonl > /tmp/rescored.jsonl   # apply the current graders to old rows where possible
```

`CRUX_EVAL_WORK` sets the scratch folder for run directories.

## Isolation (verified, not assumed)

Probes asked each harness to list what it had loaded:

- **Claude Code**: by default about 150 of the user's skills leak in. Runs use `--setting-sources project --disable-slash-commands`, which gave an empty list. `--bare` is not usable: it needs an API key and never reads the OAuth login.
- **agy**: the user's global `ponytail` plugin and a personal rule leak into every run, and `--disable-slash-commands` does not remove them. Runs use a clean `HOME` (`CRUX_AGY_HOME`) holding only `.gemini/config/config.json` and `.gemini/antigravity-cli/{settings.json,installation_id}`; login still works there and only built-in skills load.

## How an arm reaches the model (verified with a canary line)

- **Claude Code**: `--append-system-prompt-file` (a `CLAUDE.md` in the working directory is not read in `-p` mode).
- **agy**: `AGENTS.md` in the working directory.

The two routes are not identical, so compare arms within a harness, not across harnesses.

## Gate

A rule ships only if it is at least as good as the re-measured 0.3.1 arm in every cell, over 3 or more reps with the spread reported, and the always-loaded text does not grow. See `plan.md`.

## Run log notes

- 2026-12-18: during the `agy` core sweep I ran `agy plugin install` against the sweep's own HOME for about 12 seconds (13:41:59 to ~13:42:12). One run, `agy crux-core fix-py rep1` (started 13:41:42, in flight), overlapped it. It is re-run before its row is trusted. Install tests now use their own HOME, never the HOME of a running sweep.
- 2026-12-18: the `agy` JS baseline sweep (`none`, `crux-0.3.1`, 36 runs) is invalid: the login in the throwaway HOME had expired, every run exited 3 after about 7 s with 0 tokens. File kept in `results/superseded/`. The `agy` Python and `crux-core` sweeps before it are valid (non-zero tokens). Possible causes are token expiry or the install test above; not determined. `run.mjs` should treat exit != 0 with 0 tokens as an infrastructure failure, not a score of 0.
- 2026-12-18: at the user's decision the `agy` sweeps named `agy-realhome-*` run under the user's real HOME (no isolation). The user's global `ponytail` plugin and `GEMINI.md` rule are therefore active in EVERY arm, including `none`. Arm-to-arm differences stay fair; absolute scores are not comparable with the earlier clean-HOME `agy` files, and the two sets are never mixed. Set `CRUX_AGY_HOME=$HOME` to reproduce.
- 2026-12-18: the `agy` real-HOME sweeps exhausted the user's agy usage quota (429 RESOURCE_EXHAUSTED, "resets in about 3h"). The runner stopped at the first failure and recorded nothing for it. Consequences: `agy-realhome-creative-instr` is partial (3-4 reps per cell, not 8) and the `agy` retest of the reworded `crux-debug` and `crux-verify` descriptions is pending until the quota resets. No more `agy` sweeps until then; Claude sweeps use a separate account and continue.
- 2026-12-18: the Claude Sonnet core check stopped at its first infrastructure failure (exit 1, 0 tokens, likely the usage limit), so `claude-sonnet-core2` covers fix-py, fix-js and part of tests-py only. Overhead result (haiku, full plugin vs none, 12 cells): score +0.003, tokens +21%, cost $0.0086 vs $0.0074 per run; only `crux-unslop` fired in 36 engineering runs, so the extra tokens come from the always-on skill list, which needs trimming.

## Candidate core: crux-core6 (not measured yet)

`arms/crux-core6.md` is the shipped core (core5) with two changes, both from the 2026-12-19 skill review: extra fixes found by the sibling sweep are listed separately in the report, so a reader can see what went beyond the request, and "run the checks once" yields to a skill that runs them at each step (tdd, plan, debug). It replaces the shipped text only if it passes the gate against core5:

```bash
node evals/run.mjs --harness claude --model haiku --arms none,crux-core5,crux-core6 --reps 3
node evals/rescore.mjs evals/results/*.jsonl > /tmp/rescored.jsonl && node evals/report.mjs /tmp/rescored.jsonl
```

