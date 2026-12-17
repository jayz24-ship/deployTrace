const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const Service = require('../src/models/Service');
const Deployment = require('../src/models/Deployment');
const Incident = require('../src/models/Incident');
const { hashApiKey } = require('../src/utils/apiKey');
const { seedDemo } = require('../src/utils/seedDemo');

const TEST_SECRET = 'webhooks-test-secret';
const originalJwtSecret = process.env.JWT_SECRET;

function makeAuthHeader() {
  const token = jwt.sign({ email: 'eng@example.com' }, TEST_SECRET, {
    subject: new mongoose.Types.ObjectId().toString(),
  });
  return `Bearer ${token}`;
}

describe('Webhook deployment ingestion & Demo seed', () => {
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

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('POST /api/webhooks/deployments', () => {
    it('returns 401 UNAUTHORIZED when x-api-key header is missing', async () => {
      const res = await request(app)
        .post('/api/webhooks/deployments')
        .send({ version: 'v1.0.0', environment: 'production' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 INVALID_API_KEY when hashed key does not match any service', async () => {
      const findOneSpy = jest.spyOn(Service, 'findOne').mockResolvedValue(null);

      const res = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', 'bad-key-123')
        .send({ version: 'v1.0.0', environment: 'production' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_API_KEY');
      expect(findOneSpy).toHaveBeenCalledWith({
        apiKeyHash: hashApiKey('bad-key-123'),
      });
    });

    it('returns 400 VALIDATION_ERROR for invalid deployment body', async () => {
      const serviceId = new mongoose.Types.ObjectId();
      jest.spyOn(Service, 'findOne').mockResolvedValue({ _id: serviceId, name: 'api-gateway' });

      const res = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', 'valid-key')
        .send({
          version: '',
          environment: 'qa',
          linesChanged: -5,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 201 with saved deployment on valid webhook ingestion', async () => {
      const serviceId = new mongoose.Types.ObjectId();
      const rawKey = 'raw-service-api-key';
      const deployedAtIso = '2026-12-17T10:00:00.000Z';

      jest.spyOn(Service, 'findOne').mockResolvedValue({ _id: serviceId, name: 'auth-service' });

      const createSpy = jest.spyOn(Deployment, 'create').mockImplementation(async (doc) => ({
        _id: new mongoose.Types.ObjectId(),
        ...doc,
      }));

      const res = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', rawKey)
        .send({
          version: 'v2.1.0',
          environment: 'production',
          tags: ['config-change'],
          linesChanged: 120,
          deployedAt: deployedAtIso,
        });

      expect(res.status).toBe(201);
      expect(Service.findOne).toHaveBeenCalledWith({
        apiKeyHash: hashApiKey(rawKey),
      });
      expect(createSpy).toHaveBeenCalledWith({
        serviceId,
        version: 'v2.1.0',
        environment: 'production',
        tags: ['config-change'],
        linesChanged: 120,
        deployedAt: new Date(deployedAtIso),
      });
      expect(res.body.deployment.version).toBe('v2.1.0');
      expect(res.body.deployment.serviceId).toBe(serviceId.toString());
    });

    it('applies default tags, linesChanged, and deployedAt when omitted', async () => {
      const serviceId = new mongoose.Types.ObjectId();
      jest.spyOn(Service, 'findOne').mockResolvedValue({ _id: serviceId });
      const createSpy = jest.spyOn(Deployment, 'create').mockImplementation(async (doc) => ({
        _id: new mongoose.Types.ObjectId(),
        ...doc,
      }));

      const res = await request(app)
        .post('/api/webhooks/deployments')
        .set('x-api-key', 'valid-key')
        .send({
          version: 'v1.0.1',
          environment: 'staging',
        });

      expect(res.status).toBe(201);
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          serviceId,
          version: 'v1.0.1',
          environment: 'staging',
          tags: [],
          linesChanged: 0,
          deployedAt: expect.any(Date),
        })
      );
    });
  });

  describe('POST /api/demo/load & seedDemo', () => {
    it('rejects unauthenticated POST /api/demo/load with 401', async () => {
      const res = await request(app).post('/api/demo/load');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('wipes only isDemo: true records in order Incident -> Deployment -> Service and seeds demo chain', async () => {
      const callOrder = [];
      const createdServices = new Map();

      jest.spyOn(Incident, 'deleteMany').mockImplementation(async (filter) => {
        callOrder.push({ model: 'Incident', filter });
        return { deletedCount: 1 };
      });
      jest.spyOn(Deployment, 'deleteMany').mockImplementation(async (filter) => {
        callOrder.push({ model: 'Deployment', filter });
        return { deletedCount: 5 };
      });
      jest.spyOn(Service, 'deleteMany').mockImplementation(async (filter) => {
        callOrder.push({ model: 'Service', filter });
        return { deletedCount: 5 };
      });

      jest.spyOn(Service, 'create').mockImplementation(async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        createdServices.set(doc.name, created);
        return created;
      });

      let insertedDeployments = [];
      jest.spyOn(Deployment, 'insertMany').mockImplementation(async (docs) => {
        insertedDeployments = docs.map((d) => ({ _id: new mongoose.Types.ObjectId(), ...d }));
        return insertedDeployments;
      });

      const res = await request(app)
        .post('/api/demo/load')
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(callOrder).toEqual([
        { model: 'Incident', filter: { isDemo: true } },
        { model: 'Deployment', filter: { isDemo: true } },
        { model: 'Service', filter: { isDemo: true } },
      ]);

      const postgres = createdServices.get('postgres-cluster');
      const billing = createdServices.get('billing-service');
      const auth = createdServices.get('auth-service');
      const gateway = createdServices.get('api-gateway');
      const webApp = createdServices.get('web-app');

      expect(postgres.dependsOn).toEqual([]);
      expect(billing.dependsOn).toEqual([postgres._id]);
      expect(auth.dependsOn).toEqual([billing._id]);
      expect(gateway.dependsOn).toEqual([auth._id]);
      expect(webApp.dependsOn).toEqual([gateway._id]);

      for (const svc of createdServices.values()) {
        expect(svc.isDemo).toBe(true);
        expect(svc.apiKeyHash).toMatch(/^[0-9a-f]{64}$/);
      }

      expect(res.body).toEqual({
        servicesCount: 5,
        deploymentsCount: 5,
        targetServiceId: gateway._id.toString(),
      });
    });

    it('seeds deployments with expected relative timestamps and risk tags', async () => {
      jest.spyOn(Incident, 'deleteMany').mockResolvedValue({});
      jest.spyOn(Deployment, 'deleteMany').mockResolvedValue({});
      jest.spyOn(Service, 'deleteMany').mockResolvedValue({});

      const createdServices = new Map();
      jest.spyOn(Service, 'create').mockImplementation(async (doc) => {
        const created = { _id: new mongoose.Types.ObjectId(), ...doc };
        createdServices.set(doc.name, created);
        return created;
      });

      let inserted = [];
      jest.spyOn(Deployment, 'insertMany').mockImplementation(async (docs) => {
        inserted = docs;
        return docs;
      });

      const fixedNow = new Date('2026-12-17T12:00:00.000Z');
      await seedDemo(fixedNow);

      const byServiceId = new Map(inserted.map((d) => [d.serviceId.toString(), d]));
      const minutesBefore = (svcName) => {
        const dep = byServiceId.get(createdServices.get(svcName)._id.toString());
        return (fixedNow.getTime() - dep.deployedAt.getTime()) / (60 * 1000);
      };

      expect(minutesBefore('auth-service')).toBe(14);
      expect(minutesBefore('billing-service')).toBe(45);
      expect(minutesBefore('api-gateway')).toBe(180);
      expect(minutesBefore('postgres-cluster')).toBe(30);
      expect(minutesBefore('web-app')).toBe(10);

      expect(byServiceId.get(createdServices.get('auth-service')._id.toString()).tags).toEqual([
        'config-change',
      ]);
      expect(byServiceId.get(createdServices.get('billing-service')._id.toString()).tags).toEqual([
        'db-migration',
      ]);
      expect(inserted.every((d) => d.environment === 'production' && d.isDemo === true)).toBe(true);
    });
  });
});
