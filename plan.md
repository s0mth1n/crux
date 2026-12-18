# crux plan

Goal: one engineering-method plugin that takes the proven parts of pstack, superpowers, mattpocock/skills, ponytail and thermos, is measurably better than any of them alone, and installs and works in every major agent harness.

**Scope for now:** Claude Code CLI and Antigravity CLI (`agy`). Other harnesses wait. **Sources:** pstack, superpowers, mattpocock/skills, ponytail, thermos (`cursor/plugins`), and gstack (`garrytan/gstack`, MIT).

**Net positive means:** the shipped crux beats the no-plugin arm and is at least as good as re-measured 0.3.1 in every cell, with the spread reported. "Better than any one source alone" is tested by running each source pack as its own arm (section 3, Phase 2). If nothing beats 0.3.1, the correct outcome is to ship 0.3.1 repackaged and say so.

Nothing in the current layout is protected. Skill names, file structure, the three-manifest setup and the `crux/crux/skills/...` nesting can all change. The only fixed things are the goal above and the gate in section 2.

## 0. Scope change (2026-12-18): crux becomes a full toolkit

Direction from the owner: crux should cover everything useful from all the source plugins (for example the unslop skill), be better than any of them, and work in every harness. The earlier "lean method only" framing is dropped. What stays:

- **Breadth is cheap if skills load on demand.** Only each skill's name and description sit in context; the body loads when the skill triggers. So the toolkit can have many skills while each task pays only for the ones it uses. The budget that matters is the sum of descriptions (target: under 1,500 words total, each description under 40 words) plus the one core skill.
- **Two admission tracks.**
  - *Method rules* (they change the code an agent writes: fix, tests, review, feature, refactor): admitted by the measured gate in section 2.
  - *Toolkit skills* (cleanup, planning, PR and CI, handoff, safety, QA, delegation, skill authoring): cannot be scored by the code cells, so each must pass four checks: (1) a distinct job no other crux skill does; (2) portable text, with no harness tool names (`scripts/check.mjs` enforces this); (3) a smoke test on Claude Code and `agy` showing it triggers on a natural request and the result is usable; (4) installing it does not lower any core-cell score (re-run the cells with the full toolkit installed).
- **Rewrite, don't paste.** Every skill is written in our own words from the idea in the source, credited in `CREDITS.md`. Harness-specific machinery (hooks, binaries, telemetry, Cursor-only tools) is left out; the idea is kept as plain instructions.
- **Naming:** `crux` (core method and router), then `crux-<job>`. Slash names must not collide with built-ins on either harness.

Planned toolkit (each row is a candidate until it passes the four checks):

| Skill | Job | Ideas drawn from |
|---|---|---|
| `crux` | core method, routes to the others | measured rules (section 2) |
| `crux-unslop` | strip filler, needless comments, padded prose and over-engineering from agent output | pstack `unslop`, `no-prose`, `no-comments`, `technical-writing`; cursor-team-kit `deslop`; mattpocock `writing-for-agents`; ponytail comment convention |
| `crux-plan` | turn a request into a short checked plan, then execute it in verifiable steps | superpowers `writing-plans`, `executing-plans`, `brainstorming`; mattpocock `to-spec`, `implement-spec`; gstack `plan-eng-review`; pstack `sequence-verifiable-units` |
| `crux-grill` | question an unclear request or design until the gaps are named | pstack `interrogate`; mattpocock `grill-me`, `grill-with-docs` |
| `crux-pr` | branch, commit, and a PR that is easy to review and carries its evidence | cursor-team-kit `new-branch-and-pr`, `make-pr-easy-to-review`, `review-and-ship`; superpowers `finishing-a-development-branch`; mattpocock `pr` |
| `crux-ci` | read a failing CI run, fix it, loop until green | cursor-team-kit `fix-ci`, `loop-on-ci`; gstack `ci-audit` |
| `crux-conflicts` | resolve merge conflicts without losing either side | cursor-team-kit `fix-merge-conflicts` |
| `crux-pr-feedback` | apply review comments: verify each, fix or push back with evidence | cursor-team-kit `get-pr-comments`; superpowers `receiving-code-review` |
| `crux-guard` | confirm before destructive commands, protect paths and branches | gstack `careful`, `freeze`, `guard`; mattpocock `git-guardrails` (the rules as text; the hooks are per-harness and optional) |
| `crux-handoff` | write and read a handoff so work survives a context reset | mattpocock `handoff`; gstack `context-save`, `context-restore`; pstack `recall` |
| `crux-retro` | turn a session or week into lessons and a short report | mattpocock `retro`; gstack `retro`, `learn`; cursor `continual-learning`, `weekly-review` |
| `crux-verify` | prove a change works by running it: smoke tests, UI or CLI checks | cursor-team-kit `verify-this`, `run-smoke-tests`; gstack `qa`, `qa-only`; pstack `create-verification-skill` |
| `crux-architecture` | module boundaries, domain model, deletion-first redesign | mattpocock `codebase-design`, `domain-modeling`, `improve-codebase-architecture`; pstack `architect`, `statechart`, `model-the-domain`, `type-system-discipline` |
| `crux-delegate` | split work across subagents safely, in any harness that has them | superpowers `subagent-driven-development`, `dispatching-parallel-agents`; pstack `swarm`; cursor `advisor` |
| `crux-skill` | write or fix a skill so it triggers and stays small | superpowers `writing-skills`; gstack `write-skill`, `skillify`; Anthropic skill guidance |
| `crux-research` | investigate a question with sources and a stated confidence | mattpocock `research`; pstack `figure-it-out` |

