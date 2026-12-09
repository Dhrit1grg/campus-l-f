import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { scorePair, getMatchLabel } = await import('../src/services/matcher.js');
const { default: app } = await import('../src/app.js');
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

describe('Matcher v2 unit tests', () => {
  it('scores strong matches with synonyms and explanations', () => {
    const lost = {
      type: 'lost',
      category: 'Electronics',
      color: 'Black',
      zone: 'Library',
      dateFrom: '2026-08-18',
      dateTo: '2026-08-19',
      title: 'Black iPhone',
      description: 'Lost near reading table',
      reportedBy: 'user-a'
    };
    const found = {
      type: 'found',
      category: 'Electronics',
      color: 'Black',
      zone: 'Cafeteria',
      dateFrom: '2026-08-19',
      dateTo: '2026-08-19',
      title: 'Black smartphone',
      description: 'Found near reading table',
      reportedBy: 'user-b'
    };

    const res = scorePair(lost, found);
    expect(res.score).toBeGreaterThanOrEqual(75);
    expect(res.label).toBe('Strong');
    expect(res.explanations).toContain('Same category (Electronics)');
    expect(res.explanations).toContain('Library is right next to Cafeteria');
  });

  it('gives partial color credit for Multicolor and handles empty description', () => {
    const res = scorePair(
      {
        type: 'lost',
        category: 'Bag',
        color: 'Blue',
        zone: 'Main Gate',
        dateFrom: '2026-08-18',
        title: '',
        description: ''
      },
      {
        type: 'found',
        category: 'Bag',
        color: 'Multicolor',
        zone: 'Main Gate',
        dateFrom: '2026-08-18',
        title: '',
        description: ''
      }
    );
    expect(res.signals.color).toBe(55);
    expect(res.signals.description).toBe(0);
    expect(getMatchLabel(res.score)).toBe('Likely');
  });

  it('enforces hard filters (same user and found before lost minus tolerance)', () => {
    const sameUser = scorePair(
      { type: 'lost', category: 'Keys', color: 'Silver', zone: 'Library', dateFrom: '2026-08-18', reportedBy: 'u1' },
      { type: 'found', category: 'Keys', color: 'Silver', zone: 'Library', dateFrom: '2026-08-18', reportedBy: 'u1' }
    );
    expect(sameUser).toBeNull();

    const tooOld = scorePair(
      { type: 'lost', category: 'Keys', color: 'Silver', zone: 'Library', dateFrom: '2026-08-20', reportedBy: 'u1' },
      { type: 'found', category: 'Keys', color: 'Silver', zone: 'Library', dateFrom: '2026-08-10', dateTo: '2026-08-10', reportedBy: 'u2' }
    );
    expect(tooOld).toBeNull();
  });

  it('persists matches on item creation and keeps dismissed matches hidden', async () => {
    const registerVerified = async (email, name) => {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send({ name, email, password: 'Password1' });
      return agent;
    };

    const user1 = await registerVerified('u1@campus.edu', 'User One');
    const user2 = await registerVerified('u2@campus.edu', 'User Two');

    await user1.post('/api/items').send({
      type: 'lost',
      category: 'Bag',
      color: 'Black',
      zone: 'Library',
      dateFrom: '2026-08-18',
      title: 'Black HP backpack',
      description: 'HP backpack with coding sticker.'
    });

    await user2.post('/api/items').send({
      type: 'found',
      category: 'Bag',
      color: 'Black',
      zone: 'Library',
      dateFrom: '2026-08-18',
      title: 'Black rucksack found',
      description: 'HP backpack with coding sticker.'
    });

    const list1 = await user1.get('/api/matches');
    expect(list1.status).toBe(200);
    expect(list1.body.data).toHaveLength(1);
    const matchId = list1.body.data[0]._id;

    const dismissed = await user1.post(`/api/matches/${matchId}/dismiss`);
    expect(dismissed.status).toBe(200);

    const list2 = await user1.get('/api/matches');
    expect(list2.body.data).toHaveLength(0);

    const restored = await user1.post(`/api/matches/${matchId}/restore`);
    expect(restored.status).toBe(200);

    const saved = await user1.post(`/api/matches/${matchId}/save`);
    expect(saved.status).toBe(200);

    const savedList = await user1.get('/api/matches?status=saved');
    expect(savedList.body.data).toHaveLength(1);
    expect(savedList.body.data[0]._id).toBe(matchId);
  });
});
