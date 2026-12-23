import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes, createHash } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createDatabaseAdapter } from '../src/prisma/connection.mjs';

if (process.env.DATABASE_NAME !== 'projecthub_auth_test')
  throw new Error('Tests require the isolated projecthub_auth_test database');
const prisma = new PrismaClient({ adapter: createDatabaseAdapter() });
const server = spawn(process.execPath, ['dist/main.js'], {
  env: { ...process.env, PORT: '3010', NODE_ENV: 'test' },
  stdio: 'pipe',
});
let serverLogs = '';
server.stderr.on('data', (chunk) => {
  serverLogs += chunk.toString();
});
server.stdout.on('data', () => {});
const base = 'http://127.0.0.1:3010/api/auth';
const email = `auth-test-${randomBytes(6).toString('hex')}@example.com`;
const password = 'A-real-test-password-2026!';
let userId;
function client() {
  let cookie = '',
    csrf = '';
  return {
    async request(path, method = 'GET', body, options = {}) {
      const res = await fetch(`${base}/${path}`, {
        method,
        headers: {
          cookie,
          ...(method !== 'GET' ? { 'content-type': 'application/json', 'x-csrf-token': csrf } : {}),
          ...options,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const next = res.headers.get('set-cookie');
      if (next) cookie = next.split(';')[0];
      const data = await res.json();
      if (data.csrfToken) csrf = data.csrfToken;
      return { res, data };
    },
    get cookie() {
      return cookie;
    },
  };
}
const c = client();

before(async () => {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(`${base}/csrf`)).ok) return;
    } catch {
      /* Wait for compilation/startup. */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Test API did not start: ${serverLogs}`);
});
after(async () => {
  server.kill('SIGTERM');
  if (server.exitCode === null)
    await Promise.race([once(server, 'exit'), new Promise((resolve) => setTimeout(resolve, 2000))]);
  if (server.exitCode === null) server.kill('SIGKILL');
  if (userId) await prisma.session.deleteMany({ where: { data: { contains: userId } } });
  await prisma.user.deleteMany({ where: { email } });
  await prisma.$disconnect();
});

async function mailedToken(subjectPart) {
  const list = await (await fetch('http://mailpit:8025/api/v1/messages')).json();
  const message = list.messages.find(
    (m) => m.To.some((to) => to.Address === email) && m.Subject.includes(subjectPart),
  );
  assert.ok(message, 'expected email captured by Mailpit');
  const full = await (await fetch(`http://mailpit:8025/api/v1/message/${message.ID}`)).json();
  const token = full.Text.match(/(?:verify-email\/|token=)([a-f0-9]{64})/)?.[1];
  assert.ok(full.HTML.includes('<!doctype html>'), 'styled HTML body is present');
  assert.ok(
    full.HTML.includes(`href="http://localhost:5173/`),
    'HTML contains a working call-to-action',
  );
  if (subjectPart === 'Bestätige') {
    assert.match(full.Text, /http:\/\/localhost:5173\/verify-email\/[a-f0-9]{64}/);
    assert.ok(!full.Text.includes('verify-email?'));
  }
  assert.ok(token, 'email contains a valid application link');
  return token;
}

test('unauthenticated requests are denied and CSRF is enforced', async () => {
  assert.equal((await c.request('me')).res.status, 401);
  assert.equal((await c.request('login', 'POST', { email, password })).res.status, 403);
  await c.request('csrf');
  assert.equal(
    (await c.request('login', 'POST', { email, password }, { origin: 'https://other.invalid' })).res
      .status,
    403,
  );
  assert.equal(
    (await c.request('login', 'POST', { email, password }, { 'x-csrf-token': 'é'.repeat(64) })).res
      .status,
    403,
  );
});

test('registration validates input, rejects injected fields, hashes password, and rotates session', async () => {
  const dto = {
    firstName: 'Auth',
    lastName: 'Test',
    email,
    password,
    language: 'de',
    theme: 'system',
  };
  assert.equal(
    (await c.request('register', 'POST', { ...dto, password: 'short' })).res.status,
    400,
  );
  assert.equal((await c.request('register', 'POST', { ...dto, role: 'Owner' })).res.status, 400);
  assert.equal((await c.request('register', 'POST', { ...dto, firstName: ' ' })).res.status, 400);
  const oldCookie = c.cookie;
  const { res, data } = await c.request('register', 'POST', dto);
  assert.equal(res.status, 201);
  userId = data.user.id;
  assert.equal(data.user.firstName, 'Auth');
  assert.equal(data.user.lastName, 'Test');
  assert.equal(data.user.name, 'Auth Test');
  assert.notEqual(c.cookie, oldCookie);
  assert.match(res.headers.get('set-cookie'), /HttpOnly/i);
  assert.match(res.headers.get('set-cookie'), /SameSite=Lax/i);
  assert.equal(data.user.emailVerifiedAt, null);
  assert.ok(!('password' in data.user));
  assert.ok(!('emailVerificationTokenHash' in data.user));
  const db = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  assert.equal(db.firstName, 'Auth');
  assert.equal(db.lastName, 'Test');
  assert.match(db.password, /^\$argon2id\$/);
  assert.notEqual(db.password, password);
  assert.equal((await c.request('register', 'POST', dto)).res.status, 409);
});

test('verification email is German, token is single-use, and expiry is enforced', async () => {
  const token = await mailedToken('Bestätige');
  const row = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  assert.notEqual(row.emailVerificationTokenHash, token);
  assert.equal(
    (await c.request('verify-email', 'POST', { token: 'a'.repeat(64) })).res.status,
    400,
  );
  await prisma.user.update({
    where: { id: userId },
    data: { emailVerificationExpiresAt: new Date(0) },
  });
  assert.equal((await c.request('verify-email', 'POST', { token })).res.status, 400);
  await prisma.user.update({
    where: { id: userId },
    data: { emailVerificationExpiresAt: new Date(Date.now() + 60000) },
  });
  assert.equal((await c.request('verify-email', 'POST', { token })).res.status, 200);
  assert.equal((await c.request('verify-email', 'POST', { token })).res.status, 400);
  assert.ok((await c.request('me')).data.user.emailVerifiedAt);
});

test('session restores identity and saves language/theme in database', async () => {
  assert.equal((await c.request('me')).data.user.id, userId);
  const { res, data } = await c.request('preferences', 'PATCH', { language: 'en', theme: 'dark' });
  assert.equal(res.status, 200);
  assert.equal(data.user.language, 'en');
  assert.equal(data.user.theme, 'dark');
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: userId } })).theme, 'dark');
});

