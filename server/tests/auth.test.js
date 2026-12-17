const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const { requireAuth } = require('../src/middleware/auth');
const { errorHandler } = require('../src/middleware/errorHandler');

const TEST_SECRET = 'auth-test-secret';
const originalJwtSecret = process.env.JWT_SECRET;

function createMiddlewareApp() {
  const middlewareApp = express();
  middlewareApp.get('/protected', requireAuth, (req, res) => {
    res.json({ user: req.user });
  });
  middlewareApp.use(errorHandler);
  return middlewareApp;
}

describe('JWT authentication', () => {
  const middlewareApp = createMiddlewareApp();

  beforeAll(() => {
    process.env.JWT_SECRET = TEST_SECRET;
  });

  afterAll(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  it('rejects a missing Authorization header', async () => {
    const res = await request(middlewareApp).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.body.error.message).toBe('Authentication required');
  });

  it('rejects an invalid token', async () => {
    const res = await request(middlewareApp)
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('calls the next handler with the authenticated user', async () => {
    const token = jwt.sign({ email: 'person@example.com' }, TEST_SECRET, { subject: 'user-id' });
    const res = await request(middlewareApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: 'user-id', email: 'person@example.com' } });
  });

  it('returns 400 VALIDATION_ERROR for invalid registration input', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 VALIDATION_ERROR for invalid login input', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
