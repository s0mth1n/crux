# crux

A short skill set for lean, verified engineering in any language. It combines the habits that scored best in head-to-head tests on the same tasks: smallest complete change, root-cause bug fixes with a sweep for sibling faults, tests that check behavior at both sides of every boundary, and reviews that list only real defects.

## Skills

- `crux`: the whole method in one skill (about 700 words). Use this one.
- `crux-fix`, `crux-tests`, `crux-review`: slices of `crux` for a single job. Not benchmarked separately.

## Hooks and rules

- Claude Code: a `SessionStart` hook loads the core rules into every session. Right now that is the 0.3.1 text (about 700 words, roughly 1,000 tokens); it will shrink if the shorter `crux-core` wins the gate in `plan.md`. A `PreToolUse` guard asks before force pushes, `git reset --hard`, recursive deletes of a root or home folder, `DROP TABLE` and similar. It never blocks outright and adds no tokens unless it fires. Both are covered by `scripts/test-hooks.mjs` and were run in a live session.
- Antigravity: `rules/crux.md` is an always-on rule with the same text. It passes `agy plugin validate --strict`; it has not yet been exercised in a live agy session.

## Install

Status of each harness is tracked in `plan.md`. Only the checks listed here have been run.

Claude Code (`claude plugin validate .` passes):

```bash
/plugin marketplace add s0mth1n/crux
/plugin install crux@s0mth1n-plugins
```

Then invoke `/crux:crux`, or let it load on coding tasks.

Antigravity CLI (`agy plugin validate . --strict` passes; install not yet tested end to end):

```bash
agy plugin install https://github.com/s0mth1n/crux
```

Any agent that reads `SKILL.md` folders: copy `skills/crux` into that agent's skills directory.

Cursor: `.cursor-plugin/` manifests are present at the repo root; not tested.

## Layout

The repository root is the plugin.

```
.claude-plugin/    plugin.json, marketplace.json (Claude Code)
.antigravity-plugin/plugin.json                  (Antigravity)
.cursor-plugin/    plugin.json, marketplace.json (Cursor, untested)
skills/<name>/SKILL.md                           one folder per skill
scripts/check.mjs  repo checks: versions, skill limits, harness validators
evals/             eval harness and results (see evals/README.md)
docs/EVIDENCE.md   where each rule comes from, and how it was measured
```

Run `node scripts/check.mjs` before a release.

## License

MIT
