# AI usage

> **Status:** sections 1 to 3 were drafted by Claude Code during the implementation session on 28 October 2026 and describe what actually happened in that session. **The student must review them and rewrite the decisions in their own words**, and fill in the parts marked TODO (other phases, other tools, the feature implemented twice).

## 1. Tools, models and working method

| Phase | Tool and model | Working method |
|---|---|---|
| Requirements analysis | TODO (tool used to write `docs/specification.md`) | TODO |
| Planning and implementation | Claude Code (desktop app), model Claude Opus 5.5 | The agent read the specification and the assignment PDF, wrote [plan.md](plan.md) (stack, data model, API, AC to test mapping), then implemented backend, frontend and tests. The developer reviews every file and runs the app. |
| Testing | Claude Code, Claude Opus 5.5 | One test file per AC with boundary values from the spec; the agent ran `npm test` and `npm run lint` after each step. The faulty/fixed demo was generated and both runs recorded ([fault-demo/](fault-demo/README.md)). |
| Second implementation of one feature | TODO (e.g. Gemini in Antigravity, or GitHub Copilot) | See section 3. |

Shared instructions for all tools live in [AGENTS.md](../AGENTS.md). Claude Code specific skills (`spec-check`, `ac-traceability`, `change-request`) and the `ac-reviewer` agent are in [.claude/](../.claude/).

## 2. Decision cases

### Decision 1: how to store and parse money

- **Problem:** amounts like 0.10 + 0.20 and the AC4 boundary (exactly 500.00) must be exact. The spec chose integer cents, but not how to convert user input to cents.
- **Tool:** Claude Code, Claude Opus 5.5.
- **Context and key prompt:** the specification ("Amounts are positive, have at most 2 decimals ... stored as integer cents") and the instruction to plan and implement the app.
- **AI suggestion:** do not use `Math.round(parseFloat(x) * 100)`; validate the text with the pattern `^\d+(\.\d{1,2})?$` and build the cents from the whole and fraction parts as strings ([src/money.js](../src/money.js)). Reason given: `parseFloat('0.29') * 100` is `28.999999999999996` and `parseFloat('1.15') * 100` is `114.99999999999999` in JavaScript, so truncation would lose a cent, and the pattern also rejects `1e3`, `-50` and `12.345` in one place.
- **Decision:** accepted. TODO: student's own reasoning.
- **Verification:** `node -e "console.log(parseFloat('0.29')*100)"` prints `28.999999999999996`; the unit test `AC2 unit: cents are exact ...` in [money.test.js](../test/unit/money.test.js) and `AC3 edge: cents add up exactly (0.10 + 0.20 = 0.30)` in [ac3-balance.test.js](../test/api/ac3-balance.test.js) pass.
- **Limitation:** amounts with a thousands separator (`1,000.00`) or a decimal comma (`12,5`, common in Hungary) are rejected rather than interpreted.

### Decision 2: database engine

- **Problem:** the spec requires a relational database and AC7 requires data to survive a restart, but the setup must be easy for the assessor and the code easy to explain.
- **Tool:** Claude Code, Claude Opus 5.5.
- **Context:** Node.js 22 installed on the machine; no stack chosen yet in the repository.
- **AI suggestion:** SQLite through Node's built-in `node:sqlite` module instead of PostgreSQL (needs a separate server) or `better-sqlite3` (native compilation step). Constraints such as `CHECK (amount_cents > 0)`, `ON DELETE RESTRICT` and a unique index on `(user_id, lower(name))` back up the AC2 and AC8 rules in the database itself.
- **Decision:** accepted. TODO: student's own reasoning.
- **Verification:** `AC7: after restarting the backend and the database ...` in [ac7-persistence.test.js](../test/api/ac7-persistence.test.js) closes the database, opens a new app on the same file and compares lists and statistics; manual step M4 in [testing.md](testing.md).
- **Limitation:** `node:sqlite` is still marked experimental in Node 22 (the warning is hidden with `--disable-warning=ExperimentalWarning`), and it needs Node 22.13 or newer. One SQLite file is fine for one user per machine, not for many concurrent writers.

### Decision 3: hiding other users' data (AC6)

- **Problem:** user B must get 404 (not 403) for user A's records, and lists and statistics must never contain A's data.
- **Tool:** Claude Code, Claude Opus 5.5.
- **AI suggestion:** put `AND user_id = ?` into every query (`findOwn` statements in the routers) instead of loading a record and then comparing its owner. A missing record and another user's record then take the same code path, so both give 404 and nothing can leak. A category id sent in a transaction body is also checked against the user (400 otherwise), which the spec did not state explicitly.
- **Decision:** accepted, including the extra category check. TODO: student's own reasoning.
- **Verification:** all tests in [ac6-isolation.test.js](../test/api/ac6-isolation.test.js), e.g. `AC6 unauthorised: user B gets 404 when reading, editing or deleting a transaction of user A` also re-reads A's record to show it is unchanged.
- **Limitation:** the rule depends on every new query remembering the filter; the `ac-reviewer` agent checks for this, but there is no database-level row security in SQLite.

## 3. Feature implemented twice with two AI tools

Feature: **AC5 filtering**. The steps, the exact prompt given to the second tool, the starting patch and the comparison table are in [dual-implementation/](dual-implementation/README.md). TODO: run it with the second tool and fill in the comparison.

## 4. Limitations of the method

- The AI wrote the tests and the code in the same session, so a shared misunderstanding of the spec would pass both. Mitigation: test values are copied from the AC text, and the manual steps in [testing.md](testing.md) are run by the developer.
- Green tests do not prove the UI is usable; the visual parts are covered only by manual steps.
