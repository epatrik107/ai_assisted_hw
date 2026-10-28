# Personal Finance and Expense Tracker

*Course assignment specification, AI Assisted Software Development*

## Objective

A web application where users record income and expenses, group them into categories, set a monthly budget and follow their finances on a dashboard with charts. It has a browser frontend, a REST API backend and a relational database. The backend enforces all business rules.

## Roles

**Visitor:** can register and log in.

**User:** manages only their own transactions, categories and budgets. No admin role.

## Main scenarios

1. Register, log in and log out.
2. Add, edit and delete a transaction (type, amount, date, category, optional note).
3. Create, rename and delete categories.
4. Set a monthly budget.
5. View the monthly dashboard: income, expenses, balance, spending per category and budget status.
6. Filter the transaction list by date range and category.
## Acceptance criteria

**AC1 Recording [normal].** A user with no October 2026 transactions saves an income of 1000.00 dated 5 October 2026 in "Salary". It appears in the list and the October balance shows 1000.00.

**AC2 Invalid input [error].** Saving an amount of 0, minus 50, an empty amount or "abc", or omitting type, date or category, returns HTTP 400 and the form shows an error message. Nothing is saved.

**AC3 Balance [normal].** Balance equals total income minus total expenses of the month. With income 1000 and expenses 300 and 200 it is 500. Editing the 300 to 400 gives 400; then deleting the 200 gives 600.

**AC4 Monthly budget [edge].** With a 500.00 budget for October 2026, October expenses of 499.99 show no warning; at exactly 500.00 or above the dashboard shows a warning. Income and other months do not count.

**AC5 Filtering [edge, error].** Given transactions dated 30 Sep, 1 Oct, 31 Oct and 1 Nov 2026 in Food and Rent, filtering 1 Oct to 31 Oct 2026 with Food lists only the Food items of 1 Oct and 31 Oct (bounds inclusive). A start date after the end date shows an error message.

**AC6 Data isolation [unauthorised].** If user B reads, edits or deletes a transaction or category of user A by ID, B gets 404 and the data of A is unchanged. Lists and statistics of B never contain data of A. Requests without login get 401.

**AC7 Persistence [normal].** After restarting the backend and the database, saved transactions, categories and budgets remain and the balance is the same.

**AC8 Category rules [edge, error].** Deleting a category that has transactions is refused with a message; an unused one can be deleted. A duplicate category name for the same user (ignoring case) is rejected.

## Uncertainties and chosen interpretations

**Money:** single currency. Amounts are positive, have at most 2 decimals and a maximum of 99,999,999.99, stored as integer cents (no rounding errors). The type gives the direction.

**Balance:** means the balance of the selected calendar month, as on the dashboard.

**Budget:** one total expense budget per user per calendar month, not per category. "Reached" means expenses ≥ budget. The warning is informational and does not block saving.

**Dates:** calendar dates without time. Future dates are allowed; a transaction belongs to the month of its date.

**Categories:** owned by one user and usable for both types. A few defaults are created at registration. Used categories cannot be deleted, to avoid silent data loss.

**Other users' data:** 404 instead of 403, so the existence of their records is not revealed.

**Accounts:** email and password (at least 8 characters, stored hashed). A duplicate email is rejected.

## Verification

AC1 to AC6 and AC8: automated API and unit tests, with boundary tests for AC4 and AC5. AC7: integration test on a persistent database plus manual restart steps. Dashboard and charts: documented manual steps with expected results.
