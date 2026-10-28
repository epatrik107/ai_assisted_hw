const path = require('node:path');
const fs = require('node:fs');
const { openDatabase } = require('./db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'finance.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = openDatabase(DB_PATH);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Finance tracker running on http://localhost:${PORT} (database: ${DB_PATH})`);
});
