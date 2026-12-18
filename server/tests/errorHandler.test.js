const express = require('express');
const request = require('supertest');
const { z } = require('zod');
const mongoose = require('mongoose');

const { validate } = require('../src/middleware/validate');
const { notFoundHandler, errorHandler } = require('../src/middleware/errorHandler');
const AppError = require('../src/utils/AppError');

const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');

function createTestApp() {
  const testApp = express();
  testApp.use(express.json());

  const schema = z.object({
    name: z.string().min(2),
    count: z.number().optional(),
  });

  testApp.post('/test/validate', validate(schema), (req, res) => {
    res.json({ body: req.body });
  });

  testApp.get('/test/cast-error', (_req, _res, next) => {
    next(new mongoose.Error.CastError('ObjectId', 'bad-id', 'id'));
  });

  testApp.get('/test/duplicate-key', (_req, _res, next) => {
    const err = new Error('E11000 duplicate key error');
    err.code = 11000;
    err.keyValue = { name: 'api-gateway' };
    next(err);
  });

  testApp.get('/test/duplicate-sensitive-key', (_req, _res, next) => {
    const err = new Error('E11000 duplicate key error');
    err.code = 11000;
    err.keyValue = { apiKeyHash: 'deadbeef123456', email: 'user@example.com' };
    next(err);
  });

  testApp.get('/test/app-error', (_req, _res, next) => {
    next(new AppError(409, 'SERVICE_IN_USE', 'Service has active incidents', { count: 1 }));
  });

  testApp.get('/test/unhandled', (_req, _res, next) => {
    next(new Error('Unexpected failure'));
  });

  testApp.use(notFoundHandler);
  testApp.use(errorHandler);
  return testApp;
}

describe('Models, validate, and errorHandler middleware', () => {
  const testApp = createTestApp();

  it('registers all Mongoose models and schema indexes', () => {
    expect(User.modelName).toBe('User');
    expect(Service.modelName).toBe('Service');
    expect(Deployment.modelName).toBe('Deployment');
    expect(Incident.modelName).toBe('Incident');

    const serviceIndexes = Service.schema.indexes();
    expect(serviceIndexes).toEqual(
      expect.arrayContaining([[{ apiKeyHash: 1 }, expect.objectContaining({ unique: true })]])
    );

    const deploymentIndexes = Deployment.schema.indexes();
    expect(deploymentIndexes).toEqual(
      expect.arrayContaining([[{ serviceId: 1, deployedAt: -1 }, expect.any(Object)]])
    );
  });

  it('assigns Zod-parsed body on valid input', async () => {
    const res = await request(testApp)
      .post('/test/validate')
      .send({ name: 'auth-service', extraField: 'stripped' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ body: { name: 'auth-service' } });
  });

  it('maps ZodError to 400 VALIDATION_ERROR', async () => {
    const res = await request(testApp).post('/test/validate').send({ name: 'a' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'name', message: expect.any(String) }),
      ])
    );
  });

  it('maps Mongoose CastError to 400 INVALID_ID', async () => {
    const res = await request(testApp).get('/test/cast-error');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'INVALID_ID',
        message: expect.any(String),
        details: null,
      },
    });
  });

  it('maps Mongo 11000 duplicate key error to 409 DUPLICATE_KEY', async () => {
    const res = await request(testApp).get('/test/duplicate-key');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'DUPLICATE_KEY',
        message: expect.any(String),
        details: { name: 'api-gateway' },
      },
    });
  });

  it('redacts sensitive fields like apiKeyHash on 11000 duplicate key errors while keeping normal fields', async () => {
    const res = await request(testApp).get('/test/duplicate-sensitive-key');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'DUPLICATE_KEY',
        message: 'Duplicate value for apiKeyHash, email',
        details: {
          apiKeyHash: '[REDACTED]',
          email: 'user@example.com',
        },
      },
    });
  });

  it('maps AppError to its statusCode and code', async () => {
    const res = await request(testApp).get('/test/app-error');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'SERVICE_IN_USE',
        message: 'Service has active incidents',
        details: { count: 1 },
      },
    });
  });

  it('maps unknown errors to 500 INTERNAL_ERROR', async () => {
    const res = await request(testApp).get('/test/unhandled');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        details: null,
      },
    });
  });
});
