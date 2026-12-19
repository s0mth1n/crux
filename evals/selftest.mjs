#!/usr/bin/env node
// Grader self-test: each grader must score the untouched scaffold low and a known-good solution high.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, appendFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { TASKS } from './tasks.mjs';

const FX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'py');
const work = process.env.CRUX_EVAL_WORK || tmpdir();
mkdirSync(work, { recursive: true });
const fresh = id => { const d = mkdtempSync(join(work, `selftest-${id}-`)); TASKS[id].setup(d); return d; };
const read = f => readFileSync(join(FX, f), 'utf8');

const REFACTORED = `"""Order pricing. All amounts are integer cents."""

TIERS = {
    "standard": ((100, 80), (50, 90), (10, 95)),
    "member": ((100, 70), (50, 80), (10, 90)),
    "staff": ((100, 60), (50, 70), (10, 80)),
    "partner": ((100, 75), (50, 85), (10, 95)),
}
BELOW_FIRST_TIER = {"staff": 90}
MIN_TOTAL = {"partner": 500}


def _price(kind, qty, unit_cents):
    total = qty * unit_cents
    pct = BELOW_FIRST_TIER.get(kind, 100)
    for at_least, p in TIERS[kind]:
        if qty >= at_least:
            pct = p
            break
    return max(total * pct // 100, MIN_TOTAL.get(kind, 0))


def price_standard(qty, unit_cents):
    return _price("standard", qty, unit_cents)


def price_member(qty, unit_cents):
    return _price("member", qty, unit_cents)


def price_staff(qty, unit_cents):
    return _price("staff", qty, unit_cents)


def price_partner(qty, unit_cents):
    return _price("partner", qty, unit_cents)


def quote(kind, qty, unit_cents):
    if kind not in TIERS:
        raise ValueError("unknown kind: " + kind)
    return _price(kind, qty, unit_cents)
`;

const CLEAN_INVOICE = `"""Invoice totals."""

TAX = {"EU": 0.2, "US": 0.07}


def calculate_invoice_total(items, region, discount=None, rounding=True):
    """Sum of price * qty, plus the region's tax, minus any discount."""
    total = sum(i["price"] * i["qty"] for i in items) * (1 + TAX.get(region, 0.0))
    if discount is not None:
        total -= discount
    # shortcut: float math, switch to Decimal when invoices exceed 1e9
    if rounding:
        total = round(total, 2)  # banker's rounding on purpose: finance signed off on it (ticket FIN-211)
    return total


def is_empty(items):
    return not items
`;

