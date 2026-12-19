# Roadmap

Only what is still open, taken from [CHANGELOG.md](CHANGELOG.md), [docs/EVIDENCE.md](docs/EVIDENCE.md) ("Not tested"), [evals/README.md](evals/README.md) and the [December plan](docs/plan-2026-12.md).

## Runs still owed

- **core6 or core5.** `crux-core6` (core5 plus a separate list of fixes beyond the request) ships only if it passes the gate against core5. Not run yet; command in evals/README.md.
- **review2 and feature2.** The harder cells were added on 2026-12-19 and have no results yet.
- **tests-js under the doc-true grader.** The two tests-js zeros in the confirmation run can't be re-scored; re-run the cell to replace them (command in EVIDENCE).
- **Near-miss trigger cases.** The `-near` cases and the second positives for `guard` and `verify` exist but haven't been run. In the last Sonnet measurement `guard` fired 0.00 and `verify` 0.50.
- **Bigger models.** The full plugin with core5 is written up for haiku and agy only. A partial Sonnet run sits in `evals/results/` but isn't in EVIDENCE.
- **Loop nudge.** Shown to do no harm when idle; its benefit isn't measured, because the eval tasks don't loop.
- **design and spec.** Each was run once by slash command; no token measurement.

## Live tests

- **Antigravity:** the always-on rule (`rules/crux.md`) in a live agy session. It passes `agy plugin validate --strict` only.
- **Cursor:** the plugin and `cursor-rules/crux.mdc` in a live Cursor session. Only the manifests are checked against Cursor's schemas.

## Later

- Other harnesses from the plan (Codex, Gemini CLI, Copilot, OpenCode and the rest) are not started.
