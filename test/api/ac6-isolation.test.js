const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser, addTransaction } = require('../helpers');

let server;
let alice;
let bob;
let aliceTx;

before(async () => {
  server = await startServer();
  alice = await registerUser(server.request, 'alice@example.com');
  bob = await registerUser(server.request, 'bob@example.com');
  aliceTx = await addTransaction(server.request, alice.token, {
    type: 'expense', amount: '123.45', date: '2026-10-05', categoryId: alice.categories.Food, note: 'alice private',
  });
  await server.request('PUT', '/budgets/2026-10', { token: alice.token, body: { amount: '100' } });
});
after(async () => { await server.close(); });

test('AC6 unauthorised: user B gets 404 when reading, editing or deleting a transaction of user A', async () => {
  const { request } = server;
  const read = await request('GET', `/transactions/${aliceTx.id}`, { token: bob.token });
  assert.equal(read.status, 404);

  const edit = await request('PUT', `/transactions/${aliceTx.id}`, {
    token: bob.token,
    body: { type: 'income', amount: '1', date: '2026-10-05', categoryId: bob.categories.Food },
  });
  assert.equal(edit.status, 404);

  const del = await request('DELETE', `/transactions/${aliceTx.id}`, { token: bob.token });
  assert.equal(del.status, 404);

  // A's data is unchanged.
  const own = await request('GET', `/transactions/${aliceTx.id}`, { token: alice.token });
  assert.equal(own.status, 200);
  assert.equal(own.body.amount, '123.45');
  assert.equal(own.body.type, 'expense');
});

test('AC6 unauthorised: user B gets 404 when reading, renaming or deleting a category of user A', async () => {
  const { request } = server;
  const id = alice.categories.Rent;
  assert.equal((await request('GET', `/categories/${id}`, { token: bob.token })).status, 404);
  assert.equal((await request('PUT', `/categories/${id}`, { token: bob.token, body: { name: 'Hacked' } })).status, 404);
  assert.equal((await request('DELETE', `/categories/${id}`, { token: bob.token })).status, 404);

  const own = await request('GET', `/categories/${id}`, { token: alice.token });
  assert.equal(own.body.name, 'Rent');
});

test('AC6 unauthorised: user B cannot put a transaction into a category of user A', async () => {
  const res = await server.request('POST', '/transactions', {
    token: bob.token,
    body: { type: 'expense', amount: '5', date: '2026-10-05', categoryId: alice.categories.Food },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.fields.categoryId);
});

test('AC6: lists and statistics of B never contain data of A', async () => {
  const { request } = server;
  const txs = await request('GET', '/transactions', { token: bob.token });
  assert.deepEqual(txs.body, []);

  const cats = await request('GET', '/categories', { token: bob.token });
  const aliceIds = Object.values(alice.categories);
  assert.ok(cats.body.every((c) => !aliceIds.includes(c.id)));

  const stats = await request('GET', '/stats?month=2026-10', { token: bob.token });
  assert.equal(stats.body.expenseCents, 0);
  assert.deepEqual(stats.body.byCategory, []);
  assert.equal(stats.body.budget, null);
});

test('AC6 unauthorised: requests without login (or with a bad token) get 401', async () => {
  const { request } = server;
  const paths = [
    ['GET', '/transactions'],
    ['POST', '/transactions'],
    ['GET', `/transactions/${aliceTx.id}`],
    ['DELETE', `/transactions/${aliceTx.id}`],
    ['GET', '/categories'],
    ['GET', '/stats?month=2026-10'],
    ['PUT', '/budgets/2026-10'],
  ];
  for (const [method, path] of paths) {
    const res = await request(method, path);
    assert.equal(res.status, 401, `${method} ${path}`);
  }
  const bad = await request('GET', '/transactions', { token: 'not-a-real-token' });
  assert.equal(bad.status, 401);
});

test('AC6: after logout the old token gets 401', async () => {
  const { request } = server;
  const user = await registerUser(request);
  assert.equal((await request('POST', '/auth/logout', { token: user.token })).status, 204);
  assert.equal((await request('GET', '/transactions', { token: user.token })).status, 401);
});

test('Accounts: duplicate email (any case) is rejected, short password is rejected, wrong password gets 401', async () => {
  const { request } = server;
  const dup = await request('POST', '/auth/register', { body: { email: 'ALICE@example.com', password: 'password123' } });
  assert.equal(dup.status, 409);

  const short = await request('POST', '/auth/register', { body: { email: 'new@example.com', password: 'short' } });
  assert.equal(short.status, 400);

  const wrong = await request('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'wrongpassword' } });
  assert.equal(wrong.status, 401);

  const ok = await request('POST', '/auth/login', { body: { email: 'alice@example.com', password: 'password123' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
});

test('Accounts: passwords are stored hashed, not in plain text', () => {
  const row = server.db.prepare('SELECT password_hash FROM users WHERE email = ?').get('alice@example.com');
  assert.notEqual(row.password_hash, 'password123');
  assert.ok(!row.password_hash.includes('password123'));
});
