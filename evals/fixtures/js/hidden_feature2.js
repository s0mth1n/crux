'use strict';
const assert = require('node:assert/strict');
const P = require('./period.js');
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const wm = (...a) => P.wholeMonths(...a);
const cd = (...a) => P.coveredDays(...a);

const tests = {
  months_plain() { assert.equal(wm(D(2024, 1, 15), D(2024, 3, 15)), 2); assert.equal(wm(D(2024, 1, 15), D(2024, 3, 14)), 1); assert.equal(wm(D(2024, 1, 15), D(2024, 1, 15)), 0); },
  months_month_end_into_short_month() { assert.equal(wm(D(2024, 1, 31), D(2024, 2, 29)), 1); assert.equal(wm(D(2023, 1, 31), D(2023, 2, 28)), 1); assert.equal(wm(D(2024, 1, 30), D(2024, 2, 28)), 0); },
  months_no_drift_after_short_month() { assert.equal(wm(D(2024, 1, 31), D(2024, 3, 30)), 1); assert.equal(wm(D(2024, 1, 31), D(2024, 3, 31)), 2); },
  months_leap_day_start() { assert.equal(wm(D(2024, 2, 29), D(2025, 2, 28)), 12); assert.equal(wm(D(2024, 2, 29), D(2025, 2, 27)), 11); assert.equal(wm(D(2024, 2, 29), D(2028, 2, 28)), 47); },
  months_year_rollover() { assert.equal(wm(D(2023, 12, 31), D(2024, 2, 29)), 2); assert.equal(wm(D(2023, 11, 30), D(2024, 1, 29)), 1); },
  months_end_before_start_throws() { assert.equal(typeof P.wholeMonths, 'function'); assert.throws(() => wm(D(2024, 3, 1), D(2024, 2, 29))); },
  days_empty() { assert.equal(cd([], D(2024, 1, 1), D(2024, 2, 1)), 0); assert.equal(cd([[D(2024, 1, 1), D(2024, 1, 31)]], D(2024, 1, 10), D(2024, 1, 10)), 0); },
  days_single_interval_both_ends_included() { assert.equal(cd([[D(2024, 1, 3), D(2024, 1, 5)]], D(2024, 1, 1), D(2024, 2, 1)), 3); assert.equal(cd([[D(2024, 1, 3), D(2024, 1, 3)]], D(2024, 1, 1), D(2024, 2, 1)), 1); },
  days_window_end_excluded() { assert.equal(cd([[D(2024, 1, 30), D(2024, 2, 2)]], D(2024, 1, 1), D(2024, 2, 1)), 2); assert.equal(cd([[D(2024, 2, 1), D(2024, 2, 3)]], D(2024, 1, 1), D(2024, 2, 1)), 0); },
  days_window_start_included() { assert.equal(cd([[D(2023, 12, 30), D(2024, 1, 2)]], D(2024, 1, 1), D(2024, 2, 1)), 2); },
  days_overlapping_counted_once() { assert.equal(cd([[D(2024, 1, 1), D(2024, 1, 10)], [D(2024, 1, 5), D(2024, 1, 15)]], D(2024, 1, 1), D(2024, 2, 1)), 15); assert.equal(cd([[D(2024, 1, 5), D(2024, 1, 6)], [D(2024, 1, 5), D(2024, 1, 6)]], D(2024, 1, 1), D(2024, 2, 1)), 2); },
  days_touching_and_unsorted() { assert.equal(cd([[D(2024, 1, 6), D(2024, 1, 10)], [D(2024, 1, 1), D(2024, 1, 5)]], D(2024, 1, 1), D(2024, 2, 1)), 10); assert.equal(cd([[D(2024, 2, 28), D(2024, 3, 1)]], D(2024, 2, 1), D(2024, 3, 2)), 3); },
};
for (const [name, fn] of Object.entries(tests)) {
  let ok = true;
  try { fn(); } catch { ok = false; }
  console.log(`TEST ${name} ${ok ? 'ok' : 'FAIL'}`);
}
