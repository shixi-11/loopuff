import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createAccountService } from './account-service.mjs';

const secret = 'test-only-loopuff-auth-secret-0123456789abcdef';
const baseURL = 'http://127.0.0.1:8773';
const origin = 'http://localhost:8773';
const credentials = { email: 'Pilot@example.com', password: 'Loopuff-test-password-2026' };
const testServices = new WeakMap();

async function makeService(t, databasePath, options = {}) {
  const service = await createAccountService({ databasePath, secret, baseURL, ...options });
  const services=testServices.get(t)||[];
  services.push(service);testServices.set(t,services);
  return service;
}

function post(service, body, { requestOrigin = origin, path = '/api/account', headers = {} } = {}) {
  return service(new Request(`${baseURL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: requestOrigin, ...headers },
    body: JSON.stringify(body),
  }));
}

function cookiesFrom(response) {
  return (response.headers.getSetCookie?.() || []).map(value => value.split(';', 1)[0]).join('; ');
}

async function tempDatabase(t) {
  const directory = await mkdtemp(join(tmpdir(), 'loopuff-account-'));
  t.after(async () => {
    for(const service of testServices.get(t)||[])service.close();
    await rm(directory, { recursive: true, force: true });
  });
  return join(directory, 'accounts.sqlite');
}

test('health and unauthenticated session return only the documented public shape', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const health = await service(new Request(`${baseURL}/loopuff/healthz`));
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });
  assert.match(health.headers.get('cache-control'), /no-store/);
  const session = await service(new Request(`${baseURL}/loopuff/api/account`));
  assert.equal(session.status, 200);
  assert.deepEqual(await session.json(), { available: true, mail: false, user: null });
});

test('sign-up creates a Better Auth account and returns a prefixed HttpOnly cookie without tokens', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const response = await post(service, { action: 'sign-up', ...credentials, name: 'Pilot' });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.user.email, 'pilot@example.com');
  assert.ok(body.user.id);
  assert.deepEqual(Object.keys(body.user).sort(), ['email', 'emailVerified', 'id']);
  assert.equal(body.user.emailVerified, false);
  const setCookies = response.headers.getSetCookie();
  assert.ok(setCookies.length > 0);
  assert.ok(setCookies.every(cookie => cookie.toLowerCase().includes('httponly')));
  assert.ok(setCookies.every(cookie => cookie.toLowerCase().includes('samesite=lax')));
  assert.ok(setCookies.some(cookie => cookie.startsWith('loopuff.') || cookie.startsWith('__Secure-loopuff.')));
  assert.ok(setCookies.every(cookie => /; path=\/(;|$)/i.test(cookie)));
  assert.ok(setCookies.every(cookie => !/; secure(?:;|$)/i.test(cookie)));
  assert.ok(setCookies.every(cookie => !/\bdomain=/i.test(cookie)));
  assert.doesNotMatch(JSON.stringify(body), /token|password/i);
});

test('sign-in and GET session restore the same account from the database session', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const registered = await post(service, { action: 'sign-up', ...credentials });
  const cookie = cookiesFrom(registered);
  const signedOut = await post(service, { action: 'logout' }, { headers: { Cookie: cookie } });
  assert.equal(signedOut.status, 200);
  assert.deepEqual(await signedOut.json(), { user: null });

  const signedIn = await post(service, { action: 'sign-in', ...credentials });
  assert.equal(signedIn.status, 200);
  const signInCookie = cookiesFrom(signedIn);
  const session = await service(new Request(`${baseURL}/api/account`, { headers: { Cookie: signInCookie } }));
  assert.equal(session.status, 200);
  const sessionBody = await session.json();
  assert.equal(sessionBody.available, true);
  assert.equal(sessionBody.user.email, 'pilot@example.com');
  assert.ok(sessionBody.user.id);
  assert.equal(Object.hasOwn(sessionBody.user, 'token'), false);
});

test('database-backed session survives service restart with the same secret', async t => {
  const databasePath = await tempDatabase(t);
  const first = await createAccountService({ databasePath, secret, baseURL });
  const registered = await post(first, { action: 'sign-up', ...credentials });
  const cookie = cookiesFrom(registered);
  const userId = (await registered.json()).user.id;
  first.close();

  const second = await makeService(t, databasePath);
  const session = await second(new Request(`${baseURL}/api/account`, { headers: { Cookie: cookie } }));
  assert.deepEqual(await session.json(), { available: true, mail: false, user: { id: userId, email: 'pilot@example.com', emailVerified: false } });
});

test('wrong password produces a generic credential error without provider details', async t => {
  const service = await makeService(t, await tempDatabase(t));
  await post(service, { action: 'sign-up', ...credentials });
  const response = await post(service, { action: 'sign-in', email: credentials.email, password: 'wrong-password' });
  assert.equal(response.status, 401);
  const body = await response.json();
  assert.deepEqual(body, { error: { code: 'INVALID_CREDENTIALS' } });
  assert.doesNotMatch(JSON.stringify(body), /wrong-password|token|hash/i);
});

test('logout clears the Better Auth session cookie', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const registered = await post(service, { action: 'sign-up', ...credentials });
  const response = await post(service, { action: 'logout' }, { headers: { Cookie: cookiesFrom(registered) } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { user: null });
  assert.ok(response.headers.getSetCookie().some(cookie => /Max-Age=0|Expires=/i.test(cookie)));
});

test('rejects untrusted origins before account operations', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const response = await post(service, { action: 'sign-up', ...credentials }, { requestOrigin: 'https://attacker.example' });
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: { code: 'FORBIDDEN' } });
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
});

test('rejects bodies over 4 KB and malformed actions or fields', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const large = await post(service, { action: 'sign-up', ...credentials, name: 'x'.repeat(5000) });
  assert.equal(large.status, 413);
  assert.deepEqual(await large.json(), { error: { code: 'BODY_TOO_LARGE' } });
  const badEmail = await post(service, { action: 'sign-in', email: 'not-an-email', password: credentials.password });
  assert.equal(badEmail.status, 400);
  assert.deepEqual(await badEmail.json(), { error: { code: 'INVALID_EMAIL' } });
  const badPassword = await post(service, { action: 'sign-up', email: 'new@example.com', password: 'short' });
  assert.equal(badPassword.status, 400);
  assert.deepEqual(await badPassword.json(), { error: { code: 'INVALID_PASSWORD' } });
  const badAction = await post(service, { action: 'magic-link', ...credentials });
  assert.equal(badAction.status, 400);
  assert.deepEqual(await badAction.json(), { error: { code: 'INVALID_ACTION' } });
});

test('requires a secret before opening a database', async () => {
  await assert.rejects(
    createAccountService({ databasePath: ':memory:', secret: 'short', baseURL }),
    error => error.code === 'AUTH_SECRET_REQUIRED',
  );
});

test('uses Secure cookies for the production base URL', async t => {
  const service = await makeService(t, await tempDatabase(t), { baseURL: 'https://shixilin.com' });
  const response = await post(service, { action: 'sign-up', ...credentials }, { requestOrigin: 'https://shixilin.com' });
  assert.equal(response.status, 200);
  assert.ok(response.headers.getSetCookie().some(cookie => /; Secure/i.test(cookie) && /; Path=\//i.test(cookie)));
});

test('enforces persistent service-side email throttling for auth.api calls', async t => {
  const service = await makeService(t, await tempDatabase(t));
  for (let i = 0; i < 12; i++) {
    const response = await post(service, { action: 'sign-in', email: 'limited@example.com', password: 'wrong-password-123' });
    assert.equal(response.status, 401);
  }
  const limited = await post(service, { action: 'sign-in', email: 'limited@example.com', password: 'wrong-password-123' });
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), { error: { code: 'RATE_LIMITED' } });
});

function mailbox() {
  const sent = [];
  const sendMail = async message => { sent.push(message); };
  const next = async () => { for (let i = 0; i < 50 && !sent.length; i++) await new Promise(r => setTimeout(r, 10)); return sent.shift(); };
  return { sent, sendMail, next };
}
const tokenFrom = (message, key) => new URL(message.text.match(/https?:\/\/\S+/)[0]).searchParams.get(key);

test('without mail configured, reset and verification report MAIL_UNAVAILABLE', async t => {
  const service = await makeService(t, await tempDatabase(t));
  const reset = await post(service, { action: 'request-reset', email: credentials.email });
  assert.equal(reset.status, 503);
  assert.deepEqual(await reset.json(), { error: { code: 'MAIL_UNAVAILABLE' } });
});

test('password reset mails a localized one-time link, changes the password and ends old sessions', async t => {
  const box = mailbox();
  const service = await makeService(t, await tempDatabase(t), { sendMail: box.sendMail, publicURL: 'http://localhost:8773/games/loopuff' });
  const signup = await post(service, { action: 'sign-up', ...credentials, locale: 'ja' });
  const oldCookie = cookiesFrom(signup);
  const verifyMail = await box.next();
  assert.equal(verifyMail.to, 'pilot@example.com');
  assert.match(verifyMail.subject, /Loopuff/);
  assert.match(verifyMail.text, /http:\/\/localhost:8773\/games\/loopuff\/ja\/account\/\?verify=/);

  const unknown = await post(service, { action: 'request-reset', email: 'nobody@example.com', locale: 'zh' });
  assert.equal(unknown.status, 200);
  assert.deepEqual(await unknown.json(), { sent: true });
  const request = await post(service, { action: 'request-reset', email: credentials.email, locale: 'zh' });
  assert.deepEqual(await request.json(), { sent: true });
  const resetMail = await box.next();
  assert.equal(resetMail.subject, '重置你的环灵密码');
  assert.equal(box.sent.length, 0, 'unknown address gets no mail');
  const token = tokenFrom(resetMail, 'reset');
  assert.ok(token);

  const weak = await post(service, { action: 'reset-password', token, password: 'short' });
  assert.deepEqual(await weak.json(), { error: { code: 'INVALID_PASSWORD' } });
  const newPassword = 'Loopuff-new-password-2026';
  const done = await post(service, { action: 'reset-password', token, password: newPassword });
  assert.equal(done.status, 200);
  assert.deepEqual(await done.json(), { reset: true });
  const reused = await post(service, { action: 'reset-password', token, password: newPassword });
  assert.equal(reused.status, 400);
  assert.deepEqual(await reused.json(), { error: { code: 'INVALID_TOKEN' } });

  const old = await service(new Request(`${baseURL}/api/account`, { headers: { Cookie: oldCookie } }));
  assert.equal((await old.json()).user, null, 'old session revoked');
  const oldLogin = await post(service, { action: 'sign-in', ...credentials });
  assert.equal(oldLogin.status, 401);
  const newLogin = await post(service, { action: 'sign-in', email: credentials.email, password: newPassword });
  assert.equal(newLogin.status, 200);
});

test('email verification link marks the address verified; bad tokens are rejected', async t => {
  const box = mailbox();
  const service = await makeService(t, await tempDatabase(t), { sendMail: box.sendMail });
  const signup = await post(service, { action: 'sign-up', ...credentials });
  const cookie = cookiesFrom(signup);
  await box.next();
  const anonymous = await post(service, { action: 'send-verification' });
  assert.deepEqual(await anonymous.json(), { error: { code: 'AUTH_REQUIRED' } });
  const resend = await post(service, { action: 'send-verification', locale: 'ar' }, { headers: { Cookie: cookie } });
  assert.equal(resend.status, 200);
  assert.equal((await resend.json()).sent, true);
  const mail = await box.next();
  assert.match(mail.html, /dir="rtl"/);
  const bad = await post(service, { action: 'verify-email', token: 'not.a.token' });
  assert.equal(bad.status, 400);
  assert.deepEqual(await bad.json(), { error: { code: 'INVALID_TOKEN' } });
  const ok = await post(service, { action: 'verify-email', token: tokenFrom(mail, 'verify') });
  assert.deepEqual(await ok.json(), { verified: true });
  const session = await service(new Request(`${baseURL}/api/account`, { headers: { Cookie: cookie } }));
  const body = await session.json();
  assert.equal(body.mail, true);
  assert.equal(body.user.emailVerified, true);
  const again = await post(service, { action: 'send-verification' }, { headers: { Cookie: cookie } });
  assert.equal((await again.json()).sent, false);
});

test('a failing mail provider never blocks sign-up or reveals accounts, and is reported on explicit resend', async t => {
  const errors = [];
  const service = await makeService(t, await tempDatabase(t), { sendMail: async () => { throw Object.assign(Error('x'), { code: 'MAIL_FAILED' }); }, onMailError: code => errors.push(code) });
  const signup = await post(service, { action: 'sign-up', ...credentials });
  assert.equal(signup.status, 200);
  const reset = await post(service, { action: 'request-reset', email: credentials.email });
  assert.deepEqual(await reset.json(), { sent: true });
  const resend = await post(service, { action: 'send-verification' }, { headers: { Cookie: cookiesFrom(signup) } });
  assert.equal(resend.status, 503);
  assert.deepEqual(await resend.json(), { error: { code: 'MAIL_UNAVAILABLE' } });
  await new Promise(r => setTimeout(r, 30));
  assert.ok(errors.length >= 2);
});

test('reset requests are limited per address', async t => {
  const box = mailbox();
  const service = await makeService(t, await tempDatabase(t), { sendMail: box.sendMail });
  for (let i = 0; i < 3; i++) assert.equal((await post(service, { action: 'request-reset', email: 'a@example.com' })).status, 200);
  const limited = await post(service, { action: 'request-reset', email: 'a@example.com' });
  assert.equal(limited.status, 429);
});
