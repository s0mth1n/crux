# Evidence

All numbers come from `evals/results/*.jsonl` (raw rows kept; `node evals/report.mjs <files>` prints them). Graders are deterministic: hidden tests, mutation kill rate, planted-bug F1, lines of code. No model judges another. 12 cells = 6 task types x Python and JavaScript, 3 reps per cell unless stated. Spread is the min to max of reps.

Models: Claude Code with haiku (main) and Sonnet (check); Antigravity `agy` default model. agy runs used the maintainer's real home (their own plugin and rule were active in every arm, so arms compare fairly, absolute scores do not compare with other setups).

Skill names before 0.5.0 carried a `crux-` prefix (`crux-review` is now `review`); the results below keep the names the runs used.

## Gate

A rule or skill ships only if it is at least as good as no rules in every cell, with tokens justified by a real gain. Toolkit skills also need a distinct job, portable text and a trigger test.

## Grader changes (2026-12-19)

Two cells could not show what they were meant to show, so their graders changed. Raw rows are untouched; `node evals/rescore.mjs evals/results/*.jsonl` re-scores what can be re-scored from a row.

- **refactor:** the score was behavior alone, and all 278 recorded refactor runs scored 1.00, so the cell could never show a gain or a loss. It is now behavior times how much duplication went: full credit at half the original lines (the reference solutions reach 0.50 in Python and 0.37 in JS), and an untouched file scores 0. Rows carry `loc` and `locWas`, so every old run was re-scored:

| Re-scored refactor (py / js) | none | crux |
|---|---|---|
| haiku, instr, core5 (9 reps vs 12) | 0.70 / 0.68 | 0.87 / 0.93 |
| haiku, skills, full plugin (27 and 24 reps vs 21 and 18) | 0.76 / 0.72 | 0.86 / 0.91 |
| agy, instr, crux-core (6 reps) | 0.87 / 0.85 | 0.93 / 0.92 |

  So the "smallest complete change" rule was paying off all along on refactor, and the old grader hid it. Spreads are wide (none on haiku js runs 0.38 to 1.00), so read these as a direction, not a precise size. The re-scored means of the other arms are in the rescore output; ponytail stays strongest on refactor (1.00 / 0.94 on haiku).
- **tests:** a suite that failed on the reference module scored 0, even when it failed only because it asserted what the docs say in the two places where `period.js` disagrees with its own docs (a negative split that does not sum to the total, and a quota that compares timestamps instead of calendar days). Those places are now listed in `evals/fixtures/js/docfix.json`. A third place, `percent` rounding half up where float maths loses the exact half, was added for both languages after the helper-agent head-to-head below found it. If a suite fails on the reference but passes on the doc-true version, it is graded against the doc-true version and the row records `docMismatch: true`. Suites that pass on the reference score exactly as before, so earlier passing rows stay comparable. The two tests-js zeros in the confirmation run cannot be re-scored (their test files were not kept); re-run the cell to replace them:

  ```bash
  node evals/run.mjs --harness claude --model haiku --mode skills --arms none,crux --tasks tests-js,tests-py --reps 9
  ```

## Core v0.4.0 (the shipped text) and why it replaced the first 0.4 core

