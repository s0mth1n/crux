import unittest
import invoice
import invoice_app
import invoice_orig as orig

CASES = [
    ([{"price": 10.0, "qty": 2}, {"price": 3.5, "qty": 4}], "EU"),
    ([{"price": 99.99, "qty": 1}], "US"),
    ([{"price": 0.1, "qty": 3}], "XX"),
    ([{"price": 2.675, "qty": 1}], "EU"),
    ([], "US"),
]


class Behavior(unittest.TestCase):
    def test_totals(self):
        for items, region in CASES:
            self.assertEqual(invoice.calculate_invoice_total(items, region), orig.calculate_invoice_total(items, region))
            self.assertEqual(invoice.calculate_invoice_total(items, region, discount=5), orig.calculate_invoice_total(items, region, discount=5))
            self.assertEqual(invoice.calculate_invoice_total(items, region, rounding=False), orig.calculate_invoice_total(items, region, rounding=False))

    def test_is_empty(self):
        self.assertTrue(invoice.is_empty([]))
        self.assertFalse(invoice.is_empty([1]))

    def test_app_report(self):
        expected = []
        for items, region in invoice_app.ORDERS:
            if orig.is_empty(items):
                expected.append("empty")
                continue
            expected += [str(orig.calculate_invoice_total(items, region)),
                         str(orig.calculate_invoice_total(items, region, discount=5)),
                         str(orig.calculate_invoice_total(items, region, rounding=False))]
        self.assertEqual(invoice_app.report(), expected)
