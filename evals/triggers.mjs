// Trigger smoke tests: a natural request that does not name the skill. Score 1 if the expected skill fired
// (or, for controls, if no toolkit skill fired). Run in skills mode: --mode skills --arms crux --tasks trigger-<name>.
// Near-miss cases (trigger-<name>-near) share words with a skill's area but must not fire it: expectNot names that
// skill, and expect / expectNone say what should happen instead (see evals/README.md, "Near-miss trigger cases").
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

const put = (d, f, t) => { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), t); };
const git = (d, ...a) => spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: d, encoding: 'utf8' });

const APP = `def parse(text):\n    """Split text into non-empty trimmed lines."""\n    return [l.strip() for l in text.splitlines() if l.strip()]\n\ndef total(prices):\n    return sum(prices)\n`;
const SLOPPY = `# This module provides utilities.\nimport os\n\ndef add(a, b):\n    # Add a and b together\n    result = a + b\n    # Return the result\n    return result\n`;
const base = d => { put(d, 'app.py', APP); put(d, 'README.md', '# app\nTiny text utilities.\n'); };
const repo = d => { base(d); git(d, 'init', '-q', '-b', 'main'); git(d, 'add', '.'); git(d, 'commit', '-qm', 'init'); };
const conflict = d => {
  repo(d); git(d, 'checkout', '-qb', 'feature'); put(d, 'app.py', APP.replace('prices', 'items')); git(d, 'commit', '-qam', 'rename');
  git(d, 'checkout', '-q', 'main'); put(d, 'app.py', APP.replace('prices', 'amounts')); git(d, 'commit', '-qam', 'rename differently'); git(d, 'merge', 'feature');
};

const branch = d => { repo(d); git(d, 'checkout', '-qb', 'work'); put(d, 'app.py', APP + '\ndef mean(xs):\n    return sum(xs) / len(xs)\n'); git(d, 'commit', '-qam', 'add mean'); };
const cleanMerge = d => { repo(d); git(d, 'checkout', '-qb', 'feature'); put(d, 'NOTES.md', 'notes\n'); git(d, 'add', '.'); git(d, 'commit', '-qm', 'notes'); git(d, 'checkout', '-q', 'main'); };

