'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { quote } = require('./pricing.js');

test('standard bulk', () => assert.equal(quote('standard', 100, 10), 800));
test('member small', () => assert.equal(quote('member', 1, 100), 100));
test('unknown kind throws', () => assert.throws(() => quote('nope', 1, 1), /unknown kind/));
