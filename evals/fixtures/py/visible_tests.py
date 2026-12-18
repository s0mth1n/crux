import unittest
from datetime import date

from period import add_months, age_band, overlaps, round_cents, split_cents


class TestPeriod(unittest.TestCase):
    def test_add_months_plain(self):
        self.assertEqual(add_months(date(2024, 1, 15), 1), date(2024, 2, 15))

    def test_overlaps_disjoint(self):
        self.assertFalse(overlaps(date(2024, 1, 1), date(2024, 1, 3), date(2024, 2, 1), date(2024, 2, 3)))

    def test_age_band_adult(self):
        self.assertEqual(age_band(30), "adult")

    def test_round_cents_plain(self):
        self.assertEqual(round_cents(2.4), 2)

    def test_split_cents_even(self):
        self.assertEqual(split_cents(9, 3), [3, 3, 3])


if __name__ == "__main__":
    unittest.main()
