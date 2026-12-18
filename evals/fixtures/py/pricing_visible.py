import unittest

from pricing import quote


class TestQuote(unittest.TestCase):
    def test_standard_bulk(self):
        self.assertEqual(quote("standard", 100, 10), 800)

    def test_member_small(self):
        self.assertEqual(quote("member", 1, 100), 100)

    def test_unknown(self):
        with self.assertRaises(ValueError):
            quote("nope", 1, 1)


if __name__ == "__main__":
    unittest.main()
