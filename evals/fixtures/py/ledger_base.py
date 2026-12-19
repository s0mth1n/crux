"""Usage ledger: records metered usage per account and bills it by period.

Billing periods are half-open: a period covers [start, end), so its end date is
the first day of the next period. All amounts are integer cents. `db` is an
async database handle with execute, execute_many, fetch_one and fetch_all.
"""
import logging
from datetime import timedelta

log = logging.getLogger(__name__)

PERIOD_DAYS = 30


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


class Ledger:
    def __init__(self, db, notifier=None):
        self.db = db
        self.notifier = notifier

    async def get_plan(self, account_id):
        """The account's current plan row."""
        return await self.db.fetch_one("SELECT * FROM plans WHERE account_id = ?", (account_id,))

    async def set_plan(self, account_id, plan):
        """Switch the account to `plan`. Later get_plan calls return the new plan."""
        await self.db.execute("UPDATE plans SET plan = ? WHERE account_id = ?", (plan, account_id))

    async def get_rate_card(self, card_id):
        """Rate card by id."""
        return await self.db.fetch_one("SELECT * FROM rate_cards WHERE id = ?", (card_id,))

    async def record(self, account_id, kind, amount, day):
        """Write one usage event. If the write fails, the error propagates to the caller."""
        await self.db.execute(
            "INSERT INTO events (account_id, kind, amount, day) VALUES (?, ?, ?, ?)",
            (account_id, kind, amount, day.isoformat()),
        )

    async def list_events(self, account_id):
        """Events of one account, oldest first."""
        return await self.db.fetch_all("SELECT * FROM events WHERE account_id = ? ORDER BY created_at", (account_id,))

    async def _notify(self, account_id, message):
        """Send an alert to the account owner."""
        if self.notifier is not None:
            await self.notifier.send(account_id, message)
