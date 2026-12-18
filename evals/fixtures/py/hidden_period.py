import unittest
from datetime import date as D
from period import *


class days_in_range_(unittest.TestCase):
    def test(self):
        self.assertEqual(days_in_range(D(2024, 1, 1), D(2024, 1, 1)), 1)
        self.assertEqual(days_in_range(D(2024, 1, 1), D(2024, 1, 31)), 31)
        self.assertEqual(days_in_range(D(2024, 2, 28), D(2024, 3, 1)), 3)


class add_months_(unittest.TestCase):
    def test(self):
        self.assertEqual(add_months(D(2024, 1, 31), 1), D(2024, 2, 29))
        self.assertEqual(add_months(D(2023, 1, 31), 1), D(2023, 2, 28))
        self.assertEqual(add_months(D(2024, 3, 31), -1), D(2024, 2, 29))
        self.assertEqual(add_months(D(2024, 11, 30), 3), D(2025, 2, 28))
        self.assertEqual(add_months(D(2024, 1, 15), 12), D(2025, 1, 15))


class month_bounds_(unittest.TestCase):
    def test(self):
        self.assertEqual(month_bounds(2024, 12), (D(2024, 12, 1), D(2024, 12, 31)))
        self.assertEqual(month_bounds(2024, 2), (D(2024, 2, 1), D(2024, 2, 29)))
        self.assertEqual(month_bounds(2023, 2), (D(2023, 2, 1), D(2023, 2, 28)))
        self.assertEqual(month_bounds(2024, 1), (D(2024, 1, 1), D(2024, 1, 31)))


class overlaps_(unittest.TestCase):
    def test(self):
        self.assertFalse(overlaps(D(2024, 1, 1), D(2024, 1, 5), D(2024, 1, 5), D(2024, 1, 9)))
        self.assertFalse(overlaps(D(2024, 1, 5), D(2024, 1, 9), D(2024, 1, 1), D(2024, 1, 5)))
        self.assertTrue(overlaps(D(2024, 1, 1), D(2024, 1, 5), D(2024, 1, 4), D(2024, 1, 9)))
        self.assertTrue(overlaps(D(2024, 1, 1), D(2024, 1, 9), D(2024, 1, 3), D(2024, 1, 4)))
        self.assertTrue(overlaps(D(2024, 1, 1), D(2024, 1, 5), D(2024, 1, 1), D(2024, 1, 5)))
        self.assertFalse(overlaps(D(2024, 1, 3), D(2024, 1, 3), D(2024, 1, 1), D(2024, 1, 9)))


class round_cents_(unittest.TestCase):
    def test(self):
        self.assertEqual(round_cents(2.5), 3)
        self.assertEqual(round_cents(-2.5), -3)
        self.assertEqual(round_cents(3.5), 4)
        self.assertEqual(round_cents(0.5), 1)
        self.assertEqual(round_cents(2.4), 2)
        self.assertEqual(round_cents(2.6), 3)
        self.assertEqual(round_cents(0.49999999999999994), 0)


class split_cents_(unittest.TestCase):
    def test(self):
        self.assertEqual(split_cents(100, 3), [34, 33, 33])
        self.assertEqual(split_cents(10, 5), [2] * 5)
        self.assertEqual(split_cents(1, 3), [1, 0, 0])
        self.assertEqual(split_cents(0, 4), [0, 0, 0, 0])
        self.assertEqual(sum(split_cents(1001, 7)), 1001)


class age_band_(unittest.TestCase):
    def test(self):
        self.assertEqual(age_band(0), "minor")
        self.assertEqual(age_band(17), "minor")
        self.assertEqual(age_band(18), "adult")
        self.assertEqual(age_band(64), "adult")
        self.assertEqual(age_band(65), "senior")
        self.assertEqual(age_band(90), "senior")


class DailyQuota_(unittest.TestCase):
    def test(self):
        q = DailyQuota(2)
        d1, d2 = D(2024, 1, 1), D(2024, 1, 2)
        self.assertEqual([q.allow(d1) for _ in range(3)], [True, True, False])
        self.assertEqual([q.allow(d2) for _ in range(3)], [True, True, False])
        self.assertTrue(q.allow(d1))


class prorated_charge_(unittest.TestCase):
    def test(self):
        self.assertEqual(prorated_charge(3100, D(2024, 1, 1), D(2024, 1, 31)), 3100)
        self.assertEqual(prorated_charge(3100, D(2024, 1, 1), D(2024, 1, 10)), 1000)
        self.assertEqual(prorated_charge(70, D(2023, 2, 1), D(2023, 2, 1)), 3)
        self.assertEqual(prorated_charge(1000, D(2023, 2, 1), D(2023, 2, 15)), 536)


class is_leap_(unittest.TestCase):
    def test(self):
        self.assertTrue(is_leap(2024)); self.assertFalse(is_leap(2023))
        self.assertFalse(is_leap(1900)); self.assertTrue(is_leap(2000)); self.assertFalse(is_leap(2100))


class quarter_of_(unittest.TestCase):
    def test(self):
        self.assertEqual([quarter_of(D(2024, m, 1)) for m in range(1, 13)], [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4])


class week_start_(unittest.TestCase):
    def test(self):
        self.assertEqual(week_start(D(2024, 1, 1)), D(2024, 1, 1))
        self.assertEqual(week_start(D(2024, 1, 7)), D(2024, 1, 1))
        self.assertEqual(week_start(D(2024, 1, 3)), D(2024, 1, 1))
        self.assertEqual(week_start(D(2024, 3, 1)), D(2024, 2, 26))


class percent_(unittest.TestCase):
    def test(self):
        self.assertEqual(percent(1, 3), 33.3)
        self.assertEqual(percent(1, 8), 12.5)
        self.assertEqual(percent(5, 0), 0.0)
        self.assertEqual(percent(1, 2000), 0.1)
        self.assertEqual(percent(2, 3), 66.7)


class chunk_(unittest.TestCase):
    def test(self):
        self.assertEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
        self.assertEqual(chunk([1, 2, 3, 4], 2), [[1, 2], [3, 4]])
        self.assertEqual(chunk([1], 3), [[1]])
        self.assertEqual(chunk([], 3), [])


class dedupe_(unittest.TestCase):
    def test(self):
        self.assertEqual(dedupe([3, 1, 3, 2, 1]), [3, 1, 2])
        self.assertEqual(dedupe(["b", "a", "b"]), ["b", "a"])
        self.assertEqual(dedupe([]), [])


class RunningAverage_(unittest.TestCase):
    def test(self):
        r = RunningAverage(3)
        self.assertEqual(r.value(), 0.0)
        for x in (1, 2, 3, 4):
            r.add(x)
        self.assertEqual(r.value(), 3.0)
        r1 = RunningAverage(1)
        r1.add(5); r1.add(7)
        self.assertEqual(r1.value(), 7.0)
        r0 = RunningAverage(0)
        r0.add(9)
        self.assertEqual(r0.value(), 0.0)


class retry_delays_(unittest.TestCase):
    def test(self):
        self.assertEqual(retry_delays(5, 1, 10), [1, 2, 4, 8, 10])
        self.assertEqual(retry_delays(3, 5, 100), [5, 10, 20])
        self.assertEqual(retry_delays(0, 1, 10), [])