The first 0.4 core (110 words) gained on fix tasks but cost +27% tokens and lost JavaScript test-writing. I read the tool traces: most of the extra turns were the model verifying its work (running the real suite, validating its output), plus several small edits. Research did not offer a cheap fix: output prose is about 1% of agent tokens ([trajectory-reduction study](https://arxiv.org/html/2509.23586v1)), a caveman-style terse skill measured 8.5% in real sessions rather than the advertised 65% ([JetBrains](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/)), and shortening can force extra work ([GitHub](https://github.blog/engineering/how-we-make-ai-coding-more-cost-efficient-without-sacrificing-task-quality/)). So I tested four variants as always-on text (haiku, 12 cells, 3 reps, 36 runs each):

| Arm | Score | Tokens vs none | Cost vs none |
|---|---|---|---|
| none | 0.906 | n/a | n/a |
| core2 (first 0.4 text) | 0.950 | +27% | +26% |
| core3 (+ report-only closing line, no thanks or preamble) | 0.930 | +22% | +14% |
| core4 (+ read together, run checks once) | 0.937 | +13% | +18% |
| core5 (core4 + leave doc/code mismatches out of tests and report them) | 0.953 | +13% | +22% |

Scores in this section were re-scored on 2026-12-19 with the refactor grader from 0.5.0; token and cost columns did not change. Before that, core3 and core4 scored at or below none. Now every variant beats none, mostly on refactor, and core5 still scores highest.

core5 is the shipped text. Confirmations of core5:

| Test | none | core5 | tokens | cost |
|---|---|---|---|---|
| haiku, instr mode, 72 runs per arm | 0.907 | 0.950 | +9% | +24% |
| haiku, full plugin with hook on, 72 runs per arm | 0.899 | 0.958 | +8% | +27% |
| agy fix-py / fix-js / tests-py / tests-js (3 reps) | 0.13 / 0.13 / 0.94 / 0.94 | 0.94 / 0.98 / 0.94 / 0.94 | 15% to 20% fewer than the first core | |

Per cell for the full plugin: fix-py 0.79 to 0.96, fix-js 0.88 to 1.00, refactor-py 0.76 to 0.91, refactor-js 0.67 to 0.95, review-py 0.98 to 1.00; unslop-py 0.86 to 0.83 (within spread), tests-js 0.98 to 0.97; the other cells are at ceiling for both. The JavaScript test-writing regression of the first core (0.75 pooled) did not recur. Dollar cost is up about a quarter because output tokens are about 40% higher (more tests and sweeps), which the score gain on fix and refactor tasks is meant to pay for; ceiling cells just pay it. Because the Claude result now clears the gate, the session hook is on by default (`CRUX_CORE=0` turns it off).

Loop nudge hook (added after TokenEconomizer's failure-loop guard): with it installed, 36 more full-plugin runs on haiku scored 0.954 against 0.958 for the 72 runs without it, tokens within noise. It never fired in those 36 runs, because these tasks do not loop, so its benefit is **not measured**; only that it does no harm when idle, that its 6 unit tests pass, and that it reached the model in a live test.

The sections below this one describe the earlier core and are kept for the record.

## The first 0.4 core (110 words, superseded by the text above)

| Harness | Arm | Mean score | Tokens vs none |
|---|---|---|---|
| Claude haiku, 12 cells | none | 0.897 | n/a |
| | crux 0.3.1 text (703 words) | 0.939 | +44% |
| | crux core (107 words) | 0.954 | +10% |
| agy, 12 cells, 108 runs | none | 0.821 | n/a |
| | crux 0.3.1 | 0.830 | +6% |
| | crux core | 0.978 | +9% |

Scores re-scored on 2026-12-19 with the refactor grader from 0.5.0; before that they read 0.957, 0.944, 0.964 (haiku) and 0.844, 0.844, 0.988 (agy).

The agy gain is in the fix cells: fix-py 0.13 to 0.94, fix-js 0.13 to 1.00. The shipped text (core2, 110 words) was re-run on the fix and tests cells: Claude 0.96 to 0.98 per cell, agy 0.94 to 1.00. On Sonnet (partial, 3 reps) it equals no rules in score; tokens flat, output tokens -14%. So: clear gain on agy, a smaller one on haiku (fix and refactor cells), neutral on Sonnet's partial run.

The old 0.3.1 text was replaced because, under the old grader, it lost to no rules on haiku and cost +44% tokens. Re-scored, it beats no rules on the mean (0.939 against 0.897), all of it from refactor. It still loses fix-py (0.65 against 0.85), and the core scores higher for a quarter of the extra tokens, so the replacement stands.

## Other packs, pasted as always-on text (Claude haiku, 12 cells)

| Arm | Score | Tokens vs none |
|---|---|---|
| none | 0.897 | n/a |
| ponytail | 0.926 | +20% |
| gstack checklist | 0.907 | +3% |
| mattpocock | 0.889 | +55% |
| thermos | 0.871 | +30% |
| pstack | 0.861 | +58% |
| pstack-extra | 0.859 | +15% |
| superpowers | 0.854 | +76% |

Re-scored on 2026-12-19 with the refactor grader from 0.5.0. Before that, none beat no rules. Now two edge past it on the mean, ponytail (+0.03) and the gstack checklist (+0.01), and both gains come from refactor (refactor-js 1.00 and 0.95 against 0.62). None passes the gate: six of the seven lose 0.17 to 0.44 on fix-py (mattpocock holds level there), and ponytail also loses 0.32 on fix-js. Outside refactor, only ponytail gained anywhere (+0.08 on unslop). Caveat: these packs are built to load skill by skill, and haiku is at ceiling on four cells (feature and review). Their ideas appear in the toolkit skills instead (see CREDITS.md).

## Head-to-head with helper agents as the coding agent (Claude Opus, 8 cells, 2 reps, 2026-12-19)

The claude CLI could not sign in inside the build container, so this run used helper agents (subagents) as the coding agent instead. Each one got a rule set in its prompt, did the task in its own scratch copy, and was scored by the repo's graders (`evals/subagent/bench.mjs`, raw rows in `evals/subagent/results-2026-12-19.jsonl`). 80 runs plus 2 for one extra arm. Tokens are the helper agent's reported total for the run (`evals/subagent/tokens-2026-12-19-coding.json`); about 146k of every run is the helper's own fixed prompt, so the differences are what matter.

| Cell | none | crux | ponytail | superpowers | mattpocock |
|---|---|---|---|---|---|
| fix-py | 0.53 | **0.94** | **0.94** | 0.53 | 0.53 |
| fix-js | 1.00 | 1.00 | 1.00 | 0.13 | 0.97 |
| review2-py | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| review2-js | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| feature2-py | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| refactor-js | 0.65 | **1.00** | **1.00** | 0.72 | 0.69 |
| tests-js | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| unslop-py | 1.00 | 0.95 | 0.97 | 0.97 | 1.00 |
| **mean** | 0.897 | **0.986** | **0.989** | 0.794 | 0.899 |
| tokens per run vs none | n/a | +2.1k (+1.4%) | +3.2k (+2.2%) | +17.0k (+11%) | +14.2k (+9%) |
| tool calls per run | 4.8 | 4.9 | 4.8 | 7.8 | 8.1 |

- crux and ponytail tie at the top. Both gains come from the same two cells: fix-py (every crux run swept the file and fixed the 13 unreported bugs; the other arms did so in one run of two) and refactor-js (both reps at full dedup, against 0.65 to 0.72).
- superpowers loses fix-js and one fix-py run by design: it fixes only the reported bugs and lists the rest. The fix grader rewards fixing them, so read that as a difference in scope, not in skill.
- crux's one loss is unslop-py (0.95 both reps): it kept a 30-word docstring that retold the function body, over the grader's 15-word line. The unslop skill now says to cut doc comments that retell the body and to keep the facts the signature can't say in as few words as carry them.
- Opus is at ceiling on review2, feature2 and tests in every arm, so those cells can't separate the arms here.
- An extra arm, crux with "write the test file first, never end a turn without a file on disk" on the tests line (an idea from the Dec 8 crux6 branch, measured there on NVIDIA Nemotron, n=5), scored 1.00 on tests-js twice, the same as crux. Opus never stopped early, so the line is not added.
- The bench found a grader gap: `percent` rounds half up on paper, but its float maths gives 50.2 for 201 of 400. A suite that asserted 50.3 scored 0. Both languages now list it in `docfix.json`.

What this does not measure: the rules sat in the prompt, so it does not test real plugin loading, skill triggering or the hooks; the model is Opus, not haiku, which narrows every gap; 2 reps per cell is enough to see the large gaps (fix, refactor) but not the 0.03 ones; and the vendor packs were pasted whole, while they are built to load skill by skill.

## core6 against the shipped core (Claude Opus helper agents, fix cells, 2 reps, 2026-12-19)

core6 adds "listing each such fix separately in your report" to the sweep line (169 words against 163). On fix-py and fix-js both arms scored the same on every run (0.94 and 1.00), fixed the same bugs (13 and 14 beyond the two reported) and spent the same tokens within noise. With no gain on Opus and 6 more always-on words, core6 stays unshipped; the haiku run in `evals/pending.mjs` can still overturn that.

## Head-to-head on general work (Claude Opus, 5 cells, 2 reps, 2026-12-19)

Same method as above, on five non-coding cells in `evals/general.mjs`: a 120-word leadership summary of an incident review (facts, no invented numbers, no wrong cause), a sales figure from a CSV whose data notes define duplicates, refunds, test orders and pence, an answer from three conflicting sources, a customer reply bound by a policy, and tightening a padded doc section. Every grader also checks that no work-report text ("what I ran", "here is the summary") leaks into the deliverable. The crux arm gets the core plus the skill a crux user would load (research for the sources cell, unslop for the doc cell). Raw rows: `evals/subagent/results-2026-12-19-general.jsonl`.

| Cell | none | crux | ponytail | superpowers | mattpocock |
|---|---|---|---|---|---|
| gen-summary | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| gen-data | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| gen-sources | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| gen-reply | 0.81 | **0.92** | 0.79 | 0.82 | 0.76 |
| gen-tighten | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |
| **mean** | 0.962 | **0.985** | 0.957 | 0.964 | 0.952 |
| tokens per run vs none | n/a | +0.7k (+0.5%) | +2.8k (+1.9%) | +14.8k (+10%) | +11.7k (+8%) |
| tool calls per run | 3.9 | 3.7 | 3.7 | 5.1 | 4.1 |

- The core does not get in the way outside code: no run in any arm leaked report text into a deliverable, and crux matched or beat no plugin on every cell for half a per cent more tokens. Its one gain is the customer reply, where it answered all three questions in fewer words (206 and 228 words against 234 and 260).
- Opus is at ceiling on four of the five cells in every arm, so they show only that nothing breaks. The data cell is the trap cell (ignoring the data notes gives the wrong top region); every arm read the notes.
- The core stays as it is. A general-purpose line was considered, but with nothing to fix and every word of the core paid in every session, adding one would only cost tokens.
- The toolkit skills gained about 450 words of ideas from the reference packs (CREDITS.md). Re-run with the new review, unslop and research text, crux scored the same as before (review2 1.00 and 1.00, unslop 0.95, sources and tighten 1.00) for about 0.8k more tokens on the review runs, which load the longer skill.
- Two grader misreads were fixed after the first pass and every run was re-scored: the sources grader rejected an answer that gave the old limit in the same sentence, and the reply grader read "outside our 30-day window for a refund to your card" as a refund promise. The summary grader also accepts 19 (minutes to the first alert, derivable from the timeline).

## Idle overhead of the full plugin (Claude haiku, skills mode, 12 cells, 3 reps)

Mean tokens per run against the no-plugin arm (125,009 tokens, $0.0076):

| Arm | Tokens | Score |
|---|---|---|
| 18 toolkit skills (design and spec not yet added), no core, no hooks | +3% | 0.912 |
| core skill only | +9% | 0.931 |
| all 21 skills, no hooks | +14% | 0.898 |
| full plugin with hooks | +28% | 0.925 |
| none | 0 | 0.931 |

Scores in this section were re-scored on 2026-12-19 with the refactor grader from 0.5.0; tokens did not change.

Reading it honestly: per-task token counts vary a lot between identical runs (for example fix-js none 212k vs 160k to 244k in other arms), and the full plugin's mean score is 0.01 below none (0.925 against 0.931), within spread but not a gain: it gains on fix and refactor and gives most of it back on one tests-js zero. A toolkit skill fired in 7 of 144 plugin runs, almost all `crux-unslop` on unslop tasks. The extra tokens in the hooked arm follow the core text (it makes the model check the whole file), which is the behavior that pays off on agy. On haiku that spend buys no score. One zero (a test expecting a wrong value) accounts for the tests-js dip in the hooked arm. An earlier measurement of the skills-only plugin gave +19% to +21%; skills-only staging had no hooks. The numbers disagree by more than noise would suggest, so treat overhead as +3% to +28% depending on arm, not a single figure.

### Confirmation run and pooled per-cell verdict (Claude haiku, skills mode, 9 reps per cell)

Pooled from the decomposition sweep (3 reps) and the confirmation sweep (6 reps) for each arm. Re-scored on 2026-12-19 with the refactor grader from 0.5.0. The two no-plugin baselines differ by 0.03 in mean (0.931 and 0.897), about the size of the average gain here, so the per-cell table is the honest claim, not the mean.

| Cell | none | full plugin with hooks | diff |
|---|---|---|---|
| fix-py | 0.88 [0.75-1.00] | 0.99 [0.94-1.00] | +0.10 |
| fix-js | 0.82 [0.13-1.00] | 1.00 [1.00-1.00] | +0.18 |
| tests-py | 0.99 [0.94-1.00] | 0.97 [0.94-1.00] | -0.01 |
| tests-js | 0.96 [0.94-1.00] | 0.75 [0.00-1.00] | -0.21 |
| unslop-py | 0.86 [0.83-0.92] | 0.82 [0.78-0.92] | -0.04 |
| unslop-js | 0.90 [0.83-0.92] | 0.87 [0.83-0.92] | -0.02 |
| refactor-py | 0.79 [0.66-0.86] | 0.91 [0.83-1.00] | +0.13 |
| refactor-js | 0.72 [0.56-1.00] | 0.92 [0.71-1.00] | +0.20 |
| review, feature (4 cells) | 0.99 to 1.00 | 0.99 to 1.00 | 0.00 |
| mean of 12 cells | 0.908 | 0.935 | +0.027 |

Tokens per run are about +30% (118k to 155k in the confirmation sweep alone, cost $0.0074 to $0.0097). Verdict on Claude haiku: the plugin gains in the two fix cells and the two refactor cells, loses a little on unslop and loses on tests-js, and averages +0.03 (before re-scoring it averaged out even, because refactor sat at 1.00 for both), while spending about a third more tokens, much of it where there is no headroom. This does not pass the gate as a clean win on Claude, which is why the hook was briefly made opt-in. The newer core above passed the same gate and the hook is on again.

The two tests-js zeros (2 of 9 hooked runs, 0 of 9 without a plugin) were read directly. In both, the model asserted something the documentation says and the reference code does not do: a split of -5 into 2 parts "sums to the total" (documented, but the code returns parts summing to -6), and two calls on the same calendar day with a limit of 1 (documented as "per calendar day", but the code compares exact timestamps). So the core's doc-first rule collided with two places where the fixture's reference code deviates from its own comments; the no-plugin arm avoided them by not testing there. A real user would see this as the test finding a real bug, but the grader scores it zero. This is a reading of two failures, not a controlled test. The fixture is left as is so earlier results stay comparable.

The extra tokens are most likely the core's whole-file sweep, since the always-on text is the only part that changes behavior on plain tasks; this is an inference, not an isolated measurement. Earlier skills-only runs gave +19% to +21%, the decomposition gave +3% for the toolkit alone, +9% for the core skill alone and +28% with hooks: treat overhead as roughly +20% to +30% for the full plugin.

## Triggers (natural prompts that do not name the skill)

- Plain tasks (feature, rename, commit) never fired a toolkit skill on any model.
- Sonnet, after description rewrites: unslop, plan, pr, ci, conflicts, handoff, delegate, research, debug, security, orient, review, creative all 1.00; verify 0.50; guard 0.00. grill and skill are on-request only by design.
- agy, final descriptions (3 reps, 54 runs, 2026-12-19): 17 of 18 at 1.00, guard 0.67 (one miss); debug and verify, which were 0.00 and 0.33 before the rewrites, are now 1.00; the three plain-task controls never fired a skill.
- `crux-tdd` and `crux-migrate` (added last): 1.00 on Sonnet (2 reps) and agy (3 reps); the three plain-task controls stayed clean on both.
- Haiku: mean fire rate 0.56. Small models skip skills.

## Creative skill (8 reps, Claude haiku; stock = share of answers containing a cliche word)

Diversity is not quality; no judge model was used.

| Task | none stock | crux-creative skill stock | antialgorithm stock |
|---|---|---|---|
| names | 0.38 | 0.00 (skill fired) | 0.25 |
| game idea | 0.75 | 1.00 (did not fire) | 0.38 |
| poster | 0.38 | 0.50 (did not fire) | 0.00 |

Second version (random start for thin briefs, wider description; 8 more reps, haiku, skills mode): the skill loaded in 1 of 8 name runs, 0 of 8 game runs and 4 of 8 poster runs. Stock-word rate: names 0.13, game 1.00, poster 0.13 (no skill: 0.38, 0.75, 0.38). So it helps when it loads and haiku often does not load it; the game task never triggered it even with game ideas in the description.

As always-on text (145 words): stock 0.50 to 0.00 on names, 0.75 to 0.00 on posters, 1.00 to 0.88 on games; tokens within +5%. antialgorithm lowers similarity and cliches more, at +130% to +156% tokens on Claude (+29% to +41% on agy), so it is not bundled. `crux-creative` fires only when the prompt is plainly about naming. On the other two tasks it did not load. Treat it as a modest, cheap skill, not a proven one.

## Literature caveat

Claims that aligned models give less varied answers (Kirk et al.; "Artificial Hivemind", arXiv 2510.22954) and that prompting for several answers helps (Verbalized Sampling, arXiv 2510.01171) were read as abstracts only; one re-evaluation disputes the first. They motivated `crux-creative`; our own measurements are the basis for keeping it.

## Not tested

crux-design and crux-spec were each run once on haiku by slash-invoking them (the answers follow the skills' structure); no trigger or token measurement. Antigravity always-on rule in a live session; Cursor manifests; models other than haiku, Sonnet and agy's default.
