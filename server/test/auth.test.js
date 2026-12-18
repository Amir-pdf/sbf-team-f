import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';

const db = openDb(':memory:');
const password = randomBytes(24).toString('hex');
let server;
let base;

before(async () => {
  server = createApp(db).listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api/auth`;
});

after(() => {
  server.close();
  db.close();
});

function post(path, data) {
  return fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

test('Registrierung speichert gleiche Passwörter mit unterschiedlichen Salts und Hashes', async () => {
  for (const name of ['Anna', 'Ben']) {
    const email = name.toLowerCase() + '@example.org';
    const res = await post('/register', { name, email, password });
    assert.equal(res.status, 201);
    assert.deepEqual(await res.json(), { name, email });
  }
  const [anna, ben] = db.prepare('SELECT salt, password_hash FROM users WHERE email IN (?, ?)')
    .all('anna@example.org', 'ben@example.org');
  assert.notDeepEqual(anna.salt, ben.salt);
  assert.notDeepEqual(anna.password_hash, ben.password_hash);
  assert.notEqual(Buffer.from(anna.password_hash).toString(), password);
});

test('Registrierung lehnt ungültige Eingaben und doppelte E-Mail-Adressen ab', async () => {
  const data = { name: 'Mara', email: 'mara@example.org', password };
  for (const invalid of [{ name: ' ' }, { email: 'falsch' }, { password: '' }]) {
    assert.equal((await post('/register', { ...data, ...invalid })).status, 400);
  }
  assert.equal((await post('/register', data)).status, 201);
  assert.equal((await post('/register', { ...data, email: ' Mara@example.org ' })).status, 409);
});

test('Login meldet falsches Passwort und unbekannte Adresse gleich', async () => {
  const email = 'lea@example.org';
  await post('/register', { name: 'Lea', email, password });
  for (const data of [{ email, password: password + 'x' }, { email: 'neu@example.org', password }]) {
    const res = await post('/login', data);
    assert.equal(res.status, 401);
    assert.equal(res.headers.get('set-cookie'), null);
    assert.deepEqual(await res.json(), { error: 'E-Mail-Adresse oder Passwort ist falsch.' });
  }
});

test('Profil bleibt nach dem Abmelden für einen weiteren Login gespeichert', async () => {
  const email = 'luis@example.org';
  const res = await post('/register', { name: ' Luis ', email, password });
  assert.equal(res.status, 201);
  const login = await post('/login', { email: email.toUpperCase(), password });
  assert.equal(login.status, 200);
  const profile = await login.json();
  assert.deepEqual(profile, { id: profile.id, name: 'Luis', email });

  // fetch sendet im Node-Test das Cookie nicht automatisch zurück.
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  const headers = { Cookie: cookie.split(';')[0] };
  const session = async () => (await fetch(base + '/session', { headers })).json();
  assert.deepEqual(await session(), profile);
  const logout = await fetch(base + '/logout', { method: 'POST', headers });
  assert.equal(logout.status, 204);
  assert.equal(await session(), null);
  const subjects = await fetch(new URL('/api/subjects', base), { headers });
  assert.equal(subjects.status, 401);
  const again = await post('/login', { email, password });
  assert.deepEqual(await again.json(), profile);
});
