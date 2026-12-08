import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { default: app } = await import('../src/app.js');
const { clearTestOutbox, getTestOutbox } = await import('../src/services/mailer.js');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(() => {
  clearTestOutbox();
});

function extractToken(text) {
  const match = String(text).match(/token=([^\s&]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

describe('API foundation smoke tests', () => {
  it('returns 200 on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('returns structured 404 envelope for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      error: {
        code: 'NOT_FOUND'
      }
    });
  });

  it('registers, verifies email, and runs the item claim lifecycle', async () => {
    const finder = request.agent(app);
    const owner = request.agent(app);

    const regFinder = await finder.post('/api/auth/register').send({
      name: 'Finder Student',
      email: 'finder@campus.edu',
      password: 'Password1'
    });
    expect(regFinder.status).toBe(201);
    const finderToken = extractToken(getTestOutbox().at(-1).text);
    await finder.post('/api/auth/verify-email').send({ token: finderToken });

    const regOwner = await owner.post('/api/auth/register').send({
      name: 'Owner Student',
      email: 'owner@campus.edu',
      password: 'Password1'
    });
    expect(regOwner.status).toBe(201);
    const ownerToken = extractToken(getTestOutbox().at(-1).text);
    await owner.post('/api/auth/verify-email').send({ token: ownerToken });

    const created = await finder.post('/api/items').send({
      type: 'found',
      category: 'Keys',
      color: 'Silver',
      zone: 'Library',
      dateFrom: '2026-08-19',
      title: 'Silver hostel key',
      description: 'Found near the second floor printer.'
    });
    expect(created.status).toBe(201);
    const itemId = created.body.item._id;

    const claimed = await owner.post(`/api/items/${itemId}/claim`);
    expect(claimed.status).toBe(200);
    expect(claimed.body.item.status).toBe('claimed');

    const verified = await finder.post(`/api/items/${itemId}/verify`);
    expect(verified.status).toBe(200);
    expect(verified.body.item.status).toBe('verified');

    const closed = await finder.post(`/api/items/${itemId}/close`);
    expect(closed.status).toBe(200);
    expect(closed.body.item.status).toBe('closed');
  });
});
