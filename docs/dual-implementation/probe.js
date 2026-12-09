// Sends the same edge case requests to an AC5 implementation and prints the answers.
// These cases are not covered by the six AC5 tests.
// Usage: node docs/dual-implementation/probe.js [project folder, default: current folder]
/* global require, process, console */
const path = require('node:path');

const root = path.resolve(process.argv[2] || '.');
const { startServer, registerUser, addTransaction } = require(path.join(root, 'test/helpers'));

async function main() {
  const { request, close } = await startServer();
  const a = await registerUser(request, 'a@example.com');
  const b = await registerUser(request, 'b@example.com');
  for (const user of [a, b]) {
    await addTransaction(request, user.token, {
      type: 'expense', amount: '10', date: '2026-10-01', categoryId: user.categories.Food,
    });
  }

  // Every request is sent by user B, who owns exactly one transaction.
  const queries = [
    '?from=&to=&categoryId=',
    `?categoryId=${a.categories.Food}`, // a category of user A
    '?categoryId=abc',
    '?categoryId=1.5',
    '?categoryId=-1',
    '?categoryId=1e3',
    '?categoryId=%20',
    '?from=2026-02-30',
    '?from=2026-10-01&from=2026-10-02',
    '?from=2026-10-01%27%20OR%201=1',
  ];
  for (const query of queries) {
    const res = await request('GET', `/transactions${query}`, { token: b.token });
    const answer = res.status === 200 ? `${res.body.length} item(s)` : res.body.error;
    console.log(`${res.status}  ${query.padEnd(34)} ${answer}`);
  }
  await close();
}

main();
