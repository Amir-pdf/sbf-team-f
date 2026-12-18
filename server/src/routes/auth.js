import { Router } from 'express';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const hashPassword = promisify(scrypt);
// scrypt benötigt pro Berechnung etwa 32 MiB Speicher plus etwas Reserve.
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const sessionDuration = 24 * 60 * 60 * 1000;

function sessionId(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)buddy_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}

export function createAuth(db) {
  const router = Router();
  // Nur die zufällige ID liegt im Cookie. Die Anmeldung endet beim Serverneustart.
  const sessions = new Map();

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  function validateCredentials(req, res, next) {
    const { email, password } = req.body ?? {};
    const validEmail = typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!validEmail || typeof password !== 'string' || !password.trim()) {
      return res.status(400).json({ error: 'Bitte gib eine gültige E-Mail-Adresse und ein Passwort ein.' });
    }
    req.body.email = email.trim().toLowerCase();
    next();
  }

  router.post('/register', validateCredentials, async (req, res) => {
    const { name, email, password } = req.body;
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Bitte gib deinen Namen ein.' });
    }

    // Ein eigener Salt pro Profil ergibt auch bei gleichen Passwörtern verschiedene Hashes.
    const salt = randomBytes(16);
    const hash = await hashPassword(password, salt, 64, options);
    const result = db.prepare(`
      INSERT INTO users (name, email, salt, password_hash)
      VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING
    `).run(name.trim(), email, salt, hash);
    if (!result.changes) {
      return res.status(409).json({ error: 'Diese E-Mail-Adresse ist bereits registriert.' });
    }
    res.status(201).json({ name: name.trim(), email });
  });

  router.post('/login', validateCredentials, async (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    // Auch bei unbekannter Adresse den Hash berechnen, damit der Ablauf gleich bleibt.
    const hash = await hashPassword(password, user?.salt ?? randomBytes(16), 64, options);
    if (!user?.password_hash || !timingSafeEqual(hash, user.password_hash)) {
      return res.status(401).json({ error: 'E-Mail-Adresse oder Passwort ist falsch.' });
    }

    sessions.delete(sessionId(req));
    const id = randomBytes(32).toString('hex');
    const profile = { id: user.id, name: user.name, email };
    sessions.set(id, profile);
    setTimeout(() => sessions.delete(id), sessionDuration).unref();
    res.cookie('buddy_session', id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: req.secure || process.env.RENDER === 'true',
      maxAge: sessionDuration,
    });
    res.json(profile);
  });

  router.get('/session', (req, res) => {
    res.json(sessions.get(sessionId(req)) ?? null);
  });

  router.post('/logout', (req, res) => {
    sessions.delete(sessionId(req));
    res.clearCookie('buddy_session');
    res.sendStatus(204);
  });

  function requireLogin(req, res, next) {
    res.set('Cache-Control', 'no-store');
    if (!sessions.has(sessionId(req))) {
      return res.status(401).json({ error: 'Bitte melde dich zuerst an.' });
    }
    next();
  }

  return { router, requireLogin };
}
