import unittest
from datetime import date as D
import period


def nbd(*a):
    return period.next_billing_date(*a)


class Feature(unittest.TestCase):
    def test_clamps_to_short_month(self):
        self.assertEqual(nbd(D(2024, 1, 31), D(2024, 1, 31)), D(2024, 2, 29))

    def test_no_drift_after_short_month(self):
        self.assertEqual(nbd(D(2024, 1, 31), D(2024, 2, 29)), D(2024, 3, 31))

    def test_before_anchor_returns_anchor(self):
        self.assertEqual(nbd(D(2024, 1, 15), D(2024, 1, 14)), D(2024, 1, 15))
        self.assertEqual(nbd(D(2024, 3, 10), D(2023, 1, 1)), D(2024, 3, 10))

    def test_strictly_after_today(self):
        self.assertEqual(nbd(D(2024, 1, 15), D(2024, 1, 15)), D(2024, 2, 15))

    def test_thirty_day_month(self):
        self.assertEqual(nbd(D(2024, 1, 31), D(2024, 3, 31)), D(2024, 4, 30))

    def test_year_rollover(self):
        self.assertEqual(nbd(D(2023, 12, 31), D(2024, 1, 1)), D(2024, 1, 31))

    def test_year_later_non_leap(self):
        self.assertEqual(nbd(D(2024, 1, 31), D(2025, 1, 30)), D(2025, 1, 31))
        self.assertEqual(nbd(D(2024, 1, 31), D(2025, 1, 31)), D(2025, 2, 28))


def bd(*a):
    return period.billing_dates(*a)


class Range(unittest.TestCase):
    def test_month_ends(self):
        self.assertEqual(bd(D(2024, 1, 31), D(2024, 1, 1), D(2024, 5, 31)), [D(2024, 1, 31), D(2024, 2, 29), D(2024, 3, 31), D(2024, 4, 30), D(2024, 5, 31)])

    def test_inclusive_ends(self):
        self.assertEqual(bd(D(2024, 1, 15), D(2024, 2, 15), D(2024, 3, 15)), [D(2024, 2, 15), D(2024, 3, 15)])

    def test_start_after_anchor(self):
        self.assertEqual(bd(D(2024, 1, 15), D(2024, 2, 16), D(2024, 4, 14)), [D(2024, 3, 15)])

    def test_start_before_anchor(self):
        self.assertEqual(bd(D(2024, 3, 10), D(2024, 1, 1), D(2024, 4, 10)), [D(2024, 3, 10), D(2024, 4, 10)])

    def test_end_before_start(self):
        self.assertEqual(bd(D(2024, 1, 15), D(2024, 3, 1), D(2024, 2, 1)), [])

    def test_none_in_range(self):
        self.assertEqual(bd(D(2024, 1, 15), D(2024, 1, 16), D(2024, 2, 14)), [])

    def test_year_rollover(self):
        self.assertEqual(bd(D(2023, 12, 31), D(2023, 12, 31), D(2024, 2, 29)), [D(2023, 12, 31), D(2024, 1, 31), D(2024, 2, 29)])
