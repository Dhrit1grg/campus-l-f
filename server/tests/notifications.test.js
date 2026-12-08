import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { default: app } = await import('../src/app.js');
const { clearTestOutbox, getTestOutbox } = await import('../src/services/mailer.js');
const { notifyUser } = await import('../src/services/notifier.js');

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

async function registerVerified(email, name = 'Student') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password: 'Password1' });
  const text = getTestOutbox().at(-1).text;
  const token = decodeURIComponent(text.match(/token=([^\s&]+)/)[1]);
  await agent.post('/api/auth/verify-email').send({ token });
  return { agent, userId: res.body.user.id };
}

describe('Phase 7 notifications & preferences', () => {
  it('creates, lists, marks read, and respects notification preferences', async () => {
    const { agent, userId } = await registerVerified('notif@campus.edu', 'Notif User');
    clearTestOutbox();

    await notifyUser({
      userId,
      type: 'system',
      title: 'Welcome to Findly',
      body: 'Notifications are active.'
    });

    expect(getTestOutbox()).toHaveLength(1);

    const unread1 = await agent.get('/api/notifications/unread-count');
    expect(unread1.body.count).toBe(1);

    const list1 = await agent.get('/api/notifications?unread=true');
    expect(list1.body.data).toHaveLength(1);
    const notifId = list1.body.data[0]._id;

    await agent.post(`/api/notifications/${notifId}/read`);
    const unread2 = await agent.get('/api/notifications/unread-count');
    expect(unread2.body.count).toBe(0);

    // Disable email notifications
    await agent.patch('/api/users/me').send({ notificationPrefs: { email: false } });
    clearTestOutbox();

    await notifyUser({
      userId,
      type: 'match_found',
      title: 'Match found',
      body: 'In-app only'
    });
    expect(getTestOutbox()).toHaveLength(0);

    await agent.post('/api/notifications/read-all');
    const unread3 = await agent.get('/api/notifications/unread-count');
    expect(unread3.body.count).toBe(0);

    const del = await agent.delete(`/api/notifications/${notifId}`);
    expect(del.status).toBe(200);
  });
});
