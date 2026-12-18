'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { addMonths, ageBand, overlaps, roundCents, splitCents } = require('./period.js');
const D = (y, m, d) => new Date(Date.UTC(y, m - 1, d));

test('addMonths plain', () => assert.equal(addMonths(D(2024, 1, 15), 1).getTime(), D(2024, 2, 15).getTime()));
test('overlaps disjoint', () => assert.equal(overlaps(D(2024, 1, 1), D(2024, 1, 3), D(2024, 2, 1), D(2024, 2, 3)), false));
test('ageBand adult', () => assert.equal(ageBand(30), 'adult'));
test('roundCents plain', () => assert.equal(roundCents(2.4), 2));
test('splitCents even', () => assert.deepEqual(splitCents(9, 3), [3, 3, 3]));
