const path = require('node:path');
const express = require('express');
const { requireAuth } = require('./auth');
const { authRoutes } = require('./routes/auth');
const { categoryRoutes } = require('./routes/categories');
const { transactionRoutes } = require('./routes/transactions');
const { budgetRoutes } = require('./routes/budgets');
const { statsRoutes } = require('./routes/stats');

// Builds the Express app around an open database. Tests call this with a temporary database.
function createApp(db) {
  const app = express();
  app.use(express.json());

  app.use('/api/auth', authRoutes(db));

  // Everything below needs a logged in user (AC6: 401 otherwise).
  const auth = requireAuth(db);
  app.use('/api/categories', auth, categoryRoutes(db));
  app.use('/api/transactions', auth, transactionRoutes(db));
  app.use('/api/budgets', auth, budgetRoutes(db));
  app.use('/api/stats', auth, statsRoutes(db));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // Malformed JSON body -> 400; anything else unexpected -> 500.
  app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body is not valid JSON.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong.' });
  });

  return app;
}

module.exports = { createApp };
