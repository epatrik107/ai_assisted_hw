const express = require('express');
const { hashPassword, verifyPassword, createSession, requireAuth } = require('../auth');

const DEFAULT_CATEGORIES = ['Salary', 'Food', 'Rent', 'Transport', 'Entertainment', 'Other'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function authRoutes(db) {
  const router = express.Router();

  router.post('/register', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'This email is already registered.' });
    }

    const result = db
      .prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
      .run(email, hashPassword(password));
    const userId = Number(result.lastInsertRowid);

    const insertCategory = db.prepare('INSERT INTO categories (user_id, name) VALUES (?, ?)');
    for (const name of DEFAULT_CATEGORIES) {
      insertCategory.run(userId, name);
    }

    const token = createSession(db, userId);
    res.status(201).json({ token, user: { id: userId, email } });
  });

  router.post('/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email);

    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Wrong email or password.' });
    }
    const token = createSession(db, user.id);
    res.json({ token, user: { id: user.id, email: user.email } });
  });

  router.post('/logout', requireAuth(db), (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.token);
    res.status(204).end();
  });

  router.get('/me', requireAuth(db), (req, res) => {
    const user = db.prepare('SELECT id, email FROM users WHERE id = ?').get(req.userId);
    res.json({ user });
  });

  return router;
}

module.exports = { authRoutes, DEFAULT_CATEGORIES };
