# Roadmap

Only what is still open, taken from [CHANGELOG.md](CHANGELOG.md), [docs/EVIDENCE.md](docs/EVIDENCE.md) ("Not tested"), [evals/README.md](evals/README.md) and the [December plan](docs/plan-2026-12.md).

## Runs still owed

- **core6 or core5.** `crux-core6` (core5 plus a separate list of fixes beyond the request) ships only if it passes the gate against core5. It tied core5 on Opus helper agents (docs/EVIDENCE.md); the haiku run is still owed (command in evals/README.md).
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

From a research pass on 2026-12-19 (sources in the linked pages; nothing adopted yet without a measurement):

- **Eval statistics:** report each arm as a paired difference from `none` per cell with a confidence interval, add pass^k (every rep passes) next to the mean, and drop or demote cells where every arm scores 0.99 or more ([Anthropic, a statistical approach to model evals](https://www.anthropic.com/engineering/statistical-approach-to-model-evals), [demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)).
- **Agent Skills standard:** generate a spec-clean `.agents/skills/` tree from `scripts/sync.mjs`, which Codex and GitHub Copilot read directly ([agentskills.io specification](https://agentskills.io/specification)).
- **Guard:** ask on outbound curl or wget carrying `$*KEY`, `$*TOKEN`, `$*SECRET` or `env` output; ask before the file tools read or write `.env` and SSH keys; add an `if` filter so the hook does not start node on every Bash call ([Claude Code hooks](https://code.claude.com/docs/en/hooks)).
- **Description cost:** the 18 auto-invocable descriptions are sent on every turn; measure with `/skill-doctor` and trim or move more skills to typed-only ([Claude Code skills](https://code.claude.com/docs/en/skills)).
- **Core candidates** (each needs the gate, because they cost always-on words): never weaken or skip a check to get green; a stub, placeholder or TODO counts as not done; search the whole repo again before claiming every caller was updated.

- Other harnesses from the plan (Codex, Gemini CLI, Copilot, OpenCode and the rest) are not started.
