# Credits

crux was built by testing other people's skill packs on the same tasks and keeping what won. This is the short list of where the material came from: the packs, the skills credited from each, and a link to every one. `docs/EVIDENCE.md` has the rule-by-rule table; this file has the sources.

"Measured" means a head-to-head result on the same task. "Mechanism" means no test separated it from the others, but the rule targets a failure the task design makes visible.

Packs carry more skills than are listed here. These are the ones that survived measurement.

**What is in the 0.4 core.** The six sections below credit the rules of the 0.3.1 text (703 words), which 0.4 replaced with a core of about 160 words after re-measuring (`docs/plan-2026-12.md`, `docs/EVIDENCE.md`). The core keeps four ideas plus two operating rules found by measurement (work in few steps and run the checks once; report only what changed, what was run and what was not), each now written fresh: the smallest complete change (pstack subtract-before-you-add, ponytail), a sweep of the touched file against its documentation after fixing what a report names (found by measurement; related to pstack blast-radius and fix-root-causes), tests whose expected values come from the documentation (pstack test-behavior-not-implementation, mattpocock tdd), and a closing line saying what was run (superpowers verification-before-completion, pstack prove-it-works). The other credited rules are retired from the always-on text; where a job still needs them they live in the toolkit skills below.

## pstack

https://github.com/backnotprop/pstack

