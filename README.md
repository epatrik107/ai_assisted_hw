# Personal Finance and Expense Tracker

Homework for the BME MSc course **AI Assisted Software Development** (2026).

A web application where users record income and expenses, group them into categories, set a monthly budget and follow their finances on a dashboard. Browser frontend, REST API backend (Node.js + Express) and a relational database (SQLite).

Source code and development history: <https://github.com/epatrik107/ai_assisted_hw>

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
npm test          # all tests (unit + API), 58 in total
npm run lint      # ESLint
npm run test:one -- test/api/ac4-budget.test.js   # a single file
```

Test names start with the acceptance criterion they verify (`AC1: ...`, `AC4 edge: ...`, `AC6 unauthorised: ...`). The mapping of every AC to its tests and the manual steps for the dashboard are in [docs/testing.md](docs/testing.md).

### Verification results

Last full run on 10 December 2026 with Node.js 22.22.1 on macOS:

| Check | Result |
|---|---|
| `npm test` | 58 tests, 58 passed, 0 failed |
| `npm run lint` | no problems |
| Faulty budget rule (`>` instead of `>=`) | 56 passed, 2 failed (both AC4, at exactly 500.00); all pass on the correct code ([fault demo](docs/fault-demo/README.md)) |
| AC5 filtering removed | 53 passed, 5 failed (all AC5), so the tests really check the filter ([patch and output](docs/dual-implementation/README.md)) |

## Screenshots

The submission archive contains four screenshots made with demo data in `screenshots/`: login (`01-login.png`), monthly dashboard (`02-dashboard-november.png`), budget reached warning, AC4 (`03-budget-reached-october.png`), filtering and input errors, AC5 and AC2 (`04-filter-and-validation.png`).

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
docs/         specification, plan, testing, AI usage, fault demo, two tool comparison
.claude/      Claude Code skills and custom agent
```

## Versions and summary of changes

| Version | Content |
|---|---|
| `v1.0` (git tag, 29 October 2026) | First working version: AC1 to AC8, REST API, SQLite database, browser frontend, 58 tests |
| final (`main`) | The same application code as `v1.0`. Completed documentation: verification results, AI usage log and the comparison of two AI tools on AC5 |

**Change request:** none. The instructor said that no change request will be issued for this project, so no requirement and no code section changed after `v1.0`. `git diff v1.0 -- src public test` is empty.
