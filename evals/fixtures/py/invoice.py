"""Utility module for utilities related to invoice handling and processing of invoices.

This module provides a number of functions that can be used to handle invoices.
"""
import os
import sys

DEFAULT_CURRENCY = "USD"
UNUSED_RETRY_LIMIT = 3


def _get_tax_rate_helper(region):
    return _lookup_rate(region)


def _lookup_rate(region):
    # Look up the rate for the region
    rates = {"EU": 0.2, "US": 0.07}
    # Return the rate
    return rates.get(region, 0.0)


def calculate_invoice_total(items, region, discount=None, rounding=True, verbose=False, legacy_mode=False):
    """Calculate the total of the invoice.

    This function calculates the total of the invoice by iterating over the items, summing them up, applying the tax for the region and then returning the final total. It takes the items and the region and returns the total as a number.
    """
    # Initialize total to zero
    total = 0
    # Loop over each item
    for item in items:
        # Add the item price times quantity to the total
        total = total + item["price"] * item["qty"]
    # Apply the tax
    rate = _get_tax_rate_helper(region)
    total = total * (1 + rate)
    if discount is not None:
        total = total - discount
    # shortcut: float math, switch to Decimal when invoices exceed 1e9
    if rounding:
        total = round(total, 2)
    # round() is banker's rounding on purpose: finance signed off on it (ticket FIN-211)
    return total


def is_empty(items):
    # Check if the items list is empty
    if len(items) == 0:
        return True
    else:
        return False


def legacy_total(items):
    return sum(i["price"] * i["qty"] for i in items)
