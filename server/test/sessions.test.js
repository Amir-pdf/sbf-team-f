// Tests für /api/sessions: Speichern, Pflichtfeldprüfung, Liste und Login-Schutz.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';

let db;
let server;
let base;
let headers;

async function registerAndLogin(name, email) {
  const account = { name, email, password: randomUUID() };
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(account),
  };
  const register = await fetch(`${base}/api/auth/register`, options);
  assert.equal(register.status, 201);
  const login = await fetch(`${base}/api/auth/login`, options);
  assert.equal(login.status, 200);
  return {
    'Content-Type': 'application/json',
    Cookie: login.headers.get('set-cookie').split(';')[0],
  };
}

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db);
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
  headers = await registerAndLogin('Amir', 'amir@example.org');
});

after(() => {
  server.close();
  db.close();
});

test('Gäste können Lern-Sessions weder lesen noch erstellen', async () => {
  const read = await fetch(`${base}/api/sessions`);
  assert.equal(read.status, 401);

  const write = await fetch(`${base}/api/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Test-Session',
      subject: 'Mathematik',
      date: '2026-06-01',
      duration: 30,
    }),
  });
  assert.equal(write.status, 401);
});

test('GET /api/sessions liefert die Beispiel-Sessions', async () => {
  const res = await fetch(`${base}/api/sessions`, { headers });
  assert.equal(res.status, 200);
  const sessions = await res.json();
  assert.ok(sessions.length >= 2);
  assert.ok(sessions.some((s) => s.title === 'Quadratische Gleichungen üben'));
});

test('POST /api/sessions speichert eine gültige Lern-Session und sie erscheint in der Liste', async () => {
  const input = {
    title: 'SQL-Joins wiederholen',
    subject: 'Informatik',
    date: '2026-06-10',
    duration: 50,
    notes: 'LEFT JOIN und INNER JOIN vergleichen',
  };

  const createRes = await fetch(`${base}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.ok(Number.isInteger(created.id));
  assert.equal(created.title, input.title);
  assert.equal(created.subject, input.subject);
  assert.equal(created.date, input.date);
  assert.equal(created.duration, input.duration);
  assert.equal(created.notes, input.notes);

  const listRes = await fetch(`${base}/api/sessions`, { headers });
  assert.equal(listRes.status, 200);
  const sessions = await listRes.json();
  assert.ok(sessions.some((s) => s.id === created.id && s.title === input.title));
});

test('Beliebige Sessions sind erstellbar, auch mehrfach und von verschiedenen Benutzern', async () => {
  const secondUserHeaders = await registerAndLogin('Nina', 'nina@example.org');
  const session = {
    title: 'Vokabeln lernen',
    subject: 'Englisch',
    date: '2026-06-15',
    duration: 25,
  };

  const first = await fetch(`${base}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(session),
  });
  assert.equal(first.status, 201);

  const second = await fetch(`${base}/api/sessions`, {
    method: 'POST',
    headers: secondUserHeaders,
    body: JSON.stringify(session),
  });
  assert.equal(second.status, 201);

  const firstData = await first.json();
  const secondData = await second.json();
  assert.notEqual(firstData.id, secondData.id);
  assert.equal(secondData.notes, '');

  const listRes = await fetch(`${base}/api/sessions`, { headers: secondUserHeaders });
  assert.equal(listRes.status, 200);
  const sessions = await listRes.json();
  assert.ok(sessions.some((s) => s.id === firstData.id));
  assert.ok(sessions.some((s) => s.id === secondData.id));
});

test('POST /api/sessions prüft alle Pflichtfelder und lehnt ungültige Eingaben mit 400 ab', async () => {
  const valid = {
    title: 'Prüfungsvorbereitung',
    subject: 'Deutsch',
    date: '2026-06-20',
    duration: 40,
    notes: '',
  };

  const invalidCases = [
    { ...valid, title: '   ' },
    { ...valid, subject: '' },
    { ...valid, date: '' },
    { ...valid, date: '2026-02-30' },
    { ...valid, date: '20.06.2026' },
    { ...valid, duration: '' },
    { ...valid, duration: 0 },
    { ...valid, duration: -10 },
    { ...valid, duration: 12.5 },
    { ...valid, duration: 'abc' },
    { ...valid, notes: 123 },
  ];

  for (const payload of invalidCases) {
    const res = await fetch(`${base}/api/sessions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(typeof body.error === 'string' && body.error.length > 0);
  }
});
