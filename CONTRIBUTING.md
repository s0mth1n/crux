# Contributing

crux has one rule for changes: they have to be net positive, shown with numbers, not argument. This covers skills, the core, hooks and evals. Read `docs/EVIDENCE.md` first to see what has already been measured.

## The gate

A rule or skill ships only if it scores at least as well as no rules in every eval cell, over 3 or more reps with the spread reported, and the tokens it adds buy a real gain on a cell that has headroom. A gap smaller than the spread is a tie; ties go to fewer words and fewer lines. Tokens spent on a cell already at ceiling are waste. The full version is in `plan.md` (section 2) and `docs/EVIDENCE.md` (Gate).

Always-loaded words are the expensive part, so `scripts/check.mjs` budgets them:

- The core (`skills/crux/SKILL.md`) body is capped at 170 words. Raise the cap only with eval evidence.
- Each skill description: at most 35 words and 1024 characters.
- All descriptions together: at most 520 words; descriptions of skills the model can invoke itself: at most 420. Both are close to full (`check.mjs` prints the totals), so a new description usually has to take words from an old one.

## Adding a skill

1. Make `skills/<name>/SKILL.md`. The folder name is the skill name, and the frontmatter `name:` must match it exactly. No `crux-` prefix; Claude Code already namespaces it as `/crux:<name>`.
2. Frontmatter is `name`, a quoted `description`, and optionally `disable-model-invocation: true`. The description says what the skill does and when to use it, key use case first.
3. Write in general terms. `check.mjs` fails on language, framework or test-runner names (and source file extensions) anywhere in the file, on harness tool names in the body, and on files over 800 lines or 45 KiB. git and PRs are fine.
4. Use `disable-model-invocation: true` when the skill should run only when typed: it would be costly or disruptive if it fired by mistake (a questioning session, a redesign) or its job overlaps plain requests. Typed-only descriptions don't count toward the 420-word auto budget.
5. For a model-invocable skill, add two cases to `evals/triggers.mjs`: a positive `trigger-<name>` (a natural request that doesn't name the skill) and a near miss `trigger-<name>-near` (shares words with the skill's area but should not fire it). Run them in skills mode:

   ```bash
   node evals/run.mjs --harness claude --model haiku --mode skills --arms crux --reps 3 --tasks trigger-<name>,trigger-<name>-near
   ```

   If the near case fires, narrow the description by saying what the skill does not do, and re-check the positive. See "Near-miss trigger cases" in `evals/README.md`.
6. Add a row to the README skill table with the `/crux:<name>` slash form. `check.mjs` fails if the table and `skills/` disagree. It also checks every "N on-demand" count in the README and manifests, so bump those, and the counts in the README intro and Layout.
7. If the idea came from someone else, add a CREDITS.md entry with a link. Rewrite in your own words; don't paste upstream text or code, and check the source's license allows what you take.

## Changing the core

The core text lives in one place, the body of `skills/crux/SKILL.md`. After editing it, run `node scripts/sync.mjs` to regenerate `rules/crux.md` (Antigravity) and `cursor-rules/crux.mdc` (Cursor). The hook tests fail if those drift.

Before it ships, measure it. Put the candidate in `evals/arms/crux-<new>.md` and run it against no rules and the current core's arm (today `crux-core5`):

```bash
node evals/run.mjs --harness claude --model haiku --arms none,crux-core5,crux-<new> --reps 3 --clean --out evals/results/<date>-claude-haiku-<what>.jsonl
node evals/report.mjs evals/results/<date>-claude-haiku-<what>.jsonl
```

It replaces the shipped text only if it passes the gate against the current core. Record the result and the rule's source in `docs/EVIDENCE.md`.

## Hooks

Hooks are Claude Code only: scripts in `claude-hooks/`, wired in `hooks.json` there.

- Plain Node (18+), no dependencies, run in exec form: `"command": "node"`, `"args": ["${CLAUDE_PLUGIN_ROOT}/claude-hooks/<script>.mjs"]`. No shell, so it works on Linux, macOS and Windows.
- A hook must never block or break a session. Ask, don't deny. On bad input, a missing file or any error, print nothing and exit 0.
- For the guard, add `CASES` rows to `scripts/test-hooks.mjs`: commands it must ask on (`true`) and close look-alikes it must allow (`false`). Every new rule needs both.
- A new hook needs its own tests there too, and the exec-form check expects exactly three entries, so update that count.

`node scripts/test-hooks.mjs` runs them all; CI runs it on Linux, macOS and Windows.

## Evals

The harness is in `evals/` and the graders are deterministic (no LLM judge). `evals/README.md` lists the cells and options.

```bash
node evals/run.mjs --harness claude --model haiku --arms none,crux-core5 --reps 3 --clean --out evals/results/<file>.jsonl
node evals/report.mjs evals/results/*.jsonl
node evals/rescore.mjs evals/results/*.jsonl > /tmp/rescored.jsonl
```

- Name the cells with `--tasks` when you want to repeat an older sweep exactly; with no `--tasks` you get every current cell.
- After any grader change, run `node evals/selftest.mjs`: graders must score the untouched scaffold near 0 and the reference solutions near 1.
- Don't edit or delete rows in `evals/results/`. They are the record. Old rows get new graders through `rescore.mjs`, not by rewriting them. A sweep that turned out invalid moves to `results/superseded/` with a note in the run log in `evals/README.md`.
- Don't change an existing cell's task or fixtures so that old results stop being comparable. If a cell can't show a difference, add a new cell next to it, as `review2` and `feature2` were added.
- Compare arms within one harness, never across harnesses.

## Before a PR

Run what CI runs:

```bash
node scripts/check.mjs
node scripts/test-hooks.mjs
node evals/selftest.mjs
node evals/report.mjs evals/results/*.jsonl > /dev/null
node evals/rescore.mjs evals/results/*.jsonl > /dev/null
```

CI also runs `claude plugin validate . --strict`; `check.mjs` runs it, and `agy plugin validate . --strict`, when they're installed.

If you bump the version, change it in all three manifests (`.claude-plugin/`, `.antigravity-plugin/`, `.cursor-plugin/plugin.json`); `check.mjs` fails on a mismatch. Add a line under `## Unreleased` in `CHANGELOG.md` saying what changed for users and, where it matters, what it was measured against.
