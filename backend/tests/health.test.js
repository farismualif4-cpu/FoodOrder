const request = require('supertest');
const app = require('../src/app');
const { disconnectDatabase } = require('../src/config/database');

describe('Stage 1 API Foundation', () => {
  afterAll(async () => {
    await disconnectDatabase();
  });

  test('GET /api/v1/health returns service status payload', async () => {
    const response = await request(app).get('/api/v1/health');

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('FoodOrder API is running');
    expect(response.body.data).toEqual(
      expect.objectContaining({
        service: 'foodorder-backend',
        environment: 'test',
        status: expect.stringMatching(/^(ok|degraded)$/),
        database: expect.stringMatching(/^(connected|disconnected)$/),
      })
    );
  });

  test('GET /api/v1/nonexistent returns consistent 404 JSON error', async () => {
    const response = await request(app).get('/api/v1/nonexistent');

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error).toEqual(
      expect.objectContaining({
        code: 'NOT_FOUND',
      })
    );
  });

  test('Malformed JSON request body returns 400 INVALID_JSON', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "bad-json"');

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});
