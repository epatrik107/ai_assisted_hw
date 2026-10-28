const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser, addTransaction } = require('../helpers');

let server;
before(async () => { server = await startServer(); });
after(async () => { await server.close(); });

test('AC8 error: deleting a category that has transactions is refused with a message', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  await addTransaction(request, token, { type: 'expense', amount: '5', date: '2026-10-01', categoryId: categories.Food });

  const res = await request('DELETE', `/categories/${categories.Food}`, { token });
  assert.equal(res.status, 409);
  assert.match(res.body.error, /cannot be deleted/);

  const still = await request('GET', `/categories/${categories.Food}`, { token });
  assert.equal(still.status, 200);
});

test('AC8: an unused category can be deleted', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  const res = await request('DELETE', `/categories/${categories.Entertainment}`, { token });
  assert.equal(res.status, 204);
  const gone = await request('GET', `/categories/${categories.Entertainment}`, { token });
  assert.equal(gone.status, 404);
});

test('AC8 edge: a category becomes deletable once its last transaction is deleted', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  const tx = await addTransaction(request, token, { type: 'expense', amount: '5', date: '2026-10-01', categoryId: categories.Transport });
  assert.equal((await request('DELETE', `/categories/${categories.Transport}`, { token })).status, 409);
  await request('DELETE', `/transactions/${tx.id}`, { token });
  assert.equal((await request('DELETE', `/categories/${categories.Transport}`, { token })).status, 204);
});

test('AC8 edge: a duplicate category name for the same user is rejected, ignoring case', async () => {
  const { request } = server;
  const { token } = await registerUser(request);
  for (const name of ['Food', 'food', 'FOOD', '  Food  ']) {
    const res = await request('POST', '/categories', { token, body: { name } });
    assert.equal(res.status, 409, `name ${JSON.stringify(name)}`);
  }
  const ok = await request('POST', '/categories', { token, body: { name: 'Groceries' } });
  assert.equal(ok.status, 201);
});

test('AC8 edge: renaming to another existing name is rejected, changing only the case of its own name is allowed', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  const clash = await request('PUT', `/categories/${categories.Food}`, { token, body: { name: 'rent' } });
  assert.equal(clash.status, 409);
  const recase = await request('PUT', `/categories/${categories.Food}`, { token, body: { name: 'FOOD' } });
  assert.equal(recase.status, 200);
  assert.equal(recase.body.name, 'FOOD');
});

test('AC8: two different users may both have a category with the same name', async () => {
  const { request } = server;
  const a = await registerUser(request);
  const b = await registerUser(request);
  assert.equal((await request('POST', '/categories', { token: a.token, body: { name: 'Pets' } })).status, 201);
  assert.equal((await request('POST', '/categories', { token: b.token, body: { name: 'pets' } })).status, 201);
});

test('AC8 error: an empty category name is rejected', async () => {
  const { token } = await registerUser(server.request);
  const res = await server.request('POST', '/categories', { token, body: { name: '   ' } });
  assert.equal(res.status, 400);
});

test('AC8: renaming a category keeps its transactions linked to it', async () => {
  const { request } = server;
  const { token, categories } = await registerUser(request);
  const tx = await addTransaction(request, token, { type: 'expense', amount: '9.99', date: '2026-10-01', categoryId: categories.Food });
  await request('PUT', `/categories/${categories.Food}`, { token, body: { name: 'Groceries' } });
  const read = await request('GET', `/transactions/${tx.id}`, { token });
  assert.equal(read.body.categoryName, 'Groceries');
});