## 1. Where things stand (checked 2026-12-18)

- Content: `crux/skills/crux/SKILL.md` is 743 words (the README says "about 400"; fix the claim or the skill). Three slice skills (`crux-fix`, `crux-tests`, `crux-review`) repeat parts of it word for word, so each edit has to be made in two places.
- Evidence: `docs/EVIDENCE.md` and `CREDITS.md` record what was measured. 0.3.0 added rules and regressed tests and feature results; 0.3.1 rolled part of that back. Run-to-run spread was 0.10 with 2 reps, so any gap under 0.10 is noise.
- The eval harness (pi + NIM nemotron, the 14-bug fix task, the test-writing, feature, review and refactor tasks) is not in this repo. Without it nothing below can be verified.
- Packaging: manifests exist for Claude Code and Cursor only. `crux/plugin.json` and `crux/.claude-plugin/plugin.json` already differ (the root copy has `displayName`, `skills`, `homepage`; the Claude one has `$schema`). Manifest drift is already happening.
- Install docs point at `crux/crux/skills/crux`, which is a nesting artifact.
- Antigravity risk: per pstack's `docs/harness/antigravity.md`, `agy plugin install <repo URL>` loads the plugin manifest at the repo root (`plugin.json` or `.antigravity-plugin/plugin.json`). crux has no manifest at the repo root, only inside `crux/`, so a URL install most likely finds nothing. Verify in Phase 4; Phase 3 flattening fixes it either way.

## Priority harnesses

Claude Code and Antigravity (the CLI `agy`, the App and the IDE) are the two you use. They get full smoke tests first and block the release. Every other harness is built from the same generated output and stays marked "manifest only" in the README until someone confirms it.

## 2. The gate: what "net positive" means

A change ships only if all of these hold, measured on the same tasks as the 0.3.1 baseline, in both Python and JS:

1. At least as good as 0.3.1 on every cell: fix, tests, feature, review, refactor.
2. At least 3 reps per arm, spread reported next to every score. A gap smaller than the spread is a tie, and a tie is decided by lines of code and word count, not by taste.
3. Lines of code in feature and refactor outputs do not get worse.
4. Size budget: the always-loaded part of crux stays at or below 743 words. A new rule has to displace words or beat the budget with evidence.
5. Every rule keeps a row in `docs/EVIDENCE.md`: source, measured or mechanism, which cell it moved.

6. **Tokens must be justified.** Every run records tokens (Claude Code: input, output and cache; `agy`: total). `evals/report.mjs` prints, per arm against the no-rules arm over the same cells, the change in score and in tokens per run. A rule or skill ships only if the tokens it adds buy a real score gain on a cell that has headroom. Added tokens on a cell already at ceiling are waste and are cut. The always-on cost (the core text plus every skill description) is itself measured and budgeted.

Rules that only sound good do not ship. 0.3.0 was exactly that.

### First real results (2026-12-18, fixed fixtures, 3 reps, Python cells)

| | Claude Code haiku | `agy` gemini-4-hydrogen-low |
|---|---|---|
| no rules, mean score | 0.954 | 0.841 |
| 0.3.1, mean score | 0.915 | 0.847 |
| 0.3.1 tokens per run vs none | +40% | +14% |

