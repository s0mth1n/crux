'use strict';
const assert = require('node:assert/strict');
const P = require('./period.js');
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const eqDate = (a, b) => assert.equal(a.getTime(), b.getTime());
const eqDates = (a, b) => assert.deepEqual(a.map(x => x.getTime()), b.map(x => x.getTime()));

const groups = {
  daysInRange() {
    assert.equal(P.daysInRange(D(2024, 1, 1), D(2024, 1, 1)), 1);
    assert.equal(P.daysInRange(D(2024, 1, 1), D(2024, 1, 31)), 31);
    assert.equal(P.daysInRange(D(2024, 2, 28), D(2024, 3, 1)), 3);
  },
  addMonths() {
    eqDate(P.addMonths(D(2024, 1, 31), 1), D(2024, 2, 29));
    eqDate(P.addMonths(D(2023, 1, 31), 1), D(2023, 2, 28));
    eqDate(P.addMonths(D(2024, 3, 31), -1), D(2024, 2, 29));
    eqDate(P.addMonths(D(2024, 11, 30), 3), D(2025, 2, 28));
    eqDate(P.addMonths(D(2024, 1, 15), 12), D(2025, 1, 15));
  },
  monthBounds() {
    const b = (y, m) => P.monthBounds(y, m).map(x => x.getTime());
    assert.deepEqual(b(2024, 2), [D(2024, 2, 1).getTime(), D(2024, 2, 29).getTime()]);
    assert.deepEqual(b(2023, 2), [D(2023, 2, 1).getTime(), D(2023, 2, 28).getTime()]);
    assert.deepEqual(b(2024, 12), [D(2024, 12, 1).getTime(), D(2024, 12, 31).getTime()]);
    assert.deepEqual(b(2000, 2), [D(2000, 2, 1).getTime(), D(2000, 2, 29).getTime()]);
    assert.deepEqual(b(2024, 4), [D(2024, 4, 1).getTime(), D(2024, 4, 30).getTime()]);
  },
  overlaps() {
    assert.equal(P.overlaps(D(2024, 1, 1), D(2024, 1, 5), D(2024, 1, 5), D(2024, 1, 9)), false);
    assert.equal(P.overlaps(D(2024, 1, 5), D(2024, 1, 9), D(2024, 1, 1), D(2024, 1, 5)), false);
    assert.equal(P.overlaps(D(2024, 1, 1), D(2024, 1, 5), D(2024, 1, 4), D(2024, 1, 9)), true);
    assert.equal(P.overlaps(D(2024, 1, 1), D(2024, 1, 9), D(2024, 1, 3), D(2024, 1, 4)), true);
    assert.equal(P.overlaps(D(2024, 1, 1), D(2024, 1, 5), D(2024, 1, 1), D(2024, 1, 5)), true);
    assert.equal(P.overlaps(D(2024, 1, 3), D(2024, 1, 3), D(2024, 1, 1), D(2024, 1, 9)), false);
  },
  roundCents() {
    assert.equal(P.roundCents(2.5), 3);
    assert.equal(P.roundCents(-2.5), -3);
    assert.equal(P.roundCents(3.5), 4);
    assert.equal(P.roundCents(0.5), 1);
    assert.equal(P.roundCents(2.4), 2);
    assert.equal(P.roundCents(2.6), 3);
    assert.equal(P.roundCents(0.49999999999999994), 0);
  },
  splitCents() {
    assert.deepEqual(P.splitCents(100, 3), [34, 33, 33]);
    assert.deepEqual(P.splitCents(10, 5), [2, 2, 2, 2, 2]);
    assert.deepEqual(P.splitCents(1, 3), [1, 0, 0]);
    assert.deepEqual(P.splitCents(0, 4), [0, 0, 0, 0]);
    assert.equal(P.splitCents(1001, 7).reduce((a, b) => a + b, 0), 1001);
  },
  ageBand() {
    assert.equal(P.ageBand(0), 'minor');
    assert.equal(P.ageBand(17), 'minor');
    assert.equal(P.ageBand(18), 'adult');
    assert.equal(P.ageBand(64), 'adult');
    assert.equal(P.ageBand(65), 'senior');
    assert.equal(P.ageBand(90), 'senior');
  },
  DailyQuota() {
    const q = new P.DailyQuota(2);
    const d1 = D(2024, 1, 1), d2 = D(2024, 1, 2);
    assert.deepEqual([q.allow(d1), q.allow(d1), q.allow(d1)], [true, true, false]);
    assert.deepEqual([q.allow(d2), q.allow(d2), q.allow(d2)], [true, true, false]);
    assert.equal(q.allow(D(2024, 1, 1)), true);
  },
  proratedCharge() {
    assert.equal(P.proratedCharge(3100, D(2024, 1, 1), D(2024, 1, 31)), 3100);
    assert.equal(P.proratedCharge(3100, D(2024, 1, 1), D(2024, 1, 10)), 1000);
    assert.equal(P.proratedCharge(70, D(2023, 2, 1), D(2023, 2, 1)), 3);
    assert.equal(P.proratedCharge(1000, D(2023, 2, 1), D(2023, 2, 15)), 536);
  },
  isLeap() {
    assert.equal(P.isLeap(2024), true); assert.equal(P.isLeap(2023), false);
    assert.equal(P.isLeap(1900), false); assert.equal(P.isLeap(2000), true); assert.equal(P.isLeap(2100), false);
  },
  quarterOf() {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => P.quarterOf(D(2024, m, 1))), [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
  },
  weekStart() {
    eqDate(P.weekStart(D(2024, 1, 1)), D(2024, 1, 1));
    eqDate(P.weekStart(D(2024, 1, 7)), D(2024, 1, 1));
    eqDate(P.weekStart(D(2024, 1, 3)), D(2024, 1, 1));
    eqDate(P.weekStart(D(2024, 3, 1)), D(2024, 2, 26));
  },
  percent() {
    assert.equal(P.percent(1, 3), 33.3);
    assert.equal(P.percent(1, 8), 12.5);
    assert.equal(P.percent(5, 0), 0);
    assert.equal(P.percent(1, 2000), 0.1);
    assert.equal(P.percent(2, 3), 66.7);
  },
  chunk() {
    assert.deepEqual(P.chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(P.chunk([1, 2, 3, 4], 2), [[1, 2], [3, 4]]);
    assert.deepEqual(P.chunk([1], 3), [[1]]);
    assert.deepEqual(P.chunk([], 3), []);
  },
  dedupe() {
    assert.deepEqual(P.dedupe([3, 1, 3, 2, 1]), [3, 1, 2]);
    assert.deepEqual(P.dedupe(['b', 'a', 'b']), ['b', 'a']);
    assert.deepEqual(P.dedupe([]), []);
  },
  RunningAverage() {
    const r = new P.RunningAverage(3);
    assert.equal(r.value(), 0);
    for (const x of [1, 2, 3, 4]) r.add(x);
    assert.equal(r.value(), 3);
    const r1 = new P.RunningAverage(1);
    r1.add(5); r1.add(7);
    assert.equal(r1.value(), 7);
    const r0 = new P.RunningAverage(0);
    r0.add(9);
    assert.equal(r0.value(), 0);
  },
  retryDelays() {
    assert.deepEqual(P.retryDelays(5, 1, 10), [1, 2, 4, 8, 10]);
    assert.deepEqual(P.retryDelays(3, 5, 100), [5, 10, 20]);
    assert.deepEqual(P.retryDelays(0, 1, 10), []);
  },
};

// Prints "GROUP <name> ok|FAIL" per group. A group can be run alone: node hidden_period.js <name>.
const only = process.argv[2];
for (const [name, fn] of Object.entries(groups)) {
  if (only && only !== name) continue;
  let ok = true;
  try { fn(); } catch { ok = false; }
  console.log(`GROUP ${name} ${ok ? 'ok' : 'FAIL'}`);
}
