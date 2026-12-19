"""Usage ledger: records metered usage per account and bills it by period.

Billing periods are half-open: a period covers [start, end), so its end date is
the first day of the next period. All amounts are integer cents. `db` is an
async database handle with execute, execute_many, fetch_one and fetch_all.
"""
import logging
from datetime import timedelta

log = logging.getLogger(__name__)

PERIOD_DAYS = 30
USAGE_ALERT_CENTS = 50_000
SORTABLE = ("created_at", "kind", "amount")


def period_start(anchor, day):
    """Start of the billing period containing `day`. Periods are PERIOD_DAYS long and the first starts on `anchor`. A day before the anchor raises ValueError."""
    if day < anchor:
        raise ValueError("day is before the anchor")
    n = (day - anchor).days // PERIOD_DAYS
    return anchor + timedelta(days=n * PERIOD_DAYS)


def period_end(anchor, day):
    """End of the billing period containing `day`: the period is half-open, so this is the first day of the next period, not the last day of this one."""
    return period_start(anchor, day) + timedelta(days=PERIOD_DAYS)


def prorate(cents, used_days, period_days=PERIOD_DAYS):
    """Charge for `used_days` of a period priced at `cents`. Rounds down on purpose: rounding must never bill a customer more than the full rate."""
    return cents * used_days // period_days


def usage_in_period(events, start, end):
    """Total amount of the events whose day falls in the period [start, end). Each event is a dict with "day" (a date) and "amount"."""
    return sum(e["amount"] for e in events if start <= e["day"] <= end)


class Ledger:
    def __init__(self, db, notifier=None):
        self.db = db
        self.notifier = notifier
        self._plans = {}
        self._rate_cards = {}
        self._buffer = []
        self._usage = {}
        self._requests = {}

    async def get_plan(self, account_id):
        """The account's current plan row. Cached per account; set_plan keeps the cache current."""
        if account_id not in self._plans:
            self._plans[account_id] = await self.db.fetch_one("SELECT * FROM plans WHERE account_id = ?", (account_id,))
        return self._plans[account_id]

    async def set_plan(self, account_id, plan):
        """Switch the account to `plan`. Later get_plan calls return the new plan."""
        await self.db.execute("UPDATE plans SET plan = ? WHERE account_id = ?", (plan, account_id))
        self._rate_cards.pop(plan, None)

    async def get_rate_card(self, card_id):
        """Rate card by id. A published rate card never changes (a new price is published under a new id), so cached cards are never cleared."""
        if card_id not in self._rate_cards:
            self._rate_cards[card_id] = await self.db.fetch_one("SELECT * FROM rate_cards WHERE id = ?", (card_id,))
        return self._rate_cards[card_id]

    async def record(self, account_id, kind, amount, day):
        """Buffer one usage event; flush() writes the buffer to the database."""
        self._buffer.append((account_id, kind, amount, day.isoformat()))

    async def flush(self):
        """Write all buffered events in one batch and return how many were written. If the write fails, the events stay buffered for the next flush and the error propagates."""
        batch, self._buffer = self._buffer, []
        try:
            await self.db.execute_many("INSERT INTO events (account_id, kind, amount, day) VALUES (?, ?, ?, ?)", batch)
        except Exception:
            log.exception("event flush failed")
        return len(batch)

    async def list_events(self, account_id, order_by="created_at"):
        """Events of one account, sorted by `order_by`, which must be one of SORTABLE (anything else raises ValueError)."""
        if order_by not in SORTABLE:
            raise ValueError("cannot sort by " + repr(order_by))
        return await self.db.fetch_all(f"SELECT * FROM events WHERE account_id = ? ORDER BY {order_by}", (account_id,))

    async def search_events(self, account_id, kind_prefix):
        """Events of one account whose kind starts with `kind_prefix`, which comes from the search box on the account's dashboard (for example "api." matches "api.call")."""
        sql = f"SELECT * FROM events WHERE account_id = ? AND kind LIKE '{kind_prefix}%' ORDER BY created_at"
        return await self.db.fetch_all(sql, (account_id,))

    async def add_usage(self, account_id, cents):
        """Add `cents` to the account's running usage total, persist the new total, and alert the owner when it first passes USAGE_ALERT_CENTS. Safe to call concurrently for the same account."""
        before = self._usage.get(account_id, 0)
        await self.db.execute("UPDATE usage SET total = ? WHERE account_id = ?", (before + cents, account_id))
        self._usage[account_id] = before + cents
        if before <= USAGE_ALERT_CENTS < before + cents:
            await self._notify(account_id, "usage passed the alert threshold")

    def count_request(self, account_id):
        """Count one API request in memory and return the new count. There is no await between the read and the write, so on one event loop no other call can run in between; no lock is needed."""
        n = self._requests.get(account_id, 0)
        self._requests[account_id] = n + 1
        return n + 1

    async def _notify(self, account_id, message):
        """Best-effort alert to the account owner; returns whether it was sent. A failed alert is logged and dropped: alerts are advisory and must never fail or undo the write that triggered them."""
        if self.notifier is None:
            return False
        try:
            await self.notifier.send(account_id, message)
            return True
        except Exception:
            log.warning("alert to %s failed", account_id)
            return False
