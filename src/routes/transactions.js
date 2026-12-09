const express = require('express');
const { formatCents } = require('../money');
const { isValidDate, validateTransaction } = require('../validation');

const SELECT_TRANSACTION = `
  SELECT t.id, t.type, t.amount_cents, t.date, t.note, t.category_id, c.name AS category_name
  FROM transactions t JOIN categories c ON c.id = t.category_id`;

// Database row -> JSON shape used by the API.
function toJson(row) {
  return {
    id: row.id,
    type: row.type,
    amountCents: row.amount_cents,
    amount: formatCents(row.amount_cents),
    date: row.date,
    note: row.note,
    categoryId: row.category_id,
    categoryName: row.category_name,
  };
}

function transactionRoutes(db) {
  const router = express.Router();

  // Every lookup includes user_id, so another user's record is simply "not found" (AC6).
  const findOwn = db.prepare(`${SELECT_TRANSACTION} WHERE t.id = ? AND t.user_id = ?`);
  const ownsCategory = db.prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?');

  // Validates the body; sends 400 and returns null when something is wrong (AC2).
  function readInput(req, res) {
    const { errors, value } = validateTransaction(req.body);
    if (errors) {
      res.status(400).json({ error: 'Please correct the highlighted fields.', fields: errors });
      return null;
    }
    if (!ownsCategory.get(value.categoryId, req.userId)) {
      res.status(400).json({ error: 'Please correct the highlighted fields.', fields: { categoryId: 'Category not found.' } });
      return null;
    }
    return value;
  }

  // GET /api/transactions?from=YYYY-MM-DD&to=YYYY-MM-DD&categoryId=N (AC5)
  router.get('/', (req, res) => {
    const { from, to, categoryId } = req.query;

    if (from && !isValidDate(from)) {
      return res.status(400).json({ error: 'From date must be in the form YYYY-MM-DD.' });
    }
    if (to && !isValidDate(to)) {
      return res.status(400).json({ error: 'To date must be in the form YYYY-MM-DD.' });
    }
    if (from && to && from > to) {
      return res.status(400).json({ error: 'Start date must not be after end date.' });
    }

    const conditions = ['t.user_id = ?'];
    const params = [req.userId];

    if (from) {
      conditions.push('t.date >= ?');
      params.push(from);
    }
    if (to) {
      conditions.push('t.date <= ?');
      params.push(to);
    }
    if (categoryId !== undefined && categoryId !== '') {
      const parsedId = Number(categoryId);
      if (typeof categoryId !== 'string' || !Number.isInteger(parsedId) || parsedId <= 0) {
        return res.status(400).json({ error: 'Category ID must be a positive integer.' });
      }
      conditions.push('t.category_id = ?');
      params.push(parsedId);
    }

    const sql = `${SELECT_TRANSACTION} WHERE ${conditions.join(' AND ')} ORDER BY t.date DESC, t.id DESC`;
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(toJson));
  });

  router.get('/:id', (req, res) => {
    const row = findOwn.get(Number(req.params.id), req.userId);
    if (!row) return res.status(404).json({ error: 'Transaction not found.' });
    res.json(toJson(row));
  });

  router.post('/', (req, res) => {
    const input = readInput(req, res);
    if (!input) return;
    const result = db
      .prepare('INSERT INTO transactions (user_id, type, amount_cents, date, category_id, note) VALUES (?, ?, ?, ?, ?, ?)')
      .run(req.userId, input.type, input.amountCents, input.date, input.categoryId, input.note);
    res.status(201).json(toJson(findOwn.get(Number(result.lastInsertRowid), req.userId)));
  });

  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!findOwn.get(id, req.userId)) return res.status(404).json({ error: 'Transaction not found.' });

    const input = readInput(req, res);
    if (!input) return;
    db.prepare('UPDATE transactions SET type = ?, amount_cents = ?, date = ?, category_id = ?, note = ? WHERE id = ?')
      .run(input.type, input.amountCents, input.date, input.categoryId, input.note, id);
    res.json(toJson(findOwn.get(id, req.userId)));
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!findOwn.get(id, req.userId)) return res.status(404).json({ error: 'Transaction not found.' });
    db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
    res.status(204).end();
  });

  return router;
}

module.exports = { transactionRoutes };
