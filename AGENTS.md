# AGENTS.md

Shared instructions for every AI coding tool used on this repository (Claude Code, Gemini / Antigravity, GitHub Copilot, Codex). `CLAUDE.md` points here, so all tools follow the same rules.

## Project

Homework for the BME MSc course **AI Assisted Software Development** (2026): a **personal finance and expense tracker**. Users record income and expenses, manage categories, set a monthly budget, filter transactions and see monthly balance and per-category statistics.

- Specification: [docs/specification.md](docs/specification.md), acceptance criteria **AC1 to AC8**. This is the source of truth for behaviour.
- Implementation plan, API and data model: [docs/plan.md](docs/plan.md)
- Test mapping and manual steps: [docs/testing.md](docs/testing.md)
- AI usage log and decision cases: [docs/ai-usage.md](docs/ai-usage.md)

## Stack

- Node.js **22.13 or newer** (uses the built-in `node:sqlite` module), Express 5, SQLite file at `data/finance.db`.
- Frontend: `public/` (one HTML page, plain JavaScript, CSS), served by the backend. No build step.
- Tests: built-in `node:test` runner. Lint: ESLint 9.

## Commands

```bash
npm install                                        # install dependencies
npm start                                          # run on http://localhost:3000 (PORT, DB_PATH env vars)
npm run dev                                        # same, restarts on file changes
npm test                                           # full test suite
npm run test:one -- test/api/ac4-budget.test.js    # one test file
npm run test:one -- --test-name-pattern="AC5" "test/**/*.test.js"   # tests by name
npm run lint                                       # ESLint
```

## Code map

| File | Responsibility |
|---|---|
| `src/server.js` | Opens the database and starts listening |
| `src/app.js` | `createApp(db)`: routes, 401 guard, error handler |
| `src/db.js` | Schema (tables, unique index, foreign keys) |
| `src/money.js` | `parseAmount` (text -> integer cents) and `formatCents` |
| `src/validation.js` | Date, month and transaction input validation |
| `src/budget.js` | `isBudgetReached` (AC4 rule) |
| `src/auth.js` | Password hashing, session tokens, `requireAuth` |
| `src/routes/*.js` | One Express router per resource |
| `test/helpers.js` | `startServer`, `registerUser`, `addTransaction` |
| `test/api/acN-*.test.js` | API tests per acceptance criterion |
| `test/unit/*.test.js` | Unit tests of pure functions |

## Rules for changes

1. **The backend enforces every business rule.** The frontend only displays data and error messages.
2. **Money is integer cents.** Never use floating point for stored or summed amounts. Parse input with `parseAmount`.
3. **Every query on user data filters by `user_id`.** Another user's record must give 404, never 403 and never its data (AC6).
4. **Tests reference ACs.** Test names start with `ACn:` (or `ACn edge:` / `ACn error:` / `ACn unauthorised:`). A new rule needs a test before it counts as done. Run `npm test` and `npm run lint` before finishing.
5. **Keep it simple and explainable.** The student must explain every line in the defence without AI. No new frameworks, no needless abstraction, no large external code fragments (plagiarism checks are automated). Prefer a few clear lines over a clever one.
6. **Specification limits.** `docs/specification.md`, `docs/specification.txt` and `docs/specification.pdf` hold the same text and must stay in sync, at most **4,000 characters** (`wc -m`). The `.txt` version is written without hyphens or dashes. Use the `spec-check` skill after editing.
7. **Change request.** The first version is tagged `v1.0`. The instructor said that no change request will be issued; if a requirement is changed anyway, the change starts from that tag, lists the affected ACs and code, and adds regression tests that show existing behaviour and stored data are preserved (see `docs/testing.md`).
8. **Document AI decisions.** When an AI suggestion is accepted, changed or rejected for a technical reason, add a short entry to `docs/ai-usage.md` with a link to the test or output that verifies it.
9. **Only source code and assignment deliverables are tracked.** There is no `.gitignore`; the ignore rules are a local allowlist in `.git/info/exclude`, so everything else (the database, `node_modules/`, the assignment PDF, the Moodle copies `specification.txt` / `.pdf`) stays out of git. A new file in an allowed folder (`src/`, `public/`, `test/`, `.claude/`, `docs/fault-demo/`, ...) is tracked automatically; a new top-level file or a new file in `docs/` needs its own `!` line there, added only if the assignment requires it. Never `git add -f` an ignored file.
