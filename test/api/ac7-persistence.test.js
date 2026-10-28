const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startServer, registerUser, addTransaction } = require('../helpers');

test('AC7: after restarting the backend and the database, data and balance are the same', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finance-ac7-'));
  const dbFile = path.join(dir, 'finance.db');

  // First run: save a category, transactions and a budget.
  let server = await startServer(dbFile);
  const { token, categories } = await registerUser(server.request, 'persist@example.com');
  const created = await server.request('POST', '/categories', { token, body: { name: 'Travel' } });
  await addTransaction(server.request, token, { type: 'income', amount: '1000', date: '2026-10-01', categoryId: categories.Salary });
  await addTransaction(server.request, token, { type: 'expense', amount: '250.75', date: '2026-10-02', categoryId: created.body.id });
  await server.request('PUT', '/budgets/2026-10', { token, body: { amount: '200' } });
  const statsBefore = (await server.request('GET', '/stats?month=2026-10', { token })).body;
  const listBefore = (await server.request('GET', '/transactions', { token })).body;

  // Stop the HTTP server and close the database file.
  await server.close();

  // Second run: a brand new app and database connection on the same file.
  server = await startServer(dbFile);
  try {
    const login = await server.request('POST', '/auth/login', {
      body: { email: 'persist@example.com', password: 'password123' },
    });
    assert.equal(login.status, 200);
    const newToken = login.body.token;

    // The session token from before the restart also still works.
    assert.equal((await server.request('GET', '/transactions', { token })).status, 200);

    const statsAfter = (await server.request('GET', '/stats?month=2026-10', { token: newToken })).body;
    const listAfter = (await server.request('GET', '/transactions', { token: newToken })).body;
    const catsAfter = (await server.request('GET', '/categories', { token: newToken })).body;

    assert.deepEqual(listAfter, listBefore);
    assert.deepEqual(statsAfter, statsBefore);
    assert.equal(statsAfter.balance, '749.25');
    assert.equal(statsAfter.budget.amount, '200.00');
    assert.equal(statsAfter.budget.reached, true);
    assert.ok(catsAfter.some((c) => c.name === 'Travel'));
  } finally {
    await server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
