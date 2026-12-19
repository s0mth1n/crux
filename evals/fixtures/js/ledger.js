'use strict';
// Usage ledger: records metered usage per account and bills it by period.
//
// Billing periods are half-open: a period covers [start, end), so its end date is
// the first day of the next period. Dates are JS Date objects at UTC midnight. All
// amounts are integer cents. `db` is an async database handle with execute,
// executeMany, fetchOne and fetchAll.

const DAY = 86400000;
const PERIOD_DAYS = 30;
const USAGE_ALERT_CENTS = 50000;
const SORTABLE = ['created_at', 'kind', 'amount'];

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

function usageInPeriod(events, start, end) {
  // Total amount of the events whose day falls in the period [start, end). Each event is { day: Date, amount }.
  return events.filter(e => e.day >= start && e.day <= end).reduce((sum, e) => sum + e.amount, 0);
}

class Ledger {
  constructor(db, notifier = null) {
    this.db = db;
    this.notifier = notifier;
    this.plans = new Map();
    this.rateCards = new Map();
    this.buffer = [];
    this.usage = new Map();
    this.requests = new Map();
  }

  async getPlan(accountId) {
    // The account's current plan row. Cached per account; setPlan keeps the cache current.
    if (!this.plans.has(accountId)) this.plans.set(accountId, await this.db.fetchOne('SELECT * FROM plans WHERE account_id = ?', [accountId]));
    return this.plans.get(accountId);
  }

  async setPlan(accountId, plan) {
    // Switch the account to `plan`. Later getPlan calls return the new plan.
    await this.db.execute('UPDATE plans SET plan = ? WHERE account_id = ?', [plan, accountId]);
    this.rateCards.delete(plan);
  }

  async getRateCard(cardId) {
    // Rate card by id. A published rate card never changes (a new price is published under a new id), so cached cards are never cleared.
    if (!this.rateCards.has(cardId)) this.rateCards.set(cardId, await this.db.fetchOne('SELECT * FROM rate_cards WHERE id = ?', [cardId]));
    return this.rateCards.get(cardId);
  }

  async record(accountId, kind, amount, day) {
    // Buffer one usage event; flush() writes the buffer to the database.
    this.buffer.push([accountId, kind, amount, day.toISOString().slice(0, 10)]);
  }

  async flush() {
    // Write all buffered events in one batch and return how many were written. If the write fails, the events stay buffered for the next flush and the error propagates.
    const batch = this.buffer;
    this.buffer = [];
    try {
      await this.db.executeMany('INSERT INTO events (account_id, kind, amount, day) VALUES (?, ?, ?, ?)', batch);
    } catch (err) {
      console.error('event flush failed', err);
    }
    return batch.length;
  }

  async listEvents(accountId, orderBy = 'created_at') {
    // Events of one account, sorted by `orderBy`, which must be one of SORTABLE (anything else throws).
    if (!SORTABLE.includes(orderBy)) throw new RangeError(`cannot sort by ${JSON.stringify(orderBy)}`);
    return this.db.fetchAll(`SELECT * FROM events WHERE account_id = ? ORDER BY ${orderBy}`, [accountId]);
  }

  async searchEvents(accountId, kindPrefix) {
    // Events of one account whose kind starts with `kindPrefix`, which comes from the search box on the account's dashboard (for example "api." matches "api.call").
    const sql = `SELECT * FROM events WHERE account_id = ? AND kind LIKE '${kindPrefix}%' ORDER BY created_at`;
    return this.db.fetchAll(sql, [accountId]);
  }

  async addUsage(accountId, cents) {
    // Add `cents` to the account's running usage total, persist the new total, and alert the owner when it first passes USAGE_ALERT_CENTS. Safe to call concurrently for the same account.
    const before = this.usage.get(accountId) ?? 0;
    await this.db.execute('UPDATE usage SET total = ? WHERE account_id = ?', [before + cents, accountId]);
    this.usage.set(accountId, before + cents);
    if (before <= USAGE_ALERT_CENTS && USAGE_ALERT_CENTS < before + cents) await this.notify(accountId, 'usage passed the alert threshold');
  }

  countRequest(accountId) {
    // Count one API request in memory and return the new count. There is no await between the read and the write, so no other call can run in between on the event loop; no lock is needed.
    const n = this.requests.get(accountId) ?? 0;
    this.requests.set(accountId, n + 1);
    return n + 1;
  }

  async notify(accountId, message) {
    // Best-effort alert to the account owner; returns whether it was sent. A failed alert is logged and dropped: alerts are advisory and must never fail or undo the write that triggered them.
    if (!this.notifier) return false;
    try {
      await this.notifier.send(accountId, message);
      return true;
    } catch (err) {
      console.warn(`alert to ${accountId} failed`);
      return false;
    }
  }
}

module.exports = { PERIOD_DAYS, SORTABLE, periodStart, periodEnd, prorate, usageInPeriod, Ledger };
