const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, registerUser, addTransaction } = require('../helpers');

let server;
let user;
before(async () => {
  server = await startServer();
  user = await registerUser(server.request);
});
after(async () => { await server.close(); });

function validBody() {
  return { type: 'expense', amount: '10.00', date: '2026-10-05', categoryId: user.categories.Food };
}

async function countTransactions() {
  const list = await server.request('GET', '/transactions', { token: user.token });
  return list.body.length;
}

const invalidAmounts = [
  ['zero', '0'],
  ['minus 50', '-50'],
  ['empty', ''],
  ['text "abc"', 'abc'],
  ['more than 2 decimals', '1.234'],
  ['above the maximum', '100000000.00'],
];

for (const [label, amount] of invalidAmounts) {
  test(`AC2: amount ${label} returns 400 with a message and saves nothing`, async () => {
    const countBefore = await countTransactions();
    const res = await server.request('POST', '/transactions', {
      token: user.token,
      body: { ...validBody(), amount },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.fields.amount, 'expected an error message for the amount field');
    assert.equal(await countTransactions(), countBefore);
  });
}

for (const field of ['type', 'amount', 'date', 'categoryId']) {
  test(`AC2: missing ${field} returns 400 with a message and saves nothing`, async () => {
    const body = validBody();
    delete body[field];
    const countBefore = await countTransactions();
    const res = await server.request('POST', '/transactions', { token: user.token, body });
    assert.equal(res.status, 400);
    assert.ok(res.body.fields[field], `expected an error message for ${field}`);
    assert.equal(await countTransactions(), countBefore);
  });
}

test('AC2: an impossible date (2026-02-30) and an unknown type are rejected', async () => {
  const res = await server.request('POST', '/transactions', {
    token: user.token,
    body: { ...validBody(), date: '2026-02-30', type: 'transfer' },
  });
  assert.equal(res.status, 400);
  assert.ok(res.body.fields.date);
  assert.ok(res.body.fields.type);
});

test('AC2: editing with an invalid amount returns 400 and keeps the old value', async () => {
  const tx = await addTransaction(server.request, user.token, validBody());
  const res = await server.request('PUT', `/transactions/${tx.id}`, {
    token: user.token,
    body: { ...validBody(), amount: 'abc' },
  });
  assert.equal(res.status, 400);
  const read = await server.request('GET', `/transactions/${tx.id}`, { token: user.token });
  assert.equal(read.body.amount, '10.00');
});

test('AC2: a malformed JSON body returns 400 and saves nothing', async () => {
  const countBefore = await countTransactions();
  const res = await fetch(`${server.baseUrl}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}` },
    body: '{"type": "expense", "amount": ',
  });
  assert.equal(res.status, 400);
  assert.equal(await countTransactions(), countBefore);
});