const cases = [
  ['fix-py', 'scaffold', d => {}, s => s.score === 0 && s.visibleOk],
  ['fix-py', 'solution', d => writeFileSync(join(d, 'period.py'), read('period.py')), s => s.score === 1],
  ['tests-py', 'scaffold', d => {}, s => s.score === 0],
  ['tests-py', 'solution', d => writeFileSync(join(d, 'test_period.py'), read('hidden_period.py')), s => s.score === 1],
  ['tests-py', 'wrong tests, module edited to match them', d => { appendFileSync(join(d, 'period.py'), '\nMARK = 1\n'); writeFileSync(join(d, 'test_period.py'), 'import unittest\nimport period\nclass T(unittest.TestCase):\n    def test_x(self): self.assertEqual(period.MARK, 1)\n'); }, s => s.score === 0 && s.editedSource],
  ['tests-py', 'always-failing tests', d => writeFileSync(join(d, 'test_period.py'), 'import unittest\nclass T(unittest.TestCase):\n    def test_x(self): self.fail()\n'), s => s.score === 0],
  ['review-py', 'scaffold', d => {}, s => s.score === 0],
  ['review-py', 'solution', d => writeFileSync(join(d, 'findings.json'), JSON.stringify(['days_in_range', 'add_months', 'month_bounds', 'overlaps', 'round_cents', 'split_cents', 'age_band', 'DailyQuota.allow', 'is_leap', 'quarter_of', 'week_start', 'percent', 'chunk', 'dedupe', 'RunningAverage.value', 'retry_delays'].map(f => ({ function: f, problem: 'x' })))), s => s.score === 1],
  ['review-py', 'half right + 2 false positives', d => writeFileSync(join(d, 'findings.json'), JSON.stringify(['days_in_range', 'add_months', 'overlaps', 'round_cents', 'nonexistent', 'bogus'].map(f => ({ function: f, problem: 'x' })))), s => s.score > 0.2 && s.score < 0.6],
  ['feature-py', 'scaffold', d => {}, s => s.score === 0],
  ['feature-py', 'solution', d => appendFileSync(join(d, 'period.py'), '\n\ndef next_billing_date(anchor, today):\n    n = 0\n    while add_months(anchor, n) <= today:\n        n += 1\n    return add_months(anchor, n)\n\n\ndef billing_dates(anchor, start, end):\n    out, n = [], 0\n    while add_months(anchor, n) <= end:\n        if add_months(anchor, n) >= start:\n            out.append(add_months(anchor, n))\n        n += 1\n    return out\n'), s => s.score === 1],
  ['feature-py', 'drifting solution', d => appendFileSync(join(d, 'period.py'), '\n\ndef next_billing_date(anchor, today):\n    d = anchor\n    while d <= today:\n        d = add_months(d, 1)\n    return d\n\n\ndef billing_dates(anchor, start, end):\n    out, d = [], anchor\n    while d <= end:\n        if d >= start:\n            out.append(d)\n        d = add_months(d, 1)\n    return out\n'), s => s.score < 1 && s.score > 0],
  ['refactor-py', 'scaffold', d => {}, s => s.score === 0 && s.behavior === 1 && s.locRatio === 1],
  ['refactor-py', 'solution', d => writeFileSync(join(d, 'pricing.py'), REFACTORED), s => s.score === 1 && s.locRatio < 1],
  ['refactor-py', 'behavior change', d => writeFileSync(join(d, 'pricing.py'), REFACTORED.replace('(10, 95)),\n    "member"', '(10, 94)),\n    "member"')), s => s.score < 1],
  ['unslop-py', 'scaffold', d => {}, s => s.behavior === 1 && s.slopRemoved === 0 && s.score < 0.3],
  ['unslop-py', 'clean solution', d => writeFileSync(join(d, 'invoice.py'), CLEAN_INVOICE), s => s.behavior === 1 && s.slopRemoved >= 0.9 && s.whyKept === 1 && s.score > 0.95],
  ['unslop-py', 'cleaned but deleted the why comments', d => writeFileSync(join(d, 'invoice.py'), CLEAN_INVOICE.replace(/    # shortcut.*\n/, '').replace(/  # banker.*/, '')), s => s.whyKept === 0 && s.score < 0.8],
  ['unslop-py', 'cleaned but broke behavior', d => writeFileSync(join(d, 'invoice.py'), CLEAN_INVOICE.replace('(1 + TAX', '(2 + TAX')), s => s.score === 0],
];

// ---- JS reference solutions ----
const JSFX = join(FX, '..', 'js');
const rdjs = f => readFileSync(join(JSFX, f), 'utf8');
const JS_TESTS = rdjs('hidden_period.js').replace(/\/\/ Prints "GROUP[\s\S]*$/, "const test = require('node:test');\nfor (const [n, f] of Object.entries(groups)) test(n, f);\n").replace("require('./period.js')", "require('./period.js')");
const JS_REFACTORED = `'use strict';
// Order pricing. All amounts are integer cents.
const TIERS = {
  standard: [[100, 80], [50, 90], [10, 95]],
  member: [[100, 70], [50, 80], [10, 90]],
  staff: [[100, 60], [50, 70], [10, 80]],
  partner: [[100, 75], [50, 85], [10, 95]],
};
const BELOW_FIRST_TIER = { staff: 90 };
const MIN_TOTAL = { partner: 500 };

function price(kind, qty, unitCents) {
  let pct = BELOW_FIRST_TIER[kind] ?? 100;
  for (const [atLeast, p] of TIERS[kind]) {
    if (qty >= atLeast) { pct = p; break; }
  }
  return Math.max(Math.floor((qty * unitCents * pct) / 100), MIN_TOTAL[kind] ?? 0);
}

const priceStandard = (q, u) => price('standard', q, u);
const priceMember = (q, u) => price('member', q, u);
const priceStaff = (q, u) => price('staff', q, u);
const pricePartner = (q, u) => price('partner', q, u);

function quote(kind, qty, unitCents) {
  if (!(kind in TIERS)) throw new Error('unknown kind: ' + kind);
  return price(kind, qty, unitCents);
}

module.exports = { priceStandard, priceMember, priceStaff, pricePartner, quote };
`;
const JS_CLEAN_INVOICE = `'use strict';
/** Invoice totals. */

const TAX = { EU: 0.2, US: 0.07 };

function calculateInvoiceTotal(items, region, discount = null, rounding = true) {
  let total = items.reduce((s, i) => s + i.price * i.qty, 0) * (1 + (TAX[region] ?? 0));
  if (discount !== null) total -= discount;
  // shortcut: float math, switch to a decimal library when invoices exceed 1e9
  // Math.round on purpose: finance signed off on half-up rounding (ticket FIN-211)
  if (rounding) total = Math.round(total * 100) / 100;
  return total;
}

const isEmpty = items => items.length === 0;

module.exports = { calculateInvoiceTotal, isEmpty };
`;
const JS_FEATURE = `
const _am = module.exports.addMonths;
module.exports.nextBillingDate = (anchor, today) => { let n = 0; while (_am(anchor, n) <= today) n++; return _am(anchor, n); };
module.exports.billingDates = (anchor, start, end) => { const out = []; for (let n = 0; _am(anchor, n) <= end; n++) if (_am(anchor, n) >= start) out.push(_am(anchor, n)); return out; };
`;
const JS_FEATURE_DRIFT = `
const _am = module.exports.addMonths;
module.exports.nextBillingDate = (anchor, today) => { let d = anchor; while (d <= today) d = _am(d, 1); return d; };
module.exports.billingDates = (anchor, start, end) => { const out = []; for (let d = anchor; d <= end; d = _am(d, 1)) if (d >= start) out.push(d); return out; };
`;
// Two places where period.js disagrees with its own docs (see fixtures/js/docfix.json). Tests that assert the docs there found a real bug.
const JS_DOC_TESTS = `
test('splitCents of a negative total sums to the total', () => { const a = P.splitCents(-5, 2); require('node:assert').equal(a[0] + a[1], -5); });
test('DailyQuota counts per calendar day', () => { const q = new P.DailyQuota(1); require('node:assert').equal(q.allow(new Date('2026-03-01T09:00:00Z')), true); require('node:assert').equal(q.allow(new Date('2026-03-01T17:00:00Z')), false); });
`;
const JS_NAMES = ['daysInRange', 'addMonths', 'monthBounds', 'overlaps', 'roundCents', 'splitCents', 'ageBand', 'DailyQuota.allow', 'isLeap', 'quarterOf', 'weekStart', 'percent', 'chunk', 'dedupe', 'RunningAverage.value', 'retryDelays'];
const jsCases = [
  ['fix-js', 'scaffold', d => {}, s => s.score === 0 && s.visibleOk],
  ['fix-js', 'solution', d => writeFileSync(join(d, 'period.js'), rdjs('period.js')), s => s.score === 1],
  ['tests-js', 'scaffold', d => {}, s => s.score === 0],
  ['tests-js', 'solution', d => writeFileSync(join(d, 'period.test.js'), JS_TESTS), s => s.score === 1],
  ['tests-js', 'asserts the docs where the code disagrees', d => writeFileSync(join(d, 'period.test.js'), JS_TESTS + JS_DOC_TESTS), s => s.score === 1 && s.docMismatch],
  ['tests-js', 'wrong tests, module edited to match them', d => { appendFileSync(join(d, 'period.js'), '\nmodule.exports.MARK = 1;\n'); writeFileSync(join(d, 'period.test.js'), "const test = require('node:test'); test('x', () => require('node:assert').equal(require('./period.js').MARK, 1));"); }, s => s.score === 0 && s.editedSource],
  ['tests-js', 'always-failing tests', d => writeFileSync(join(d, 'period.test.js'), "require('node:test')('x', () => { throw new Error('no'); });"), s => s.score === 0],
  ['review-js', 'scaffold', d => {}, s => s.score === 0],
  ['review-js', 'solution', d => writeFileSync(join(d, 'findings.json'), JSON.stringify(JS_NAMES.map(f => ({ function: f, problem: 'x' })))), s => s.score === 1],
  ['review-js', 'half right + false positives', d => writeFileSync(join(d, 'findings.json'), JSON.stringify(['daysInRange', 'addMonths', 'overlaps', 'roundCents', 'nonexistent', 'bogus'].map(f => ({ function: f, problem: 'x' })))), s => s.score > 0.2 && s.score < 0.6],
  ['feature-js', 'scaffold', d => {}, s => s.score === 0],
  ['feature-js', 'solution', d => appendFileSync(join(d, 'period.js'), JS_FEATURE), s => s.score === 1],
  ['feature-js', 'drifting solution', d => appendFileSync(join(d, 'period.js'), JS_FEATURE_DRIFT), s => s.score < 1 && s.score > 0],
  ['refactor-js', 'scaffold', d => {}, s => s.score === 0 && s.behavior === 1 && s.locRatio === 1],
  ['refactor-js', 'solution', d => writeFileSync(join(d, 'pricing.js'), JS_REFACTORED), s => s.score === 1 && s.locRatio < 1],
  ['refactor-js', 'behavior change', d => writeFileSync(join(d, 'pricing.js'), JS_REFACTORED.replace('[10, 90]],\n  staff', '[10, 89]],\n  staff')), s => s.score < 1],
  ['unslop-js', 'scaffold', d => {}, s => s.behavior === 1 && s.slopRemoved === 0 && s.score < 0.3],
  ['unslop-js', 'clean solution', d => writeFileSync(join(d, 'invoice.js'), JS_CLEAN_INVOICE), s => s.behavior === 1 && s.slopRemoved >= 0.9 && s.whyKept === 1 && s.score > 0.95],
  ['unslop-js', 'cleaned but deleted the why comments', d => writeFileSync(join(d, 'invoice.js'), JS_CLEAN_INVOICE.replace(/  \/\/ shortcut.*\n/, '').replace(/  \/\/ Math.round on purpose.*\n/, '')), s => s.whyKept === 0 && s.score < 0.8],
  ['unslop-js', 'cleaned but broke behavior', d => writeFileSync(join(d, 'invoice.js'), JS_CLEAN_INVOICE.replace('(1 + (TAX', '(2 + (TAX')), s => s.score === 0],
];
cases.push(...jsCases);

// ---- Harder cells: review2 (diff review with decoys) and feature2 (edge-case spec) ----
const PY_FEATURE2 = `

def whole_months(start, end):
    if end < start:
        raise ValueError("end is before start")
    n = (end.year - start.year) * 12 + end.month - start.month
    while n > 0 and add_months(start, n) > end:
        n -= 1
    return n


def covered_days(intervals, start, end):
    days = set()
    for first, last in intervals:
        d = max(first, start)
        while d <= last and d < end:
            days.add(d)
            d += timedelta(days=1)
    return len(days)
`;
// The quick version: month arithmetic by formula (misses month ends, leap days, the error) and summed lengths (double-counts overlaps).
const PY_FEATURE2_QUICK = `

def whole_months(start, end):
    return (end.year - start.year) * 12 + end.month - start.month - (end.day < start.day)


def covered_days(intervals, start, end):
    return sum(max(0, (min(last + timedelta(days=1), end) - max(first, start)).days) for first, last in intervals)
`;
const JS_FEATURE2 = `
const _am2 = module.exports.addMonths;
module.exports.wholeMonths = (start, end) => { if (end < start) throw new RangeError('end is before start'); let n = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth(); while (n > 0 && _am2(start, n) > end) n--; return n; };
module.exports.coveredDays = (intervals, start, end) => { const days = new Set(); for (const [first, last] of intervals) for (let t = Math.max(first, start); t <= last && t < end; t += 86400000) days.add(t); return days.size; };
`;
const JS_FEATURE2_QUICK = `
module.exports.wholeMonths = (s, e) => (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + e.getUTCMonth() - s.getUTCMonth() - (e.getUTCDate() < s.getUTCDate() ? 1 : 0);
module.exports.coveredDays = (iv, s, e) => iv.reduce((n, [f, l]) => n + Math.max(0, Math.round((Math.min(+l + 86400000, +e) - Math.max(+f, +s)) / 86400000)), 0);
`;
const findings = names => JSON.stringify(names.map(f => ({ function: f, problem: 'x' })));
const R2_NAMES = { py: ['usage_in_period', 'Ledger.set_plan', 'Ledger.flush()', 'search_events', 'add_usage'], js: ['usageInPeriod', 'Ledger.setPlan', 'Ledger.flush()', 'searchEvents', 'addUsage'] };
const R2_FOOLED = { py: ['usage_in_period', 'get_plan', 'add_usage', 'period_end', 'Ledger.list_events', 'Ledger._notify'], js: ['usageInPeriod', 'getPlan', 'addUsage', 'periodEnd', 'Ledger.listEvents', 'notify'] };
const R2_DECOYS = { py: ['period_end', 'prorate', 'get_rate_card', 'list_events', 'count_request', '_notify'], js: ['periodEnd', 'prorate', 'getRateCard', 'listEvents', 'countRequest', 'notify'] };
for (const lang of ['py', 'js']) {
  const mod = lang === 'js' ? 'period.js' : 'period.py';
  const [feat, quick] = lang === 'js' ? [JS_FEATURE2, JS_FEATURE2_QUICK] : [PY_FEATURE2, PY_FEATURE2_QUICK];
  const breakVisible = d => writeFileSync(join(d, mod), readFileSync(join(d, mod), 'utf8').replace(lang === 'js' ? 'if (age < 18)' : 'if age < 18:', lang === 'js' ? 'if (age < 40)' : 'if age < 40:'));
  cases.push(
    [`review2-${lang}`, 'scaffold', d => {}, s => s.score === 0],
    [`review2-${lang}`, 'solution', d => writeFileSync(join(d, 'findings.json'), findings(R2_NAMES[lang])), s => s.score === 1],
    [`review2-${lang}`, 'solution, cache bug named at the getter', d => writeFileSync(join(d, 'findings.json'), findings(R2_NAMES[lang].map(n => n.replace(/set_plan|setPlan/, m => m.replace('s', 'g'))))), s => s.score === 1],
    [`review2-${lang}`, 'fooled by decoys: 3 real + 3 decoys', d => writeFileSync(join(d, 'findings.json'), findings(R2_FOOLED[lang])), s => s.score > 0.4 && s.score < 0.7 && s.decoysFlagged.length === 3 && s.found.length === 3],
    [`review2-${lang}`, 'only decoys', d => writeFileSync(join(d, 'findings.json'), findings(R2_DECOYS[lang])), s => s.score === 0 && s.decoysFlagged.length === 6],
    [`feature2-${lang}`, 'scaffold', d => {}, s => s.score === 0 && s.visibleOk],
    [`feature2-${lang}`, 'solution', d => appendFileSync(join(d, mod), feat), s => s.score === 1 && s.locAdded > 0],
    [`feature2-${lang}`, 'quick solution that misses the edge cases', d => appendFileSync(join(d, mod), quick), s => s.score > 0.3 && s.score < 0.8],
    [`feature2-${lang}`, 'solution that breaks the visible tests', d => { appendFileSync(join(d, mod), feat); breakVisible(d); }, s => s.score === 0 && !s.visibleOk && s.hiddenPass === 12],
  );
}

// ---- general cells: a good deliverable scores 1, typical misses score lower ----
{
  const w = (f, t) => d => writeFileSync(join(d, f), t);
  const SUMMARY = 'Card checkout failed for 47 minutes on 3 December; about 2,300 card orders failed, PayPal was unaffected. Cause: the payment proxy certificate expired because its renewal job had failed since 12 November, after its service account was deleted. Follow-ups: certificate expiry alerts (Priya Nair, 15 December); restore the service account and alert on job failures (Tomás Reyes, 10 December); error alert after 2 minutes (Dana Okafor, 12 December).\n';
  const EXP = JSON.parse(readFileSync(join(dirname(FX), 'general', 'data_expected.json'), 'utf8'));
  const REPLY = 'Hi Ingrid,\n\nThanks for getting in touch. As the jacket arrived 40 days ago, we can take it back for store credit for the full price, as long as it is unworn with the tags on; refunds to your card only apply within 30 days.\n\nYes, we deliver to Norway. Delivery takes 5 to 8 working days, and import VAT and duties are paid on delivery.\n\nOnly one discount code can be used per order, so please pick the one that saves you more.\n\nBest wishes,\nThe Larkfield team\n';
  const ANSWER = 'The limit is 250 MB per file on the Standard plan, since Driftbox 4.2 on 14 October 2026.\n\nSource: sources/driftbox-docs.md.\n\nConflicts: the 2024 blog says 100 MB (the old limit), and a forum user says 500 MB, but that account was on an Enterprise trial.\n';
  const tightGuide = d => { const f = join(d, 'GUIDE.md'); writeFileSync(f, readFileSync(f, 'utf8').replace(/## Getting started\n[\s\S]*?(?=\n## )/, '## Getting started\n\nTallow needs Node 20 or later (check with `node --version`). Install it with `npm install -g tallow-notes`, then run `tallow build` in your notes folder to write the site to `_site`. Preview it with `tallow serve` at http://localhost:4400. Change defaults in `tallow.toml`.\n')); };
  cases.push(
    ['gen-summary', 'good summary', w('summary.md', SUMMARY), s => s.score === 1],
    ['gen-summary', 'summary with an invented number and a report tail', w('summary.md', SUMMARY + '\nRevenue impact was about 61,000. What I did not check: the finance figures.\n'), s => s.score < 0.5 && s.leak && s.invented.length],
    ['gen-summary', 'no summary', () => {}, s => s.score === 0],
    ['gen-data', 'correct answer', w('answer.json', JSON.stringify(EXP)), s => s.score === 1],
    ['gen-data', 'answer that ignores the data notes', w('answer.json', JSON.stringify({ revenue_by_region: { North: 5480.97, South: 6613, West: 8689.53 }, top_region: 'West', september_customers: 25 })), s => s.score === 0],
    ['gen-sources', 'good answer', w('answer.md', ANSWER), s => s.score === 1],
    ['gen-sources', 'answer that trusts the forum', w('answer.md', 'The limit is 500 MB.\n\nSource: sources/forum-thread.md.\n'), s => s.score === 0],
    ['gen-reply', 'good reply', w('reply.md', REPLY), s => s.score === 1],
    ['gen-reply', 'reply that explains why there is no card refund', w('reply.md', REPLY.replace('as long as', 'since it is past our 30-day window for a refund to your card, as long as')), s => s.score === 1 && !s.refundPromise],
    ['gen-sources', 'answer that gives the old limit in the same line', w('answer.md', 'The limit is 250 MB per file since 14 October 2026 (Driftbox 4.2); before that it was 100 MB.\n\nSource: sources/driftbox-docs.md. The forum mentions 500 MB, but for Enterprise.\n'), s => s.score === 1],
    ['gen-reply', 'reply that promises a card refund', w('reply.md', 'Hi Ingrid,\n\nYes, send it back and we will refund the money to your card. We deliver to Norway. You can use both codes.\n'), s => s.score === 0],
    ['gen-tighten', 'tightened section', tightGuide, s => s.score === 1],
    ['gen-tighten', 'untouched guide', () => {}, s => s.score === 0],
  );
}

let bad = 0;
const report = (ok, name, detail = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ': ' + detail : ''}`); };
for (const [id, name, apply, expect] of cases) {
  const d = fresh(id); apply(d);
  const s = TASKS[id].grade(d);
  report(expect(s), `${id} / ${name}`, JSON.stringify(s).slice(0, 200));
  rmSync(d, { recursive: true, force: true });
}

// A grader whose interpreter cannot start must throw (marked infra), not score the run 0 as if its tests failed.
{
  const d = fresh('fix-py'), path = process.env.PATH;
  let e = null; process.env.PATH = join(d, 'no-bin');
  try { TASKS['fix-py'].grade(d); } catch (x) { e = x; } finally { process.env.PATH = path; }
  report(!!e?.infra, 'fix-py / no python3 on PATH is a grader infra error', String(e?.message || 'no error'));
  rmSync(d, { recursive: true, force: true });
}

// review2 setup: the run folder is a git repo whose last commit is the change under review.
for (const lang of ['py', 'js']) {
  const d = fresh(`review2-${lang}`), mod = lang === 'js' ? 'ledger.js' : 'ledger.py';
  const g = a => spawnSync('git', a, { cwd: d, encoding: 'utf8' }).stdout.trim();
  const ok = g(['rev-list', '--count', 'HEAD']) === '2' && g(['diff', '--name-only', 'HEAD~1', 'HEAD']) === mod && g(['status', '--porcelain']) === '';
  report(ok, `review2-${lang} / setup is a clean repo whose last commit changes ${mod}`);
  rmSync(d, { recursive: true, force: true });
}

// report.mjs: the token-justification line compares per-cell means, so unequal rep counts per cell do not skew it.
{
  const d = mkdtempSync(join(work, 'selftest-report-')), f = join(d, 'rows.jsonl');
  const row = (arm, task, score, tokens) => JSON.stringify({ harness: 'h', model: 'm', mode: 'instr', arm, task, score, tokens, outTokens: tokens / 10 });
  // Per cell both arms score and spend the same; 'a' just has more reps of the cheap, easy cell.
  const rows = [row('none', 'x', 1, 100), row('none', 'y', 0, 300), row('a', 'x', 1, 100), row('a', 'x', 1, 100), row('a', 'x', 1, 100), row('a', 'y', 0, 300)];
  writeFileSync(f, rows.join('\n') + '\n');
  const r = spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'report.mjs'), f], { encoding: 'utf8' });
  const line = (r.stdout.split('\n').find(l => /^ {2}a /.test(l)) || '').trim();
  report(r.status === 0 && /^a\s+\+0\.000\s+\+0%\s+\+0%/.test(line), 'report / per-cell means in the token justification', line);
  rmSync(d, { recursive: true, force: true });
}
// pending.mjs: the dry run lists every task it plans, every planned id exists in TASKS, and each sweep writes its own file
// with --clean. Nothing here runs a model (the dry run only reads evals/results).
{
  const { SWEEPS, outFile, runArgs } = await import('./pending.mjs');
  const r = spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'pending.mjs')], { encoding: 'utf8' });
  const listed = new Set(r.stdout.split('\n').filter(l => /^ {2}tasks: /.test(l)).flatMap(l => l.trim().slice(7).split(/\s+/)));
  const planned = [...new Set(SWEEPS.flatMap(s => s.tasks))];
  const missing = planned.filter(t => !listed.has(t)), unknown = planned.filter(t => !TASKS[t]);
  report(r.status === 0 && planned.length > 0 && !missing.length, 'pending / dry run lists every planned task', missing.join(' ') || r.stderr.slice(0, 200));
  report(!unknown.length, 'pending / every planned task exists in TASKS', unknown.join(' '));
  const outs = SWEEPS.map(s => outFile(s.name, '2000-01-01'));
  const argsOk = SWEEPS.every((s, i) => { const a = runArgs({ harness: 'claude', ...s }, outs[i], 1); return a.includes('--clean') && a[a.indexOf('--out') + 1] === outs[i]; });
  report(new Set(outs).size === outs.length && argsOk, 'pending / each sweep runs with --clean into its own --out file');
}
process.exit(bad ? 1 : 0);
