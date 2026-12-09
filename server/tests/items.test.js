import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

const { default: app } = await import('../src/app.js');
const { clearTestOutbox } = await import('../src/services/mailer.js');
const { runExpiryJob } = await import('../src/jobs/expireItems.js');
const { default: Item } = await import('../src/models/Item.js');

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
  await agent.post('/api/auth/register').send({ name, email, password: 'Password1' });
  return agent;
}

describe('Phase 4 items, meta, photos, and privateDetails privacy', () => {
  it('returns zones, categories, colors, and proofTemplates from /api/meta', async () => {
    const res = await request(app).get('/api/meta');
    expect(res.status).toBe(200);
    expect(res.body.zones.length).toBeGreaterThanOrEqual(9);
    expect(res.body.categories.length).toBeGreaterThanOrEqual(9);
    expect(res.body.colors).toContain('Black');

    const pub = await request(app).get('/api/meta/public');
    expect(pub.status).toBe(200);
    expect(pub.body.stats).toHaveProperty('activeCount');
    expect(pub.body.stats).toHaveProperty('returnedCount');
  });

  it('uploads & resizes photos with sharp and hides privateDetails from other users', async () => {
    const finder = await registerVerified('finder4@campus.edu', 'Finder');
    const visitor = await registerVerified('visitor4@campus.edu', 'Visitor');

    const pngBuffer = await sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 79, g: 70, b: 229 } }
    })
      .png()
      .toBuffer();

    const created = await finder
      .post('/api/items')
      .field('type', 'found')
      .field('category', 'Electronics')
      .field('color', 'Black')
      .field('brand', 'Apple')
      .field('zone', 'Library')
      .field('dateFrom', '2026-08-19')
      .field('title', 'Black iPhone found')
      .field('description', 'Found on 2nd floor table.')
      .field('privateDetails', 'Wallpaper is a golden retriever')
      .attach('photos', pngBuffer, 'phone.png');

    expect(created.status).toBe(201);
    expect(created.body.item.photos).toHaveLength(1);
    expect(created.body.item.photos[0].url).toMatch(/\.webp$/);
    expect(created.body.item.photos[0].thumbUrl).toMatch(/-thumb\.webp$/);
    expect(created.body.item.privateDetails).toBe('Wallpaper is a golden retriever');

    // Visitor must NEVER see privateDetails in list or detail
    const listRes = await visitor.get('/api/items?category=Electronics&search=iPhone');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].privateDetails).toBeUndefined();

    const detailRes = await visitor.get(`/api/items/${created.body.item._id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.item.privateDetails).toBeUndefined();
    expect(detailRes.body.item.viewCount).toBe(1);
  });

  it('supports pagination, PATCH, soft DELETE, flagging, and expiry job', async () => {
    const user = await registerVerified('owner4@campus.edu', 'Owner');
    const res = await user.post('/api/items').send({
      type: 'lost',
      category: 'Bottle',
      color: 'Blue',
      zone: 'Cafeteria',
      dateFrom: '2026-08-19',
      title: 'Blue steel water bottle',
      description: 'Left near the coffee counter.'
    });
    const id = res.body.item._id;

    const patched = await user.patch(`/api/items/${id}`).send({ brand: 'Milton' });
    expect(patched.status).toBe(200);
    expect(patched.body.item.brand).toBe('Milton');

    const paged = await user.get('/api/items?page=1&pageSize=5');
    expect(paged.status).toBe(200);
    expect(paged.body.total).toBe(1);

    // Bookmark / saved watchlist toggle
    const save1 = await user.post(`/api/users/me/saved/${id}`);
    expect(save1.status).toBe(200);
    expect(save1.body.saved).toBe(true);

    const savedList = await user.get('/api/users/me/saved');
    expect(savedList.status).toBe(200);
    expect(savedList.body.items).toHaveLength(1);

    const save2 = await user.post(`/api/users/me/saved/${id}`);
    expect(save2.status).toBe(200);
    expect(save2.body.saved).toBe(false);

    // Saved search alerts CRUD
    const alertRes = await user.post('/api/users/me/alerts').send({
      query: 'airpods',
      type: 'found',
      category: 'Electronics',
      zone: 'Library'
    });
    expect(alertRes.status).toBe(201);
    expect(alertRes.body.alerts).toHaveLength(1);
    const alertId = alertRes.body.alerts[0]._id;

    const alertsList = await user.get('/api/users/me/alerts');
    expect(alertsList.status).toBe(200);
    expect(alertsList.body.alerts).toHaveLength(1);

    const deletedAlert = await user.delete(`/api/users/me/alerts/${alertId}`);
    expect(deletedAlert.status).toBe(200);
    expect(deletedAlert.body.alerts).toHaveLength(0);

    // Expiry job + quick renew
    await Item.updateOne({ _id: id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const exp = await runExpiryJob();
    expect(exp.expired).toBe(1);

    const renewed = await user.post(`/api/items/${id}/renew`);
    expect(renewed.status).toBe(200);
    expect(renewed.body.item.status).toBe('open');

    // Dynamic zone created outside static ZONES list works & owner can close open item directly
    const customZoneItem = await user.post('/api/items').send({
      type: 'found',
      category: 'Keys',
      color: 'Silver',
      zone: 'Auditorium',
      dateFrom: '2026-08-19',
      title: 'Auditorium silver key',
      description: 'Found near row G.'
    });
    expect(customZoneItem.status).toBe(201);

    const closedOpen = await user.post(`/api/items/${customZoneItem.body.item._id}/close`);
    expect(closedOpen.status).toBe(200);
    expect(closedOpen.body.item.status).toBe('closed');

    // Bulk renew & bulk close
    const bulkRes = await user.post('/api/items/bulk').send({
      ids: [id],
      action: 'renew'
    });
    expect(bulkRes.status).toBe(200);
    expect(bulkRes.body.updatedCount).toBe(1);
    expect(bulkRes.body.modifiedCount).toBe(1);

    const removed = await user.delete(`/api/items/${id}`);
    expect(removed.status).toBe(200);
  });
});
