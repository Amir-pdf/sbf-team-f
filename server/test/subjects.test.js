// Tests mit dem in Node eingebauten Test-Runner (node --test).
// Jede Route bekommt mindestens einen Test. Die Datenbank liegt nur im Arbeitsspeicher.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';

let server;
let base;
let headers;

before(async () => {
  const app = createApp(openDb(':memory:'));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;

  const account = { name: 'Alex', email: 'alex@example.org', password: randomUUID() };
  const options = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(account),
  };
  const register = await fetch(`${base}/api/auth/register`, options);
  assert.equal(register.status, 201);
  const login = await fetch(`${base}/api/auth/login`, options);
  assert.equal(login.status, 200);
  headers = { ...options.headers, Cookie: login.headers.get('set-cookie').split(';')[0] };
});

after(() => server.close());

test('Gäste können Fächer weder lesen noch erstellen', async () => {
  const read = await fetch(`${base}/api/subjects`);
  assert.equal(read.status, 401);
  const write = await fetch(`${base}/api/subjects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Chemie' }),
  });
  assert.equal(write.status, 401);
});

test('GET /api/subjects liefert die Beispielfächer', async () => {
  const res = await fetch(`${base}/api/subjects`, { headers });
  assert.equal(res.status, 200);
  const subjects = await res.json();
  assert.ok(subjects.some((s) => s.name === 'Mathematik'));
});

test('POST /api/subjects erfasst ein neues Fach', async () => {
  const res = await fetch(`${base}/api/subjects`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: 'Physik' }),
  });
  assert.equal(res.status, 201);
  assert.equal((await res.json()).name, 'Physik');
});

test('POST /api/subjects ohne Name gibt 400', async () => {
  const res = await fetch(`${base}/api/subjects`, {
    method: 'POST',
    headers,
    body: JSON.stringify({}),
  });
  assert.equal(res.status, 400);
});
