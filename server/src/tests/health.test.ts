import request from 'supertest';
import app from '../app';

describe('GET /api/health', () => {
  it('should return 200 OK with status and service info', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
    expect(response.body).toHaveProperty('service', 'quality-time-server');
    expect(response.body).toHaveProperty('timestamp');
  });
});
