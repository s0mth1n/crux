# Changelog

## 0.4.0 (branch `crux-0.4-work`, not pushed)

- Repository root is now the plugin (was `crux/`). Manifests for Claude Code, Antigravity and Cursor.
- Added a Claude Code `PreToolUse` guard that asks before destructive shell commands (never blocks outright), a loop nudge (`PostToolUseFailure` hook; one note after three identical failures), and a `SessionStart` hook that loads the core rules (on by default; `CRUX_CORE=0` turns it off).
- Added an Antigravity always-on rule (`rules/crux.md`), generated from the core skill. Validated by `agy plugin validate --strict`; not yet exercised in a live session.
- Added 21 toolkit skills (unslop, plan, pr, guard, ci, conflicts, handoff, verify, delegate, skill, research, grill, debug, security, orient, creative, design, spec, review, tdd, migrate). Four are on-request only (grill, skill, design, spec). Considered and dropped as rarely wanted: retro, tickets, prototype, test-audit. Their net effect and token cost are still being measured; see `plan.md`.
- Added `scripts/check.mjs` (versions, skill limits, no tool or language names, hook tests, harness validators) and a cross-harness eval harness in `evals/`.
- The core `crux` skill is now about 160 words (was 705): smallest complete change, sweep for sibling bugs after a fix, doc-derived tests that report doc/code mismatches, few steps with one check run, and a report-only closing line. Chosen from four measured variants; see docs/EVIDENCE.md. Removed `crux-fix` and `crux-tests` (covered by the core).
- Re-measured 0.3.1 on corrected fixtures: it scores below the no-rules arm on Claude Code haiku and spends 40% more tokens, so the 0.3.1 text is being replaced by a shorter core.

## 0.3.1

Lean four-skill set: `crux`, `crux-fix`, `crux-tests`, `crux-review`.
