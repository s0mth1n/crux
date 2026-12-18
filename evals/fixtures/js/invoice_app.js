'use strict';
const { calculateInvoiceTotal, isEmpty } = require('./invoice.js');

const ORDERS = [
  [[{ price: 10.0, qty: 2 }, { price: 3.5, qty: 4 }], 'EU'],
  [[{ price: 99.99, qty: 1 }], 'US'],
  [[], 'XX'],
];

function report() {
  const lines = [];
  for (const [items, region] of ORDERS) {
    if (isEmpty(items)) {
      lines.push('empty');
      continue;
    }
    lines.push(String(calculateInvoiceTotal(items, region)));
    lines.push(String(calculateInvoiceTotal(items, region, 5)));
    lines.push(String(calculateInvoiceTotal(items, region, null, false)));
  }
  return lines;
}

module.exports = { ORDERS, report };
