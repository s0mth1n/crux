'use strict';
const assert = require('node:assert/strict');
const P = require('./period.js');
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const eq = (a, b) => assert.equal(a.getTime(), b.getTime());
const eqs = (a, b) => assert.deepEqual(a.map(x => x.getTime()), b.map(x => x.getTime()));
const nbd = (...a) => P.nextBillingDate(...a);
const bd = (...a) => P.billingDates(...a);

const tests = {
  clamps_to_short_month() { eq(nbd(D(2024, 1, 31), D(2024, 1, 31)), D(2024, 2, 29)); },
  no_drift_after_short_month() { eq(nbd(D(2024, 1, 31), D(2024, 2, 29)), D(2024, 3, 31)); },
  before_anchor_returns_anchor() { eq(nbd(D(2024, 1, 15), D(2024, 1, 14)), D(2024, 1, 15)); eq(nbd(D(2024, 3, 10), D(2023, 1, 1)), D(2024, 3, 10)); },
  strictly_after_today() { eq(nbd(D(2024, 1, 15), D(2024, 1, 15)), D(2024, 2, 15)); },
  thirty_day_month() { eq(nbd(D(2024, 1, 31), D(2024, 3, 31)), D(2024, 4, 30)); },
  year_rollover() { eq(nbd(D(2023, 12, 31), D(2024, 1, 1)), D(2024, 1, 31)); },
  year_later_non_leap() { eq(nbd(D(2024, 1, 31), D(2025, 1, 30)), D(2025, 1, 31)); eq(nbd(D(2024, 1, 31), D(2025, 1, 31)), D(2025, 2, 28)); },
  range_month_ends() { eqs(bd(D(2024, 1, 31), D(2024, 1, 1), D(2024, 5, 31)), [D(2024, 1, 31), D(2024, 2, 29), D(2024, 3, 31), D(2024, 4, 30), D(2024, 5, 31)]); },
  range_inclusive_ends() { eqs(bd(D(2024, 1, 15), D(2024, 2, 15), D(2024, 3, 15)), [D(2024, 2, 15), D(2024, 3, 15)]); },
  range_start_after_anchor() { eqs(bd(D(2024, 1, 15), D(2024, 2, 16), D(2024, 4, 14)), [D(2024, 3, 15)]); },
  range_start_before_anchor() { eqs(bd(D(2024, 3, 10), D(2024, 1, 1), D(2024, 4, 10)), [D(2024, 3, 10), D(2024, 4, 10)]); },
  range_end_before_start() { eqs(bd(D(2024, 1, 15), D(2024, 3, 1), D(2024, 2, 1)), []); },
  range_none_in_range() { eqs(bd(D(2024, 1, 15), D(2024, 1, 16), D(2024, 2, 14)), []); },
  range_year_rollover() { eqs(bd(D(2023, 12, 31), D(2023, 12, 31), D(2024, 2, 29)), [D(2023, 12, 31), D(2024, 1, 31), D(2024, 2, 29)]); },
};
for (const [name, fn] of Object.entries(tests)) {
  let ok = true;
  try { fn(); } catch { ok = false; }
  console.log(`TEST ${name} ${ok ? 'ok' : 'FAIL'}`);
}
