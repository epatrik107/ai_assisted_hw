const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser, addTransaction } = require('../helpers');

let server;
before(async () => { server = await startServer(); });
after(async () => { await server.close(); });

async function balance(token, month = '2026-10') {
  const res = await server.request('GET', `/stats?month=${month}`, { token });
  return res.body.balance;
}

test('AC3: balance = income - expenses, and follows edits and deletes (1000 - 300 - 200 = 500 -> 400 -> 600)', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);

  await addTransaction(request, token, { type: 'income', amount: '1000', date: '2026-10-01', categoryId: categories.Salary });
  const rent = await addTransaction(request, token, { type: 'expense', amount: '300', date: '2026-10-02', categoryId: categories.Rent });
  const food = await addTransaction(request, token, { type: 'expense', amount: '200', date: '2026-10-03', categoryId: categories.Food });
  assert.equal(await balance(token), '500.00');

  const edit = await request('PUT', `/transactions/${rent.id}`, {
    token,
    body: { type: 'expense', amount: '400', date: '2026-10-02', categoryId: categories.Rent },
  });
  assert.equal(edit.status, 200);
  assert.equal(await balance(token), '400.00');

  const del = await request('DELETE', `/transactions/${food.id}`, { token });
  assert.equal(del.status, 204);
  assert.equal(await balance(token), '600.00');
});

test('AC3 edge: balance can be negative and other months are not included', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);

  await addTransaction(request, token, { type: 'income', amount: '100', date: '2026-10-01', categoryId: categories.Salary });
  await addTransaction(request, token, { type: 'expense', amount: '250.50', date: '2026-10-31', categoryId: categories.Food });
  await addTransaction(request, token, { type: 'income', amount: '5000', date: '2026-11-01', categoryId: categories.Salary });
  await addTransaction(request, token, { type: 'expense', amount: '70', date: '2026-09-30', categoryId: categories.Food });

  assert.equal(await balance(token, '2026-10'), '-150.50');
  assert.equal(await balance(token, '2026-11'), '5000.00');
  assert.equal(await balance(token, '2026-09'), '-70.00');
});

test('AC3 edge: cents add up exactly (0.10 + 0.20 = 0.30)', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  await addTransaction(request, token, { type: 'income', amount: '0.10', date: '2026-10-01', categoryId: categories.Other });
  await addTransaction(request, token, { type: 'income', amount: '0.20', date: '2026-10-01', categoryId: categories.Other });
  assert.equal(await balance(token), '0.30');
});

test('AC3: statistics per category list income and expenses of the month', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  await addTransaction(request, token, { type: 'expense', amount: '30', date: '2026-10-01', categoryId: categories.Food });
  await addTransaction(request, token, { type: 'expense', amount: '20', date: '2026-10-09', categoryId: categories.Food });
  await addTransaction(request, token, { type: 'expense', amount: '700', date: '2026-10-02', categoryId: categories.Rent });

  const stats = await request('GET', '/stats?month=2026-10', { token });
  const byName = Object.fromEntries(stats.body.byCategory.map((c) => [c.name, c.expenseCents]));
  assert.deepEqual(byName, { Rent: 70000, Food: 5000 });
});

test('AC3 error: an invalid month returns 400', async () => {
  const { token } = await registerUser(server.request);
  const res = await server.request('GET', '/stats?month=2026-13', { token });
  assert.equal(res.status, 400);
});
