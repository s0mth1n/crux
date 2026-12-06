# crux

A short skill set for lean, verified engineering in any language. It combines the habits that scored best in head-to-head tests on the same tasks: smallest complete change, root-cause bug fixes with a sweep for sibling faults, tests that check behavior at both sides of every boundary, and reviews that list only real defects.

## Skills

- `crux`: the whole method in one short skill (about 400 words). Use this one.
- `crux-fix`, `crux-tests`, `crux-review`: slices of `crux` for a single job. Not benchmarked separately.

## Install

Claude Code:

```bash
/plugin marketplace add s0mth1n/crux
/plugin install crux@s0mth1n-plugins
```

Then invoke `/crux:crux` (or let it load on coding tasks).

Cursor: add the repository as a plugin source; the manifest is `crux/.cursor-plugin/plugin.json` and skills live in `crux/skills/`.

Hermes Agent (also any agent that reads `SKILL.md` folders):

```bash
git clone https://github.com/s0mth1n/crux.git
cp -r crux/crux/skills/crux ~/.hermes/skills/crux
hermes chat -s crux
```

The repository is private, so the clone needs a GitHub login with access.

## Layout

```
.claude-plugin/marketplace.json   marketplace listing (Claude Code)
.cursor-plugin/marketplace.json   marketplace listing (Cursor)
crux/
  .claude-plugin/plugin.json      manifest (Claude Code)
  .cursor-plugin/plugin.json      manifest (Cursor)
  plugin.json                     manifest copy at the plugin root
  skills/<name>/SKILL.md          one folder per skill
```

## License

MIT
