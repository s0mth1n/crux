# crux

An agent plugin with a small always-on method and a set of on-demand skills for everyday engineering work. Everything in it had to pass a measurement gate: a rule ships only if it scored at least as well as having no rules, on the same tasks, in Python and JavaScript. See [docs/EVIDENCE.md](docs/EVIDENCE.md) for numbers, including the ones that are not flattering.

## What you get

**Core method (about 160 words, roughly 220 tokens).** Always on in both Claude Code (session hook) and Antigravity (rule). Smallest complete change; after fixing a reported bug, check the rest of the touched file against its documentation; tests take expected values from the documentation, cover both sides of each boundary, and leave out a case where code and documentation disagree (reporting it instead); work in few steps and run the checks once after the last edit; finish with a short report of what changed, what was run and what was not, with no greeting, thanks or restating of the request.

**Toolkit skills (loaded only when the task calls for them).** 22 skills, each with a distinct job. The 17 auto-invocable ones are described in about 20 words each, so idle cost is small.

| Skill | Job |
|---|---|
| `crux` | the core method above |
| `crux-review`, `crux-security` | review a diff for real defects in two passes; security review |
| `crux-debug`, `crux-verify` | root-cause hunting for hard bugs; check a claim about code by running it |
| `crux-unslop` | strip filler from code and prose |
| `crux-plan`, `crux-orient`, `crux-research` | plan multi-step work; map an unfamiliar codebase; investigate from primary sources |
| `crux-tdd`, `crux-migrate` | build new behavior test-first in slices; change an API with many callers without breaking the build |
| `crux-pr`, `crux-ci`, `crux-conflicts` | branches, commits and PRs (including worktrees); get CI green; resolve conflicts |
| `crux-guard`, `crux-delegate`, `crux-handoff` | safety before destructive commands; split work across agents; hand off between sessions |
| `crux-creative` | avoid the generic first answer in names, copy, ideas and visual style |
| `crux-design`, `crux-spec`, `crux-stretch`, `crux-grill`, `crux-skill` | on request only (never auto-invoked): design a change, write a spec, turn a modest ask into a bold checkable one, be questioned about a plan, write a skill |

## Hooks and rules

- **Claude Code:** a loop nudge (a `PostToolUseFailure` hook that adds one note when the same shell command fails with the same error three times; rule-based, no model calls, nothing blocked) and a `PreToolUse` guard asks for confirmation before commands that are hard to undo (force and mirror pushes, remote branch and tag deletes, `git reset --hard`, `git clean -f`, discarding checkouts and restores, stash and reflog drops, recursive deletes of root, home, the working folder or `.git`, `find -delete`, `rsync --delete`, `shred`, disk writes, a download piped into a shell, `DROP TABLE`, Docker volume prunes, `kubectl delete namespace` and `terraform destroy`), looking inside `sudo`, `env`, `xargs` and `bash -c` while ignoring the same words inside quoted text. It asks; it never blocks, and costs no tokens unless it fires. A `SessionStart` hook loads the core method into every session. It is **on by default**; set `CRUX_CORE=0`, for example `{"env": {"CRUX_CORE": "0"}}` in your Claude settings, to turn it off. 159 checks in `scripts/test-hooks.mjs`; the opt-in was also checked live (by default the core text reaches the model; with `CRUX_CORE=0` nothing is added).
- **Antigravity:** `rules/crux.md` is an always-on rule with the same core text. It passes `agy plugin validate --strict`; it has not been exercised in a live agy session.

## What the measurements say (short version)

- The core is a clear gain on bug-fix tasks. On Claude haiku, full plugin with the hook on against no plugin (72 runs per arm): mean score 0.969 against 0.947, fix tasks 0.79 to 0.96 (Python) and 0.88 to 1.00 (JavaScript), no other cell meaningfully lower. It costs about +8% tokens and about +27% dollars, because the model writes more (more tests, a sweep for sibling bugs). On Antigravity the same core takes fix tasks from 0.13 to about 0.94 to 0.98.
- Terse-output rules save little: research I found puts the model's own prose at about 1% of agent tokens, and a JetBrains test of a caveman-style skill measured 8.5% in real sessions. The no-thanks, no-preamble line is in the core because it is free, not because it fixes cost.
- The toolkit skills almost never fire on plain engineering tasks. Measured idle overhead of the toolkit alone (18 skills at measurement time, before design and spec were added): about +3% tokens, within run-to-run noise. Most of the extra cost comes from the always-on core and hook.
- Every other popular pack, pasted in as always-on text, scored at or below no rules on these tasks. That delivery is harsh for packs built to load on demand, so read it as "nothing worth copying into the always-on core", not "those packs are bad".
- Small models fire toolkit skills unreliably. Sonnet fires most of them from natural prompts; `crux-guard` and `crux-verify` are the weak ones.

## Tips that cost nothing

- Every tool or server a session loads is sent with every request. Turn off the ones you do not use in your agent's settings.
- For savings that build up across many sessions in one repository, [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) (Microsoft Research and UC Berkeley, MIT; needs Python) learns repository facts, prunes unused tools and redirects stuck turns. Its paper reports 18% to 31% lower cost on SWE-Bench tasks. crux does not bundle it and I have not run it.

## Install

Claude Code (`claude plugin validate .` passes; install tested into a throwaway config):

```bash
/plugin marketplace add s0mth1n/crux
/plugin install crux@s0mth1n-plugins
```

Antigravity CLI (`agy plugin validate . --strict` passes; install tested into a clean home):

```bash
agy plugin install https://github.com/s0mth1n/crux
```

Any agent that reads `SKILL.md` folders: copy the skills you want into its skills directory. Cursor: `.cursor-plugin/` manifests are present, untested.

## Layout

```
.claude-plugin/        plugin.json, marketplace.json
.antigravity-plugin/   plugin.json
.cursor-plugin/        manifests (untested)
claude-hooks/          SessionStart and PreToolUse hooks (Claude Code)
rules/crux.md          always-on rule (Antigravity), generated from skills/crux
skills/<name>/SKILL.md
scripts/check.mjs      versions, limits, no tool or language names, hook tests, validators
evals/                 eval harness, tasks and raw results (evals/README.md)
docs/EVIDENCE.md      results and rule provenance
CREDITS.md             what each skill drew on
```

Run `node scripts/check.mjs` before a release. Skills are written in general terms on purpose: no language, stack or harness tool names.

## License

MIT. Sources of ideas are credited in [CREDITS.md](CREDITS.md).
