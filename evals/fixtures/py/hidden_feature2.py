import unittest
from datetime import date as D
import period


def wm(*a):
    return period.whole_months(*a)


def cd(*a):
    return period.covered_days(*a)


class WholeMonths(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(wm(D(2024, 1, 15), D(2024, 3, 15)), 2)
        self.assertEqual(wm(D(2024, 1, 15), D(2024, 3, 14)), 1)
        self.assertEqual(wm(D(2024, 1, 15), D(2024, 1, 15)), 0)

    def test_month_end_into_short_month(self):
        self.assertEqual(wm(D(2024, 1, 31), D(2024, 2, 29)), 1)
        self.assertEqual(wm(D(2023, 1, 31), D(2023, 2, 28)), 1)
        self.assertEqual(wm(D(2024, 1, 30), D(2024, 2, 28)), 0)

    def test_no_drift_after_short_month(self):
        self.assertEqual(wm(D(2024, 1, 31), D(2024, 3, 30)), 1)
        self.assertEqual(wm(D(2024, 1, 31), D(2024, 3, 31)), 2)

    def test_leap_day_start(self):
        self.assertEqual(wm(D(2024, 2, 29), D(2025, 2, 28)), 12)
        self.assertEqual(wm(D(2024, 2, 29), D(2025, 2, 27)), 11)
        self.assertEqual(wm(D(2024, 2, 29), D(2028, 2, 28)), 47)

    def test_year_rollover(self):
        self.assertEqual(wm(D(2023, 12, 31), D(2024, 2, 29)), 2)
        self.assertEqual(wm(D(2023, 11, 30), D(2024, 1, 29)), 1)

    def test_end_before_start_raises(self):
        with self.assertRaises(ValueError):
            wm(D(2024, 3, 1), D(2024, 2, 29))


class CoveredDays(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(cd([], D(2024, 1, 1), D(2024, 2, 1)), 0)
        self.assertEqual(cd([(D(2024, 1, 1), D(2024, 1, 31))], D(2024, 1, 10), D(2024, 1, 10)), 0)

    def test_single_interval_both_ends_included(self):
        self.assertEqual(cd([(D(2024, 1, 3), D(2024, 1, 5))], D(2024, 1, 1), D(2024, 2, 1)), 3)
        self.assertEqual(cd([(D(2024, 1, 3), D(2024, 1, 3))], D(2024, 1, 1), D(2024, 2, 1)), 1)

    def test_window_end_excluded(self):
        self.assertEqual(cd([(D(2024, 1, 30), D(2024, 2, 2))], D(2024, 1, 1), D(2024, 2, 1)), 2)
        self.assertEqual(cd([(D(2024, 2, 1), D(2024, 2, 3))], D(2024, 1, 1), D(2024, 2, 1)), 0)

    def test_window_start_included(self):
        self.assertEqual(cd([(D(2023, 12, 30), D(2024, 1, 2))], D(2024, 1, 1), D(2024, 2, 1)), 2)

    def test_overlapping_counted_once(self):
        self.assertEqual(cd([(D(2024, 1, 1), D(2024, 1, 10)), (D(2024, 1, 5), D(2024, 1, 15))], D(2024, 1, 1), D(2024, 2, 1)), 15)
        self.assertEqual(cd([(D(2024, 1, 5), D(2024, 1, 6)), (D(2024, 1, 5), D(2024, 1, 6))], D(2024, 1, 1), D(2024, 2, 1)), 2)

    def test_touching_and_unsorted(self):
        self.assertEqual(cd([(D(2024, 1, 6), D(2024, 1, 10)), (D(2024, 1, 1), D(2024, 1, 5))], D(2024, 1, 1), D(2024, 2, 1)), 10)
        self.assertEqual(cd([(D(2024, 2, 28), D(2024, 3, 1))], D(2024, 2, 1), D(2024, 3, 2)), 3)
