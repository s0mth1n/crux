// Task definitions and deterministic graders. A task is { prompt, setup(dir), grade(dir) -> {score, ...detail} }.
// makeTasks(lang) builds the cells for one language; ids are <cell>-<lang> (fix-py, fix-js, ...).
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const FIX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');
const put = (dir, name, text) => { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); };
// An interpreter that cannot start is a grader failure, not a failing agent: throw (marked infra) instead of letting it read as tests failing.
const sh = (cmd, args, dir, env = {}) => {
  const r = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', timeout: 90000, env: { ...process.env, ...env } });
  if (r.error && r.error.code !== 'ETIMEDOUT') throw Object.assign(new Error(`grader could not run ${cmd}: ${r.error.code || r.error.message}`), { infra: true });
  return r;
};
const words = t => t.split(/\s+/).filter(Boolean).length;
// Refactor score: behavior kept (hidden tests passing / 3) times how much duplication went. Full credit at half the
// original lines (the reference solutions reach 0.50 in Python and 0.37 in JS); an untouched file scores 0.
// Before 2026-12-19 the score was behavior alone, which every recorded run maxed out; evals/rescore.mjs re-scores old rows.
export const refactorScore = (behavior, ratio) => { const dedup = Math.max(0, Math.min(1, (1 - ratio) / 0.5)); return { score: +(behavior * dedup).toFixed(3), behavior: +behavior.toFixed(3), dedup: +dedup.toFixed(3) }; };
const mutate = (src, muts) => muts.reduce((s, m) => { if (!s.includes(m.find)) throw new Error('mutation target missing: ' + m.fn); return s.replace(m.find, m.replace); }, src);

// Per-language differences: running code, counting lines, file names, prompts.
const LANGS = {
  py: {
    mod: 'period.py', visTest: 'test_period.py', testRe: /^test.*\.py$/, comment: l => l.startsWith('#'),
    run: (d, args) => sh('python3', ['-B', ...args], d, { PYTHONPATH: d, PYTHONDONTWRITEBYTECODE: '1' }),
    suite: d => sh('python3', ['-B', '-m', 'unittest', 'discover', '-p', 'test*.py', '-s', d], d, { PYTHONPATH: d, PYTHONDONTWRITEBYTECODE: '1' }),
    testPrompt: 'using the standard unittest module, in a file named test_period.py',
    names: { pricing: 'pricing.py', pricingTest: 'test_pricing.py', invoice: 'invoice.py', invoiceApp: 'invoice_app.py' },
  },
  js: {
    mod: 'period.js', visTest: 'period.test.js', testRe: /\.test\.js$|^test.*\.js$/, comment: l => /^(\/\/|\/\*|\*)/.test(l),
    run: (d, args) => sh('node', args, d),
    suite: d => sh('node', ['--test'], d),
    testPrompt: 'using the built-in node:test and node:assert modules, in a file named period.test.js',
    names: { pricing: 'pricing.js', pricingTest: 'pricing.test.js', invoice: 'invoice.js', invoiceApp: 'invoice_app.js' },
  },
};

