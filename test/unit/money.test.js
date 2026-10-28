const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAmount, formatCents } = require('../../src/money');

test('AC2 unit: valid amounts are converted to integer cents', () => {
  assert.equal(parseAmount('1000.00'), 100000);
  assert.equal(parseAmount('1000'), 100000);
  assert.equal(parseAmount('0.01'), 1);
  assert.equal(parseAmount('499.99'), 49999);
  assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount(300), 30000);
  assert.equal(parseAmount(' 20.10 '), 2010);
});

test('AC2 unit: cents are exact, no floating point error (0.1 + 0.2 style sums)', () => {
  // 0.29 * 100 is 28.999999999999996 in floating point; the string parser avoids that.
  assert.equal(parseAmount('0.29'), 29);
  assert.equal(parseAmount('1.15'), 115);
});

test('AC2 unit: invalid amounts are rejected', () => {
  for (const bad of ['0', '0.00', '-50', '', '   ', 'abc', '12.345', '1e3', '1,5', null, undefined, true, '100000000.00']) {
    assert.equal(parseAmount(bad), null, `expected ${JSON.stringify(bad)} to be rejected`);
  }
});

test('AC2 unit: maximum amount 99,999,999.99 is accepted', () => {
  assert.equal(parseAmount('99999999.99'), 9999999999);
});

test('formatCents prints two decimals, also for negative balances', () => {
  assert.equal(formatCents(100000), '1000.00');
  assert.equal(formatCents(5), '0.05');
  assert.equal(formatCents(0), '0.00');
  assert.equal(formatCents(-15050), '-150.50');
});
