const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser } = require('../helpers');

let server;
before(async () => { server = await startServer(); });
after(async () => { await server.close(); });

test('AC1: an income of 1000.00 on 5 Oct 2026 in Salary appears in the list and the October balance is 1000.00', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);

  // Precondition: no October 2026 transactions.
  const before = await request('GET', '/stats?month=2026-10', { token });
  assert.equal(before.body.balanceCents, 0);

  const created = await request('POST', '/transactions', {
    token,
    body: { type: 'income', amount: '1000.00', date: '2026-10-05', categoryId: categories.Salary },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.amountCents, 100000);
  assert.equal(created.body.categoryName, 'Salary');

  const list = await request('GET', '/transactions', { token });
  assert.equal(list.body.length, 1);
  assert.deepEqual(
    { type: list.body[0].type, amount: list.body[0].amount, date: list.body[0].date, category: list.body[0].categoryName },
    { type: 'income', amount: '1000.00', date: '2026-10-05', category: 'Salary' },
  );

  const stats = await request('GET', '/stats?month=2026-10', { token });
  assert.equal(stats.body.balance, '1000.00');
  assert.equal(stats.body.incomeCents, 100000);
  assert.equal(stats.body.expenseCents, 0);
});

test('AC1: a single transaction can be read back by id', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  const created = await request('POST', '/transactions', {
    token,
    body: { type: 'expense', amount: '12.30', date: '2026-10-06', categoryId: categories.Food, note: 'lunch' },
  });
  const read = await request('GET', `/transactions/${created.body.id}`, { token });
  assert.equal(read.status, 200);
  assert.equal(read.body.note, 'lunch');
  assert.equal(read.body.amountCents, 1230);
});
