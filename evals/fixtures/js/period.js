'use strict';
// Billing-period helpers. Dates are JS Date objects at UTC midnight.

const DAY = 86400000;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function daysInRange(start, end) {
  // Number of days from start to end, counting both start and end. Requires start <= end.
  return Math.round((end - start) / DAY) + 1;
}

function addMonths(d, n) {
  // Move d forward by n months (n may be negative). If the target month is shorter, use its last day.
  const total = d.getUTCFullYear() * 12 + d.getUTCMonth() + n;
  const y = Math.floor(total / 12);
  const m = total - y * 12;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last)));
}

function isLeap(year) {
  // True for Gregorian leap years: divisible by 4, except centuries, unless divisible by 400.
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function monthBounds(year, month) {
  // Return [firstDay, lastDay] of the month (month is 1 to 12).
  const last = month === 2 && isLeap(year) ? 29 : DAYS_IN_MONTH[month - 1];
  return [new Date(Date.UTC(year, month - 1, 1)), new Date(Date.UTC(year, month - 1, last))];
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  // True if the half-open ranges [aStart, aEnd) and [bStart, bEnd) share at least one day. An empty range shares none.
  return aStart < aEnd && bStart < bEnd && aStart < bEnd && bStart < aEnd;
}

function roundCents(x) {
  // Round a number of cents to an integer. Halves round away from zero: 2.5 -> 3, -2.5 -> -3.
  const a = Math.abs(x);
  const n = Math.floor(a) + (a % 1 >= 0.5 ? 1 : 0);
  return x < 0 && n ? -n : n;
}

function splitCents(total, parts) {
  // Split total cents into `parts` integers that sum to total. The first total % parts parts get one extra cent.
  const base = Math.floor(total / parts);
  const extra = total % parts;
  return Array.from({ length: parts }, (_, i) => base + (i < extra ? 1 : 0));
}

function ageBand(age) {
  // 'minor' for age under 18, 'adult' for 18 through 64, 'senior' for 65 and over.
  if (age < 18) return 'minor';
  if (age < 65) return 'adult';
  return 'senior';
}

class DailyQuota {
  // Allows at most `limit` calls per calendar day; the count starts over when the date changes.
  constructor(limit) {
    this.limit = limit;
    this.day = null;
    this.used = 0;
  }

  allow(today) {
    if (this.day === null || today.getTime() !== this.day.getTime()) {
      this.day = today;
      this.used = 0;
    }
    if (this.used < this.limit) {
      this.used += 1;
      return true;
    }
    return false;
  }
}

function proratedCharge(monthlyCents, start, end) {
  // Charge in cents for start..end (both inclusive, within one month): monthlyCents * days used / days in that month, rounded with roundCents.
  const [first, last] = monthBounds(start.getUTCFullYear(), start.getUTCMonth() + 1);
  return roundCents((monthlyCents * daysInRange(start, end)) / daysInRange(first, last));
}

function quarterOf(d) {
  // Calendar quarter 1..4 of date d (Jan-Mar is 1, Oct-Dec is 4).
  return Math.floor(d.getUTCMonth() / 3) + 1;
}

function weekStart(d) {
  // The Monday of the week that contains d (d itself if it is a Monday).
  const sinceMonday = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - sinceMonday * DAY);
}

function percent(part, whole) {
  // part as a percentage of whole, rounded half up to one decimal. 0 when whole is 0.
  if (whole === 0) return 0;
  return Math.floor((part / whole) * 1000 + 0.5) / 10;
}

function chunk(items, size) {
  // Split items into consecutive arrays of `size`; the last array may be shorter.
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function dedupe(items) {
  // Remove duplicates, keeping the first occurrence of each item and the original order.
  return [...new Set(items)];
}

class RunningAverage {
  // Mean of the most recent `window` values added. value() is 0 before anything is added.
  constructor(window) {
    this.window = window;
    this.buf = [];
  }

  add(x) {
    this.buf.push(x);
    this.buf = this.window > 0 ? this.buf.slice(-this.window) : [];
  }

  value() {
    return this.buf.length ? this.buf.reduce((a, b) => a + b, 0) / this.buf.length : 0;
  }
}

function retryDelays(n, base, cap) {
  // Delays for n retries: base * 2**i for retry i (starting at 0), never more than cap.
  return Array.from({ length: n }, (_, i) => Math.min(base * 2 ** i, cap));
}

function isWeekend(d) {
  // True on Saturday and Sunday.
  return d.getUTCDay() === 0 || d.getUTCDay() === 6;
}

function lastN(items, n) {
  // The last n items, in order. Empty array when n is 0; all items when n exceeds the length.
  return n >= items.length ? [...items] : n === 0 ? [] : items.slice(items.length - n);
}

function safeRatio(a, b) {
  // a / b as a number; 0 when b is 0 (by design, not an error).
  return b ? a / b : 0;
}

module.exports = {
  daysInRange, addMonths, isLeap, monthBounds, overlaps, roundCents, splitCents, ageBand, DailyQuota,
  proratedCharge, quarterOf, weekStart, percent, chunk, dedupe, RunningAverage, retryDelays, isWeekend, lastN, safeRatio,
};
