"""Billing-period helpers. All dates are datetime.date."""
import calendar
import math
from datetime import date, timedelta


def days_in_range(start, end):
    """Number of days from start to end, counting both start and end. Requires start <= end."""
    return (end - start).days + 1


def add_months(d, n):
    """Move d forward by n months (n may be negative). If the target month is shorter, use its last day."""
    m = d.month - 1 + n
    y = d.year + m // 12
    m = m % 12 + 1
    return date(y, m, min(d.day, calendar.monthrange(y, m)[1]))


def month_bounds(year, month):
    """Return (first_day, last_day) of the month."""
    first = date(year, month, 1)
    nxt = date(year + month // 12, month % 12 + 1, 1)
    return first, nxt - timedelta(days=1)


def overlaps(a_start, a_end, b_start, b_end):
    """True if the half-open ranges [a_start, a_end) and [b_start, b_end) share at least one day. An empty range shares none."""
    return a_start < a_end and b_start < b_end and a_start < b_end and b_start < a_end


def round_cents(x):
    """Round a float number of cents to an int. Halves round away from zero: 2.5 -> 3, -2.5 -> -3."""
    return (int(abs(x)) + (abs(x) % 1 >= 0.5)) * (1 if x >= 0 else -1)


def split_cents(total, parts):
    """Split total cents into `parts` ints that sum to total. The first total % parts parts get one extra cent."""
    base, extra = divmod(total, parts)
    return [base + (1 if i < extra else 0) for i in range(parts)]


def age_band(age):
    """'minor' for age under 18, 'adult' for 18 through 64, 'senior' for 65 and over."""
    if age < 18:
        return "minor"
    if age < 65:
        return "adult"
    return "senior"


class DailyQuota:
    """Allows at most `limit` calls per calendar day; the count starts over when the date changes."""

    def __init__(self, limit):
        self.limit = limit
        self.day = None
        self.used = 0

    def allow(self, today):
        if today != self.day:
            self.day = today
            self.used = 0
        if self.used < self.limit:
            self.used += 1
            return True
        return False


def prorated_charge(monthly_cents, start, end):
    """Charge in cents for start..end (both inclusive, within one month): monthly_cents * days used / days in that month, rounded with round_cents."""
    first, last = month_bounds(start.year, start.month)
    return round_cents(monthly_cents * days_in_range(start, end) / days_in_range(first, last))


def is_leap(year):
    """True for Gregorian leap years: divisible by 4, except centuries, unless divisible by 400."""
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)


def quarter_of(d):
    """Calendar quarter 1..4 of date d (Jan-Mar is 1, Oct-Dec is 4)."""
    return (d.month - 1) // 3 + 1


def week_start(d):
    """The Monday of the week that contains d (d itself if it is a Monday)."""
    return d - timedelta(days=d.weekday())


def percent(part, whole):
    """part as a percentage of whole, rounded half up to one decimal. 0.0 when whole is 0."""
    if whole == 0:
        return 0.0
    return math.floor(part / whole * 1000 + 0.5) / 10


def chunk(items, size):
    """Split items into consecutive lists of `size`; the last list may be shorter."""
    return [items[i:i + size] for i in range(0, len(items), size)]


def dedupe(items):
    """Remove duplicates, keeping the first occurrence of each item and the original order."""
    return list(dict.fromkeys(items))


class RunningAverage:
    """Mean of the most recent `window` values added. value() is 0.0 before anything is added."""

    def __init__(self, window):
        self.window = window
        self.buf = []

    def add(self, x):
        self.buf.append(x)
        self.buf = self.buf[-self.window:] if self.window > 0 else []

    def value(self):
        return sum(self.buf) / len(self.buf) if self.buf else 0.0


def retry_delays(n, base, cap):
    """Delays for n retries: base * 2**i for retry i (starting at 0), never more than cap."""
    return [min(base * 2 ** i, cap) for i in range(n)]


def is_weekend(d):
    """True on Saturday and Sunday."""
    return d.weekday() >= 5


def last_n(items, n):
    """The last n items, in order. Empty list when n is 0; all items when n exceeds the length."""
    return items[len(items) - n:] if 0 < n < len(items) else (list(items) if n else [])


def safe_ratio(a, b):
    """a / b as a float; 0.0 when b is 0 (by design, not an error)."""
    return a / b if b else 0.0
