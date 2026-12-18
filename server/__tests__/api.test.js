// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.DB_MEMORY = '1';            // fresh in-memory database with the dummy data
const { app } = await import('../app.js');

let server;
let base;
beforeAll(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = 'http://127.0.0.1:' + server.address().port;
});
afterAll(() => server.close());

/* tiny client that keeps the login cookie, like a browser */
function client(extraHeaders = {}) {
  let cookie = '';
  return async (method, url, body) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'content-type': 'application/json', cookie, ...extraHeaders },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
}
const loginAs = async (email) => {
  const c = client();
  const r = await c('POST', '/api/auth/login', { email, password: '123456' });
  expect(r.status).toBe(200);
  return c;
};
const pct = (attendance, roll) => {
  let total = 0;
  let ok = 0;
  Object.values(attendance).forEach((reg) => {
    const row = reg.rows[roll];
    if (!row) return;
    total++;
    if (row.status !== 'a') ok++;
  });
  return (ok / total) * 100;
};

describe('auth', () => {
  it('rejects a wrong password', async () => {
    const r = await client()('POST', '/api/auth/login', { email: 'riya@gmail.com', password: 'nope' });
    expect(r.status).toBe(401);
  });

  it('does not let anyone sign up as dean', async () => {
    const r = await client()('POST', '/api/auth/signup', { name: 'X', id: 'X1', email: 'x@x.com', role: 'dean', pass: '123456', confirm: '123456' });
    expect(r.status).toBe(400);
  });

  it('blocks the API without a login', async () => {
    expect((await client()('GET', '/api/data')).status).toBe(401);
  });
});

describe('dean-only leave approval', () => {
  it('a teacher cannot approve leave', async () => {
    const teacher = await loginAs('john@gmail.com');
    const r = await teacher('PATCH', '/api/leaves/m1001', { status: 'Approved' });
    expect(r.status).toBe(403);
  });

  it('a student cannot approve their own leave', async () => {
    const riya = await loginAs('riya@gmail.com');
    expect((await riya('PATCH', '/api/leaves/m1001', { status: 'Approved' })).status).toBe(403);
  });

  it('dean approval turns the absences into Medical and raises the percentage', async () => {
    const riya = await loginAs('riya@gmail.com');
    const before = pct((await riya('GET', '/api/data')).body.attendance, '21CS114');

    const dean = await loginAs('dean@gmail.com');
    const r = await dean('PATCH', '/api/leaves/m1001', { status: 'Approved', comment: 'Get well soon' });
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('Approved');
    expect(r.body.decidedBy).toBe('Dr. Neha Kapoor');
    expect(r.body.converted).toBeGreaterThan(0);

    const after = pct((await riya('GET', '/api/data')).body.attendance, '21CS114');
    expect(after).toBeGreaterThan(before);

    // deciding twice is refused
    expect((await dean('PATCH', '/api/leaves/m1001', { status: 'Rejected' })).status).toBe(409);
  });
});

describe('privacy and roles', () => {
  it('a student only sees their own rows and leaves', async () => {
    const riya = await loginAs('riya@gmail.com');
    const { body } = await riya('GET', '/api/data');
    Object.values(body.attendance).forEach((reg) => expect(Object.keys(reg.rows)).toEqual(['21CS114']));
    body.leaves.forEach((l) => expect(l.studentId).toBe('21CS114'));
  });

  it('a student cannot save an attendance register', async () => {
    const riya = await loginAs('riya@gmail.com');
    const r = await riya('POST', '/api/registers', { key: 'k', record: { state: 'submitted', meta: { date: '2026-01-01' }, rows: {} } });
    expect(r.status).toBe(403);
  });

  it('a teacher saves a register and the student sees only their own row', async () => {
    const john = await loginAs('john@gmail.com');
    const record = {
      state: 'submitted',
      meta: { type: 'Day Scholar', group: 'G2', subject: 'Data Structures', date: '2026-12-01', lecture: 'Lecture 5' },
      rows: { '21CS114': { name: 'Riya', status: 'l', remark: 'bus late' }, '21CS101': { name: 'Aarav Malhotra', status: 'p', remark: '' } },
    };
    const saved = await john('POST', '/api/registers', { key: 'test-register', record });
    expect(saved.status).toBe(200);
    expect(saved.body.teacher).toBe('John');
    expect(saved.body.counts).toMatchObject({ p: 1, l: 1 });
    const riya = await loginAs('riya@gmail.com');
    const reg = (await riya('GET', '/api/data')).body.attendance['test-register'];
    expect(reg.rows).toEqual({ '21CS114': { name: 'Riya', status: 'l', remark: 'bus late' } });
  });

  it('a student can apply for leave and the dean sees it as Pending', async () => {
    const sana = await loginAs('sana@gmail.com');
    const r = await sana('POST', '/api/leaves', { type: 'duty', start: '2026-12-01', end: '2026-12-02', reason: 'Robotics fest' });
    expect(r.status).toBe(201);
    const dean = await loginAs('dean@gmail.com');
    const all = (await dean('GET', '/api/data')).body.leaves;
    expect(all.find((l) => l.id === r.body.id).status).toBe('Pending');
  });
});

describe('hardening', () => {
  it('blocks a state-changing request that comes from another website (CSRF)', async () => {
    const r = await client({ origin: 'https://evil.example' })('POST', '/api/auth/login', { email: 'riya@gmail.com', password: '123456' });
    expect(r.status).toBe(403);
  });

  it('allows a request whose Origin is our own site', async () => {
    const r = await client({ origin: base })('POST', '/api/auth/login', { email: 'riya@gmail.com', password: '123456' });
    expect(r.status).toBe(200);
  });

  it('gives every leave request a unique id, even when sent at the same moment', async () => {
    const sana = await loginAs('sana@gmail.com');
    const body = { type: 'duty', start: '2026-12-05', end: '2026-12-05', reason: 'Hackathon' };
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => sana('POST', '/api/leaves', body)));
    results.forEach((r) => expect(r.status).toBe(201));
    expect(new Set(results.map((r) => r.body.id)).size).toBe(5);
  });

  it('a transaction rolls back everything when one step fails', async () => {
    const { transaction, query } = await import('../db.js');
    await expect(transaction(async (q) => {
      await q(`INSERT INTO decisions (name, status) VALUES ('rollback-test', 'Approved')`);
      throw new Error('boom');
    })).rejects.toThrow('boom');
    expect(await query(`SELECT 1 FROM decisions WHERE name = 'rollback-test'`)).toHaveLength(0);
  });
});
