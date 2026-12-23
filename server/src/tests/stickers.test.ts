import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Sticker, StickerPlacement } from '../models';
import { createTestMongoServer } from './mongoTestHelper';

describe('Sticker and StickerPlacement REST API', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    mongoServer = await createTestMongoServer();
    const uri = mongoServer.getUri();
    await connectDB(uri);
  });

  afterAll(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Sticker.deleteMany({});
    await StickerPlacement.deleteMany({});
  });

  describe('POST /api/stickers & GET /api/stickers', () => {
    it('creates a new reusable sticker', async () => {
      const res = await request(app)
        .post('/api/stickers')
        .send({ emoji: '🍕', name: 'Pizza Night' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.emoji).toBe('🍕');
      expect(res.body.name).toBe('Pizza Night');
      expect(res.body.familyId).toBe('mock-family-1');
    });

    it('creates a new reusable sticker with auto-assigned name when name is empty', async () => {
      const res = await request(app)
        .post('/api/stickers')
        .send({ emoji: '🍕' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.emoji).toBe('🍕');
      expect(res.body.name).toBe('Pizza');

      // Test fallback for non-emoji / unknown
      const resFallback = await request(app)
        .post('/api/stickers')
        .send({ emoji: '🛸✨' });
      expect(resFallback.status).toBe(201);
      expect(resFallback.body.name).toBe('Sticker');
    });

    it('rejects duplicate stickers in the same family', async () => {
      await request(app)
        .post('/api/stickers')
        .send({ emoji: '🍕', name: 'Pizza Night' });

      const res = await request(app)
        .post('/api/stickers')
        .send({ emoji: '🍕', name: 'Pizza Night' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already exists');
    });

    it('rejects stickers without emoji or invalid name length', async () => {
      const res1 = await request(app)
        .post('/api/stickers')
        .send({ emoji: '', name: 'Test' });
      expect(res1.status).toBe(400);

      const res2 = await request(app)
        .post('/api/stickers')
        .send({ emoji: '⭐', name: 'A'.repeat(25) });
      expect(res2.status).toBe(400);
    });

    it('returns list of saved stickers', async () => {
      await request(app).post('/api/stickers').send({ emoji: '⚽', name: 'Soccer' });
      await request(app).post('/api/stickers').send({ emoji: '🧹', name: 'Chores' });

      const res = await request(app).get('/api/stickers');
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(2);
      expect(res.body.some((s: any) => s.name === 'Soccer')).toBe(true);
      expect(res.body.some((s: any) => s.name === 'Chores')).toBe(true);
    });
  });

  describe('DELETE /api/stickers/:id', () => {
    it('deletes sticker and cleans up its placements', async () => {
      const stickerRes = await request(app)
        .post('/api/stickers')
        .send({ emoji: '🎂', name: 'Birthday' });
      const stickerId = stickerRes.body.id;

      // Create placement
      await request(app)
        .post('/api/sticker-placements')
        .send({ stickerId, date: '2026-12-25' });

      // Delete sticker
      const deleteRes = await request(app).delete(`/api/stickers/${stickerId}`);
      expect(deleteRes.status).toBe(200);

      // Verify sticker deleted
      const checkStickers = await request(app).get('/api/stickers');
      expect(checkStickers.body.length).toBe(0);

      // Verify placement deleted
      const checkPlacements = await request(app).get('/api/sticker-placements');
      expect(checkPlacements.body.length).toBe(0);
    });
  });

  describe('Sticker Placements API', () => {
    let testStickerId: string;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/stickers')
        .send({ emoji: '🍕', name: 'Pizza Night' });
      testStickerId = res.body.id;
    });

    it('creates placement, clamping x and y between 0 and 100', async () => {
      const res = await request(app)
        .post('/api/sticker-placements')
        .send({
          stickerId: testStickerId,
          date: '2026-12-15',
          x: 120, // Should clamp to 100
          y: -15  // Should clamp to 0
        });

      expect(res.status).toBe(201);
      expect(res.body.date).toBe('2026-12-15');
      expect(res.body.emoji).toBe('🍕');
      expect(res.body.name).toBe('Pizza Night');
      expect(res.body.x).toBe(100);
      expect(res.body.y).toBe(0);
      expect(res.body.size).toBe(48); // default size
    });

    it('creates placement with custom size clamped to [28, 96]', async () => {
      const res = await request(app)
        .post('/api/sticker-placements')
        .send({
          stickerId: testStickerId,
          date: '2026-12-15',
          size: 150 // Should clamp to 96
        });

      expect(res.status).toBe(201);
      expect(res.body.size).toBe(96);
    });

    it('validates date format YYYY-MM-DD on placement creation', async () => {
      const res = await request(app)
        .post('/api/sticker-placements')
        .send({
          stickerId: testStickerId,
          date: '12/15/2026'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('YYYY-MM-DD');
    });

    it('filters placements by start and end date query params', async () => {
      await request(app)
        .post('/api/sticker-placements')
        .send({ stickerId: testStickerId, date: '2026-12-10' });

      await request(app)
        .post('/api/sticker-placements')
        .send({ stickerId: testStickerId, date: '2026-12-15' });

      await request(app)
        .post('/api/sticker-placements')
        .send({ stickerId: testStickerId, date: '2026-12-20' });

      const resFiltered = await request(app)
        .get('/api/sticker-placements?start=2026-12-12&end=2026-12-18');

      expect(resFiltered.status).toBe(200);
      expect(resFiltered.body.length).toBe(1);
      expect(resFiltered.body[0].date).toBe('2026-12-15');
    });

    it('patches a placement with date and bounds validation', async () => {
      const createRes = await request(app)
        .post('/api/sticker-placements')
        .send({ stickerId: testStickerId, date: '2026-12-15' });

      const placementId = createRes.body.id;

      const patchRes = await request(app)
        .patch(`/api/sticker-placements/${placementId}`)
        .send({ date: '2026-12-16', x: 25, y: 75, name: 'Extra Cheese Pizza', size: 64 });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.date).toBe('2026-12-16');
      expect(patchRes.body.x).toBe(25);
      expect(patchRes.body.y).toBe(75);
      expect(patchRes.body.name).toBe('Extra Cheese Pizza');
      expect(patchRes.body.size).toBe(64);

      // Invalid date patch
      const invalidPatch = await request(app)
        .patch(`/api/sticker-placements/${placementId}`)
        .send({ date: 'invalid-date' });
      expect(invalidPatch.status).toBe(400);
    });

    it('deletes a placement', async () => {
      const createRes = await request(app)
        .post('/api/sticker-placements')
        .send({ stickerId: testStickerId, date: '2026-12-15' });

      const placementId = createRes.body.id;

      const delRes = await request(app)
        .delete(`/api/sticker-placements/${placementId}`);
      expect(delRes.status).toBe(200);

      const check = await request(app).get('/api/sticker-placements');
      expect(check.body.length).toBe(0);
    });
  });
});
