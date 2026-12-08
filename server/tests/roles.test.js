import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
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

beforeEach(async () => {
  clearTestOutbox();
  await mongoose.connection.db.dropDatabase();
});

async function createAgentWithRole(email, role = 'user') {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ name: role, email, password: 'Password1' });
  const text = getTestOutbox().at(-1).text;
  const token = decodeURIComponent(text.match(/token=([^\s&]+)/)[1]);
  await agent.post('/api/auth/verify-email').send({ token });
  if (role !== 'user') {
    await User.updateOne({ email }, { $set: { role } });
    // Re-login so JWT carries updated role
    await agent.post('/api/auth/login').send({ email, password: 'Password1' });
  }
  return agent;
}

describe('Phase 8 role gating, security desk, and admin analytics', () => {
  it('blocks normal users from security and admin endpoints', async () => {
    const student = await createAgentWithRole('student8@campus.edu', 'user');
    const secRes = await student.get('/api/security/queue');
    expect(secRes.status).toBe(403);
    const adminRes = await student.get('/api/admin/stats');
    expect(adminRes.status).toBe(403);
  });

  it('allows security desk to receive items into custody and export CSV', async () => {
    const student = await createAgentWithRole('student8b@campus.edu', 'user');
    const security = await createAgentWithRole('sec8@campus.edu', 'security');

    const itemRes = await student.post('/api/items').send({
      type: 'found',
      category: 'Keys',
      color: 'Silver',
      zone: 'Main Gate',
      dateFrom: '2026-08-19',
      title: 'Keychain found',
      description: 'Found at main gate.'
    });
    const itemId = itemRes.body.item._id;

    const recv = await security
      .post(`/api/security/items/${itemId}/receive`)
      .send({ location: 'Desk Shelf B', tagNumber: 'TAG-42' });
    expect(recv.status).toBe(200);
    expect(recv.body.item.custody.state).toBe('at_security_desk');

    const csv = await security.get('/api/security/log.csv');
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('security.item_received');
  });

  it('allows admin to view stats, manage users, zones, and audit logs', async () => {
    const admin = await createAgentWithRole('admin8@campus.edu', 'admin');
    const stats = await admin.get('/api/admin/stats');
    expect(stats.status).toBe(200);
    expect(stats.body.totalUsers).toBe(1);

    const zone = await admin.post('/api/admin/zones').send({ name: 'Auditorium' });
    expect(zone.status).toBe(201);

    const users = await admin.get('/api/admin/users');
    expect(users.status).toBe(200);
    expect(users.body.data).toHaveLength(1);
  });
});
