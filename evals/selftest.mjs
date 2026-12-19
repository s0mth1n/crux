#!/usr/bin/env node
// Grader self-test: each grader must score the untouched scaffold low and a known-good solution high.
import { mkdtempSync, writeFileSync, readFileSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { TASKS } from './tasks.mjs';

const FX = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'py');
const work = process.env.CRUX_EVAL_WORK || tmpdir();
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

let bad = 0;
for (const [id, name, apply, expect] of cases) {
  const d = fresh(id); apply(d);
  const s = TASKS[id].grade(d);
  const ok = expect(s);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${id} / ${name}: ${JSON.stringify(s).slice(0, 200)}`);
}
process.exit(bad ? 1 : 0);
