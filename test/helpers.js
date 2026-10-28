const { openDatabase } = require('../src/db');
const { createApp } = require('../src/app');

// Starts the real app on a random free port with its own database.
// dbPath defaults to an in-memory database that disappears after the test.
async function startServer(dbPath = ':memory:') {
  const db = openDatabase(dbPath);
  const app = createApp(db);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://localhost:${server.address().port}/api`;

  // Sends a JSON request and returns { status, body }.
  async function request(method, path, { token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(baseUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }

  async function close() {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }

  return { request, close, db, baseUrl };
}

let userCounter = 0;

// Registers a fresh user and returns { token, categories } where categories maps
// a category name to its id, e.g. categories.Food.
async function registerUser(request, email) {
  userCounter += 1;
  const res = await request('POST', '/auth/register', {
    body: { email: email || `user${userCounter}@example.com`, password: 'password123' },
  });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  const token = res.body.token;
  const list = await request('GET', '/categories', { token });
  const categories = Object.fromEntries(list.body.map((c) => [c.name, c.id]));
  return { token, categories };
}

// Creates a transaction and fails loudly if the API rejects it.
async function addTransaction(request, token, data) {
  const res = await request('POST', '/transactions', { token, body: data });
  if (res.status !== 201) throw new Error(`add transaction failed: ${JSON.stringify(res.body)}`);
  return res.body;
}

module.exports = { startServer, registerUser, addTransaction };