| Skill | What it contributed | Basis |
|---|---|---|
| [blast-radius](https://github.com/backnotprop/pstack/tree/main/skills/blast-radius) | Read first, list everything the change reaches | Measured |
| [principle-subtract-before-you-add](https://github.com/backnotprop/pstack/tree/main/skills/principle-subtract-before-you-add) | Smallest complete change, delete before you add | Measured |
| [principle-attack-the-premise](https://github.com/backnotprop/pstack/tree/main/skills/principle-attack-the-premise) | Check the stated cause against the code | Mechanism |
| [principle-prove-it-works](https://github.com/backnotprop/pstack/tree/main/skills/principle-prove-it-works) | Run the tests, report what was and was not checked | Mechanism |
| [tdd](https://github.com/backnotprop/pstack/tree/main/skills/tdd) | Reproduce first, one change at a time, step back after three failures | Mechanism |
| [principle-fix-root-causes](https://github.com/backnotprop/pstack/tree/main/skills/principle-fix-root-causes) | Fix the root cause once, grep the callers | Mechanism |
| [principle-migrate-callers-then-delete-legacy-apis](https://github.com/backnotprop/pstack/tree/main/skills/principle-migrate-callers-then-delete-legacy-apis) | Move the callers and delete the old path in the same wave, no compatibility layer | Measured |
| [principle-minimize-reader-load](https://github.com/backnotprop/pstack/tree/main/skills/principle-minimize-reader-load) | Collapse one-caller wrappers, shrink state scope, the 30-second reader test | Measured |
| [architect](https://github.com/backnotprop/pstack/tree/main/skills/architect) | Sketch two shapes, one owner per state, callers know the least | Measured |
| [correct](https://github.com/backnotprop/pstack/tree/main/skills/correct) | Fix at the highest level that makes the mistake impossible | Measured |
| [principle-explain-the-number](https://github.com/backnotprop/pstack/tree/main/skills/principle-explain-the-number) | Evidence before claims: keep the run count and the spread, with a number | Measured |
| [principle-test-behavior-not-implementation](https://github.com/backnotprop/pstack/tree/main/skills/principle-test-behavior-not-implementation) | Test through the public interface, expected values from the spec, both sides of every boundary, would-it-fail check | Measured |

Excluded after measurement: [no-comments](https://github.com/backnotprop/pstack/tree/main/skills/no-comments) (0.81 refactor score and it regressed behavior), [interrogate](https://github.com/backnotprop/pstack/tree/main/skills/interrogate) and [show-me-your-work](https://github.com/backnotprop/pstack/tree/main/skills/show-me-your-work) (1.00 in Python but 0.00 in JS: spent every turn questioning and never wrote findings).

## superpowers

https://github.com/obra/superpowers

| Skill | What it contributed | Basis |
|---|---|---|
| [verification-before-completion](https://github.com/obra/superpowers/tree/main/skills/verification-before-completion) | Evidence before claims: a fresh full run, the whole output read, failures counted | Measured |
| [systematic-debugging](https://github.com/obra/superpowers/tree/main/skills/systematic-debugging) | Reproduce first, one change at a time, step back after three failures | Mechanism |
| [test-driven-development](https://github.com/obra/superpowers/tree/main/skills/test-driven-development) | Spec lines become tests first | Mechanism |
| [requesting-code-review](https://github.com/obra/superpowers/tree/main/skills/requesting-code-review) | Review each function against its doc comment, defects only | Measured |
| [receiving-code-review](https://github.com/obra/superpowers/tree/main/skills/receiving-code-review) | Verify every finding against the code before listing it | Measured |

## mattpocock

https://github.com/mattpocock/skills (the skills live under `skills/engineering`)

| Skill | What it contributed | Basis |
|---|---|---|
| [diagnosing-bugs](https://github.com/mattpocock/skills/tree/main/skills/engineering/diagnosing-bugs) | Reproduce first, one change at a time, step back after three failures | Mechanism |
| [tdd](https://github.com/mattpocock/skills/tree/main/skills/engineering/tdd) | Spec lines become tests first | Mechanism |
| [code-review](https://github.com/mattpocock/skills/tree/main/skills/engineering/code-review) | Review each function against its doc comment, defects only | Measured |
| [codebase-design](https://github.com/mattpocock/skills/tree/main/skills/engineering/codebase-design) | One place per piece of logic, move the callers then delete the old path, small interface | Mechanism |
| [improve-codebase-architecture](https://github.com/mattpocock/skills/tree/main/skills/engineering/improve-codebase-architecture) | Delete branches and layers rather than rearrange them | Measured |

## ponytail

https://github.com/DietrichGebert/ponytail

| Skill | What it contributed | Basis |
|---|---|---|
| [ponytail](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail) | Read first and list everything the change reaches, smallest complete change, fix the root cause once and grep the callers | Measured: it wrote the least code in the feature and refactor tasks (80 lines on the refactor against 108 for the control) |
| [ponytail-review](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail-review) | Review each function against its doc comment, defects only | Measured, and it is the reason the rule is written the way it is: 21 entries scored no better than reviews with 6 or 7 |

Excluded after measurement: [ponytail-audit](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail-audit) (0.00 on review in both languages), [ponytail-debt](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail-debt) (0.00 on review in JS), [ponytail-gain](https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail-gain) and the self-improve hooks (no code output to score).

## thermos (thermo-nuclear)

https://github.com/cursor/plugins (the skills live under `thermos/skills`)

| Skill | What it contributed | Basis |
|---|---|---|
| [thermos](https://github.com/cursor/plugins/tree/main/thermos/skills/thermos) | Two review passes, bugs then structure, merged and weighted where they overlap | Measured |
| [thermo-nuclear-review](https://github.com/cursor/plugins/tree/main/thermos/skills/thermo-nuclear-review) | The bugs pass: correctness and security audit of the change | Measured |
| [thermo-nuclear-code-quality-review](https://github.com/cursor/plugins/tree/main/thermos/skills/thermo-nuclear-code-quality-review) | The structure pass: spaghetti growth, ad-hoc conditionals, two owners per state, 1000-line sprawl; delete layers rather than rearrange them | Measured |

Two rules are credited to the thermo-nuclear pack as a whole in `docs/EVIDENCE.md` rather than to one skill: delete before you add, and look for data-loss error handling and unchecked input.

## Toolkit skills (added after 0.3.1)

The skills below were written in this repository's own words from the ideas in the sources. No upstream text is copied; harness-specific machinery (hooks, binaries, telemetry, subagent calls) is left out. Every source repository is MIT licensed, and each `cursor/plugins` folder used has its own MIT `LICENSE`. gstack's `NOTICE.md` lists files it derived from Apache-2.0 works; none of those files is used here (`review/checklist.md` and `write-skill` appear there only for MIT ideas).

| crux skill | Ideas drawn from |
|---|---|
| `crux:unslop` | [pstack unslop](https://github.com/backnotprop/pstack/tree/main/skills/unslop) (prose patterns), [cursor-team-kit deslop](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/deslop) (code slop in a diff), [pstack no-comments](https://github.com/backnotprop/pstack/tree/main/skills/no-comments) (comment policy), ponytail's one-line `shortcut:` comment convention, mattpocock [perfect-docs](https://github.com/mattpocock/skills/tree/main/skills/in-progress/perfect-docs) and pstack [technical-writing](https://github.com/backnotprop/pstack/tree/main/skills/technical-writing) (one home per fact, terms before use, one kind of doc per page) |
| `crux:plan` | [superpowers writing-plans](https://github.com/obra/superpowers/tree/main/skills/writing-plans) and [executing-plans](https://github.com/obra/superpowers/tree/main/skills/executing-plans) (task sizing, per-task check, a log of deviations, when to stop and ask) |
| `crux:pr` | [cursor-team-kit new-branch-and-pr](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/new-branch-and-pr), [make-pr-easy-to-review](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/make-pr-easy-to-review) (tree-hash check before pushing rewritten history), [get-pr-comments](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/get-pr-comments); superpowers receiving-code-review, [using-git-worktrees](https://github.com/obra/superpowers/tree/main/skills/using-git-worktrees) and [finishing-a-development-branch](https://github.com/obra/superpowers/tree/main/skills/finishing-a-development-branch) |
| `crux:guard` | [mattpocock git-guardrails](https://github.com/mattpocock/skills/tree/main/skills/misc/git-guardrails-claude-code) (the list of commands to stop on, written as a habit instead of a hook), gstack `careful`, `freeze` and `guard` |
| `crux:ci` | [cursor-team-kit fix-ci](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/fix-ci) (first real error, one cause at a time, never loosen a check to get green), [loop-on-ci](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/loop-on-ci) (list all checks again after each push), gstack [build-check](https://github.com/garrytan/gstack/tree/main/build-check) (pre-existing only if seen failing before the first edit) |
| `crux:conflicts` | [cursor-team-kit fix-merge-conflicts](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/fix-merge-conflicts) (read both sides and the base, regenerate lockfiles, do not push) |
| `crux:handoff` | [mattpocock handoff](https://github.com/mattpocock/skills/tree/main/skills/productivity/handoff) (a note a fresh session can continue from), gstack [context-save](https://github.com/garrytan/gstack/tree/main/context-save) (dropped approaches with reasons, superseded decisions replaced) |
| `crux:verify` | [cursor-team-kit verify-this](https://github.com/cursor/plugins/tree/main/cursor-team-kit/skills/verify-this) (check a claim by running it), gstack [build-check](https://github.com/garrytan/gstack/tree/main/build-check) and [eval-plan](https://github.com/garrytan/gstack/tree/main/eval-plan) (an empty run or scan proves nothing until it catches a planted case), [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) `docs/PLUGIN.md` (piped output hides the exit status), pstack [benchmark-checklist](https://github.com/backnotprop/pstack/tree/main/skills/benchmark-checklist) (fair A/B timing) |
| `crux:delegate` | superpowers [dispatching-parallel-agents](https://github.com/obra/superpowers/tree/main/skills/dispatching-parallel-agents) and [subagent-driven-development](https://github.com/obra/superpowers/tree/main/skills/subagent-driven-development) (independent tasks, fresh context, check what comes back; a blocked worker gets a changed brief, never the same one) |
| `crux:skill` | superpowers [writing-skills](https://github.com/obra/superpowers/tree/main/skills/writing-skills) (write a skill, trigger-test its description, behavior over bans), mattpocock [writing-for-agents](https://github.com/mattpocock/skills/tree/main/skills/productivity/writing-for-agents) (match the wording to the failure), gstack [write-skill](https://github.com/garrytan/gstack/tree/main/write-skill) and DannyMac180 [earn-your-tokens](https://github.com/DannyMac180/skills/tree/main/earn-your-tokens) (try a tool or an existing line before adding one, measure size, trim always-on files) |
| `crux:research` | [mattpocock research](https://github.com/mattpocock/skills/tree/main/skills/engineering/research) (primary sources, run it instead of trusting a description), pstack [why](https://github.com/backnotprop/pstack/tree/main/skills/why) (answer why-questions from the repo's history) |
| `crux:grill` | mattpocock [grilling](https://github.com/mattpocock/skills/tree/main/skills/productivity/grilling) and [grill-me](https://github.com/mattpocock/skills/tree/main/skills/productivity/grill-me) (on request only: question a plan until the gaps show) |
| `crux:debug` | [mattpocock diagnosing-bugs](https://github.com/mattpocock/skills/tree/main/skills/engineering/diagnosing-bugs) (build a fast failing loop first, raise the rate of an intermittent bug, redact secrets), superpowers [systematic-debugging](https://github.com/obra/superpowers/tree/main/skills/systematic-debugging) (root cause before any fix, step back after repeated failures, wait on a condition instead of a sleep), superpowers [verification-before-completion](https://github.com/obra/superpowers/tree/main/skills/verification-before-completion) (revert the fix to see the test fail), cursor/plugins [dyl-mode](https://github.com/cursor/plugins/tree/main/dyl-stack/skills/dyl-mode) (a written root-cause line, the list of symptom patches) |
| `crux:security` | [thermo-nuclear-review](https://github.com/cursor/plugins/tree/main/thermos/skills/thermo-nuclear-review) (security audit of a change, removed safeguards count as findings) |
| `crux:orient` | pstack [blast-radius](https://github.com/backnotprop/pstack/tree/main/skills/blast-radius) (read first, find what already exists), ponytail's codebase-map idea |
| `crux:creative` | [antialgorithm](https://github.com/mankidev/antialgorithm) by mankidev (MIT): name the default and move away from it, a reason from the brief for every choice, and the warning that an escape you reuse becomes the new default. Its scripts and text are not copied; the skill is written fresh. Measured: antialgorithm cut stock-word answers on both harnesses at +30% to +150% tokens (`evals/results/*creative*`) |
| `crux:design` | pstack [architect](https://github.com/backnotprop/pstack/tree/main/skills/architect) (two different shapes, one owner per state), mattpocock [codebase-design](https://github.com/mattpocock/skills/tree/main/skills/engineering/codebase-design) and [improve-codebase-architecture](https://github.com/mattpocock/skills/tree/main/skills/engineering/improve-codebase-architecture) (small interfaces, delete layers), pstack [make-operations-idempotent](https://github.com/backnotprop/pstack/tree/main/skills/principle-make-operations-idempotent) (safe to run twice), DannyMac180 [move-37](https://github.com/DannyMac180/skills/tree/main/move-37) (use the standard fix when it is right) |
| `crux:spec` | mattpocock [to-spec](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-spec) (synthesize the discussion into a spec), superpowers [brainstorming](https://github.com/obra/superpowers/tree/main/skills/brainstorming) (settle what is wanted before building; a fresh reader's questions before building) |
| `crux:tdd` | mattpocock [tdd](https://github.com/mattpocock/skills/tree/main/skills/engineering/tdd) (test at the public boundary, vertical slices, red before green, expected values from an independent source, fakes only at true edges), superpowers [test-driven-development](https://github.com/obra/superpowers/tree/main/skills/test-driven-development) (`writing-good-tests.md`: name the bug each test catches, no assertions on constants or mock calls) |
| `crux:migrate` | pstack [migrate callers then delete legacy APIs](https://github.com/backnotprop/pstack/tree/main/skills/principle-migrate-callers-then-delete-legacy-apis) (change callers and delete the old form together when no one outside depends on it), mattpocock [to-tickets](https://github.com/mattpocock/skills/tree/main/skills/engineering/to-tickets) (expand, migrate in batches, contract for wide changes), pstack [build-the-lever](https://github.com/backnotprop/pstack/tree/main/skills/principle-build-the-lever) (one unit by hand, then a script checked against it) |
| `crux:review` | gstack [review](https://github.com/garrytan/gstack/tree/main/review) `checklist.md` (weakened gates and new enum values as findings), ponytail-review (read callers outside the diff), cursor/plugins [dyl-review](https://github.com/cursor/plugins/tree/main/dyl-stack/skills/dyl-review) (verdict first, short findings, declined points not raised again). These additions sit on the 0.3.1 review rules credited above |
| `crux:stretch` | DannyMac180 [be-delusional](https://github.com/DannyMac180/skills/tree/main/be-delusional) (same-axis order-of-magnitude target, a hard invariant, a proof bar, an honest floor; the idea credits Lauren Tan's post), rewritten in our own words |

## gstack

https://github.com/garrytan/gstack

Most gstack skills are generated from templates and call its own binaries, telemetry and hooks, so they are not portable text. What was used: the instructions block of `review/checklist.md` (check four regression classes before reporting a clean review) as an eval arm, and `hosts/agy.ts` as a verified reference for Antigravity skill paths, name limits and tool names.

Every link in the first six sections was opened and checked on 2026-12-18. If one of these packs moves, a pull request fixing the link is welcome.

## CC Safety Net

https://ccsafetynet.com/docs/reference/blocked-commands (license not stated on the page). Ideas only; no code or text copied. The guard hook's wider coverage follows its blocked-command reference: commands that discard work (`git checkout -- <path>`, `git restore` without `--staged`, stash drop, reflog delete), `git push --mirror`, `find -delete`, `rsync --delete`, `shred`, `wipefs`, deletes of `.git`, and downloads piped into a shell, along with its safe exceptions (`restore --staged`, dry runs, temp folders). crux asks instead of blocking, and keeps asking on `push --force-with-lease`, which CC Safety Net allows.

A later review against its source, https://github.com/kenryu42/cc-safety-net (MIT), added asks for gaps it covers: recursive deletes of nested system and home folders, `python -c` / `perl -e` / `node -e` one-liners that delete or shell out, download-then-run, curl uploads of secrets files, more disk tools, cloud metadata hosts, `parallel`, and `docker exec`. Ideas only; no code copied.

## TokenEconomizer

https://github.com/microsoft/TokenEconomizer (Microsoft, MIT). Ideas only; no code or text copied. The loop nudge hook follows its failure-loop guard (a counter of repeated failures, one redirect, never a stop), without the judge model. Its key, the first error line with numbers, hex ids and paths normalized, follows `_failure_sig` in `tokeneconomizer/loopguard/state.py`. The repository-facts line in `crux:orient` follows its micro-skills (keep facts that took a failed attempt to learn). The README tip on unused tools follows its tool pruning. The `crux:verify` line on piped output follows its note in `docs/PLUGIN.md` that a shell result carries no exit code of its own. Their reported gains come from a learning runtime that crux does not include.

## dyl-stack

https://github.com/cursor/plugins (the skills live under `dyl-stack/skills`; MIT, Dylan Gattey). Ideas only; no text copied. `crux:debug` takes from dyl-mode the written root-cause line and the list of fixes that count as symptom patches; `crux:review` takes from dyl-review the one-line verdict, short findings and not re-raising declined points.

## Trigger eval method

The near-miss trigger cases in `evals/triggers.mjs` follow [agentskills.io, Optimizing skill descriptions](https://agentskills.io/skill-creation/optimizing-descriptions): test should-not-trigger prompts that share keywords with the skill, not unrelated ones; run each several times and judge a trigger rate against a threshold; fix false triggers by stating the skill's boundary, not by adding words from a failing prompt. Ideas only; no text copied. See `evals/README.md`.

## README structure

The README layout borrows two ideas, written in our own words. From [mattpocock/skills](https://github.com/mattpocock/skills): framing the pack around failure modes agents have, each pointing to the skill that fixes it; splitting skills into model-invoked and user-invoked; and warning that installing the plugin and also copying the skill folders loads every skill twice. From [obra/superpowers](https://github.com/obra/superpowers): install steps per harness and a "When something goes wrong" section.

## Anthropic skill guidance

[Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices) and the [Claude Code skills docs](https://code.claude.com/docs/en/skills). Ideas only; no text copied. The text review of every skill used their checklist (a description says what the skill does and when to use it, the key use case first, one term per idea, concrete steps over vague ones), and `crux:skill` now asks for the key use case first in a description.
