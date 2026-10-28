const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser, addTransaction } = require('../helpers');

let server;
let user;

before(async () => {
  server = await startServer();
  user = await registerUser(server.request);
  const { Food, Rent } = user.categories;
  // The data set from AC5: 30 Sep, 1 Oct, 31 Oct and 1 Nov 2026 in Food and Rent.
  for (const date of ['2026-09-30', '2026-10-01', '2026-10-31', '2026-11-01']) {
    await addTransaction(server.request, user.token, { type: 'expense', amount: '10', date, categoryId: Food, note: `food ${date}` });
    await addTransaction(server.request, user.token, { type: 'expense', amount: '20', date, categoryId: Rent, note: `rent ${date}` });
  }
});
after(async () => { await server.close(); });

function list(query) {
  return server.request('GET', `/transactions?${query}`, { token: user.token });
}

test('AC5 edge: 1 Oct to 31 Oct with Food lists only the Food items of 1 Oct and 31 Oct (bounds inclusive)', async () => {
  const res = await list(`from=2026-10-01&to=2026-10-31&categoryId=${user.categories.Food}`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.map((t) => t.note), ['food 2026-10-31', 'food 2026-10-01']);
});

test('AC5: a date range without category returns both categories inside the range', async () => {
  const res = await list('from=2026-10-01&to=2026-10-31');
  assert.equal(res.body.length, 4);
  assert.ok(res.body.every((t) => t.date >= '2026-10-01' && t.date <= '2026-10-31'));
});

test('AC5 edge: a one day range (from = to) returns that day only', async () => {
  const res = await list('from=2026-11-01&to=2026-11-01');
  assert.deepEqual(res.body.map((t) => t.date), ['2026-11-01', '2026-11-01']);
});

test('AC5: without filters all transactions are listed, newest first', async () => {
  const res = await list('');
  assert.equal(res.body.length, 8);
  assert.equal(res.body[0].date, '2026-11-01');
  assert.equal(res.body[7].date, '2026-09-30');
});

test('AC5 error: a start date after the end date returns 400 with a message', async () => {
  const res = await list('from=2026-10-31&to=2026-10-01');
  assert.equal(res.status, 400);
  assert.match(res.body.error, /start date/i);
});

test('AC5 error: an invalid date in the filter returns 400', async () => {
  const res = await list('from=2026-10-99');
  assert.equal(res.status, 400);
});