test('reset response hides account existence, expires links, changes password, and revokes sessions', async () => {
  const known = await c.request('forgot-password', 'POST', { email });
  const unknown = await c.request('forgot-password', 'POST', {
    email: 'unknown-person@example.com',
  });
  assert.equal(known.res.status, unknown.res.status);
  assert.deepEqual(known.data, unknown.data);
  const token = await mailedToken('Reset your');
  await prisma.user.update({
    where: { id: userId },
    data: { passwordResetExpiresAt: new Date(0) },
  });
  assert.equal(
    (await c.request('reset-password', 'POST', { token, password: `${password}new` })).res.status,
    400,
  );
  await prisma.user.update({
    where: { id: userId },
    data: { passwordResetExpiresAt: new Date(Date.now() + 60000) },
  });
  assert.equal(
    (await c.request('reset-password', 'POST', { token, password: `${password}new` })).res.status,
    200,
  );
  assert.equal((await c.request('me')).res.status, 401);
  await c.request('csrf');
  assert.equal((await c.request('reset-password', 'POST', { token, password })).res.status, 400);
  assert.equal((await c.request('login', 'POST', { email, password })).res.status, 401);
  assert.equal(
    (await c.request('login', 'POST', { email, password: `${password}new` })).res.status,
    200,
  );
});

test('logout invalidates the session, not just the client cookie', async () => {
  const cookie = c.cookie;
  assert.equal((await c.request('logout', 'POST')).res.status, 200);
  const res = await fetch(`${base}/me`, { headers: { cookie } });
  assert.equal(res.status, 401);
});

test('login rate limiting returns 429', async () => {
  const other = client();
  await other.request('csrf');
  let limited = false;
  for (let i = 0; i < 12; i++) {
    if (
      (await other.request('login', 'POST', { email, password: 'wrong-password' })).res.status ===
      429
    ) {
      limited = true;
      break;
    }
  }
  assert.ok(limited);
});
