# crux

[![check](https://github.com/s0mth1n/crux/actions/workflows/check.yml/badge.svg)](https://github.com/s0mth1n/crux/actions/workflows/check.yml)

crux makes a coding agent do the boring parts properly. When it fixes a bug it checks the rest of the file for the same kind of bug, its tests take expected values from the docs instead of from whatever the code happens to return, it keeps diffs small, and it ends with a plain report of what it changed, what it ran and what it skipped. On top of that you get 22 on-demand skills for everyday jobs (review, debugging, CI, conflicts, PRs, handoffs and more), and in Claude Code a few hooks that ask before destructive commands and stop the agent retrying the same failing command. It isn't only for code: on research, writing, data analysis and docs tasks the same core matched or beat no plugin and kept report filler out of the deliverable. Every rule had to score at least as well as no rules on the same tasks before it shipped; [docs/EVIDENCE.md](docs/EVIDENCE.md) has the numbers, including the unflattering ones.

## Install

**Requirements:** Claude Code 2.1.139 or later, and Node 18 or later on `PATH` for the hooks (`node --version` should print v18 or higher). The skills work without Node; only the three hooks need it. Most comparable plugins (gstack, pstack, ponytail) need a JavaScript runtime too, and Node is what lets one hook script run unchanged on Linux, macOS and Windows.

Claude Code:

```bash
/plugin marketplace add s0mth1n/crux
/plugin install crux@s0mth1n-plugins
```

Antigravity CLI (`agy plugin validate . --strict` passes; install tested into a clean home):

```bash
agy plugin install https://github.com/s0mth1n/crux
```

Cursor (manifests checked against the schemas in [cursor/plugins](https://github.com/cursor/plugins/tree/main/schemas); not yet run in a live Cursor session). In Agent chat:

```
/add-plugin https://github.com/s0mth1n/crux
```

Or, to try a local checkout, symlink it to `~/.cursor/plugins/local/crux`. You get the skills and the core as an always-on rule (`cursor-rules/crux.mdc`), not the hooks.

Any agent that reads `SKILL.md` folders: copy the folders you want from `skills/` into its skills directory. You get the skills but not the hooks.

Install each agent one way only. If you install the plugin and also copy the folders into `~/.claude/skills`, Claude Code loads both, so every skill shows up twice and costs twice the context.

## What it fixes

| What agents tend to do | What crux does about it |
|---|---|
| Fix only the reported bug and miss its siblings in the same file | Core: after the fix, check every other function in the touched file against its docs |
| Write tests that just echo the code | Core: expected values come from the docs, both sides of every boundary; doc/code mismatches get reported, not baked in. `crux:tdd` for new work |
| Bloated diffs: unrequested options, wrappers, "for later" code, narrating comments | Core: smallest complete change. `crux:unslop` to clean up a diff or a doc |
| Pad replies with greetings, thanks and a restated request | Core: end with a short report and nothing else |
| Say "done" without running anything | Core: the report says what was run and what was not. `crux:verify` checks a claim by running it |
| Force-push, hard reset or wipe work | Guard hook asks you first. `crux:guard` for the same habit in any agent |
| Retry the same failing command over and over | Loop nudge hook, after three identical failures |
| Lose the thread between sessions | `crux:handoff` writes a note a fresh session can pick up |
| Reviews full of nits and findings nobody checked | `crux:review`: two passes, every finding traced to a line |
| Guess-and-check on a hard bug | `crux:debug`: a failing loop first, root cause before the fix |

## Using it

The core is on by itself; you don't call it. The skills fire when your request matches them, so you can just ask in plain words. In Claude Code, plugin skills are namespaced, so each one also works as `/crux:<skill-name>`. Five skills are typed-only: the agent never picks them on its own, you type the slash command.

| Skill | Ask something like | Slash form |
|---|---|---|
| `crux` (core) | any coding task | `/crux:crux` |
| `review` | "Review my branch before I open the PR" | `/crux:review` |
| `security` | "Do a security review of the new login endpoint" | `/crux:security` |
| `debug` | "This test fails about one run in ten, find out why" | `/crux:debug` |
| `verify` | "Did that change actually make the import faster?" | `/crux:verify` |
| `unslop` | "Tighten this diff up, cut the filler comments" | `/crux:unslop` |
| `plan` | "Plan out the CSV export, then do it step by step" | `/crux:plan` |
| `orient` | "I just cloned this repo, map it out before we change anything" | `/crux:orient` |
| `research` | "How does the OAuth device flow actually work? Use primary sources" | `/crux:research` |
| `tdd` | "Build the rate limiter test-first" | `/crux:tdd` |
| `migrate` | "Rename getUser to fetchUser everywhere without breaking the build" | `/crux:migrate` |
| `pr` | "Open a PR for this with clean commits" | `/crux:pr` |
| `ci` | "CI is red on my PR, get it green" | `/crux:ci` |
| `conflicts` | "The rebase stopped on conflicts, sort them out" | `/crux:conflicts` |
| `guard` | "Be careful, this is the shared release branch" | `/crux:guard` |
| `delegate` | "Split these four independent fixes across subagents" | `/crux:delegate` |
| `handoff` | "I'm running out of context, write a handoff note" | `/crux:handoff` |
| `creative` | "Name this CLI, and not something generic" | `/crux:creative` |
| `design` | typed-only: shape a change before coding | `/crux:design` |
| `spec` | typed-only: an idea into a spec with acceptance criteria | `/crux:spec` |
| `stretch` | typed-only: a modest ask into a bold, checkable one | `/crux:stretch` |
| `grill` | typed-only: be questioned until decisions are settled | `/crux:grill` |
| `skill` | typed-only: write or fix an agent skill | `/crux:skill` |

You can add context after the slash command, for example `/crux:design the cache layer for the API client`. Skill folders copied into another agent's skills directory are called by their folder name, without the `crux:` prefix; if that agent already has a skill with the same name (say, `review`), rename the folder and its `name:` line, for example to `crux-review`.

## Hooks (Claude Code only)

- **Session start:** loads the core (about 160 words, roughly 220 tokens) into every session. On by default. To turn it off, set `CRUX_CORE=0`, for example `{"env": {"CRUX_CORE": "0"}}` in your Claude settings.
- **Guard:** before a shell command that is hard to undo (force pushes, hard resets, discarded changes, recursive deletes, dropped tables or databases, disk wipes, downloaded scripts run unread, secrets uploaded with curl, infrastructure and cloud teardown, package unpublishes and the like) it asks you to confirm, including when the command is wrapped in `sudo`, `xargs`, `bash -c`, `python -c` or `docker exec`. It asks; it never blocks, and it costs nothing unless it fires.
- **Loop nudge:** when the same shell command fails with the same error three times, it adds one note telling the agent to stop and change approach. Rule-based, no model calls, nothing blocked.

All three run as `node <script>` with no shell, so they work the same on Linux, macOS and Windows (Git Bash not needed). They need Node 18 or later on `PATH` and Claude Code 2.1.139 or later; without Node each hook shows a "hook failed" notice and the session carries on without it. `node scripts/test-hooks.mjs` tests all three. In Antigravity, `rules/crux.md` carries the same core text as an always-on rule; it passes `agy plugin validate --strict` but has not been run in a live agy session. In Cursor, `cursor-rules/crux.mdc` does the same with `alwaysApply: true`, also untested live. Cursor hooks use their own format and events, so the Claude hooks are not wired up there.

## When something goes wrong

- **Run the doctor.** `node ~/.claude/plugins/cache/s0mth1n-plugins/crux/*/scripts/doctor.mjs` (or `node scripts/doctor.mjs` in a checkout) checks Node, the Claude Code version, that crux is installed and enabled, duplicate skill copies in `~/.claude/skills`, the `CRUX_CORE` switch and both hooks, and prints a fix for anything wrong. It reads only and changes nothing. If your shell answers `node: command not found` (or `'node' is not recognized` on Windows), that is the problem: install Node 18 or later from nodejs.org or your package manager, open a new terminal, and run the doctor again.
- **A skill didn't fire.** Small models skip skills a lot (haiku fired about half of them from natural prompts), and in the last trigger measurement Sonnet missed `crux:guard` every time and `crux:verify` half the time. Type the slash command; that always works.
- **You want the core off.** Set `CRUX_CORE=0` as above. The skills and the other hooks stay.
- **You want it all gone.** Run `/plugin` and uninstall crux from the Installed tab, or from your shell run `claude plugin uninstall crux@s0mth1n-plugins`. `claude plugin disable crux@s0mth1n-plugins` turns it off without removing it.

## What the measurements say

- The core is a clear gain on bug-fix and refactor tasks. On Claude haiku, full plugin with the hook on against no plugin (72 runs per arm): mean score 0.958 against 0.899, fix tasks 0.79 to 0.96 (Python) and 0.88 to 1.00 (JavaScript), refactor tasks 0.76 to 0.91 and 0.67 to 0.95, no other cell meaningfully lower. These were re-scored on 2026-12-19 with the refactor grader from 0.5.0; the old grader had every refactor run at 1.00. It costs about +8% tokens and about +27% dollars, because the model writes more tests and sweeps for sibling bugs. On Antigravity the same core takes fix tasks from 0.13 to about 0.94 to 0.98.
- In a newer head-to-head on Opus, crux beat no plugin on coding (mean 0.986 against 0.897, 8 cells) for +1.4% tokens, and matched or beat it on general work (research, writing, data analysis, docs: 0.985 against 0.962, 5 cells) for +0.5%. superpowers and mattpocock cost +8% to +11% tokens there. Caveat: these used Opus helper agents with each rule set pasted into the prompt, so they don't test real plugin loading, skill triggering or the hooks; see [docs/EVIDENCE.md](docs/EVIDENCE.md).
- Terse-output rules save little (the model's own prose is about 1% of agent tokens; a JetBrains test of a caveman-style skill measured 8.5%). The no-thanks line is in the core because it's free.
- The toolkit skills almost never fire on plain engineering tasks. Idle overhead of the toolkit alone (18 skills at measurement time): about +3% tokens, within noise. Most of the extra cost is the always-on core and hook.
- No other popular pack, pasted in as always-on text, passes the gate: each loses at least one cell, most of them on bug-fix tasks. After re-scoring, two (ponytail, gstack's checklist) edge past no rules on the mean, all of it from refactor. That's harsh on packs built to load on demand: read it as "nothing worth copying into the always-on core", not "those packs are bad".
- Cheap wins outside crux: every tool or server a session loads is sent with every request, so turn off the ones you don't use. For savings across many sessions in one repo, [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) (MIT, needs Python) learns repo facts and prunes tools; crux doesn't bundle it and I haven't run it.
- Change tools, plugins or MCP servers between sessions, not right before resuming a warm conversation: a resumed conversation re-sends its whole history with the new tool list, so the prompt cache gets rebuilt.
- Judge a tool unused across several sessions, not from one long session.

Full tables and spreads: [docs/EVIDENCE.md](docs/EVIDENCE.md).

## Layout

```
.claude-plugin/        plugin.json, marketplace.json
.antigravity-plugin/   plugin.json
.cursor-plugin/        plugin.json, marketplace.json (not run in a live Cursor session)
claude-hooks/          SessionStart, PreToolUse and PostToolUseFailure hooks (Claude Code)
rules/crux.md          always-on rule (Antigravity), generated from skills/crux
cursor-rules/crux.mdc  always-on rule (Cursor), generated from skills/crux
skills/<name>/SKILL.md 23 skills: the core plus 22 toolkit skills (17 auto, 5 typed-only)
scripts/check.mjs      versions, limits, no tool or language names, hook tests, validators
scripts/smoke-install.mjs  installs crux from this repo into a temp HOME and checks skills and the core load
evals/                 eval harness, tasks and raw results (evals/README.md)
docs/EVIDENCE.md       results and rule provenance
CREDITS.md             what each skill drew on
```

To add or change a skill, hook or eval, see [CONTRIBUTING.md](CONTRIBUTING.md). Run `node scripts/check.mjs` before a release. Skills are written in general terms on purpose: no language, stack or harness tool names.

## License

MIT. Sources of ideas are credited in [CREDITS.md](CREDITS.md).
