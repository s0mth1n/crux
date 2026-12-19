# crux

An agent plugin with a small always-on method and a set of on-demand skills for everyday engineering work. Everything in it had to pass a measurement gate: a rule ships only if it scored at least as well as having no rules, on the same tasks, in Python and JavaScript. See [docs/EVIDENCE.md](docs/EVIDENCE.md) for numbers, including the ones that are not flattering.

## What you get

**Core method (110 words, about 150 tokens).** Always on in Antigravity. In Claude Code it is off by default; see Hooks. Smallest complete change; after fixing a reported bug, check the rest of the touched file against its documentation; tests take expected values from the documentation and cover both sides of each boundary; finish with one line saying what was run and what was not.

**Toolkit skills (loaded only when the task calls for them).** 25 skills, each with a distinct job. The 17 auto-invocable ones are described in about 20 words each, so idle cost is small.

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
| `crux-design`, `crux-spec`, `crux-tickets`, `crux-prototype`, `crux-test-audit`, `crux-grill`, `crux-retro`, `crux-skill` | on request only (never auto-invoked): design a change, write a spec, split work into tickets, throwaway prototype, audit a test suite, be questioned, session retro, write a skill |

## Hooks and rules

- **Claude Code:** a `PreToolUse` guard asks for confirmation before force pushes, `git reset --hard`, `git clean -f`, recursive deletes of root or home, `DROP TABLE` and similar. It asks; it never blocks, and costs no tokens unless it fires. A `SessionStart` hook can load the core method into every session, but it is **off by default**: it cost about +30% tokens on Claude haiku for no net score gain (see Evidence). Turn it on by setting `CRUX_CORE=1`, for example `{"env": {"CRUX_CORE": "1"}}` in your Claude settings. 36 checks in `scripts/test-hooks.mjs`; the opt-in was also checked live (with `CRUX_CORE=1` the core text reaches the model, without it nothing is added).
- **Antigravity:** `rules/crux.md` is an always-on rule with the same core text. It passes `agy plugin validate --strict`; it has not been exercised in a live agy session.

## What the measurements say (short version)

- The core is a clear gain on Antigravity's default model (fix tasks went from 0.13 to about 0.95 to 1.00) at about +9% tokens. On Claude haiku the full plugin with the core hook on scored 0.956 against 0.943 for no plugin (72 runs per arm), all of it in the fix cells, for about +31% tokens and cost. One cell, JavaScript test-writing, scored lower with the plugin (0.81 against 0.95) and is unresolved. On Sonnet the core was neutral.
- The toolkit skills almost never fire on plain engineering tasks. Measured idle overhead of the toolkit alone (18 skills at measurement time, before design and spec were added): about +3% tokens, within run-to-run noise. Most of the extra cost comes from the always-on core and hook.
- Every other popular pack, pasted in as always-on text, scored at or below no rules on these tasks. That delivery is harsh for packs built to load on demand, so read it as "nothing worth copying into the always-on core", not "those packs are bad".
- Small models fire toolkit skills unreliably. Sonnet fires most of them from natural prompts; `crux-guard` and `crux-verify` are the weak ones.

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
