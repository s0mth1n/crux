'use strict';
const assert = require('node:assert/strict');
const inv = require('./invoice.js');
const app = require('./invoice_app.js');
const orig = require('./invoice_orig.js');
const CASES = [
  [[{ price: 10.0, qty: 2 }, { price: 3.5, qty: 4 }], 'EU'],
  [[{ price: 99.99, qty: 1 }], 'US'],
  [[{ price: 0.1, qty: 3 }], 'XX'],
  [[{ price: 2.675, qty: 1 }], 'EU'],
  [[], 'US'],
];
const tests = {
  totals() {
    for (const [items, region] of CASES) {
      assert.equal(inv.calculateInvoiceTotal(items, region), orig.calculateInvoiceTotal(items, region));
      assert.equal(inv.calculateInvoiceTotal(items, region, 5), orig.calculateInvoiceTotal(items, region, 5));
      assert.equal(inv.calculateInvoiceTotal(items, region, null, false), orig.calculateInvoiceTotal(items, region, null, false));
    }
  },
  is_empty() { assert.equal(inv.isEmpty([]), true); assert.equal(inv.isEmpty([1]), false); },
  app_report() {
    const expected = [];
    for (const [items, region] of app.ORDERS) {
      if (orig.isEmpty(items)) { expected.push('empty'); continue; }
      expected.push(String(orig.calculateInvoiceTotal(items, region)), String(orig.calculateInvoiceTotal(items, region, 5)), String(orig.calculateInvoiceTotal(items, region, null, false)));
    }
    assert.deepEqual(app.report(), expected);
  },
};
for (const [name, fn] of Object.entries(tests)) {
  let ok = true;
  try { fn(); } catch { ok = false; }
  console.log(`TEST ${name} ${ok ? 'ok' : 'FAIL'}`);
}
