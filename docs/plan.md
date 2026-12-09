# Implementation plan

This plan turns [specification.md](specification.md) into a working first version. It explains the architecture, the data model, the API, and how each acceptance criterion (AC) is verified.

## Technology choices

| Layer | Choice | Why |
|---|---|---|
| Backend | Node.js 22 + Express 5 | Small, widely known, little boilerplate. Express 5 forwards errors thrown in async handlers to the error middleware. |
| Database | SQLite through the built-in `node:sqlite` module | A real relational database (foreign keys, unique indexes, CHECK constraints) stored in a single file. It has no native build step and no separate server, so setup is just `npm install`. |
| Frontend | One HTML page with plain JavaScript and CSS, served by the backend | No build tool and no framework, so every line can be explained in the defence. The charts are CSS bars. |
| Auth | Email + password, password hashed with `crypto.scrypt`, random session token sent as `Authorization: Bearer <token>` | Built into Node, so no extra dependency. Tokens live in a `sessions` table, so logout really invalidates them. |
| Tests | `node:test` (built in) + `fetch` against the app on a random port | No test framework to learn. API tests call the real HTTP endpoints with a real SQLite database. |
| Lint | ESLint 9 (`eslint:recommended`) | Catches unused variables and typos. |

## Project structure

```
src/
  server.js        starts the HTTP server (PORT, DB_PATH env vars)
  app.js           createApp(db): builds the Express app, mounts routes, error handler
  db.js            openDatabase(path): opens SQLite, creates the schema
  money.js         parseAmount() and formatCents(): decimal text <-> integer cents
  validation.js    date/month checks and transaction input validation
  auth.js          password hashing, sessions, requireAuth middleware
  routes/
    auth.js        POST /api/auth/register, /login, /logout, GET /api/auth/me
    categories.js  CRUD for categories (AC8)
    transactions.js CRUD + filtering (AC1, AC2, AC5)
    budgets.js     monthly budget (AC4)
    stats.js       monthly dashboard numbers (AC3, AC4)
public/            index.html, app.js, style.css (the frontend)
test/
  helpers.js       starts an app on a temp database, small request helpers
  unit/            pure functions (money, budget rule)
  api/             one file per acceptance criterion, named acN-*.test.js
```

## Data model

```
users        (id, email UNIQUE NOCASE, password_hash, created_at)
sessions     (token PK, user_id -> users, created_at)
categories   (id, user_id -> users, name)   UNIQUE (user_id, lower(name))
transactions (id, user_id -> users, type CHECK income|expense,
              amount_cents INTEGER CHECK > 0, date 'YYYY-MM-DD',
              category_id -> categories ON DELETE RESTRICT, note, created_at)
budgets      (user_id -> users, month 'YYYY-MM', amount_cents CHECK > 0)  PK (user_id, month)
```

The business rules are checked in the route code, which returns readable error messages. The database constraints are a second line of defence.

## REST API

All endpoints except register and login need a valid token, otherwise **401**. A record of another user gives **404**.

| Method and path | Purpose | Main errors |
|---|---|---|
| `POST /api/auth/register` `{email, password}` | Create account + default categories, returns token | 400 invalid, 409 duplicate email |
| `POST /api/auth/login` | Returns token | 401 wrong credentials |
| `POST /api/auth/logout` | Deletes the session | |
| `GET /api/categories` | Own categories | |
| `POST /api/categories` `{name}` | Create | 400 empty, 409 duplicate (case insensitive) |
| `PUT /api/categories/:id` `{name}` | Rename | 404, 409 |
| `DELETE /api/categories/:id` | Delete if unused | 404, 409 in use |
| `GET /api/transactions?from&to&categoryId` | Filtered list, bounds inclusive | 400 from > to |
| `POST /api/transactions` `{type, amount, date, categoryId, note}` | Create | 400 invalid input |
| `GET/PUT/DELETE /api/transactions/:id` | Read, edit, delete | 400, 404 |
| `GET /api/budgets/:month` / `PUT` `{amount}` / `DELETE` | Monthly budget | 400 |
| `GET /api/stats?month=YYYY-MM` | Income, expenses, balance, per-category totals, budget status | 400 bad month |
Amounts are sent as decimal text (`"1000.00"`) and returned as both `amountCents` (integer) and `amount` (text).

## Acceptance criteria to verification

| AC | Verification | Location |
|---|---|---|
| AC1 Recording | API test | `test/api/ac1-recording.test.js` |
| AC2 Invalid input | API test (each invalid value, nothing saved) + unit test of `parseAmount` + manual UI step | `test/api/ac2-invalid-input.test.js`, `test/unit/money.test.js` |
| AC3 Balance | API test (create, edit, delete sequence) | `test/api/ac3-balance.test.js` |
| AC4 Monthly budget | Boundary API test (499.99 / 500.00 / 500.01, income and other months ignored) + unit test | `test/api/ac4-budget.test.js`, `test/unit/budget.test.js` |
| AC5 Filtering | Boundary API test + error case | `test/api/ac5-filtering.test.js` |
| AC6 Data isolation | API test with two users + 401 checks | `test/api/ac6-isolation.test.js` |
| AC7 Persistence | Integration test that closes and reopens the database file + manual restart steps | `test/api/ac7-persistence.test.js`, [testing.md](testing.md) |
| AC8 Category rules | API test | `test/api/ac8-categories.test.js` |
| Dashboard and charts | Manual steps | [testing.md](testing.md) |

## Faulty / fixed test

A **deliberately injected fault** (clearly labelled, not a real development bug) changes the budget rule from `spent >= budget` to `spent > budget`. The AC4 boundary test at exactly 500.00 fails on the faulty version and passes on the fixed one. The patch and both run outputs are in [fault-demo/](fault-demo/).

## Change request

The first version is tagged `v1.0` in git. The instructor said that no change request will be issued for this project. If a change is made later, it starts from that tag, and regression tests (the existing AC tests, plus a test that opens a database created by v1.0) have to show that behaviour and stored data are preserved.
