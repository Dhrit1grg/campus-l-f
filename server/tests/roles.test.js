import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { clearTestOutbox } = await import('../src/services/mailer.js');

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

  it('attaches referenced item details to admin flags', async () => {
    const student = await createAgentWithRole('flagger@campus.edu', 'user');
    const admin = await createAgentWithRole('admin9@campus.edu', 'admin');

    const itemRes = await student.post('/api/items').send({
      type: 'lost',
      category: 'Accessories',
      color: 'Brown',
      zone: 'Library',
      dateFrom: '2026-08-19',
      title: 'Brown leather wallet',
      description: 'Lost near study carrels.'
    });
    expect(itemRes.status).toBe(201);
    const itemId = itemRes.body.item._id;

    const flagRes = await student.post(`/api/items/${itemId}/flag`).send({
      reason: 'spam',
      details: 'Duplicate post'
    });
    expect(flagRes.status).toBe(201);

    const flags = await admin.get('/api/admin/flags');
    expect(flags.status).toBe(200);
    expect(flags.body.data).toHaveLength(1);
    expect(flags.body.data[0].item).toBeTruthy();
    expect(flags.body.data[0].item.title).toBe('Brown leather wallet');
  });

  it('supports security walk-in logging, custody updates, admin item management, and broadcast', async () => {
    const student = await createAgentWithRole('student9@campus.edu', 'user');
    const security = await createAgentWithRole('sec9@campus.edu', 'security');
    const admin = await createAgentWithRole('admin10@campus.edu', 'admin');

    const walkIn = await security.post('/api/security/walk-in').send({
      title: 'Silver Casio Watch',
      category: 'Accessories',
      color: 'Silver',
      zone: 'Main Gate',
      description: 'Handed in at main gate desk.',
      location: 'Main Desk Shelf B',
      tagNumber: 'SEC-901'
    });
    expect(walkIn.status).toBe(201);
    expect(walkIn.body.item.custody.state).toBe('at_security_desk');
    const itemId = walkIn.body.item._id;

    const updatedCustody = await security
      .patch(`/api/security/items/${itemId}/custody`)
      .send({ location: 'Vault Locker 2', tagNumber: 'SEC-902', notes: 'Battery dead' });
    expect(updatedCustody.status).toBe(200);
    expect(updatedCustody.body.item.custody.tagNumber).toBe('SEC-902');
    expect(updatedCustody.body.item.custody.notes).toBe('Battery dead');

    const usersList = await admin.get('/api/admin/users');
    const targetUserId = usersList.body.data[0]._id;
    const activityRes = await admin.get(`/api/admin/users/${targetUserId}/activity`);
    expect(activityRes.status).toBe(200);
    expect(activityRes.body.user._id).toBe(targetUserId);

    const bulkAdmin = await admin.post('/api/admin/items/bulk').send({
      ids: [itemId],
      status: 'closed'
    });
    expect(bulkAdmin.status).toBe(200);
    expect(bulkAdmin.body.modifiedCount).toBe(1);

    const allItems = await admin.get('/api/admin/items');
    expect(allItems.status).toBe(200);
    expect(allItems.body.total).toBe(1);

    const statusUpdate = await admin
      .post(`/api/admin/items/${itemId}/status`)
      .send({ status: 'returned' });
    expect(statusUpdate.status).toBe(200);
    expect(statusUpdate.body.item.status).toBe('returned');

    const broadcast = await admin.post('/api/admin/broadcast').send({
      title: 'Extended Desk Hours',
      body: 'Security desk is open until 9 PM this week.'
    });
    expect(broadcast.status).toBe(201);
    expect(broadcast.body.sentCount).toBe(3);

    const notifs = await student.get('/api/notifications');
    expect(notifs.status).toBe(200);
    expect(notifs.body.data.some(n => n.type === 'announcement')).toBe(true);

    const itemsCsv = await admin.get('/api/admin/export.csv?type=items');
    expect(itemsCsv.status).toBe(200);
    expect(itemsCsv.text).toContain('Silver Casio Watch');

    const zonesRes = await admin.get('/api/admin/zones');
    const firstZone = zonesRes.body.data[0];
    const editedZone = await admin
      .patch(`/api/admin/zones/${firstZone._id}`)
      .send({ neighbors: ['Library', 'Cafeteria'] });
    expect(editedZone.status).toBe(200);
    expect(editedZone.body.zone.neighbors).toEqual(['Library', 'Cafeteria']);

    const batchRes = await security.post('/api/security/walk-in/batch').send({
      zone: 'Academic Block',
      location: 'Exam Sweep Bin',
      items: [
        { title: 'TI-84 Calculator', category: 'Electronics', color: 'Black', tagNumber: 'SW-1' },
        { title: 'Blue Water Bottle', category: 'Bottle', color: 'Blue', tagNumber: 'SW-2' }
      ]
    });
    expect(batchRes.status).toBe(201);
    expect(batchRes.body.count).toBe(2);
  });
});
