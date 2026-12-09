import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-key-at-least-32-chars';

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

async function registerVerified(email, name = 'Student') {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ name, email, password: 'Password1' });
  return agent;
}

describe('Phase 6 claims, proof of ownership, chat, and handover', () => {
  it('completes full found->claim->approve->chat->handover flow and rejects invalid transitions', async () => {
    const finder = await registerVerified('finder6@campus.edu', 'Finder');
    const owner = await registerVerified('owner6@campus.edu', 'Owner');
    const rival = await registerVerified('rival6@campus.edu', 'Rival');

    const foundRes = await finder.post('/api/items').send({
      type: 'found',
      category: 'Electronics',
      color: 'Black',
      zone: 'Library',
      dateFrom: '2026-08-19',
      title: 'Black iPhone 15',
      description: 'Found near 2nd floor tables.',
      privateDetails: 'Wallpaper is a golden retriever'
    });
    const itemId = foundRes.body.item._id;

    // Two competing claims
    const claimOwner = await owner.post(`/api/items/${itemId}/claims`).send({
      note: 'Lost it after class',
      proofAnswers: [{ question: 'Lock screen?', answer: 'Golden retriever dog' }]
    });
    expect(claimOwner.status).toBe(201);
    const ownerClaimId = claimOwner.body.claim._id;

    const claimRival = await rival.post(`/api/items/${itemId}/claims`).send({
      note: 'Think it is mine',
      proofAnswers: [{ question: 'Lock screen?', answer: 'A mountain' }]
    });
    expect(claimRival.status).toBe(201);
    const rivalClaimId = claimRival.body.claim._id;

    // Claimant cannot see privateDetails; finder cannot see handoverCode before approval
    const ownerView = await owner.get(`/api/claims/${ownerClaimId}`);
    expect(ownerView.body.claim.item.privateDetails).toBeUndefined();

    // Approve owner claim -> auto-rejects rival claim & generates 6-digit handover code
    const approved = await finder.post(`/api/claims/${ownerClaimId}/approve`);
    expect(approved.status).toBe(200);
    expect(approved.body.claim.status).toBe('approved');
    expect(approved.body.claim.handoverCode).toBeUndefined();

    const rivalStatus = await rival.get(`/api/claims/${rivalClaimId}`);
    expect(rivalStatus.body.claim.status).toBe('rejected');

    // Invalid transition: cannot approve already approved claim
    const doubleApprove = await finder.post(`/api/claims/${ownerClaimId}/approve`);
    expect(doubleApprove.status).toBe(409);

    // Owner fetches their 6-digit handover code
    const ownerApproved = await owner.get(`/api/claims/${ownerClaimId}`);
    const code = ownerApproved.body.claim.handoverCode;
    expect(code).toMatch(/^\d{6}$/);

    // Chat inside claim (text + photo attachment)
    const msgRes = await owner
      .post(`/api/claims/${ownerClaimId}/messages`)
      .send({ body: 'Meet at Library desk at 4pm?' });
    expect(msgRes.status).toBe(201);

    const pngBuf = await sharp({
      create: { width: 64, height: 64, channels: 3, background: { r: 242, g: 169, b: 0 } }
    })
      .png()
      .toBuffer();

    const photoMsg = await owner
      .post(`/api/claims/${ownerClaimId}/messages`)
      .field('body', 'Here is my receipt')
      .attach('photos', pngBuf, 'receipt.png');
    expect(photoMsg.status).toBe(201);
    expect(photoMsg.body.message.attachments).toHaveLength(1);

    const msgs = await finder.get(`/api/claims/${ownerClaimId}/messages`);
    expect(msgs.body.data).toHaveLength(2);

    // Finder fetched messages -> owner's messages are now marked readBy finder
    const afterRead = await owner.get(`/api/claims/${ownerClaimId}/messages`);
    expect(afterRead.body.data[0].readBy.length).toBeGreaterThanOrEqual(2);

    // Wrong handover code fails
    const badHandover = await finder
      .post(`/api/claims/${ownerClaimId}/handover`)
      .send({ code: '000000' === code ? '111111' : '000000' });
    expect(badHandover.status).toBe(400);

    // Correct handover code completes return
    const goodHandover = await finder.post(`/api/claims/${ownerClaimId}/handover`).send({ code });
    expect(goodHandover.status).toBe(200);
    expect(goodHandover.body.claim.status).toBe('handed_over');
  });

  it('reopens item to open when a claim is unclaimed or rejected and exposes myClaim/itemClaims', async () => {
    const finder = await registerVerified('finder7@campus.edu', 'Finder');
    const claimant = await registerVerified('claimant7@campus.edu', 'Claimant');

    const itemRes = await finder.post('/api/items').send({
      type: 'found',
      category: 'Electronics',
      color: 'White',
      zone: 'Library',
      dateFrom: '2026-08-19',
      title: 'White wireless earbuds',
      description: 'Found on desk 4.'
    });
    const itemId = itemRes.body.item._id;

    const cRes = await claimant.post(`/api/items/${itemId}/claims`).send({
      note: 'Lost these near desk 4.'
    });
    expect(cRes.status).toBe(201);
    const claimId = cRes.body.claim._id;

    // Both claimant and finder see direct links to the claim chat from item detail
    const claimantItem = await claimant.get(`/api/items/${itemId}`);
    expect(claimantItem.body.item.status).toBe('claimed');
    expect(claimantItem.body.myClaim._id).toBe(claimId);

    const finderItem = await finder.get(`/api/items/${itemId}`);
    expect(finderItem.body.itemClaims).toHaveLength(1);
    expect(finderItem.body.itemClaims[0]._id).toBe(claimId);

    // Escalate dispute to security
    const escalated = await claimant
      .post(`/api/claims/${claimId}/escalate`)
      .send({ reason: 'Finder not responding' });
    expect(escalated.status).toBe(200);
    expect(escalated.body.claim.escalated).toBe(true);

    // Approve then unclaim/reject because wrong claimant
    await finder.post(`/api/claims/${claimId}/approve`);
    const rejected = await finder
      .post(`/api/claims/${claimId}/reject`)
      .send({ reason: 'Wrong owner' });
    expect(rejected.status).toBe(200);

    const reopened = await finder.get(`/api/items/${itemId}`);
    expect(reopened.body.item.status).toBe('open');
    expect(reopened.body.item.claimedBy).toBeNull();
  });
});