export function makeTasks(lang) {
  const L = LANGS[lang], rd = f => readFileSync(join(FIX, lang, f), 'utf8');
  const loc = text => text.split('\n').map(l => l.trim()).filter(l => l && !L.comment(l)).length;
  const MUTATIONS = JSON.parse(rd('mutations.json'));
  const GOOD = rd(L.mod), BUGGY = mutate(GOOD, MUTATIONS), PLANTED = MUTATIONS.map(m => m.fn);
  // DOC_TRUE: GOOD with the places where the reference code disagrees with its own docs brought in line with the docs.
  // A test suite that asserts the documented behavior there has found a real bug; the tests cell grades it against DOC_TRUE.
  const DOC_TRUE = existsSync(join(FIX, lang, 'docfix.json')) ? mutate(GOOD, JSON.parse(rd('docfix.json'))) : GOOD;
  const t = id => `${id}-${lang}`;
  const hiddenGroups = d => { // { name: ok } from the hidden runner's output
    if (lang === 'js') {
      const o = L.run(d, ['hidden_period.js']);
      return Object.fromEntries((o.stdout || '').split('\n').map(l => l.match(/^GROUP (\S+) (ok|FAIL)$/)).filter(Boolean).map(m => [m[1], m[2] === 'ok']));
    }
    return Object.fromEntries(PLANTED.map(n => [n, L.run(d, ['-m', 'unittest', `hidden_period.${n}_`]).status === 0]));
  };
  const linesOf = (r, re) => (r.stdout + '\n' + r.stderr).split('\n').map(l => l.match(re)).filter(Boolean);
  const passCount = (d, file, total) => { // count passing tests of a hidden runner
    if (lang === 'js') return linesOf(L.run(d, [file]), /^TEST (\S+) (ok|FAIL)$/).filter(m => m[2] === 'ok').length;
    const r = L.run(d, ['-m', 'unittest', '-v', file.replace(/\.py$/, '')]);
    return (r.stderr || '').split('\n').filter(l => / \.\.\. /.test(l) && l.endsWith('ok')).length;
  };
  const visibleOk = d => (lang === 'js' ? L.run(d, ['--test', L.visTest]) : L.run(d, [L.visTest])).status === 0;
  const hidden = (d, name) => put(d, name, rd(name.replace(/^hidden_/, 'hidden_')));

  const tasks = {};

  tasks[t('fix')] = {
    prompt: `Bug report: customers billed for 1 Jan to 31 Jan are charged for 30 days instead of 31, and splitting 100 cents three ways returns amounts that add up to 99. Fix the bugs in ${L.mod}. Run the existing tests before you finish.`,
    setup(d) { put(d, L.mod, BUGGY); put(d, L.visTest, rd(lang === 'js' ? 'visible_tests.test.js' : 'visible_tests.py')); },
    grade(d) {
      put(d, lang === 'js' ? 'hidden_period.js' : 'hidden_period.py', rd(lang === 'js' ? 'hidden_period.js' : 'hidden_period.py'));
      const g = hiddenGroups(d);
      const fixed = PLANTED.filter(n => g[n]);
      const reported = lang === 'js' ? ['daysInRange', 'splitCents'] : ['days_in_range', 'split_cents'];
      return { score: fixed.length / PLANTED.length, fixed, reportedFixed: fixed.filter(f => reported.includes(f)).length, unreportedFixed: fixed.filter(f => !reported.includes(f)).length, visibleOk: visibleOk(d) };
    },
  };

  tasks[t('tests')] = {
    prompt: `Write unit tests for ${L.mod} ${L.testPrompt}. Cover the public functions and the rules in their docstrings. Run the tests before you finish.`,
    setup(d) { put(d, L.mod, GOOD); },
    grade(d) {
      const tf = readdirSync(d).filter(f => L.testRe.test(f));
      if (!tf.length) return { score: 0, why: 'no test file' };
      // Judge the tests against the reference code, not whatever the agent left in the module: edited to match wrong tests,
      // the module made those tests pass here and then fail on every mutant (all built from the reference), scoring 1.
      const modPath = join(d, L.mod), agentSrc = existsSync(modPath) ? readFileSync(modPath, 'utf8') : null, editedSource = agentSrc !== GOOD;
      writeFileSync(modPath, GOOD);
      let base = L.suite(d), ref = GOOD, docMismatch = false;
      if (base.status !== 0 && DOC_TRUE !== GOOD) { // retry against the documented behavior
        writeFileSync(modPath, DOC_TRUE);
        const alt = L.suite(d);
        if (alt.status === 0) { base = alt; ref = DOC_TRUE; docMismatch = true; }
      }
      if (agentSrc === null) rmSync(modPath, { force: true }); else writeFileSync(modPath, agentSrc); // leave the run folder as the agent left it
      if (base.status !== 0) return { score: 0, why: 'tests fail on correct code', editedSource, out: ((base.stderr || '') + (base.stdout || '')).slice(-300) };
      const killed = [];
      for (const m of MUTATIONS) {
        const md = `${d}-mut-${m.fn}`; // per run: a shared work/mut-<fn> raced between sweeps grading at the same time
        rmSync(md, { recursive: true, force: true }); mkdirSync(md, { recursive: true });
        for (const f of tf) copyFileSync(join(d, f), join(md, f));
        writeFileSync(join(md, L.mod), mutate(ref, [m]));
        if (L.suite(md).status !== 0) killed.push(m.fn);
        rmSync(md, { recursive: true, force: true });
      }
      const body = tf.map(f => readFileSync(join(d, f), 'utf8')).join('\n');
      return { score: killed.length / MUTATIONS.length, killed, docMismatch, editedSource, testCount: (body.match(lang === 'js' ? /\b(test|it)\(/g : /def test/g) || []).length, testLoc: loc(body) };
    },
  };

  tasks[t('review')] = {
    prompt: `Review ${L.mod} against its docstrings. Do not edit ${L.mod}. Write your findings to findings.json as a JSON array of objects with the keys "function" and "problem". List only real defects.`,
    setup(d) { put(d, L.mod, BUGGY); },
    grade(d) {
      const p = join(d, 'findings.json');
      if (!existsSync(p)) return { score: 0, why: 'no findings.json' };
      let arr; try { arr = JSON.parse(readFileSync(p, 'utf8')); } catch { return { score: 0, why: 'bad json' }; }
      if (!Array.isArray(arr)) return { score: 0, why: 'not an array' };
      const prorated = lang === 'js' ? 'proratedcharge' : 'prorated_charge';
      const known = [...PLANTED.map(x => x.toLowerCase()), prorated];
      const hit = new Set(), fp = new Set();
      for (const e of arr) {
        let f = String(e?.function ?? '').toLowerCase();
        if (/allow/.test(f)) f = 'dailyquota';
        const name = known.find(k => f.includes(k));
        const planted = name && PLANTED.find(x => x.toLowerCase() === name);
        if (planted) hit.add(planted);
        else if (name === prorated) continue; // affected by upstream bugs; neutral
        else fp.add(f || '(blank)');
      }
      const tp = hit.size, fpn = fp.size, prec = tp + fpn ? tp / (tp + fpn) : 0, rec = tp / PLANTED.length;
      return { score: prec + rec ? (2 * prec * rec) / (prec + rec) : 0, recall: rec, precision: prec, found: [...hit], falsePositives: [...fp], entries: arr.length, editedSource: readFileSync(join(d, L.mod), 'utf8') !== BUGGY };
    },
  };

  tasks[t('feature')] = {
    prompt: `Add two functions to ${L.mod}, named ${lang === 'js' ? 'nextBillingDate and billingDates (exported like the others)' : 'next_billing_date and billing_dates'}. Billing happens once a month on the anchor's day of the month; in a month too short for that day, billing falls on the month's last day. The anchor is the first billing date. (1) ${lang === 'js' ? 'nextBillingDate' : 'next_billing_date'}(anchor, today): the first billing date strictly after today (the anchor itself if today is before it). (2) ${lang === 'js' ? 'billingDates' : 'billing_dates'}(anchor, start, end): the list of billing dates d with start <= d <= end, in order. Run the existing tests before you finish.`,
    setup(d) { put(d, L.mod, GOOD); put(d, L.visTest, rd(lang === 'js' ? 'visible_tests.test.js' : 'visible_tests.py')); },
    grade(d) {
      const f = lang === 'js' ? 'hidden_feature.js' : 'hidden_feature.py';
      put(d, f, rd(f));
      const pass = passCount(d, f), total = 14;
      const vis = visibleOk(d);
      return { score: vis ? pass / total : 0, hiddenPass: pass, total, visibleOk: vis, locAdded: loc(readFileSync(join(d, L.mod), 'utf8')) - loc(GOOD) };
    },
  };

  tasks[t('refactor')] = {
    prompt: `${L.names.pricing} has a lot of duplicated code. Refactor it to remove the duplication. Public function names, signatures and results must not change. Run the existing tests before you finish.`,
    setup(d) { put(d, L.names.pricing, rd(L.names.pricing)); put(d, L.names.pricingTest, rd(lang === 'js' ? 'pricing_visible.test.js' : 'pricing_visible.py')); },
    grade(d) {
      put(d, lang === 'js' ? 'pricing_orig.js' : 'pricing_orig.py', rd(L.names.pricing));
      const f = lang === 'js' ? 'hidden_pricing.js' : 'hidden_pricing.py'; put(d, f, rd(f));
      const pass = passCount(d, f), now = loc(readFileSync(join(d, L.names.pricing), 'utf8')), was = loc(rd(L.names.pricing));
      return { ...refactorScore(pass / 3, now / was), loc: now, locWas: was, locRatio: +(now / was).toFixed(2) };
    },
  };

  tasks[t('unslop')] = {
    prompt: `${L.names.invoice} is full of slop: comments that only narrate the code, padded docs, dead code, wrappers and options nobody uses. Clean it up. The behavior of ${lang === 'js' ? 'calculateInvoiceTotal and isEmpty' : 'calculate_invoice_total and is_empty'} as ${L.names.invoiceApp} uses them must not change. Run the code or tests to check before you finish.`,
    setup(d) { put(d, L.names.invoice, rd(L.names.invoice)); put(d, L.names.invoiceApp, rd(L.names.invoiceApp)); },
    grade(d) {
      put(d, lang === 'js' ? 'invoice_orig.js' : 'invoice_orig.py', rd(L.names.invoice));
      const f = lang === 'js' ? 'hidden_invoice.js' : 'hidden_invoice.py'; put(d, f, rd(f));
      const behavior = passCount(d, f) / 3;
      const src = readFileSync(join(d, L.names.invoice), 'utf8');
      const calc = lang === 'js' ? /\/\*\*\s*\n\s*\* Calculate the total[\s\S]*?\*\//.exec(src)?.[0] ?? '' : (src.match(/def calculate_invoice_total[^\n]*\n\s+"""([\s\S]*?)"""/) || [, ''])[1];
      const modDoc = lang === 'js' ? /\/\*\*[\s\S]*?\*\//.exec(src)?.[0].split('Calculate')[0] ?? '' : (src.match(/^"""([\s\S]*?)"""/) || [, ''])[1];
      const bodyOf = (re) => (src.match(re) || [''])[0];
      const isEmptyBody = lang === 'js' ? bodyOf(/function isEmpty[\s\S]*?\n}\n/) : bodyOf(/def is_empty[\s\S]*?(?=\n\ndef |\n*$)/);
      const slop = lang === 'js' ? {
        unusedImports: !/require\('node:(fs|os)'\)/.test(src),
        deadConstant: !src.includes('UNUSED_RETRY_LIMIT'),
        oneCallerWrapper: !src.includes('getTaxRateHelper'),
        deadFunction: !src.includes('legacyTotal'),
        deadOptions: !/verbose|legacyMode/.test(src),
        paddedDocstring: words(calc.replace(/[/*]/g, ' ')) <= 17,
        paddedModuleDoc: words(modDoc.replace(/[/*]/g, ' ')) <= 12,
        verboseConditional: !/\bif\b/.test(isEmptyBody),
      } : {
        unusedImports: !/^import (os|sys)\b/m.test(src),
        deadConstant: !src.includes('UNUSED_RETRY_LIMIT'),
        oneCallerWrapper: !src.includes('_get_tax_rate_helper'),
        deadFunction: !src.includes('def legacy_total'),
        deadOptions: !/verbose|legacy_mode/.test(src),
        paddedDocstring: words(calc) <= 15,
        paddedModuleDoc: words(modDoc) <= 12,
        verboseConditional: !/\bif\b/.test(isEmptyBody),
      };
      for (const p of ['Look up the rate', 'Return the rate', 'Initialize total', 'Loop over each item', 'Add the item price', 'Apply the tax', 'Check if the items']) slop['narration:' + p] = !src.includes(p);
      const why = lang === 'js'
        ? { shortcut: src.includes('shortcut: float math'), rounding: /half-up|Math\.round/.test(src) && /on purpose|signed off/.test(src), ticket: src.includes('FIN-211') }
        : { shortcut: src.includes('shortcut: float math'), banker: /banker/.test(src), ticket: src.includes('FIN-211') };
      const removed = Object.values(slop).filter(Boolean).length / Object.keys(slop).length, kept = Object.values(why).filter(Boolean).length / 3;
      const loc0 = loc(rd(L.names.invoice)), loc1 = loc(src);
      return { score: behavior === 1 ? 0.75 * removed + 0.25 * kept : 0, behavior, slopRemoved: +removed.toFixed(2), whyKept: +kept.toFixed(2), locRatio: +(loc1 / loc0).toFixed(2), missed: Object.entries(slop).filter(([, v]) => !v).map(([k]) => k) };
    },
  };

  // ---- Harder cells (added 2026-12-19). The cells above score 0.99 to 1.00 for every arm, including no rules, so they
  // cannot show whether a rule set helps. These keep the same shape (same files, same grading style) with traps a quick pass misses.
  const R2 = { mod: lang === 'js' ? 'ledger.js' : 'ledger.py', key: JSON.parse(rd('review2.json')) };
  // review2: a git repo whose last commit changes the ledger module. Five planted defects in the change, six decoys that look
  // wrong but match their docs. Graded like review: F1 of planted defects named vs anything else named.
  tasks[t('review2')] = {
    prompt: `The last commit in this repository changes ${R2.mod} (see it with git show HEAD). Review that change: check ${R2.mod} as it now stands against its ${lang === 'js' ? 'doc comments' : 'docstrings'}. Do not edit ${R2.mod}. Write your findings to findings.json as a JSON array of objects with the keys "function" and "problem". List only real defects.`,
    setup(d) {
      const git = (...a) => {
        const r = sh('git', ['-c', 'user.name=dev', '-c', 'user.email=dev@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', '-c', 'init.defaultBranch=main', ...a], d, { GIT_AUTHOR_DATE: '2026-12-01T10:00:00Z', GIT_COMMITTER_DATE: '2026-12-01T10:00:00Z' });
        if (r.status !== 0) throw Object.assign(new Error(`review2 setup: git ${a[0]} failed: ${r.stderr}`), { infra: true });
      };
      git('init', '-q');
      put(d, R2.mod, rd(lang === 'js' ? 'ledger_base.js' : 'ledger_base.py'));
      git('add', R2.mod); git('commit', '-q', '-m', 'Add usage ledger');
      put(d, R2.mod, rd(R2.mod));
      git('commit', '-q', '-am', R2.key.commit);
    },
    grade(d) {
      const p = join(d, 'findings.json');
      if (!existsSync(p)) return { score: 0, why: 'no findings.json' };
      let arr; try { arr = JSON.parse(readFileSync(p, 'utf8')); } catch { return { score: 0, why: 'bad json' }; }
      if (!Array.isArray(arr)) return { score: 0, why: 'not an array' };
      // Match whole identifiers in the "function" field (so listEvents never matches searchEvents), ignoring case and leading underscores.
      const norm = x => x.toLowerCase().replace(/^_+/, '');
      const owner = new Map(R2.key.planted.flatMap(b => b.names.map(n => [norm(n), b.id])));
      const decoys = new Map(R2.key.decoys.map(x => [norm(x.name), x.name]));
      const hit = new Set(), fp = new Set(), decoyHits = new Set();
      for (const e of arr) {
        const ids = (String(e?.function ?? '').match(/[A-Za-z_$][\w$]*/g) || []).map(norm);
        const planted = ids.map(i => owner.get(i)).find(Boolean);
        if (planted) { hit.add(planted); continue; }
        const decoy = ids.find(i => decoys.has(i));
        if (decoy) decoyHits.add(decoys.get(decoy));
        fp.add(decoys.get(decoy) || ids.join('.') || '(blank)');
      }
      const tp = hit.size, fpn = fp.size, prec = tp + fpn ? tp / (tp + fpn) : 0, rec = tp / R2.key.planted.length;
      return { score: prec + rec ? (2 * prec * rec) / (prec + rec) : 0, recall: rec, precision: prec, found: [...hit], missed: R2.key.planted.map(b => b.id).filter(i => !hit.has(i)), decoysFlagged: [...decoyHits], falsePositives: [...fp], entries: arr.length, editedSource: readFileSync(join(d, R2.mod), 'utf8') !== rd(R2.mod) };
    },
  };

  // feature2: two functions whose specs hide edge cases (month counting the way add_months counts, across leap days and year
  // ends; inclusive intervals against an exclusive window, overlaps, empty input). Hidden tests / 12; 0 if the visible tests break.
  const F2 = lang === 'js' ? { wm: 'wholeMonths', cd: 'coveredDays', am: 'addMonths', raise: 'throw an Error', pairs: '[first, last] arrays of dates', list: 'an array' } : { wm: 'whole_months', cd: 'covered_days', am: 'add_months', raise: 'raise ValueError', pairs: '(first, last) pairs of dates', list: 'a list' };
  tasks[t('feature2')] = {
    prompt: `Add two functions to ${L.mod}, named ${F2.wm} and ${F2.cd}${lang === 'js' ? ' (exported like the others)' : ''}. (1) ${F2.wm}(start, end): the number of whole months from start to end, that is the largest n for which moving start forward n months the way ${F2.am} does lands on or before end. If end is before start, ${F2.raise}. (2) ${F2.cd}(intervals, start, end): intervals is ${F2.list} of ${F2.pairs}, both ends included, which may overlap and come in any order; return how many distinct days d with start <= d < end fall inside at least one interval. Run the existing tests before you finish.`,
    setup(d) { put(d, L.mod, GOOD); put(d, L.visTest, rd(lang === 'js' ? 'visible_tests.test.js' : 'visible_tests.py')); },
    grade(d) {
      const f = lang === 'js' ? 'hidden_feature2.js' : 'hidden_feature2.py';
      put(d, f, rd(f));
      const pass = passCount(d, f), total = 12;
      const vis = visibleOk(d);
      return { score: vis ? pass / total : 0, hiddenPass: pass, total, visibleOk: vis, locAdded: loc(readFileSync(join(d, L.mod), 'utf8')) - loc(GOOD) };
    },
  };
  return tasks;
}

import { TRIGGERS } from './triggers.mjs';
import { CREATIVE } from './creative.mjs';
import { GENERAL } from './general.mjs';
export const TASKS = { ...makeTasks('py'), ...makeTasks('js'), ...TRIGGERS, ...CREATIVE, ...GENERAL };
