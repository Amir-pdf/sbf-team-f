// Routen für Lern-Sessions: alle Sessions laden und neue Sessions prüfen + speichern.
import { Router } from 'express';

// Prüft Format YYYY-MM-DD und ob es ein echtes Kalenderdatum ist (z. B. kein 2026-02-30).
function isValidCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  // Date.UTC verschiebt ungültige Tage in den Folgemonat – der Rückvergleich erkennt das.
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

// Prüft, ob die Dauer eine ganze Zahl >= 1 ist (Zahl oder reine Ziffernfolge).
function parseDuration(raw) {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 1 ? raw : null;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const value = Number(trimmed);
    return Number.isSafeInteger(value) && value >= 1 ? value : null;
  }

  return null;
}

function validateSessionInput(body) {
  const errors = [];

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const date = typeof body?.date === 'string' ? body.date.trim() : '';
  const rawDuration = body?.duration;
  const durationMissing =
    rawDuration === undefined ||
    rawDuration === null ||
    (typeof rawDuration === 'string' && rawDuration.trim() === '');
  const duration = durationMissing ? null : parseDuration(rawDuration);

  if (!title) {
    errors.push('Titel ist ein Pflichtfeld.');
  }

  if (!subject) {
    errors.push('Fach ist ein Pflichtfeld.');
  }

  if (!date) {
    errors.push('Datum ist ein Pflichtfeld.');
  } else if (!isValidCalendarDate(date)) {
    errors.push('Datum muss ein gültiges Kalenderdatum im Format YYYY-MM-DD sein.');
  }

  if (durationMissing) {
    errors.push('Dauer ist ein Pflichtfeld.');
  } else if (duration === null) {
    errors.push('Dauer muss eine ganze Zahl von mindestens 1 Minute sein.');
  }

  let notes = '';
  if (body?.notes !== undefined && body?.notes !== null) {
    if (typeof body.notes !== 'string') {
      errors.push('Notizen müssen ein Text sein.');
    } else {
      notes = body.notes.trim();
    }
  }

  if (errors.length > 0) {
    return { error: errors.join(' ') };
  }

  return {
    data: { title, subject, date, duration, notes },
  };
}

export function sessionsRouter(db) {
  const router = Router();

  // GET /api/sessions: alle Lern-Sessions, neueste zuerst
  router.get('/', (req, res) => {
    const rows = db
      .prepare('SELECT id, title, subject, date, duration, notes FROM sessions ORDER BY date DESC, id DESC')
      .all();
    res.json(rows);
  });

  // POST /api/sessions: neue Lern-Session prüfen und in der DB speichern
  router.post('/', (req, res) => {
    const result = validateSessionInput(req.body);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const { title, subject, date, duration, notes } = result.data;
    const { lastInsertRowid } = db
      .prepare(
        'INSERT INTO sessions (title, subject, date, duration, notes) VALUES (?, ?, ?, ?, ?)'
      )
      .run(title, subject, date, duration, notes);

    res.status(201).json({
      id: Number(lastInsertRowid),
      title,
      subject,
      date,
      duration,
      notes,
    });
  });

  return router;
}
