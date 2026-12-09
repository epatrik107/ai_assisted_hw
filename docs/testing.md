# Testing

## How to run

```bash
npm test                                   # all tests
npm run test:one -- test/api/ac4-budget.test.js                  # one file
npm run test:one -- --test-name-pattern="AC5" "test/**/*.test.js"  # by test name
```

API tests start the real Express app on a random port with a fresh in-memory SQLite database (the AC7 test uses a temporary database file), and call it with `fetch`. Nothing is mocked. Every test name starts with the AC it verifies.

## Acceptance criteria to verification

| AC | Method | Tests / steps | Case type |
|---|---|---|---|
| AC1 Recording | Automated API | [ac1-recording.test.js](../test/api/ac1-recording.test.js) | normal |
| AC2 Invalid input | Automated API + unit, manual UI step M2 | [ac2-invalid-input.test.js](../test/api/ac2-invalid-input.test.js), [money.test.js](../test/unit/money.test.js) | invalid input |
| AC3 Balance | Automated API | [ac3-balance.test.js](../test/api/ac3-balance.test.js) | normal, edge (negative balance, month bounds, exact cents) |
| AC4 Monthly budget | Automated API + unit, boundary values 499.99 / 500.00 / 600, manual step M3 | [ac4-budget.test.js](../test/api/ac4-budget.test.js), [budget.test.js](../test/unit/budget.test.js) | edge |
| AC5 Filtering | Automated API, inclusive bounds and from > to | [ac5-filtering.test.js](../test/api/ac5-filtering.test.js) | edge, error |
| AC6 Data isolation | Automated API with two users, 401 without token | [ac6-isolation.test.js](../test/api/ac6-isolation.test.js) | unauthorised |
| AC7 Persistence | Automated integration test (close and reopen the database file) + manual step M4 | [ac7-persistence.test.js](../test/api/ac7-persistence.test.js) | normal |
| AC8 Category rules | Automated API | [ac8-categories.test.js](../test/api/ac8-categories.test.js) | edge, error |
| Dashboard and charts | Manual steps M1 and M3 | below | visual |

**Required case types** (assignment, "Testing and defect detection"):

- Normal: `AC1: an income of 1000.00 ...`, `AC3: balance = income - expenses ...`
- Edge (two or more): `AC4 edge: expenses of exactly 500.00 show the warning`, `AC5 edge: 1 Oct to 31 Oct with Food ... (bounds inclusive)`, `AC8 edge: a duplicate category name ... ignoring case`
- Invalid input / unauthorised: `AC2: amount ... returns 400`, `AC6 unauthorised: user B gets 404 ...`
- Regression: `AC3: balance ... follows edits and deletes` re-checks the balance after each change; the full suite is the regression suite for any later change (see below).
- Faulty / fixed: [fault-demo/](fault-demo/README.md) (deliberately injected `>` instead of `>=` in the budget rule).

## Manual test steps

Start the app with `npm start` and open http://localhost:3000.

**M1 Dashboard and chart (AC1, AC3)**
1. Register a new account. Expected: the dashboard opens, the month is the current month, all three numbers are 0.00 and the chart says "No expenses in this month".
2. Set the month to 2026-10. Add an Income of 1000.00 dated 2026-10-05 in Salary. Expected: it appears in the list as +1,000.00 and Balance shows 1,000.00 (AC1).
3. Add Expenses of 300 (Rent) and 200 (Food) in October. Expected: Expenses 500.00, Balance 500.00, the chart shows two bars, Rent longer than Food.
4. Click Edit on the 300 expense, change it to 400, Save changes. Expected: Balance 400.00. Delete the 200 expense. Expected: Balance 600.00 (AC3).

**M2 Error messages in the form (AC2)**
1. Enter amount `abc` and click Add. Expected: red text under Amount, the field has a red border, the list does not change.
2. Repeat with `0`, `-50` and an empty amount, and with no category chosen. Expected: an error message each time, nothing is added.

**M3 Budget warning (AC4)**
1. In 2026-10 set the budget to 500.00 and make sure the expenses are 499.99. Expected: the progress bar is green and no warning is shown.
2. Add one more expense of 0.01. Expected: the orange "Budget reached" warning appears and the bar turns red.
3. Switch to 2026-11. Expected: "No budget set for this month", no warning.

**M4 Persistence across restart (AC7)**
1. With some data saved, note the balance of a month. Stop the server (Ctrl+C).
2. Run `npm start` again and reload the page. Expected: still logged in, the same transactions, categories, budget and balance. The data lives in `data/finance.db`.

**M5 Filter error (AC5)**
1. In the transaction list set From = 2026-10-31 and To = 2026-10-01, click Filter. Expected: the message "Start date must not be after end date." appears.

## Regression checks after the first version

The instructor said that no change request will be issued, so the behaviour of `v1.0` is also the behaviour of the final version (`git diff v1.0 -- src public test` is empty). The full suite (`npm test`) is the regression suite. If a rule is changed later:

1. Start from the tag `v1.0`, run `npm test` and keep the output.
2. Copy a `data/finance.db` produced by v1.0 into a test fixture and add a test that opens it with the new code and checks that the old transactions, categories, budgets and balances are unchanged.
3. Add new tests for the changed rule; update only the tests whose expected behaviour the change really alters, and list them in the change summary.
