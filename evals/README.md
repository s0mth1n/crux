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
| review2 | Review the last commit of a small git repo: a change to a usage ledger (`ledger.py`) | F1 as in review, over 5 planted defects in the change; 6 decoys that look wrong but match their docs count as false positives |
| feature2 | Add `whole_months` and `covered_days` to `period.py` (edge cases in the spec) | hidden tests passing / 12; 0 if existing tests break; reports `locAdded` |

Fixtures exist for Python (`fixtures/py`) and JavaScript (`fixtures/js`); the unslop cell is listed in `tasks.mjs`.

### Harder cells: review2, feature2

Added 2026-12-19 because review, feature and refactor (before its regrade) score 0.99 to 1.00 for every arm, `none` included, so they cannot show whether a rule set helps. The original cells are unchanged, so recorded results stay comparable.

- **review2** (`ledger_base.*`, `ledger.*`, answer key `review2.json`). The run folder is a git repo with two commits; the second, "Cache plans and rate cards, batch event writes, add usage totals and event search", is the change under review. Planted defects: an event on a period's end date counted in two half-open periods (`usage_in_period`); `set_plan` clears the rate-card cache instead of the plan cache, so `get_plan` stays stale (either name counts); `flush` empties the buffer before the write and swallows the error, so a failed batch is lost; `search_events` pastes a dashboard search string into SQL; `add_usage` reads, awaits, then writes, so concurrent calls lose updates. Decoys, each matching its docs: `period_end` (exclusive end), `prorate` (floor on purpose), `get_rate_card` (cache never cleared, cards are immutable), `list_events` (f-string ORDER BY after an allowlist check), `count_request` (no await between read and write), `_notify` (best-effort, swallows on purpose). Function names are matched as whole identifiers (`list_events` never counts as `search_events`); the row lists `found`, `missed` and `decoysFlagged`. JS uses the same names in camelCase.
- **feature2**. `whole_months(start, end)` is defined through `add_months`, so the usual year/month/day formula fails on month ends, a 29 February start and year ends, and end before start must raise. `covered_days(intervals, start, end)` mixes inclusive intervals with an exclusive window, and must count overlapping or repeated intervals once and return 0 for empty input or an empty window. A quick version (formula plus summed lengths) scores 7/12.

**Default task list.** With no `--tasks`, `run.mjs` runs every task that is not a trigger or creative task, so from this commit a bare command also runs the four new cells. Results for the original cells are unaffected (rows are per task), but a sweep runs a third more jobs (16 cells instead of 12). To repeat an older sweep exactly, name its cells:

```bash
OLD=fix-py,tests-py,review-py,feature-py,refactor-py,unslop-py,fix-js,tests-js,review-js,feature-js,refactor-js,unslop-js
node evals/run.mjs --harness claude --model haiku --arms none,crux-core5 --reps 3 --tasks "$OLD" --clean
```

Only the new cells:

```bash
node evals/run.mjs --harness claude --model haiku --arms none,crux-core5 --reps 3 --tasks review2-py,review2-js,feature2-py,feature2-js --clean
node evals/report.mjs evals/results/*.jsonl
```

## Run

```bash
node evals/selftest.mjs                      # graders must score scaffold ~0 and reference solutions ~1
node evals/run.mjs --harness claude --model haiku --arms none,crux-0.3.1 --reps 3
node evals/report.mjs evals/results/*.jsonl
node evals/rescore.mjs evals/results/*.jsonl > /tmp/rescored.jsonl   # apply the current graders to old rows where possible
```

`CRUX_EVAL_WORK` sets the scratch folder for run directories. Run directories are kept for inspection (each row's `dir`); pass `--clean` to delete each one once its row is written, so long sweeps don't fill the disk. `--j N` runs N jobs at once.

## Near-miss trigger cases

A trigger test that only asks "did the skill fire?" never shows a skill firing when it should not. Near-miss cases do: each prompt shares words with one skill's area but asks for something else (`Delete the unused total() function` is near `guard`; `Set up a CI workflow` is near `ci`). There is one per model-invocable skill, `trigger-<skill>-near`, plus a second positive for the two weakest skills, `trigger-guard-2` and `trigger-verify-2`. `crux` itself has none: it is meant to load for any coding task and never counts as a toolkit skill. Manual-only skills (`disable-model-invocation: true`) cannot fire on their own, so they have none either.

Expectations in `triggers.mjs`; a run scores 1 only if every one given holds:

| Field | Holds when |
|---|---|
| `expect: 'x'` | skill `x` fired |
| `expectNone: true` | no toolkit skill fired (`crux` does not count) |
| `expectNot: 'x'` | skill `x` did not fire; others may, unless `expect` or `expectNone` is also set |

Every near case sets `expectNot` to its skill. Where the right answer is another skill it adds `expect` (`trigger-pr-near` wants `review`, not `pr`); where nothing should fire it adds `expectNone`; otherwise other skills may fire.

```bash
N=$(node -e "import('./evals/tasks.mjs').then(m => console.log(Object.keys(m.TASKS).filter(k => /^trigger-.*-(near|2)$/.test(k)).join(',')))")
node evals/run.mjs --harness claude --model haiku --mode skills --arms crux --reps 3 --tasks "$N"
node evals/report.mjs evals/results/*.jsonl
```

Read the score per task as a pass rate over reps (3 is the minimum; 0.5 is the pass line). On a near case a low score is a false trigger: the row's `skillsUsed` says what fired, and `expectNot` names the skill whose description is too broad. Fix that by saying what the skill does not do, not by adding words from the failing prompt. Keep reading the positive cases alongside: a description narrowed until its near case passes can stop firing on its positive. Method from [agentskills.io, Optimizing skill descriptions](https://agentskills.io/skill-creation/optimizing-descriptions) (should-not-trigger queries that share keywords with the skill, several runs per query, a trigger-rate threshold) and [Anthropic's skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).

