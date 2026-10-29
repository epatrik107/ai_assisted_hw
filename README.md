# Personal Finance and Expense Tracker

Homework for the BME MSc course **AI Assisted Software Development** (2026).

A web application where users record income and expenses, group them into categories, set a monthly budget and follow their finances on a dashboard. Browser frontend, REST API backend (Node.js + Express) and a relational database (SQLite).

- Specification and acceptance criteria AC1 to AC8: [docs/specification.md](docs/specification.md)
- Implementation plan, data model and API: [docs/plan.md](docs/plan.md)
- Testing (AC mapping, manual steps): [docs/testing.md](docs/testing.md)
- Faulty / fixed test demonstration: [docs/fault-demo/](docs/fault-demo/README.md)
- **AI usage and decision cases: [docs/ai-usage.md](docs/ai-usage.md)**
- Instructions for AI tools: [AGENTS.md](AGENTS.md)

## Setup

Requirements: **Node.js 22.13 or newer** (`node -v`). Nothing else: the database is a file created on first start.

```bash
npm install
npm start
```

Open http://localhost:3000, register an account and start adding transactions. Six default categories (Salary, Food, Rent, Transport, Entertainment, Other) are created for every new account.

| Environment variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `DB_PATH` | `data/finance.db` | SQLite database file |

## Tests

```bash
npm test          # all tests (unit + API), currently 58
npm run lint      # ESLint
npm run test:one -- test/api/ac4-budget.test.js   # a single file
```

Test names start with the acceptance criterion they verify (`AC1: ...`, `AC4 edge: ...`, `AC6 unauthorised: ...`). The mapping of every AC to its tests and the manual steps for the dashboard are in [docs/testing.md](docs/testing.md).

## Features

- Register, log in, log out (email + password, hashed with scrypt)
- Add, edit, delete income and expense transactions with category, date and note
- Create, rename and delete categories (used categories are protected, names unique ignoring case)
- Monthly budget with a warning when expenses reach it
- Dashboard per month: income, expenses, balance, expenses per category chart, budget progress
- Filter the transaction list by date range and category

## Project structure

```
src/          backend (Express app, routes, database, business rules)
public/       frontend (HTML, plain JavaScript, CSS)
test/unit/    unit tests of pure functions
test/api/     API tests, one file per acceptance criterion
docs/         specification, plan, testing, AI usage, fault demo
.claude/      Claude Code skills and custom agent
```

## Versions

- `v1.0`: first working version (week 10).
- Change request: TODO after the instructor issues it (summary of changes, affected ACs, regression results).
