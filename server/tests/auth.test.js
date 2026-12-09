import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { default: app } = await import('../src/app.js');
const { clearTestOutbox, getTestOutbox } = await import('../src/services/mailer.js');
const { requireRole } = await import('../src/middleware/requireRole.js');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  clearTestOutbox();
  await mongoose.connection.db.dropDatabase();
});

function extractToken(text) {
  const match = String(text).match(/token=([^\s&]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

describe('Phase 3 auth, verification, reset, lockout, and role middleware', () => {
  it('allows newly registered user to post items immediately without email verification', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@campus.edu',
      password: 'Password1'
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.emailVerified).toBe(true);

    const created = await agent.post('/api/items').send({
      type: 'lost',
      category: 'Keys',
      color: 'Silver',
      zone: 'Library',
      dateFrom: '2026-08-19',
      title: 'Lost key',
      description: 'Silver key near desk.'
    });
    expect(created.status).toBe(201);
  });

  it('rotates refresh tokens and detects reuse', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@campus.edu',
      password: 'Password1'
    });
    const oldCookies = reg.headers['set-cookie'];

    const firstRefresh = await agent.post('/api/auth/refresh');
    expect(firstRefresh.status).toBe(200);

    // Replay old pre-rotation cookie: triggers reuse detection (401) and revokes session
    const staleRes = await request(app).post('/api/auth/refresh').set('Cookie', oldCookies);
    expect(staleRes.status).toBe(401);
    expect(staleRes.body.error.code).toBe('REFRESH_REUSE_DETECTED');
  });

  it('locks account after 5 failed login attempts', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Charlie',
      email: 'charlie@campus.edu',
      password: 'Password1'
    });

    for (let i = 0; i < 5; i += 1) {
      const res = await request(app).post('/api/auth/login').send({
        email: 'charlie@campus.edu',
        password: 'WrongPassword1'
      });
      expect(res.status).toBe(401);
    }

    const locked = await request(app).post('/api/auth/login').send({
      email: 'charlie@campus.edu',
      password: 'Password1'
    });
    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
  });

  it('supports forgot-password and single-use reset-password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Dana',
      email: 'dana@campus.edu',
      password: 'Password1'
    });

    const forgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'dana@campus.edu' });
    expect(forgot.status).toBe(200);

    // Unknown email returns same 200 without leaking existence
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@campus.edu' });
    expect(unknown.status).toBe(200);

    const token = extractToken(getTestOutbox().at(-1).text);
    const reset1 = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'NewPassword2' });
    expect(reset1.status).toBe(200);

    // Single-use check
    const reset2 = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, password: 'NewPassword3' });
    expect(reset2.status).toBe(400);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'dana@campus.edu',
      password: 'NewPassword2'
    });
    expect(loginNew.status).toBe(200);
  });

  it('enforces role middleware', () => {
    const guard = requireRole('admin');
    let passedError = null;
    guard({ userId: '123', userRole: 'user' }, {}, err => {
      passedError = err;
    });
    expect(passedError.status).toBe(403);

    let allowed = false;
    guard({ userId: '123', userRole: 'admin' }, {}, err => {
      if (!err) allowed = true;
    });
    expect(allowed).toBe(true);
  });

  it('revokes all sessions on logout-all', async () => {
    const agent1 = request.agent(app);
    await agent1.post('/api/auth/register').send({
      name: 'Eve',
      email: 'eve@campus.edu',
      password: 'Password1'
    });
    const agent2 = request.agent(app);
    await agent2.post('/api/auth/login').send({
      email: 'eve@campus.edu',
      password: 'Password1'
    });

    const outAll = await agent1.post('/api/auth/logout-all');
    expect(outAll.status).toBe(200);

    const refresh2 = await agent2.post('/api/auth/refresh');
    expect(refresh2.status).toBe(401);
  });
});