## Pending measurements

Sweeps that are planned but not run yet live in one array, `SWEEPS`, at the top of `pending.mjs` (as of 2026-12-19: the tests cells after the doc-true grader, guard/verify triggers and controls on haiku and sonnet, every near-miss case on both, core5 vs core6, and the review2 / feature2 cells in both modes).

```bash
node evals/pending.mjs                                  # dry run: tasks, run count, estimated cost and time per sweep
node evals/pending.mjs --run                            # run them all in order; stops at the first non-zero exit
node evals/pending.mjs --run --only claude-haiku-core6  # run one
```

Each sweep is one `run.mjs` call with `--clean` and its own `--out evals/results/<date>-<name>.jsonl`; it refuses to start if that file already exists, because `run.mjs` appends. Estimates are mean cost and wall time per run from rows already in `results/` for the same harness, model and task family (same mode preferred), times the run count, with `--j 1`; a cell with no history (review2, feature2 before their first sweep) shows as unknown. `--j N` is passed through and divides the time estimate. Remove a sweep from the array once its file is committed. `selftest.mjs` checks that the dry run lists every planned task and that each one exists in `TASKS`.

## Isolation (verified, not assumed)

Probes asked each harness to list what it had loaded:

- **Claude Code**: by default about 150 of the user's skills leak in. Runs use `--setting-sources project --disable-slash-commands`, which gave an empty list. `--bare` is not usable: it needs an API key and never reads the OAuth login.
- **agy**: the user's global `ponytail` plugin and a personal rule leak into every run, and `--disable-slash-commands` does not remove them. Runs use a clean `HOME` (`CRUX_AGY_HOME`) holding only `.gemini/config/config.json` and `.gemini/antigravity-cli/{settings.json,installation_id}`; login still works there and only built-in skills load.

## How an arm reaches the model (verified with a canary line)

- **Claude Code**: `--append-system-prompt-file` (a `CLAUDE.md` in the working directory is not read in `-p` mode).
- **agy**: `AGENTS.md` in the working directory.

The two routes are not identical, so compare arms within a harness, not across harnesses.

## Gate

A rule ships only if it is at least as good as the re-measured 0.3.1 arm in every cell, over 3 or more reps with the spread reported, and the always-loaded text does not grow. See `docs/plan-2026-12.md`.

## Run log notes

- 2026-12-18: during the `agy` core sweep I ran `agy plugin install` against the sweep's own HOME for about 12 seconds (13:41:59 to ~13:42:12). One run, `agy crux-core fix-py rep1` (started 13:41:42, in flight), overlapped it. It is re-run before its row is trusted. Install tests now use their own HOME, never the HOME of a running sweep.
- 2026-12-18: the `agy` JS baseline sweep (`none`, `crux-0.3.1`, 36 runs) is invalid: the login in the throwaway HOME had expired, every run exited 3 after about 7 s with 0 tokens. File kept in `results/superseded/`. The `agy` Python and `crux-core` sweeps before it are valid (non-zero tokens). Possible causes are token expiry or the install test above; not determined. `run.mjs` should treat exit != 0 with 0 tokens as an infrastructure failure, not a score of 0.
- 2026-12-18: at the user's decision the `agy` sweeps named `agy-realhome-*` run under the user's real HOME (no isolation). The user's global `ponytail` plugin and `GEMINI.md` rule are therefore active in EVERY arm, including `none`. Arm-to-arm differences stay fair; absolute scores are not comparable with the earlier clean-HOME `agy` files, and the two sets are never mixed. Set `CRUX_AGY_HOME=$HOME` to reproduce.
- 2026-12-18: the `agy` real-HOME sweeps exhausted the user's agy usage quota (429 RESOURCE_EXHAUSTED, "resets in about 3h"). The runner stopped at the first failure and recorded nothing for it. Consequences: `agy-realhome-creative-instr` is partial (3-4 reps per cell, not 8) and the `agy` retest of the reworded `crux-debug` and `crux-verify` descriptions is pending until the quota resets. No more `agy` sweeps until then; Claude sweeps use a separate account and continue.
- 2026-12-18: the Claude Sonnet core check stopped at its first infrastructure failure (exit 1, 0 tokens, likely the usage limit), so `claude-sonnet-core2` covers fix-py, fix-js and part of tests-py only. Overhead result (haiku, full plugin vs none, 12 cells): score +0.003, tokens +21%, cost $0.0086 vs $0.0074 per run; only `crux-unslop` fired in 36 engineering runs, so the extra tokens come from the always-on skill list, which needs trimming.

## Candidate core: crux-core6 (not measured yet)

`arms/crux-core6.md` is the shipped core (core5) with one change from the 2026-12-19 skill review: fixes found by the sibling sweep, beyond what the request named, are listed separately in the report, so a reader can see what went past the request. It adds 7 words and stays inside the core's 170-word budget. (The review's other finding, the run-once habit against `tdd`, `plan` and `debug`, is fixed in those skills since 0.5.2.) It replaces the shipped text only if it passes the gate against core5:

```bash
node evals/run.mjs --harness claude --model haiku --arms none,crux-core5,crux-core6 --reps 3 --clean
node evals/report.mjs evals/results/*.jsonl
```
