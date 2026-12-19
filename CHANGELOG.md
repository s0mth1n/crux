# Changelog

## Unreleased

- CI: `scripts/smoke-install.mjs` installs crux the way a user does (`claude plugin marketplace add` on the repo, `claude plugin install crux@s0mth1n-plugins`) into a throwaway HOME, checks that `claude plugin list` shows it enabled and `claude plugin details` lists every skill, and runs `claude --init-only --debug-file` to confirm the SessionStart hook injects the full core. No sign-in or model call.
- Evals: `evals/pending.mjs` lists the measurements still owed (tests re-run, guard/verify and near-miss triggers, core5 vs core6, review2 / feature2) with run counts and cost and time estimates from recorded rows, and runs them in order with `--run`.
- Hooks on Windows: all three now run as `node <script>` in exec form instead of through `sh`, so they no longer depend on a POSIX shell. Before, the session-start hook could not run on Windows without Git Bash, and on a checkout with CRLF line endings (Git for Windows' default) it found no front matter and printed nothing, so the core never loaded. The hook is now `session-start.mjs` (same output) and reads CRLF files; a new `.gitattributes` keeps checkouts LF. Needs Node 18+ on `PATH`; without it each hook shows a "hook failed" notice and the session goes on.

## 0.5.2

- `tdd`, `plan` and `debug` now say that their step-by-step checks replace the core's "run the checks once after the last edit" habit, so the always-on core and those skills no longer contradict each other. Skill bodies load only when used, so this adds nothing to every session.

## 0.5.1

- Skills: a full text review fixed 16 skills that could lose work or stall. `pr` keeps uncommitted work, `conflicts` no longer wipes a half-done resolution, `guard` treats a request that names the action and target as the go-ahead (force pushes and shared branches still ask), `review` orders findings by severity, `security` covers requests to user-supplied URLs and new dependencies.
- Guard hook: catches destructive commands hidden behind shell keywords (`for`, `if`, `!`), clustered wrapper flags, glued redirects, more `rm` path spellings and `TRUNCATE` without `TABLE`; a pathological input no longer takes seconds.
- Loop hook: recovers from a corrupt state file and keeps it small.
- Evals: near-miss trigger cases (`expectNot`), a candidate core (`crux-core6`, not shipped), a tests grader that judges against the reference code, a runner that is safe with parallel runs and stops on infrastructure failures, and per-cell token deltas in the report.
- CI runs the grader self-test, and `scripts/check.mjs` also checks marketplace names and versions and that the README skill table matches `skills/`.

## 0.5.0

- Skills drop the `crux-` prefix (`crux-review` is now `review`). Claude Code already namespaces plugin skills, so the slash form was `/crux:crux-review`; it is now `/crux:review`. The core skill stays `crux`. If you copied skill folders into another agent by hand, copy them again, and rename any that clash with a skill you already have.
- Eval graders: refactor is scored by behavior times duplication removed (old rows re-scored with `evals/rescore.mjs`), and a tests suite that fails only where the reference code disagrees with its own docs is graded against the doc-true code.
- The guard hook covers more ways to lose work and looks inside `sudo`, `env`, `xargs`, `bash -c` and heredocs; the core rules also load in forked sessions.
- The `guard` and `verify` descriptions name the situations they cover, so plain requests match them.
- README rewritten around install, what it fixes, example prompts and troubleshooting.

## 0.4.0

- Repository root is now the plugin (was `crux/`). Manifests for Claude Code, Antigravity and Cursor.
- Added a Claude Code `PreToolUse` guard that asks before destructive shell commands (never blocks outright), a loop nudge (`PostToolUseFailure` hook; one note after three identical failures), and a `SessionStart` hook that loads the core rules (on by default; `CRUX_CORE=0` turns it off). `scripts/test-hooks.mjs` tests them.
- Added an Antigravity always-on rule (`rules/crux.md`), generated from the core skill. Validated by `agy plugin validate --strict`; not yet exercised in a live session.
- The toolkit is now 22 skills next to the core (23 folders in `skills/`): `crux-review` carried over from 0.3.1, plus 21 new ones (unslop, plan, pr, guard, ci, conflicts, handoff, verify, delegate, skill, research, grill, debug, security, orient, creative, design, spec, tdd, migrate, stretch). Five are on-request only (design, grill, skill, spec, stretch), so 17 toolkit skills can fire on their own. Considered and dropped as rarely wanted: retro, tickets, prototype, test-audit. Idle cost and trigger rates are in docs/EVIDENCE.md.
- Added `scripts/check.mjs` (versions, skill limits, no tool or language names, hook tests, harness validators) and a cross-harness eval harness in `evals/`.
- The core `crux` skill is now about 160 words (was 705): smallest complete change, sweep for sibling bugs after a fix, doc-derived tests that report doc/code mismatches, few steps with one check run, and a report-only closing line. Chosen from four measured variants; see docs/EVIDENCE.md. Removed `crux-fix` and `crux-tests` (covered by the core).
- Re-measured 0.3.1 on corrected fixtures: it scores below the no-rules arm on Claude Code haiku and spends 40% more tokens, so the 0.3.1 text is being replaced by a shorter core.

## 0.3.1

Lean four-skill set: `crux`, `crux-fix`, `crux-tests`, `crux-review`.
