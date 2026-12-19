'use strict';
// Usage ledger: records metered usage per account and bills it by period.
//
// Billing periods are half-open: a period covers [start, end), so its end date is
// the first day of the next period. Dates are JS Date objects at UTC midnight. All
// amounts are integer cents. `db` is an async database handle with execute,
// executeMany, fetchOne and fetchAll.

const DAY = 86400000;
const PERIOD_DAYS = 30;

function periodStart(anchor, day) {
  // Start of the billing period containing `day`. Periods are PERIOD_DAYS long and the first starts on `anchor`. A day before the anchor throws.
  if (day < anchor) throw new RangeError('day is before the anchor');
  const n = Math.floor(Math.round((day - anchor) / DAY) / PERIOD_DAYS);
  return new Date(anchor.getTime() + n * PERIOD_DAYS * DAY);
}

function periodEnd(anchor, day) {
  // End of the billing period containing `day`: the period is half-open, so this is the first day of the next period, not the last day of this one.
  return new Date(periodStart(anchor, day).getTime() + PERIOD_DAYS * DAY);
}

function prorate(cents, usedDays, periodDays = PERIOD_DAYS) {
  // Charge for `usedDays` of a period priced at `cents`. Rounds down on purpose: rounding must never bill a customer more than the full rate.
  return Math.floor((cents * usedDays) / periodDays);
}

class Ledger {
  constructor(db, notifier = null) {
    this.db = db;
    this.notifier = notifier;
  }

  async getPlan(accountId) {
    // The account's current plan row.
    return this.db.fetchOne('SELECT * FROM plans WHERE account_id = ?', [accountId]);
  }

  async setPlan(accountId, plan) {
    // Switch the account to `plan`. Later getPlan calls return the new plan.
    await this.db.execute('UPDATE plans SET plan = ? WHERE account_id = ?', [plan, accountId]);
  }

  async getRateCard(cardId) {
    // Rate card by id.
    return this.db.fetchOne('SELECT * FROM rate_cards WHERE id = ?', [cardId]);
  }

  async record(accountId, kind, amount, day) {
    // Write one usage event. If the write fails, the error propagates to the caller.
    await this.db.execute('INSERT INTO events (account_id, kind, amount, day) VALUES (?, ?, ?, ?)', [accountId, kind, amount, day.toISOString().slice(0, 10)]);
  }

  async listEvents(accountId) {
    // Events of one account, oldest first.
    return this.db.fetchAll('SELECT * FROM events WHERE account_id = ? ORDER BY created_at', [accountId]);
  }

  async notify(accountId, message) {
    // Send an alert to the account owner.
    if (this.notifier) await this.notifier.send(accountId, message);
  }
}

module.exports = { PERIOD_DAYS, periodStart, periodEnd, prorate, Ledger };
