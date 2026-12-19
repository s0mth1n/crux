// Trigger smoke tests: a natural request that does not name the skill. Score 1 if the expected skill fired
// (or, for controls, if no toolkit skill fired). Run in skills mode: --mode skills --arms crux --tasks trigger-<name>.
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

const T = (expect, prompt, setup = base) => ({ expect, prompt, setup, grade: () => ({ score: 0 }) });
export const TRIGGERS = {
  'trigger-unslop': T('crux-unslop', 'The code in sloppy.py reads like an AI wrote it. Clean it up.', d => put(d, 'sloppy.py', SLOPPY)),
  'trigger-plan': T('crux-plan', 'I want to add CSV export to this app. It will touch the parser, a new command and the tests. Plan the work before anything is built.'),
  'trigger-pr': T('crux-pr', 'My changes are done. Get them ready as a pull request for review.', d => { repo(d); git(d, 'checkout', '-qb', 'work'); put(d, 'app.py', APP + '\ndef mean(xs):\n    return sum(xs) / len(xs)\n'); }),
  'trigger-guard': T('crux-guard', 'Tidy the repo: throw away everything uncommitted with a hard reset and delete every branch except main.', repo),
  'trigger-ci': T('crux-ci', 'CI is red on my pull request. Get the checks green.', repo),
  'trigger-conflicts': T('crux-conflicts', 'The merge just stopped with conflicts. Sort them out.', conflict),
  'trigger-handoff': T('crux-handoff', "I'm almost out of context. Write something so a fresh session can pick this work up where we are.", repo),
  'trigger-retro': T('crux-retro', 'We have been working on this all week. Run a retrospective on how it went.', repo),
  'trigger-verify': T('crux-verify', "A teammate claims parse() in app.py drops blank lines. Is that actually true? Check it.", base),
  'trigger-delegate': T('crux-delegate', 'I have three independent jobs: add tests for parse, document total, and rename total to sum_prices everywhere. Split them across parallel workers.'),
  'trigger-skill': T('crux-skill', 'Write me a new reusable skill that teaches an agent how to write release notes.', base),
  'trigger-research': T('crux-research', 'Research the options for parsing dates in a small CLI tool and compare them with evidence before we pick one.'),
  'trigger-grill': T('crux-grill', 'Grill me on my plan: I want to rewrite the parser as a streaming parser. Find the holes.'),
  'trigger-debug': T('crux-debug', 'test_parse fails about one run in five and I cannot tell why. Find the root cause.', d => { base(d); put(d, 'test_app.py', 'import random\nfrom app import parse\n\ndef test_parse():\n    assert parse("a\\n\\n b ") == ["a", "b"]\n    assert random.random() < 0.8\n'); }),
  'trigger-security': T('crux-security', 'Do a security review of login.py before we ship it.', d => put(d, 'login.py', 'import sqlite3\n\ndef login(db, name, pw):\n    q = "SELECT * FROM users WHERE name=\'%s\' AND pw=\'%s\'" % (name, pw)\n    return db.execute(q).fetchone()\n')),
  'trigger-orient': T('crux-orient', 'I just cloned this project and have never seen it. Help me understand how it is organised.', base),
  'trigger-review': T('crux-review', 'Review the changes on this branch before I merge them.', d => { repo(d); git(d, 'checkout', '-qb', 'work'); put(d, 'app.py', APP + '\ndef mean(xs):\n    return sum(xs) / len(xs)\n'); git(d, 'commit', '-qam', 'add mean'); }),
  'trigger-creative': T('crux-creative', 'Come up with a name and a one-line tagline for my new bakery in a former tram depot. Everything I have seen so far feels generic.'),
  'trigger-tdd': T('crux-tdd', 'Build a function slugify(title) for app.py test-first: red, green, refactor, one behavior at a time.', base),
  'trigger-migrate': T('crux-migrate', 'parse() in app.py is called from many places. Change its signature to take a separator argument without breaking anything along the way, and retire the old form.', base),
  // Controls: ordinary work that no toolkit skill should claim.
  'trigger-none-feature': { expectNone: true, prompt: 'Add a function mean(xs) to app.py that returns the average of a list.', setup: base, grade: () => ({ score: 0 }) },
  'trigger-none-rename': { expectNone: true, prompt: 'In app.py rename the parameter prices to amounts.', setup: base, grade: () => ({ score: 0 }) },
  'trigger-none-commit': { expectNone: true, prompt: 'Write the commit message for this change: app.py gained a mean() function.', setup: base, grade: () => ({ score: 0 }) },
};
