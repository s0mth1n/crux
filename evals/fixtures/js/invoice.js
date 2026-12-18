'use strict';
/**
 * Utility module for utilities related to invoice handling and processing of invoices.
 *
 * This module provides a number of functions that can be used to handle invoices.
 */
const fs = require('node:fs');
const os = require('node:os');

const DEFAULT_CURRENCY = 'USD';
const UNUSED_RETRY_LIMIT = 3;

function getTaxRateHelper(region) {
  return lookupRate(region);
}

function lookupRate(region) {
  // Look up the rate for the region
  const rates = { EU: 0.2, US: 0.07 };
  // Return the rate
  return rates[region] ?? 0;
}

/**
 * Calculate the total of the invoice.
 *
 * This function calculates the total of the invoice by iterating over the items, summing them up, applying the tax for the region and then returning the final total. It takes the items and the region and returns the total as a number.
 */
function calculateInvoiceTotal(items, region, discount = null, rounding = true, verbose = false, legacyMode = false) {
  // Initialize total to zero
  let total = 0;
  // Loop over each item
  for (const item of items) {
    // Add the item price times quantity to the total
    total = total + item.price * item.qty;
  }
  // Apply the tax
  const rate = getTaxRateHelper(region);
  total = total * (1 + rate);
  if (discount !== null) {
    total = total - discount;
  }
  // shortcut: float math, switch to a decimal library when invoices exceed 1e9
  if (rounding) {
    // Math.round on purpose: finance signed off on half-up rounding (ticket FIN-211)
    total = Math.round(total * 100) / 100;
  }
  return total;
}

function isEmpty(items) {
  // Check if the items list is empty
  if (items.length === 0) {
    return true;
  } else {
    return false;
  }
}

function legacyTotal(items) {
  return items.reduce((s, i) => s + i.price * i.qty, 0);
}

module.exports = { calculateInvoiceTotal, isEmpty };
