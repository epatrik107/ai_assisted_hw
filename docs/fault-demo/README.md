# Faulty / fixed test demonstration

> **This is a deliberately injected fault.** It was not a defect that occurred during development. It exists only to show that the AC4 boundary tests detect this kind of mistake, as allowed by the assignment.

## The fault

AC4 says the budget warning appears when the month's expenses are **at or above** the budget ("at exactly 500.00 or above the dashboard shows a warning").

[faulty-budget.patch](faulty-budget.patch) changes the rule in [src/budget.js](../../src/budget.js) from

```js
return expenseCents >= budgetCents;   // correct
```

to

```js
return expenseCents > budgetCents;    // faulty: off by one at the boundary
```

This is a classic boundary mistake: everything looks right for 499.99 (no warning) and 600 (warning), and only the exact boundary of 500.00 behaves wrongly.

## Tests that catch it

- `AC4 unit: exactly 500.00 of a 500.00 budget is reached (boundary)` in [test/unit/budget.test.js](../../test/unit/budget.test.js)
- `AC4 edge: expenses of exactly 500.00 show the warning` in [test/api/ac4-budget.test.js](../../test/api/ac4-budget.test.js), which goes through the real REST API and database

## Results

| Version | Result | Output |
|---|---|---|
| Faulty (patch applied) | 8 pass, **2 fail** (`actual: false, expected: true`) | [run-faulty.txt](run-faulty.txt) |
| Fixed (current code) | 10 pass, 0 fail | [run-fixed.txt](run-fixed.txt) |

The other AC4 tests (499.99, above the budget, other months) pass on both versions, which shows why the exact boundary case is needed.

## Reproduce

```bash
patch -p1 < docs/fault-demo/faulty-budget.patch
npm run test:one -- test/unit/budget.test.js test/api/ac4-budget.test.js
patch -R -p1 < docs/fault-demo/faulty-budget.patch
```

The first test run fails, and after reverting the patch it passes again. In a git checkout you can use `git apply` / `git apply -R` instead of `patch`.
