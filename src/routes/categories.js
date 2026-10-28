const express = require('express');

function categoryRoutes(db) {
  const router = express.Router();

  // Finds a category only if it belongs to the logged in user (AC6).
  const findOwn = db.prepare('SELECT id, name FROM categories WHERE id = ? AND user_id = ?');

  // AC8: names are unique per user, ignoring case. excludeId lets a rename keep its own name.
  function nameTaken(userId, name, excludeId = 0) {
    return db
      .prepare('SELECT id FROM categories WHERE user_id = ? AND lower(name) = lower(?) AND id != ?')
      .get(userId, name, excludeId) !== undefined;
  }

  function readName(body) {
    return String(body?.name ?? '').trim();
  }

  router.get('/', (req, res) => {
    const categories = db
      .prepare('SELECT id, name FROM categories WHERE user_id = ? ORDER BY lower(name)')
      .all(req.userId);
    res.json(categories);
  });

  router.get('/:id', (req, res) => {
    const category = findOwn.get(Number(req.params.id), req.userId);
    if (!category) return res.status(404).json({ error: 'Category not found.' });
    res.json(category);
  });

  router.post('/', (req, res) => {
    const name = readName(req.body);
    if (name === '' || name.length > 50) {
      return res.status(400).json({ error: 'Category name must be 1 to 50 characters.' });
    }
    if (nameTaken(req.userId, name)) {
      return res.status(409).json({ error: `A category named "${name}" already exists.` });
    }
    const result = db.prepare('INSERT INTO categories (user_id, name) VALUES (?, ?)').run(req.userId, name);
    res.status(201).json({ id: Number(result.lastInsertRowid), name });
  });

  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!findOwn.get(id, req.userId)) return res.status(404).json({ error: 'Category not found.' });

    const name = readName(req.body);
    if (name === '' || name.length > 50) {
      return res.status(400).json({ error: 'Category name must be 1 to 50 characters.' });
    }
    if (nameTaken(req.userId, name, id)) {
      return res.status(409).json({ error: `A category named "${name}" already exists.` });
    }
    db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(name, id);
    res.json({ id, name });
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!findOwn.get(id, req.userId)) return res.status(404).json({ error: 'Category not found.' });

    // AC8: refuse to delete a category that still has transactions.
    const { count } = db.prepare('SELECT COUNT(*) AS count FROM transactions WHERE category_id = ?').get(id);
    if (count > 0) {
      return res.status(409).json({
        error: `This category is used by ${count} transaction(s) and cannot be deleted.`,
      });
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.status(204).end();
  });

  return router;
}

module.exports = { categoryRoutes };
