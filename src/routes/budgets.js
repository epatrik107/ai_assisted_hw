const express = require('express');
const { parseAmount, formatCents } = require('../money');
const { isValidMonth } = require('../validation');

// One total expense budget per user per calendar month (AC4).
function budgetRoutes(db) {
  const router = express.Router();

  // Rejects a bad month in the URL before any handler runs.
  router.param('month', (req, res, next, month) => {
    if (!isValidMonth(month)) return res.status(400).json({ error: 'Month must be in the form YYYY-MM.' });
    next();
  });

  router.get('/:month', (req, res) => {
    const row = db
      .prepare('SELECT amount_cents FROM budgets WHERE user_id = ? AND month = ?')
      .get(req.userId, req.params.month);
    if (!row) return res.status(404).json({ error: 'No budget set for this month.' });
    res.json({ month: req.params.month, amountCents: row.amount_cents, amount: formatCents(row.amount_cents) });
  });

  router.put('/:month', (req, res) => {
    const amountCents = parseAmount(req.body?.amount);
    if (amountCents === null) {
      return res.status(400).json({ error: 'Budget must be a positive number with at most 2 decimals.' });
    }
    // Insert, or replace the amount if this month already has a budget.
    db.prepare(`
      INSERT INTO budgets (user_id, month, amount_cents) VALUES (?, ?, ?)
      ON CONFLICT (user_id, month) DO UPDATE SET amount_cents = excluded.amount_cents
    `).run(req.userId, req.params.month, amountCents);
    res.json({ month: req.params.month, amountCents, amount: formatCents(amountCents) });
  });

  router.delete('/:month', (req, res) => {
    db.prepare('DELETE FROM budgets WHERE user_id = ? AND month = ?').run(req.userId, req.params.month);
    res.status(204).end();
  });

  return router;
}

module.exports = { budgetRoutes };
