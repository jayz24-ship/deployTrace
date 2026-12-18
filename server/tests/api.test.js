const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');

jest.setTimeout(30000);

const MINUTES_MS = 60 * 1000;

describe('DeployTrace end-to-end API integration (MongoDB)', () => {
  let mongoServer = null;
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeAll(async () => {
    if (!process.env.JWT_SECRET) {
      process.env.JWT_SECRET = 'integration-test-jwt-secret-key';
    }

    let mongoUri = process.env.TEST_MONGO_URI;
    if (!mongoUri) {
      mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
    }

    await mongoose.connect(mongoUri);
    await Promise.all([
      User.syncIndexes(),
      Service.syncIndexes(),
      Deployment.syncIndexes(),
      Incident.syncIndexes(),
    ]);
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Service.deleteMany({}),
      Deployment.deleteMany({}),
      Incident.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  async function registerAndAuth(email = 'oncall@deploytrace.dev', password = 'password123') {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email, password });
    expect(res.status).toBe(201);
    return {
      token: res.body.token,
      user: res.body.user,
      authHeader: `Bearer ${res.body.token}`,
    };
  }

  describe('Auth & real unique index', () => {
    it('returns 401 UNAUTHORIZED for protected routes with missing or invalid JWT', async () => {
      const missingRes = await request(app).get('/api/services');
      expect(missingRes.status).toBe(401);
      expect(missingRes.body.error.code).toBe('UNAUTHORIZED');

      const invalidRes = await request(app)
        .get('/api/incidents')
        .set('Authorization', 'Bearer not.a.valid.jwt');
      expect(invalidRes.status).toBe(401);
      expect(invalidRes.body.error.code).toBe('UNAUTHORIZED');
    });

    it('maps duplicate email registration to 409 DUPLICATE_KEY via Mongo unique index', async () => {
      const first = await request(app)
        .post('/api/auth/register')
        .send({ email: 'Alice@Example.com', password: 'password123' });
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/auth/register')
        .send({ email: 'alice@example.com', password: 'password123' });
      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe('DUPLICATE_KEY');
    });

    it('issues a JWT on login that works on GET /api/auth/me and protected routes', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ email: 'eng@example.com', password: 'password123' });

      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'eng@example.com', password: 'password123' });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTruthy();

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('eng@example.com');

      const servicesRes = await request(app)
        .get('/api/services')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(servicesRes.status).toBe(200);
      expect(servicesRes.body.services).toEqual([]);
    });
  });

  describe('Services, webhook key & $pull cleanup', () => {
    it('returns raw apiKey once on creation and never exposes apiKeyHash in POST or GET', async () => {
      const { authHeader } = await registerAndAuth();

      const createRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'payments-api' });

      expect(createRes.status).toBe(201);
      expect(createRes.body.apiKey).toMatch(/^[0-9a-f]{64}$/);
      expect(createRes.body.service.name).toBe('payments-api');
      expect(createRes.body.service.apiKeyHash).toBeUndefined();

      const listRes = await request(app)
        .get('/api/services')
        .set('Authorization', authHeader);

      expect(listRes.status).toBe(200);
      expect(listRes.body.services).toHaveLength(1);
      expect(listRes.body.services[0].apiKeyHash).toBeUndefined();
    });

    it('rejects duplicate service names with 409 DUPLICATE_KEY', async () => {
      const { authHeader } = await registerAndAuth();

      const first = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'auth-service' });
      expect(first.status).toBe(201);

      const second = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'auth-service' });
      expect(second.status).toBe(409);
      expect(second.body.error.code).toBe('DUPLICATE_KEY');
    });

    it('blocks deleting a service referenced by an active incident (409) and $pulls dependsOn when clean', async () => {
      const { authHeader } = await registerAndAuth();

      const dbRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'postgres-db' });
      const dbId = dbRes.body.service._id;

      const apiRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'orders-api', dependsOn: [dbId] });
      const apiId = apiRes.body.service._id;

      const incRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', authHeader)
        .send({ title: 'DB timeouts', serviceId: dbId });
      expect(incRes.status).toBe(201);
      const incidentId = incRes.body.incident._id;

      const blockedDel = await request(app)
        .delete(`/api/services/${dbId}`)
        .set('Authorization', authHeader);
      expect(blockedDel.status).toBe(409);
      expect(blockedDel.body.error.code).toBe('ACTIVE_INCIDENT_EXISTS');

      // Resolve the incident so deletion is allowed
      await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'INVESTIGATING' });
      await request(app)
        .patch(`/api/incidents/${incidentId}/root-cause`)
        .set('Authorization', authHeader)
        .send({ rootCause: 'Not caused by a deploy' });
      await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'MITIGATED' });
      await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'RESOLVED' });

      const deleteRes = await request(app)
        .delete(`/api/services/${dbId}`)
        .set('Authorization', authHeader);
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body).toEqual({ deleted: true, id: dbId });

      const updatedApi = await Service.findById(apiId);
      expect(updatedApi.dependsOn.map((id) => id.toString())).toEqual([]);
    });
  });

  describe('Deployment webhook & Zod validation', () => {
    it('rejects missing/wrong x-api-key (401), invalid body (400), and persists valid deploy (201)', async () => {
      const { authHeader } = await registerAndAuth();

      const svcRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'checkout-service' });
      const { apiKey, service } = svcRes.body;

      const missingKeyRes = await request(app)
        .post('/api/webhooks/deployments')
        .send({ version: 'v1.0.0', environment: 'production' });
      expect(missingKeyRes.status).toBe(401);
      expect(missingKeyRes.body.error.code).toBe('UNAUTHORIZED');

      const badKeyRes = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', 'wrong-key')
        .send({ version: 'v1.0.0', environment: 'production' });
      expect(badKeyRes.status).toBe(401);
      expect(badKeyRes.body.error.code).toBe('INVALID_API_KEY');

      const invalidBodyRes = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', apiKey)
        .send({ version: '', environment: 'invalid-env', linesChanged: -3 });
      expect(invalidBodyRes.status).toBe(400);
      expect(invalidBodyRes.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: expect.any(String),
          details: expect.arrayContaining([
            expect.objectContaining({ field: expect.any(String), message: expect.any(String) }),
          ]),
        },
      });

      const validRes = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', apiKey)
        .send({
          version: 'v1.4.2',
          environment: 'production',
          tags: ['config-change'],
          linesChanged: 88,
        });

      expect(validRes.status).toBe(201);
      expect(validRes.body.deployment.serviceId).toBe(service._id);
      expect(validRes.body.deployment.version).toBe('v1.4.2');

      const saved = await Deployment.findById(validRes.body.deployment._id);
      expect(saved).not.toBeNull();
      expect(saved.tags).toEqual(['config-change']);
    });
  });

  describe('Incident state machine & atomic guards', () => {
    it('enforces forward-only transitions, rootCause rules, and timeline persistence', async () => {
      const { authHeader } = await registerAndAuth('lead@deploytrace.dev');

      const svcRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'edge-proxy' });
      const { service, apiKey } = svcRes.body;

      const deployRes = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', apiKey)
        .send({ version: 'v2.0.0', environment: 'production', tags: ['db-migration'] });
      const deploymentId = deployRes.body.deployment._id;

      const incRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', authHeader)
        .send({ title: '500 errors on /checkout', serviceId: service._id });
      expect(incRes.status).toBe(201);
      const incidentId = incRes.body.incident._id;

      // Skipped transition OPEN -> RESOLVED
      const skipRes = await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'RESOLVED' });
      expect(skipRes.status).toBe(409);
      expect(skipRes.body.error.code).toBe('INVALID_STATE_TRANSITION');

      // Setting rootCause in OPEN
      const openCauseRes = await request(app)
        .patch(`/api/incidents/${incidentId}/root-cause`)
        .set('Authorization', authHeader)
        .send({ rootCause: deploymentId });
      expect(openCauseRes.status).toBe(409);
      expect(openCauseRes.body.error.code).toBe('INVALID_STATE_FOR_ROOT_CAUSE');

      // OPEN -> INVESTIGATING -> MITIGATED
      const invRes = await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'INVESTIGATING' });
      expect(invRes.status).toBe(200);

      // Invalid rootCause candidate
      const badCauseRes = await request(app)
        .patch(`/api/incidents/${incidentId}/root-cause`)
        .set('Authorization', authHeader)
        .send({ rootCause: 'non-existent-cause' });
      expect(badCauseRes.status).toBe(400);
      expect(badCauseRes.body.error.code).toBe('INVALID_ROOT_CAUSE');

      const mitRes = await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'MITIGATED' });
      expect(mitRes.status).toBe(200);

      // Resolve without rootCause -> 400 ROOT_CAUSE_REQUIRED
      const noCauseResolveRes = await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'RESOLVED' });
      expect(noCauseResolveRes.status).toBe(400);
      expect(noCauseResolveRes.body.error.code).toBe('ROOT_CAUSE_REQUIRED');

      // Confirm root cause via deploymentId, then serviceName, then resolve
      const confirmByIdRes = await request(app)
        .patch(`/api/incidents/${incidentId}/root-cause`)
        .set('Authorization', authHeader)
        .send({ rootCause: deploymentId });
      expect(confirmByIdRes.status).toBe(200);
      expect(confirmByIdRes.body.incident.rootCause).toBe(deploymentId);

      const confirmByNameRes = await request(app)
        .patch(`/api/incidents/${incidentId}/root-cause`)
        .set('Authorization', authHeader)
        .send({ rootCause: 'edge-proxy' });
      expect(confirmByNameRes.status).toBe(200);
      expect(confirmByNameRes.body.incident.rootCause).toBe('edge-proxy');

      const resolveRes = await request(app)
        .patch(`/api/incidents/${incidentId}/status`)
        .set('Authorization', authHeader)
        .send({ status: 'RESOLVED' });
      expect(resolveRes.status).toBe(200);
      expect(resolveRes.body.incident.status).toBe('RESOLVED');

      const detailRes = await request(app)
        .get(`/api/incidents/${incidentId}`)
        .set('Authorization', authHeader);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.incident.timeline).toHaveLength(6);
      expect(detailRes.body.incident.timeline.map((e) => e.action)).toEqual([
        'Incident opened',
        'Status changed from OPEN to INVESTIGATING',
        'Status changed from INVESTIGATING to MITIGATED',
        `Root cause confirmed: ${deploymentId}`,
        'Root cause confirmed: edge-proxy',
        'Status changed from MITIGATED to RESOLVED',
      ]);
      for (const entry of detailRes.body.incident.timeline) {
        expect(entry.user).toBe('lead@deploytrace.dev');
        expect(new Date(entry.timestamp).toString()).not.toBe('Invalid Date');
      }
    });
  });

  describe('Custom startedAt 6-hour boundary', () => {
    it('includes deploy at exactly 360 min before startedAt (0 recency) and excludes 361 min before & 1 min after', async () => {
      const { authHeader } = await registerAndAuth();

      const svcRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'search-api' });
      const { service, apiKey } = svcRes.body;

      const startedAt = new Date('2026-12-18T12:00:00.000Z');

      await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', apiKey)
        .send({
          version: 'v-at-360',
          environment: 'staging',
          deployedAt: new Date(startedAt.getTime() - 360 * MINUTES_MS).toISOString(),
        });

      await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', apiKey)
        .send({
          version: 'v-at-361',
          environment: 'production',
          tags: ['db-migration'],
          deployedAt: new Date(startedAt.getTime() - 361 * MINUTES_MS).toISOString(),
        });

      await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', apiKey)
        .send({
          version: 'v-future-1m',
          environment: 'production',
          tags: ['config-change'],
          deployedAt: new Date(startedAt.getTime() + 1 * MINUTES_MS).toISOString(),
        });

      const incRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', authHeader)
        .send({
          title: 'Search latency',
          serviceId: service._id,
          startedAt: startedAt.toISOString(),
        });

      expect(incRes.status).toBe(201);
      const { suspects } = incRes.body.incident;
      expect(suspects).toHaveLength(1);
      expect(suspects[0].version).toBe('v-at-360');
      // 0 recency + 30 failing service + 0 risk + 0 production = 30
      expect(suspects[0].score).toBe(30);
      expect(suspects[0].factors).toEqual(
        expect.arrayContaining([expect.objectContaining({ points: 0 })])
      );
    });
  });

  describe('Demo loader idempotency & non-demo preservation', () => {
    it('loads demo idempotently, preserves non-demo records, and ranks demo scenario accurately', async () => {
      const { authHeader } = await registerAndAuth();

      // Create non-demo service, deployment, and incident
      const customSvcRes = await request(app)
        .post('/api/services')
        .set('Authorization', authHeader)
        .send({ name: 'custom-worker' });
      const customSvc = customSvcRes.body.service;
      const customKey = customSvcRes.body.apiKey;

      await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', customKey)
        .send({ version: 'v9.0.0', environment: 'production' });

      const customIncRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', authHeader)
        .send({ title: 'Custom worker backlog', serviceId: customSvc._id });
      const customIncidentId = customIncRes.body.incident._id;

      // Load demo twice
      const demo1 = await request(app)
        .post('/api/demo/load')
        .set('Authorization', authHeader);
      expect(demo1.status).toBe(200);
      expect(demo1.body.servicesCount).toBe(5);
      expect(demo1.body.deploymentsCount).toBe(5);

      const demo2 = await request(app)
        .post('/api/demo/load')
        .set('Authorization', authHeader);
      expect(demo2.status).toBe(200);
      expect(demo2.body.servicesCount).toBe(5);
      expect(demo2.body.deploymentsCount).toBe(5);

      // Verify no duplicate demo records and all non-demo records remain intact
      expect(await Service.countDocuments({ isDemo: true })).toBe(5);
      expect(await Service.countDocuments({ isDemo: false })).toBe(1);
      expect(await Deployment.countDocuments({ isDemo: true })).toBe(5);
      expect(await Deployment.countDocuments({ isDemo: false })).toBe(1);
      expect(await Incident.findById(customIncidentId)).not.toBeNull();

      // Open incident on returned targetServiceId (api-gateway)
      const demoIncRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', authHeader)
        .send({
          title: 'Demo 502 spike on api-gateway',
          serviceId: demo2.body.targetServiceId,
        });

      expect(demoIncRes.status).toBe(201);
      const ranked = demoIncRes.body.incident.suspects.map((s) => ({
        serviceName: s.serviceName,
        score: s.score,
      }));
      expect(ranked).toEqual([
        { serviceName: 'auth-service', score: 78 },
        { serviceName: 'billing-service', score: 65 },
        { serviceName: 'api-gateway', score: 60 },
      ]);
    });
  });
});
