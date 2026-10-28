const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser, addTransaction } = require('../helpers');

let server;
before(async () => { server = await startServer(); });
after(async () => { await server.close(); });

// A user with a 500.00 budget for October 2026.
async function userWithBudget() {
  const user = await registerUser(server.request);
  const res = await server.request('PUT', '/budgets/2026-10', { token: user.token, body: { amount: '500.00' } });
  assert.equal(res.status, 200);
  return user;
}

async function budgetStatus(token) {
  const res = await server.request('GET', '/stats?month=2026-10', { token });
  return res.body.budget;
}

test('AC4 edge: expenses of 499.99 with a 500.00 budget show no warning', async () => {
  const { token, categories } = await userWithBudget();
  await addTransaction(server.request, token, { type: 'expense', amount: '499.99', date: '2026-10-10', categoryId: categories.Food });
  const budget = await budgetStatus(token);
  assert.equal(budget.amount, '500.00');
  assert.equal(budget.reached, false);
});

test('AC4 edge: expenses of exactly 500.00 show the warning', async () => {
  const { token, categories } = await userWithBudget();
  await addTransaction(server.request, token, { type: 'expense', amount: '499.99', date: '2026-10-10', categoryId: categories.Food });
  await addTransaction(server.request, token, { type: 'expense', amount: '0.01', date: '2026-10-31', categoryId: categories.Food });
  assert.equal((await budgetStatus(token)).reached, true);
});

test('AC4: expenses above the budget show the warning, and saving is not blocked', async () => {
  const { token, categories } = await userWithBudget();
  await addTransaction(server.request, token, { type: 'expense', amount: '600', date: '2026-10-10', categoryId: categories.Rent });
  const more = await server.request('POST', '/transactions', {
    token,
    body: { type: 'expense', amount: '50', date: '2026-10-11', categoryId: categories.Food },
  });
  assert.equal(more.status, 201);
  assert.equal((await budgetStatus(token)).reached, true);
});

test('AC4 edge: income and expenses of other months do not count towards the budget', async () => {
  const { token, categories } = await userWithBudget();
  await addTransaction(server.request, token, { type: 'expense', amount: '100', date: '2026-10-15', categoryId: categories.Food });
  await addTransaction(server.request, token, { type: 'income', amount: '1000', date: '2026-10-15', categoryId: categories.Salary });
  await addTransaction(server.request, token, { type: 'expense', amount: '450', date: '2026-09-30', categoryId: categories.Rent });
  await addTransaction(server.request, token, { type: 'expense', amount: '450', date: '2026-11-01', categoryId: categories.Rent });
  assert.equal((await budgetStatus(token)).reached, false);
});

test('AC4: setting the budget again replaces it, and there is one budget per month', async () => {
  const { token } = await userWithBudget();
  await server.request('PUT', '/budgets/2026-10', { token, body: { amount: '750' } });
  const oct = await server.request('GET', '/budgets/2026-10', { token });
  assert.equal(oct.body.amount, '750.00');
  const nov = await server.request('GET', '/budgets/2026-11', { token });
  assert.equal(nov.status, 404);
  const stats = await server.request('GET', '/stats?month=2026-11', { token });
  assert.equal(stats.body.budget, null);
});

test('AC4 error: a zero, negative or text budget is rejected with 400', async () => {
  const { token } = await registerUser(server.request);
  for (const amount of ['0', '-500', 'abc', '']) {
    const res = await server.request('PUT', '/budgets/2026-10', { token, body: { amount } });
    assert.equal(res.status, 400, `amount ${JSON.stringify(amount)}`);
  }
  const res = await server.request('PUT', '/budgets/2026-13', { token, body: { amount: '100' } });
  assert.equal(res.status, 400);
});
