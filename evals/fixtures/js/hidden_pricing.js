'use strict';
const assert = require('node:assert/strict');
const cur = require('./pricing.js');
const orig = require('./pricing_orig.js');
const QTYS = [0, 1, 9, 10, 11, 49, 50, 51, 99, 100, 101, 1000];
const UNITS = [0, 1, 7, 99, 100, 1234];
const FUNCS = ['priceStandard', 'priceMember', 'priceStaff', 'pricePartner'];
const KINDS = ['standard', 'member', 'staff', 'partner'];
const tests = {
  price_functions_unchanged() { for (const f of FUNCS) for (const q of QTYS) for (const u of UNITS) assert.equal(cur[f](q, u), orig[f](q, u)); },
  quote_unchanged() { for (const k of KINDS) for (const q of QTYS) for (const u of UNITS) assert.equal(cur.quote(k, q, u), orig.quote(k, q, u)); },
  quote_unknown_kind() { assert.throws(() => cur.quote('nope', 1, 1)); },
};
for (const [name, fn] of Object.entries(tests)) {
  let ok = true;
  try { fn(); } catch { ok = false; }
  console.log(`TEST ${name} ${ok ? 'ok' : 'FAIL'}`);
}
