# Evidence

All numbers come from `evals/results/*.jsonl` (raw rows kept; `node evals/report.mjs <files>` prints them). Graders are deterministic: hidden tests, mutation kill rate, planted-bug F1, lines of code. No model judges another. 12 cells = 6 task types x Python and JavaScript, 3 reps per cell unless stated. Spread is the min to max of reps.

Models: Claude Code with haiku (main) and Sonnet (check); Antigravity `agy` default model. agy runs used the maintainer's real home (their own plugin and rule were active in every arm, so arms compare fairly, absolute scores do not compare with other setups).

## Gate

A rule or skill ships only if it is at least as good as no rules in every cell, with tokens justified by a real gain. Toolkit skills also need a distinct job, portable text and a trigger test.

## The core (110 words)

| Harness | Arm | Mean score | Tokens vs none |
|---|---|---|---|
| Claude haiku, 12 cells | none | 0.957 | n/a |
| | crux 0.3.1 text (703 words) | 0.944 | +44% |
| | crux core (107 words) | 0.964 | +10% |
| agy, 12 cells, 108 runs | none | 0.844 | n/a |
| | crux 0.3.1 | 0.844 | +6% |
| | crux core | 0.988 | +9% |

The agy gain is in the fix cells: fix-py 0.13 to 0.94, fix-js 0.13 to 1.00. The shipped text (core2, 110 words) was re-run on the fix and tests cells: Claude 0.96 to 0.98 per cell, agy 0.94 to 1.00. On Sonnet (partial, 3 reps) it equals no rules in score; tokens flat, output tokens -14%. So: clear gain on agy, neutral elsewhere.

The old 0.3.1 text lost to no rules on haiku and cost +44% tokens, so it was replaced.

## Other packs, pasted as always-on text (Claude haiku, 12 cells)

| Arm | Score | Tokens vs none |
|---|---|---|
| none | 0.957 | n/a |
| mattpocock | 0.951 | +55% |
| gstack checklist | 0.937 | +3% |
| pstack-extra | 0.932 | +15% |
| ponytail | 0.931 | +20% |
| thermos | 0.917 | +30% |
| superpowers | 0.906 | +76% |
| pstack | 0.887 | +58% |

None beat no rules. They lose 0.17 to 0.44 on fix-py. Only ponytail gained anywhere (+0.08 on unslop). Caveat: these packs are built to load skill by skill, and haiku is at ceiling on six cells. Their ideas appear in the toolkit skills instead (see CREDITS.md).

## Idle overhead of the full plugin (Claude haiku, skills mode, 12 cells, 3 reps)

Mean tokens per run against the no-plugin arm (125,009 tokens, $0.0076):

| Arm | Tokens | Score |
|---|---|---|
| 18 toolkit skills (design and spec not yet added), no core, no hooks | +3% | 0.957 |
| core skill only | +9% | 0.969 |
| all 21 skills, no hooks | +14% | 0.940 |
| full plugin with hooks | +28% | 0.935 |
| none | 0 | 0.962 |

Reading it honestly: per-task token counts vary a lot between identical runs (for example fix-js none 212k vs 160k to 244k in other arms), and the full plugin's mean score is 0.02 below none, within spread but not a gain. A toolkit skill fired in 7 of 144 plugin runs, almost all `crux-unslop` on unslop tasks. The extra tokens in the hooked arm follow the core text (it makes the model check the whole file), which is the behavior that pays off on agy. On haiku that spend buys no score. One zero (a test expecting a wrong value) accounts for the tests-js dip in the hooked arm. An earlier measurement of the skills-only plugin gave +19% to +21%; skills-only staging had no hooks. The numbers disagree by more than noise would suggest, so treat overhead as +3% to +28% depending on arm, not a single figure.

### Confirmation run: none vs the full plugin with hooks (6 more reps per cell, 72 runs per arm)

| | none | full plugin |
|---|---|---|
| Mean score, 12 cells | 0.943 | 0.956 |
| Tokens per run | 118k | 155k (+31%) |
| Cost per run | $0.0074 | $0.0097 (+31%) |
| Turns | 5.5 | 6.3 |

By cell: fix-py 0.86 to 0.99, fix-js 0.78 to 1.00 (the cells the core is built for, at +71% and +117% tokens); review, feature and refactor cells at ceiling for both, +8% to +32% tokens; unslop 0.86 to 0.82 (py) and 0.89 to 0.88 (js); tests-js 0.95 to 0.81; tests-py 0.99 to 0.98.

So on haiku the full plugin gains about 0.01 on average, all of it in the fix cells, and costs about a third more tokens. On cells already at ceiling that is pure overhead. The tests-js drop comes from one zero in this run (a written test asserting a wrong expected value) plus one in the earlier split run: 2 of 9 hooked tests-js runs against 0 of 9 with no plugin. That is not significant at this sample size, but it is the one cell where the plugin may do harm and it is not resolved. The two overhead measurements (19% to 21% earlier, 28% and 31% with hooks) agree that the hooked plugin costs roughly +20% to +30% on Claude haiku.

## Triggers (natural prompts that do not name the skill)

- Plain tasks (feature, rename, commit) never fired a toolkit skill on any model.
- Sonnet, after description rewrites: unslop, plan, pr, ci, conflicts, handoff, delegate, research, debug, security, orient, review, creative all 1.00; verify 0.50; guard 0.00. grill, retro and skill are on-request only by design.
- agy (before the debug and verify rewrites): 16 of 18 at 1.00; debug 0.00 and verify 0.33. Not re-run after the rewrites.
- Haiku: mean fire rate 0.56. Small models skip skills.

## Creative skill (8 reps, Claude haiku; stock = share of answers containing a cliche word)

Diversity is not quality; no judge model was used.

| Task | none stock | crux-creative skill stock | antialgorithm stock |
|---|---|---|---|
| names | 0.38 | 0.00 (skill fired) | 0.25 |
| game idea | 0.75 | 1.00 (did not fire) | 0.38 |
| poster | 0.38 | 0.50 (did not fire) | 0.00 |

As always-on text (145 words): stock 0.50 to 0.00 on names, 0.75 to 0.00 on posters, 1.00 to 0.88 on games; tokens within +5%. antialgorithm lowers similarity and cliches more, at +130% to +156% tokens on Claude (+29% to +41% on agy), so it is not bundled. `crux-creative` fires only when the prompt is plainly about naming. On the other two tasks it did not load. Treat it as a modest, cheap skill, not a proven one.

## Literature caveat

Claims that aligned models give less varied answers (Kirk et al.; "Artificial Hivemind", arXiv 2510.22954) and that prompting for several answers helps (Verbalized Sampling, arXiv 2510.01171) were read as abstracts only; one re-evaluation disputes the first. They motivated `crux-creative`; our own measurements are the basis for keeping it.

## Not tested

Antigravity always-on rule in a live session; Cursor manifests; agy retest of the debug and verify descriptions (agy quota ran out); models other than haiku, Sonnet and agy's default.
