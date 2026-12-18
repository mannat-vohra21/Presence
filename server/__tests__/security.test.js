// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';

/* These tests need their OWN copy of the app (own rate-limit counters / own environment),
   so they live in a separate file: vitest gives every test file fresh modules. */

describe('login rate limit', () => {
  it('answers 429 after too many wrong passwords, and counts only failures', async () => {
    process.env.DB_MEMORY = '1';
    process.env.LOGIN_RATE_MAX = '3';
    const { app } = await import('../app.js');
    const server = app.listen(0);
    await new Promise((r) => server.once('listening', r));
    const url = 'http://127.0.0.1:' + server.address().port + '/api/auth/login';
    const login = (password) => fetch(url, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'riya@gmail.com', password }),
    }).then((r) => r.status);

    // successful logins never use up the allowance
    for (let i = 0; i < 4; i++) expect(await login('123456')).toBe(200);
    // three wrong passwords are answered normally...
    for (let i = 0; i < 3; i++) expect(await login('wrong')).toBe(401);
    // ...the fourth attempt is blocked, even with the right password
    expect(await login('wrong')).toBe(429);
    expect(await login('123456')).toBe(429);
    server.close();
  }, 30000);
});

describe('JWT secret', () => {
  it('refuses to start on Vercel without JWT_SECRET', async () => {
    vi.resetModules();
    const saved = { v: process.env.VERCEL, j: process.env.JWT_SECRET };
    process.env.VERCEL = '1';
    delete process.env.JWT_SECRET;
    await expect(import('../app.js?no-secret')).rejects.toThrow(/JWT_SECRET/);
    process.env.JWT_SECRET = 'a-long-random-test-secret';
    await expect(import('../app.js?with-secret')).resolves.toBeTruthy();
    if (saved.v === undefined) delete process.env.VERCEL; else process.env.VERCEL = saved.v;
    if (saved.j === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = saved.j;
  });
});
