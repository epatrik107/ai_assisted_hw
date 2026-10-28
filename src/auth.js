const crypto = require('node:crypto');

// Passwords are stored as "salt:hash" using scrypt, never in plain text.
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(expected, actual);
}

function createSession(db, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, userId);
  return token;
}

function readToken(req) {
  const header = req.get('Authorization') || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

// Express middleware: lets the request through only with a valid session token,
// and puts the logged in user's id into req.userId. Otherwise 401 (AC6).
function requireAuth(db) {
  const findSession = db.prepare('SELECT user_id FROM sessions WHERE token = ?');
  return (req, res, next) => {
    const token = readToken(req);
    const session = token ? findSession.get(token) : undefined;
    if (!session) {
      return res.status(401).json({ error: 'Please log in.' });
    }
    req.userId = session.user_id;
    req.token = token;
    next();
  };
}

module.exports = { hashPassword, verifyPassword, createSession, requireAuth };