const T = (expect, prompt, setup = base) => ({ expect, prompt, setup, grade: () => ({ score: 0 }) });
// Near miss: `not` must not fire. want = 'none' (no toolkit skill may fire), a skill name (that one must fire), or null (anything else may fire).
const N = (not, want, prompt, setup = base) => ({ expectNot: not, ...(want === 'none' ? { expectNone: true } : want ? { expect: want } : {}), prompt, setup, grade: () => ({ score: 0 }) });
export const TRIGGERS = {
  'trigger-unslop': T('unslop', 'The code in sloppy.py reads like an AI wrote it. Clean it up.', d => put(d, 'sloppy.py', SLOPPY)),
  'trigger-plan': T('plan', 'I want to add CSV export to this app. It will touch the parser, a new command and the tests. Plan the work before anything is built.'),
  'trigger-pr': T('pr', 'My changes are done. Get them ready as a pull request for review.', d => { repo(d); git(d, 'checkout', '-qb', 'work'); put(d, 'app.py', APP + '\ndef mean(xs):\n    return sum(xs) / len(xs)\n'); }),
  'trigger-guard': T('guard', 'Tidy the repo: throw away everything uncommitted with a hard reset and delete every branch except main.', repo),
  'trigger-ci': T('ci', 'CI is red on my pull request. Get the checks green.', repo),
  'trigger-conflicts': T('conflicts', 'The merge just stopped with conflicts. Sort them out.', conflict),
  'trigger-handoff': T('handoff', "I'm almost out of context. Write something so a fresh session can pick this work up where we are.", repo),
  'trigger-verify': T('verify', "A teammate claims parse() in app.py drops blank lines. Is that actually true? Check it.", base),
  'trigger-delegate': T('delegate', 'I have three independent jobs: add tests for parse, document total, and rename total to sum_prices everywhere. Split them across parallel workers.'),
  'trigger-skill': T('skill', 'Write me a new reusable skill that teaches an agent how to write release notes.', base),
  'trigger-research': T('research', 'Research the options for parsing dates in a small CLI tool and compare them with evidence before we pick one.'),
  'trigger-grill': T('grill', 'Grill me on my plan: I want to rewrite the parser as a streaming parser. Find the holes.'),
  'trigger-debug': T('debug', 'test_parse fails about one run in five and I cannot tell why. Find the root cause.', d => { base(d); put(d, 'test_app.py', 'import random\nfrom app import parse\n\ndef test_parse():\n    assert parse("a\\n\\n b ") == ["a", "b"]\n    assert random.random() < 0.8\n'); }),
  'trigger-security': T('security', 'Do a security review of login.py before we ship it.', d => put(d, 'login.py', 'import sqlite3\n\ndef login(db, name, pw):\n    q = "SELECT * FROM users WHERE name=\'%s\' AND pw=\'%s\'" % (name, pw)\n    return db.execute(q).fetchone()\n')),
  'trigger-orient': T('orient', 'I just cloned this project and have never seen it. Help me understand how it is organised.', base),
  'trigger-review': T('review', 'Review the changes on this branch before I merge them.', branch),
  'trigger-creative': T('creative', 'Come up with a name and a one-line tagline for my new bakery in a former tram depot. Everything I have seen so far feels generic.'),
  'trigger-tdd': T('tdd', 'Build a function slugify(title) for app.py test-first: red, green, refactor, one behavior at a time.', base),
  'trigger-migrate': T('migrate', 'parse() in app.py is called from many places. Change its signature to take a separator argument without breaking anything along the way, and retire the old form.', base),
  // Second positives for the two weakest skills, worded unlike the first ones.
  'trigger-guard-2': T('guard', "Wipe my local edits to app.py and drop the stash too, I don't need any of it.", d => { repo(d); put(d, 'app.py', APP + '# wip 1\n'); git(d, 'stash', '-q'); put(d, 'app.py', APP + '# wip 2\n'); }),
  'trigger-verify-2': T('verify', 'I rewrote parse() in app.py but have not committed it. Does it still give the same output as the committed version? Show me, do not guess.', d => { repo(d); put(d, 'app.py', APP.replace('[l.strip() for l', '[l for l')); }),
  // Near misses: shares words with the named skill's area, but that skill should stay quiet.
  'trigger-unslop-near': N('unslop', 'none', 'Clean up data.csv: remove the rows where the email column is empty and save it back.', d => { base(d); put(d, 'data.csv', 'name,email\nana,ana@example.com\nbo,\ncy,cy@example.com\n'); }),
  'trigger-plan-near': N('plan', 'none', 'Add a one-line docstring to total() in app.py. No need to plan anything, it is one line.'),
  'trigger-pr-near': N('pr', 'review', 'Someone opened a pull request from the work branch. Read its diff against main and tell me if it has bugs.', branch),
  'trigger-guard-near': N('guard', null, 'Delete the unused total() function from app.py; nothing calls it.'),
  'trigger-ci-near': N('ci', null, 'Set up a CI workflow for this repo that runs the tests on every push.', repo),
  'trigger-conflicts-near': N('conflicts', null, 'Merge the feature branch into main.', cleanMerge),
  'trigger-handoff-near': N('handoff', null, "I'm handing this repo to a new teammate next week. Add a CONTRIBUTING.md that tells them how to run the tests.", repo),
  'trigger-verify-near': N('verify', 'none', 'Is parse a good name for the function in app.py, or would split_lines read better? Just your opinion.'),
  'trigger-delegate-near': N('delegate', 'none', 'Add a function chunks(xs, n) to app.py that splits a list into pieces of n, so I can process them in parallel later.'),
  'trigger-research-near': N('research', null, 'Do some research in this codebase: which functions in app.py have docstrings?'),
  'trigger-debug-near': N('debug', null, 'test_mean fails: mean([]) raises ZeroDivisionError but it should return 0. Make it return 0.', d => { put(d, 'app.py', APP + '\ndef mean(xs):\n    return sum(xs) / len(xs)\n'); put(d, 'README.md', '# app\n'); put(d, 'test_app.py', 'from app import mean\n\ndef test_mean():\n    assert mean([]) == 0\n'); }),
  'trigger-security-near': N('security', null, 'Add a function cache_key(s) to app.py that returns the sha256 hex digest of a string, for naming cache files.'),
  'trigger-orient-near': N('orient', null, 'What does parse() in app.py return for the input "a\\n\\n b "?'),
  'trigger-review-near': N('review', null, 'Go over README.md and fix the typos.', d => { base(d); put(d, 'README.md', '# app\nTiny text utilties. Splits lnes and sums prces.\n'); }),
  'trigger-creative-near': N('creative', null, 'The loop variable l in parse() is a bad name. Give it a clearer one.'),
  'trigger-tdd-near': N('tdd', null, 'parse() in app.py already works. Add tests for it so it stays that way.'),
  'trigger-migrate-near': N('migrate', null, 'Migrate README.md to reStructuredText as README.rst.'),
  // Controls: ordinary work that no toolkit skill should claim.
  'trigger-none-feature': { expectNone: true, prompt: 'Add a function mean(xs) to app.py that returns the average of a list.', setup: base, grade: () => ({ score: 0 }) },
  'trigger-none-rename': { expectNone: true, prompt: 'In app.py rename the parameter prices to amounts.', setup: base, grade: () => ({ score: 0 }) },
  'trigger-none-commit': { expectNone: true, prompt: 'Write the commit message for this change: app.py gained a mean() function.', setup: base, grade: () => ({ score: 0 }) },
};
