const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isBudgetReached } = require('../../src/budget');

test('AC4 unit: 499.99 of a 500.00 budget is not reached', () => {
  assert.equal(isBudgetReached(49999, 50000), false);
});

test('AC4 unit: exactly 500.00 of a 500.00 budget is reached (boundary)', () => {
  assert.equal(isBudgetReached(50000, 50000), true);
});

test('AC4 unit: above the budget is reached', () => {
  assert.equal(isBudgetReached(50001, 50000), true);
});

test('AC4 unit: without a budget there is never a warning', () => {
  assert.equal(isBudgetReached(100000, null), false);
});
