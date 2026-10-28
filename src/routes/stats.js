const express = require('express');
const { formatCents } = require('../money');
const { isValidMonth } = require('../validation');
const { isBudgetReached } = require('../budget');

// GET /api/stats?month=YYYY-MM: the numbers shown on the dashboard.
function statsRoutes(db) {
  const router = express.Router();

  router.get('/', (req, res) => {
    const month = req.query.month;
    if (!isValidMonth(month)) return res.status(400).json({ error: 'Month must be in the form YYYY-MM.' });

    // A transaction belongs to the month of its date: '2026-10-31' starts with '2026-10'.
    const totals = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income'  THEN amount_cents END), 0) AS income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_cents END), 0) AS expense
      FROM transactions
      WHERE user_id = ? AND substr(date, 1, 7) = ?
    `).get(req.userId, month);

    const perCategory = db.prepare(`
      SELECT c.id, c.name,
        COALESCE(SUM(CASE WHEN t.type = 'income'  THEN t.amount_cents END), 0) AS income,
        COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount_cents END), 0) AS expense
      FROM transactions t JOIN categories c ON c.id = t.category_id
      WHERE t.user_id = ? AND substr(t.date, 1, 7) = ?
      GROUP BY c.id, c.name
      ORDER BY expense DESC, income DESC, c.name
    `).all(req.userId, month);

    const budgetRow = db
      .prepare('SELECT amount_cents FROM budgets WHERE user_id = ? AND month = ?')
      .get(req.userId, month);
    const budgetCents = budgetRow ? budgetRow.amount_cents : null;

    // AC3: balance = income - expenses of the selected month.
    const balanceCents = totals.income - totals.expense;

    res.json({
      month,
      incomeCents: totals.income,
      expenseCents: totals.expense,
      balanceCents,
      income: formatCents(totals.income),
      expense: formatCents(totals.expense),
      balance: formatCents(balanceCents),
      byCategory: perCategory.map((row) => ({
        categoryId: row.id,
        name: row.name,
        incomeCents: row.income,
        expenseCents: row.expense,
      })),
      budget: budgetCents === null ? null : {
        amountCents: budgetCents,
        amount: formatCents(budgetCents),
        reached: isBudgetReached(totals.expense, budgetCents),
      },
    });
  });

  return router;
}

module.exports = { statsRoutes };
