import request from 'supertest';
import app from '../app';
import { connectDB, disconnectDB } from '../config/db';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createTestMongoServer } from './mongoTestHelper';

describe('GET /api/health', () => {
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

  it('should return 200 OK with server and database status when connected', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
    expect(response.body).toHaveProperty('service', 'quality-time-server');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body.database).toEqual({
      status: 'connected',
      connected: true,
      readyState: 1
    });
  });

  it('should return 503 with degraded status when database is disconnected', async () => {
    await disconnectDB();
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toHaveProperty('status', 'degraded');
    expect(response.body.database).toEqual({
      status: 'disconnected',
      connected: false,
      readyState: 0
    });
  });
});
