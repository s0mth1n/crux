import unittest
import pricing
import pricing_orig as orig

QTYS = [0, 1, 9, 10, 11, 49, 50, 51, 99, 100, 101, 1000]
UNITS = [0, 1, 7, 99, 100, 1234]
FUNCS = ["price_standard", "price_member", "price_staff", "price_partner"]


class Behavior(unittest.TestCase):
    def test_price_functions_unchanged(self):
        for f in FUNCS:
            for q in QTYS:
                for u in UNITS:
                    self.assertEqual(getattr(pricing, f)(q, u), getattr(orig, f)(q, u), (f, q, u))

    def test_quote_unchanged(self):
        for kind in ["standard", "member", "staff", "partner"]:
            for q in QTYS:
                for u in UNITS:
                    self.assertEqual(pricing.quote(kind, q, u), orig.quote(kind, q, u), (kind, q, u))

    def test_quote_unknown_kind(self):
        with self.assertRaises(ValueError):
            pricing.quote("nope", 1, 1)