Verdict: **0.3.1 is not net positive.** On Claude Code it scores lower and spends 40% more tokens; on `agy` the score gain is noise. Where the tokens went on Claude Code: review +92%, refactor +96%, feature +40%, fix +65%, all with no score gain (those cells are at ceiling). The real headroom is narrow: the fix cell on `agy` (both arms 0.13: the agent fixes only the two reported bugs and never sweeps), and "why" comments lost during cleanup. Candidates are therefore built to target those failures with the fewest tokens, not to restate good habits.

Two grader findings from the first sweep, both fixed: the reference module disagreed with its own docs in two places (empty ranges in `overlaps`, a zero window in `RunningAverage`) and in one float edge in `round_cents`, which the 0.3.1 test-writing arm correctly noticed and the grader wrongly penalised. Earlier numbers are in `evals/results/superseded/`.


### Core candidate results (2026-12-18, 12 cells = Python + JS, 3 reps)

| | none | crux-0.3.1 | crux-core (107 words) |
|---|---|---|---|
| Claude Code haiku, mean score | 0.957 | 0.944 | 0.964 |
| Claude Code haiku, tokens vs none | n/a | +44% | +10% |
| `agy` (real HOME, 108 runs), mean score | 0.844 | 0.844 | 0.988 |
| `agy` tokens vs none | n/a | +6% | +9% |

The gain comes from one rule: after fixing the reported bugs, check the rest of the touched file against its docs (`fix-py` and `fix-js` on `agy`: 0.13 to 0.94-1.00). Other cells are at ceiling for these models, so they can only show "no harm". 0.3.1 fails the gate on both harnesses. `agy` numbers use the user's real HOME (their `ponytail` plugin and a `GEMINI.md` rule are active in every arm); see `evals/README.md`. Still to check: source-pack arms against `crux-core`, the full toolkit's token overhead, a second model tier.

### Source packs against the core (Claude Code haiku, instr mode, 12 cells, 3 reps)

| arm | mean score | tokens vs none | words |
|---|---|---|---|
| none | 0.957 | n/a | 0 |
| crux-core | 0.964 | +10% | 107 |
| mattpocock | 0.951 | +55% | 4,690 |
| gstack checklist | 0.937 | +3% | 544 |
| pstack-extra | 0.932 | +15% | 769 |
| ponytail | 0.931 | +20% | 1,297 |
| crux-0.3.1 | 0.944 | +44% | 703 |
| thermos | 0.917 | +30% | 2,745 |
| superpowers | 0.906 | +76% | 4,674 |
| pstack | 0.887 | +58% | 2,525 |

No pack beats the no-rules arm; every pack loses 0.17 to 0.44 on `fix-py`. Only ponytail gains anywhere (+0.08 on `unslop`, both languages). Caveats: whole packs pasted as always-on text is a harsh delivery for packs built to load skills on demand, and haiku is at ceiling on six cells. Result: nothing from the packs is added to the core.
### Toolkit, overhead, triggers and creative (2026-12-19)

- 21 skills, descriptions 462 words total (auto-invocable 363). grill, retro, skill, design and spec are on-request only.
- Overhead decomposition (haiku, skills mode, 12 cells, 3 reps, vs none = 125k tokens): 18 toolkit skills +3%, core skill +9%, all 21 skills +14%, full plugin with hooks +28%. Toolkit skills fired in 7 of 144 runs. The hook adds the core text, whose sibling sweep costs tokens and buys score only on agy. Score of the full plugin on haiku is 0.935 vs 0.962 none (within spread, not a gain). Per-run token noise is large.
- Triggers: controls clean on every model; Sonnet fires 13 of 15 auto-invocable skills at 1.00; guard 0.00, verify 0.50. agy retest pending (quota).
- Creative: `crux-creative` cuts stock words only where it loads (names). antialgorithm is stronger but +130% tokens, so not bundled.
- Confirmation (72 runs per arm, haiku): full plugin 0.956 vs none 0.943, +31% tokens and cost. Gain is in fix cells (fix-py 0.86 to 0.99, fix-js 0.78 to 1.00); tests-js 0.95 to 0.81 (2 zeros in 9 hooked runs, not significant, unresolved); unslop -0.04 py. Gate verdict on Claude: not a clean pass, because tests-js is lower and tokens are up where there is no headroom.
- Dropped from 0.3.1: crux-fix, crux-tests (covered by the core).
- Open: ship decision depends on the user accepting that on Claude the plugin is neutral on score with extra tokens, and a gain on agy. Full numbers in docs/EVIDENCE.md.

## 3. Phases

### Phase 0: eval harness (blocks everything)

