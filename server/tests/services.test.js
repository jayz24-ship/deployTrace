const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');
const { hashApiKey } = require('../src/utils/apiKey');
const {
  listServices,
  createService,
  updateService,
  deleteService,
} = require('../src/services/service.service');

const TEST_SECRET = 'services-test-secret';
const originalJwtSecret = process.env.JWT_SECRET;

function makeAuthHeader() {
  const token = jwt.sign({ email: 'eng@example.com' }, TEST_SECRET, {
    subject: new mongoose.Types.ObjectId().toString(),
  });
  return `Bearer ${token}`;
}

describe('Services API and service layer', () => {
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

  describe('Auth protection', () => {
    it('rejects unauthenticated GET /api/services with 401', async () => {
      const res = await request(app).get('/api/services');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects unauthenticated POST /api/services with 401', async () => {
      const res = await request(app).post('/api/services').send({ name: 'api-gateway' });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('Zod validation', () => {
    it('returns 400 VALIDATION_ERROR when creating a service with empty name', async () => {
      const res = await request(app)
        .post('/api/services')
        .set('Authorization', makeAuthHeader())
        .send({ name: '   ' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when dependsOn contains invalid ObjectId', async () => {
      const res = await request(app)
        .post('/api/services')
        .set('Authorization', makeAuthHeader())
        .send({ name: 'api-gateway', dependsOn: ['not-an-objectid'] });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('returns 400 VALIDATION_ERROR when patching with empty name', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .patch(`/api/services/${id}`)
        .set('Authorization', makeAuthHeader())
        .send({ name: '' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/services', () => {
    it('returns services sorted by createdAt desc without apiKeyHash', async () => {
      const mockServices = [
        {
          _id: new mongoose.Types.ObjectId().toString(),
          name: 'api-gateway',
          dependsOn: [],
          apiKeyHash: 'should-not-leak',
          createdAt: new Date('2026-01-02T00:00:00Z'),
        },
        {
          _id: new mongoose.Types.ObjectId().toString(),
          name: 'auth-service',
          dependsOn: [],
          createdAt: new Date('2026-01-01T00:00:00Z'),
        },
      ];

      const sortMock = jest.fn().mockResolvedValue(mockServices);
      const selectMock = jest.fn().mockReturnValue({ sort: sortMock });
      jest.spyOn(Service, 'find').mockReturnValue({ select: selectMock });

      const res = await request(app)
        .get('/api/services')
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(selectMock).toHaveBeenCalledWith('-apiKeyHash');
      expect(sortMock).toHaveBeenCalledWith({ createdAt: -1 });
      expect(res.body.services).toHaveLength(2);
      expect(res.body.services[0].apiKeyHash).toBeUndefined();
    });
  });

  describe('POST /api/services & SHA-256 key hashing', () => {
    it('stores SHA-256 digest of 32-byte hex key and returns raw apiKey once without apiKeyHash', async () => {
      const depId = new mongoose.Types.ObjectId().toString();

      const createSpy = jest.spyOn(Service, 'create').mockImplementation(async (doc) => ({
        _id: new mongoose.Types.ObjectId(),
        ...doc,
        toObject() {
          return {
            _id: this._id,
            name: this.name,
            dependsOn: this.dependsOn,
            apiKeyHash: this.apiKeyHash,
            isDemo: false,
          };
        },
      }));

      const res = await request(app)
        .post('/api/services')
        .set('Authorization', makeAuthHeader())
        .send({ name: 'api-gateway', dependsOn: [depId, depId] });

      expect(res.status).toBe(201);
      expect(res.body.apiKey).toMatch(/^[0-9a-f]{64}$/);
      expect(res.body.service.name).toBe('api-gateway');
      expect(res.body.service.dependsOn).toEqual([depId]);
      expect(res.body.service.apiKeyHash).toBeUndefined();

      const expectedHash = crypto
        .createHash('sha256')
        .update(res.body.apiKey)
        .digest('hex');

      expect(createSpy).toHaveBeenCalledWith({
        name: 'api-gateway',
        dependsOn: [depId],
        apiKeyHash: expectedHash,
      });
      expect(hashApiKey(res.body.apiKey)).toBe(expectedHash);
    });
  });

  describe('PATCH /api/services/:id', () => {
    it('rejects self-dependency with 400 SELF_DEPENDENCY', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const findSpy = jest.spyOn(Service, 'findByIdAndUpdate');

      const res = await request(app)
        .patch(`/api/services/${id}`)
        .set('Authorization', makeAuthHeader())
        .send({ dependsOn: [id] });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('SELF_DEPENDENCY');
      expect(findSpy).not.toHaveBeenCalled();
    });

    it('returns 404 when service does not exist', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const selectMock = jest.fn().mockResolvedValue(null);
      jest.spyOn(Service, 'findByIdAndUpdate').mockReturnValue({ select: selectMock });

      const res = await request(app)
        .patch(`/api/services/${id}`)
        .set('Authorization', makeAuthHeader())
        .send({ name: 'renamed-service' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('updates service and excludes apiKeyHash', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const depId = new mongoose.Types.ObjectId().toString();

      const selectMock = jest.fn().mockResolvedValue({
        toObject: () => ({
          _id: id,
          name: 'auth-v2',
          dependsOn: [depId],
          apiKeyHash: 'hidden',
        }),
      });
      const updateSpy = jest
        .spyOn(Service, 'findByIdAndUpdate')
        .mockReturnValue({ select: selectMock });

      const res = await request(app)
        .patch(`/api/services/${id}`)
        .set('Authorization', makeAuthHeader())
        .send({ name: 'auth-v2', dependsOn: [depId] });

      expect(res.status).toBe(200);
      expect(updateSpy).toHaveBeenCalledWith(
        id,
        { name: 'auth-v2', dependsOn: [depId] },
        { new: true, runValidators: true }
      );
      expect(res.body.service).toEqual({
        _id: id,
        name: 'auth-v2',
        dependsOn: [depId],
      });
    });
  });

  describe('DELETE /api/services/:id', () => {
    it('returns 409 ACTIVE_INCIDENT_EXISTS when a non-RESOLVED incident references the service', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Incident, 'exists').mockResolvedValue({ _id: new mongoose.Types.ObjectId() });
      const deleteSpy = jest.spyOn(Service, 'findByIdAndDelete');

      const res = await request(app)
        .delete(`/api/services/${id}`)
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ACTIVE_INCIDENT_EXISTS');
      expect(Incident.exists).toHaveBeenCalledWith({
        serviceId: id,
        status: { $ne: 'RESOLVED' },
      });
      expect(deleteSpy).not.toHaveBeenCalled();
    });

    it('deletes the service and pulls its ID from other services dependsOn arrays', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Incident, 'exists').mockResolvedValue(null);
      jest.spyOn(Service, 'findByIdAndDelete').mockResolvedValue({ _id: id });
      const pullSpy = jest.spyOn(Service, 'updateMany').mockResolvedValue({ modifiedCount: 1 });

      const res = await request(app)
        .delete(`/api/services/${id}`)
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ deleted: true, id });
      expect(pullSpy).toHaveBeenCalledWith(
        { dependsOn: id },
        { $pull: { dependsOn: id } }
      );
    });
  });

  describe('service.service unit exports', () => {
    it('exposes listServices, createService, updateService, and deleteService', async () => {
      expect(typeof listServices).toBe('function');
      expect(typeof createService).toBe('function');
      expect(typeof updateService).toBe('function');
      expect(typeof deleteService).toBe('function');
    });
  });
});