**Status 2026-12-18: built, in `evals/`.** The original pi + NIM harness is not on this machine (searched once; `pi.dev/packages/evals` is pi's own docs evals). Decisions:

- Old numbers in EVIDENCE.md do not count. Everything is re-baselined on Claude Code (`haiku`) and `agy` (`gemini-4-hydrogen-low`), the harnesses actually used.
- One runner (`evals/run.mjs`) drives both CLIs headless, one deterministic grader set (`evals/tasks.mjs`) scores both. Graders are validated by `evals/selftest.mjs` (scaffold must score about 0, a reference solution about 1). That check caught three grader bugs before any model ran.
- Arms are delivered as always-on instructions, to measure the rule content without skill-trigger noise: `--append-system-prompt-file` on Claude Code, `AGENTS.md` on `agy`. A canary line proved both reach the model; it also proved that a `CLAUDE.md` is not read in `-p` mode, which would have silently turned every Claude arm into no-plugin. Skill triggering is a separate smoke test (Phase 4).
- Isolation was probed, not assumed. Claude Code leaks about 150 user skills unless `--setting-sources project --disable-slash-commands`. `agy` leaks the user's global `ponytail` plugin and a personal rule, and has no flag to stop it, so runs use a clean `HOME` (`CRUX_AGY_HOME`). Nothing in the user's own setup was changed.
- Cells: fix, tests (mutation kill), review (planted-bug F1 with decoys), feature, refactor. Python only so far; JS next.
- First pilot showed a ceiling: the no-plugin arm scored 1.00 on four of five cells. Tasks were hardened (16 planted bugs, 3 decoys, a second feature function). A cell where no-plugin scores about 0.95 or more cannot show a gain and gets harder or is dropped.
- Cost is small: about $0.004 to $0.009 and 15 to 30 seconds per run on Claude Code haiku.

- Find the existing pi + NIM harness. If it lives outside this repo, copy it into `evals/` with a README that reruns the 0.3.1 baseline in one command.
- If it can't be found, rebuild it. Use ponytail's `benchmarks/` as the template: promptfoo configs plus the agentic `run.py` / `judge.py` / `compare.py` flow, `correctness.js` and `loc.js` for scoring.
- Rerun the 0.3.1 baseline with 3+ reps and commit the numbers.
- Exit: one command reproduces a per-cell baseline table with spread. Without this, stop.

### Phase 1: harvest candidates from the five sources

Method for each pack: read the skill, extract the behavior it enforces in one line, write it in our own words, and tag it Adopt, Already in crux, Out of scope, or Test.

What I saw by listing the repos (contents not yet read, so every entry is a lead and not a verdict):

| Pack | Already used or excluded (per CREDITS) | Candidates to read and test | Likely out of scope for the core |
|---|---|---|---|
| pstack | blast-radius, subtract-before-you-add, attack-the-premise, prove-it-works, tdd, fix-root-causes, migrate-callers, minimize-reader-load, architect, correct, explain-the-number, test-behavior. Excluded: no-comments, interrogate, show-me-your-work | principle-boundary-discipline, principle-encode-lessons-in-structure, principle-exhaust-the-design-space, principle-build-the-lever, figure-it-out, no-prose, create-verification-skill | arena, automate-me, ketchup, poteto-mode, make-bot-ui, formal-verification skills, benny automations |
| superpowers | verification-before-completion, systematic-debugging, test-driven-development, requesting and receiving-code-review | writing-plans, executing-plans, brainstorming (only if a rule survives the size budget), writing-skills (for our own authoring), using-superpowers (the bootstrap idea, section 4) | subagent-driven-development, dispatching-parallel-agents, using-git-worktrees, finishing-a-development-branch (orchestration, harness-specific) |
| mattpocock | diagnosing-bugs, tdd, code-review, codebase-design, improve-codebase-architecture | domain-modeling, grill-with-docs, to-spec, implement-spec, prototype, triage, research, retro | wayfinder, wizard, to-tickets, pr, ask-matt, setup skill, git-guardrails (workflow or personal) |
| ponytail | ponytail core, ponytail-review. Excluded: audit, debt, gain, hooks | the `shortcut:` comment convention, "name what you skipped" closing line, `ponytail-task-to-pr` (read only) | band UI, statusline, mode tracker, pi/opencode runtime hooks |
| thermos | thermos, thermo-nuclear-review, thermo-nuclear-code-quality-review | CHANGELOG and subagent prompts in `thermos/agents/` for what the reviewers are told | none |
| gstack (`garrytan/gstack`, MIT) | n/a | `review/checklist.md` instructions block (before saying "clean", check four regression classes: sentinel and edge values, side-effect contracts, call-ordering, guard-clause broadening; extracted as the `gstack` arm), then `test-audit`, `spec`, `complexity-killer` | almost everything else: skills are generated from templates with telemetry preambles, a `gstack-skill-load` binary, per-host rewrites and hooks, so they are not portable text. `hosts/agy.ts` is a verified reference for Antigravity paths and tool names, not a source of rules |
| cursor/plugins (other plugins, not in your list) | n/a | `cursor-team-kit`: deslop, verify-this, fix-ci, loop-on-ci, make-pr-easy-to-review | the rest |

Categories left out of the core on purpose: orchestration (subagents, worktrees, parallel dispatch), PR and CI workflow, ticketing, brainstorming dialogs. They depend on harness features that differ per tool, so they cannot be one portable skill. They can become optional add-on skills later.

Exit: a harvest table in `docs/EVIDENCE.md` with every candidate tagged, and a short list (at most 10) to put through Phase 2.

### Phase 2: redesign and A/B test

The structure is open. The design to test first, because it fits both the size budget and portability:

- One core skill (`crux`) that holds only the always-on rules (read first, smallest complete change, evidence before claims) plus a one-line router per job.
- One reference file per job under `skills/crux/references/`: `fix.md`, `feature.md`, `tests.md`, `review.md`, `refactor.md`. The core tells the agent which one to read before starting that job. Only the needed reference is loaded, so total guidance can grow without growing the always-loaded text.
- Drop the duplicate slice skills. If explicit `/crux:fix`-style commands matter, generate those thin skills from the reference files in the build step, so there is one copy of each rule.
- Arms to run: (A) 0.3.1 as is, (B) core-only with the references merged back in, (C) core + references, (D) C plus each harvested candidate one at a time.
- Review stays two-pass and verified. Test and review rules keep their measured forms (see EVIDENCE.md). Do not reword measured rules without rerunning them.

Exit: a winning arm that passes the section 2 gate, or a written conclusion that 0.3.1 is the ceiling for now.

### Phase 3: packaging for every harness

Principle: one source of truth, everything else generated and checked.

- Source: `skills/crux/` (after Phase 2).
- Build script (`scripts/build`, zero dependencies, plain Node or shell) generates, from that source:
  - Rule-file copies for harnesses that load rules instead of skills: `AGENTS.md`, `.cursor/rules/crux.mdc`, `.windsurf/rules/crux.md`, `.clinerules/crux.md`, `.kiro/steering/crux.md`, `.qoder/rules/crux.md`, `.github/copilot-instructions.md`.
  - `GEMINI.md` and `gemini-extension.json`.
  - All plugin manifests, from one version number.
- Check scripts (run in CI and before every release):
  - Drift check: every generated copy matches the source after its frontmatter is stripped (same idea as ponytail's `check-rule-copies.js`).
  - Version check: every manifest has the same version.
  - Portability check: skill bodies mention no harness-specific tool names (`Task`, `AskUserQuestion`, `TodoWrite`, `Skill` and so on). pstack needed a whole tool-mapping doc because its skills hard-code Cursor names. crux avoids that by never naming tools.
  - Size check: the always-loaded text stays within the word budget.
- No hooks and no bootstrap skill to start with. The skill `description` is the trigger. Each hook is per-harness code to maintain, and superpowers' session-start hook alone carries Windows, PATH and `.cmd` workarounds. Revisit only if a smoke test shows the skill does not trigger without one.
- Flatten the repo so install paths stop reading `crux/crux/skills/crux`. Make the repo root the plugin: Antigravity's URL install needs the manifest at the root, and Claude Code's marketplace can point at `source: "./"`. Keep `.claude-plugin/plugin.json` and `.antigravity-plugin/plugin.json` side by side at the root, generated from one version number.
- Antigravity specifics (from pstack's Antigravity doc, to verify against Antigravity's own docs):
  - Plugin: `agy plugin install https://github.com/s0mth1n/crux`, or the repo placed in `.agents/plugins/` (workspace) or `~/.gemini/config/plugins/` (global). Plugin skills are typed `/crux:<name>`.
  - Standalone skills: `npx skills add s0mth1n/crux` puts them in `.agents/skills/` or `~/.gemini/config/skills/`, typed `/<name>`.
  - Always-on rule: `.agents/rules/crux.md` needs YAML frontmatter with `trigger: always_on`. Antigravity ignores `.mdc` files. `AGENTS.md` and `GEMINI.md` also work with no frontmatter. The build script emits the frontmatter version for `.agents/rules/` and the plain version for the others.
  - Skill text must not name Claude Code tools (`Agent`, `AskUserQuestion`) or Antigravity tools (`invoke_subagent`, `ask_question`, `update_steps`). The portability check enforces this.
- Take each manifest schema from that harness's own docs, not only from copying superpowers or ponytail. Their extra fields (`interface`, `skillInstructions`, `sessionStart`) are harness-specific.

### Phase 4: smoke test every harness

For each harness: install the way a user would, start a fresh session, give a small coding task, and confirm crux loaded (the agent follows the evidence-before-claims line or names the skill). Record the result in the matrix below. The README may claim only what is marked tested.

| Harness | Mechanism | Install path to document | Status |
|---|---|---|---|
| **Claude Code (priority)** | plugin + marketplace, skills | `/plugin marketplace add s0mth1n/crux`, then `/plugin install crux@s0mth1n-plugins`; also test `claude -p` headless | manifest exists, untested here |
| **Antigravity (priority)**: `agy` CLI, App, IDE | `.antigravity-plugin/plugin.json` or root `plugin.json`, skills, `.agents/rules/` | `agy plugin install <repo URL>`; `npx skills add`; manual copy to `~/.gemini/config/skills/`. Test each of CLI, App and IDE, plus `agy -p` headless | not started; root manifest missing today |
| Cursor | plugin + rules (`.mdc`) | plugin source or copy rule | manifest exists, untested here |
| Codex | `.codex-plugin`, skills; `AGENTS.md` | plugin install or `AGENTS.md` | not started |
| Gemini CLI | extension + `GEMINI.md` | `gemini extensions install` | not started |
| GitHub Copilot (CLI and editor) | `.github/plugin`, `copilot-instructions.md` | plugin or instructions file | not started |
| OpenCode | JS plugin or `AGENTS.md` | `plugin` config | not started |
| pi | extension or skills dir | copy skills | not started |
| Hermes | `SKILL.md` folder (already documented) | `cp -r` to `~/.hermes/skills/` | documented, untested |
| Kimi Code | `.kimi-plugin` | plugin install | not started |
| Devin | `.devin-plugin` | plugin install | not started |
| Windsurf | `.windsurf/rules` | copy rule | not started |
| Cline | `.clinerules` | copy rule | not started |
| Kiro | `.kiro/steering` | copy steering file | not started |
| Qoder | plugin + `.qoder/rules` | per its docs | not started |
| Anything that reads `AGENTS.md` or `SKILL.md` | generic fallback | copy file | covered by the generated copies |

Harnesses where I cannot run an install myself stay "manifest only" in the README until someone confirms them.

### Phase 5: docs and release

- Rewrite `README.md`: honest word count, one install block per tested harness, link to the evidence.
- Update `docs/EVIDENCE.md` (new rows, results table with spread) and `CREDITS.md` (new sources, same Measured/Mechanism labels).
- Bump the version in one place; the build script propagates it. Tag the release.

## 4. Licensing and attribution

- pstack, superpowers, mattpocock/skills, ponytail and thermos (`cursor/plugins/thermos/LICENSE`, Copyright 2026 Cursor) are all MIT. I confirmed the thermos license file; the `cursor/plugins` repo has no top-level license, so anything taken from its other plugins (for example `cursor-team-kit`) needs its own license file checked first.
- Rules are written in our own words, not pasted. Credit each source in `CREDITS.md`. If any text is ever copied verbatim, keep that pack's copyright notice with it.
- Only claim measured results that came from our own runs.

## 5. Risks

- More rules can make results worse; it already happened in 0.3.0. The section 2 gate is the defense.
- Spread of 0.10 hides small wins. More reps and more tasks are cheaper than arguing from noise.
- The eval models (nemotron via NIM) may not match what users run. Spot-check the winning arm on one frontier model before release.
- Harness manifests change; a drifted manifest fails silently. The build and check scripts matter more than any single manifest.

## 6. Open questions for you

1. Where is the pi + NIM eval harness and its task set? Phase 0 depends on it.
2. ~~Which harnesses do you use?~~ Answered: Claude Code and Antigravity. Still open: do you use Antigravity through the `agy` CLI, the App or the IDE? The plan tests all three; tell me which to do first.
3. Do you want optional add-on skills for orchestration or PR workflow later, or should crux stay a pure engineering-method skill?
4. Is the name `crux` and the `s0mth1n/crux` repo fixed?
