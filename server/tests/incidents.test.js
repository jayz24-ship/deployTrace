const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const Incident = require('../src/models/Incident');
const Service = require('../src/models/Service');
const Deployment = require('../src/models/Deployment');

const TEST_SECRET = 'incidents-test-secret';
const originalJwtSecret = process.env.JWT_SECRET;
const MINUTES_MS = 60 * 1000;

function makeAuthHeader(email = 'eng@example.com') {
  const token = jwt.sign({ email }, TEST_SECRET, {
    subject: new mongoose.Types.ObjectId().toString(),
  });
  return `Bearer ${token}`;
}

describe('Incidents API', () => {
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
    it('rejects unauthenticated GET /api/incidents with 401', async () => {
      const res = await request(app).get('/api/incidents');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects unauthenticated POST /api/incidents with 401', async () => {
      const res = await request(app).post('/api/incidents').send({
        title: 'API 500 spike',
        serviceId: new mongoose.Types.ObjectId().toString(),
      });
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/incidents and GET /api/incidents/:id', () => {
    it('lists incidents sorted by startedAt desc with populated serviceId name', async () => {
      const mockIncidents = [
        { _id: new mongoose.Types.ObjectId(), title: 'Latest outage', status: 'OPEN' },
      ];
      const sortMock = jest.fn().mockResolvedValue(mockIncidents);
      const populateMock = jest.fn().mockReturnValue({ sort: sortMock });
      jest.spyOn(Incident, 'find').mockReturnValue({ populate: populateMock });

      const res = await request(app)
        .get('/api/incidents')
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(populateMock).toHaveBeenCalledWith('serviceId', 'name');
      expect(sortMock).toHaveBeenCalledWith({ startedAt: -1 });
      expect(res.body.incidents).toHaveLength(1);
    });

    it('returns 404 NOT_FOUND when GET /api/incidents/:id does not exist', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const populateMock = jest.fn().mockResolvedValue(null);
      jest.spyOn(Incident, 'findById').mockReturnValue({ populate: populateMock });

      const res = await request(app)
        .get(`/api/incidents/${id}`)
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('POST /api/incidents', () => {
    it('returns 400 INVALID_ID for non-ObjectId serviceId and 404 NOT_FOUND if service missing', async () => {
      const badRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader())
        .send({ title: 'Outage', serviceId: 'not-an-id' });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('INVALID_ID');

      const missingId = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Service, 'find').mockReturnValue({
        select: jest.fn().mockResolvedValue([]),
      });

      const missingRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader())
        .send({ title: 'Outage', serviceId: missingId });
      expect(missingRes.status).toBe(404);
      expect(missingRes.body.error.code).toBe('NOT_FOUND');
    });

    it('snapshots ranked suspects with serviceName populated from serviceMap and opens timeline', async () => {
      const gatewayId = new mongoose.Types.ObjectId();
      const authId = new mongoose.Types.ObjectId();
      const billingId = new mongoose.Types.ObjectId();
      const deployAuthId = new mongoose.Types.ObjectId();
      const startedAt = new Date('2026-12-17T12:00:00.000Z');

      jest.spyOn(Service, 'find').mockReturnValue({
        select: jest.fn().mockResolvedValue([
          { _id: gatewayId, name: 'api-gateway', dependsOn: [authId] },
          { _id: authId, name: 'auth-service', dependsOn: [billingId] },
          { _id: billingId, name: 'billing-service', dependsOn: [] },
        ]),
      });

      const deploymentFindSpy = jest.spyOn(Deployment, 'find').mockResolvedValue([
        {
          _id: deployAuthId,
          serviceId: authId,
          version: 'v2.4.1',
          environment: 'production',
          tags: ['config-change'],
          linesChanged: 35,
          deployedAt: new Date(startedAt.getTime() - 14 * MINUTES_MS),
        },
      ]);

      const createSpy = jest.spyOn(Incident, 'create').mockImplementation(async (doc) => ({
        _id: new mongoose.Types.ObjectId(),
        ...doc,
      }));

      const res = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader('oncall@example.com'))
        .send({
          title: '502 errors on api-gateway',
          serviceId: gatewayId.toString(),
          startedAt: startedAt.toISOString(),
        });

      expect(res.status).toBe(201);
      expect(deploymentFindSpy).toHaveBeenCalledWith({
        serviceId: {
          $in: [gatewayId.toString(), authId.toString(), billingId.toString()],
        },
        deployedAt: {
          $gte: new Date(startedAt.getTime() - 6 * 60 * 60 * 1000),
          $lte: startedAt,
        },
      });

      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '502 errors on api-gateway',
          serviceId: gatewayId.toString(),
          status: 'OPEN',
          startedAt,
          rootCause: null,
          timeline: [
            expect.objectContaining({
              user: 'oncall@example.com',
              action: 'Incident opened',
              timestamp: expect.any(Date),
            }),
          ],
          suspects: [
            expect.objectContaining({
              deploymentId: deployAuthId.toString(),
              serviceId: authId.toString(),
              serviceName: 'auth-service',
              score: 78,
            }),
          ],
        })
      );

      expect(res.body.incident.suspects[0].serviceName).toBe('auth-service');
      expect(res.body.incident.suspects[0].score).toBe(78);
    });
  });

  describe('State transitions, rootCause rules, and full lifecycle', () => {
    function setupStatefulIncident(initialIncident) {
      let current = {
        ...initialIncident,
        timeline: [...(initialIncident.timeline || [])],
      };

      jest.spyOn(Incident, 'findById').mockImplementation(async (id) => {
        if (id.toString() !== current._id.toString()) return null;
        return { ...current, timeline: [...current.timeline] };
      });

      jest
        .spyOn(Incident, 'findOneAndUpdate')
        .mockImplementation(async (filter, update) => {
          if (filter._id.toString() !== current._id.toString()) return null;

          if (typeof filter.status === 'string' && current.status !== filter.status) {
            return null;
          }
          if (
            filter.status &&
            typeof filter.status === 'object' &&
            Array.isArray(filter.status.$in) &&
            !filter.status.$in.includes(current.status)
          ) {
            return null;
          }
          if (filter.rootCause && filter.rootCause.$ne === null && current.rootCause === null) {
            return null;
          }

          if (update.$set) {
            current = { ...current, ...update.$set };
          }
          if (update.$push && update.$push.timeline) {
            current = {
              ...current,
              timeline: [...current.timeline, update.$push.timeline],
            };
          }
          return { ...current, timeline: [...current.timeline] };
        });

      return () => current;
    }

    it('rejects skipped state transition OPEN -> RESOLVED with 409 INVALID_STATE_TRANSITION', async () => {
      const id = new mongoose.Types.ObjectId();
      setupStatefulIncident({
        _id: id,
        title: 'Latency spike',
        serviceId: new mongoose.Types.ObjectId(),
        status: 'OPEN',
        rootCause: 'auth-service',
        suspects: [],
        timeline: [{ user: 'eng@example.com', action: 'Incident opened', timestamp: new Date() }],
      });

      const res = await request(app)
        .patch(`/api/incidents/${id.toString()}/status`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'RESOLVED' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_STATE_TRANSITION');
    });

    it('rejects MITIGATED -> RESOLVED without rootCause with 400 ROOT_CAUSE_REQUIRED', async () => {
      const id = new mongoose.Types.ObjectId();
      setupStatefulIncident({
        _id: id,
        title: 'Latency spike',
        serviceId: new mongoose.Types.ObjectId(),
        status: 'MITIGATED',
        rootCause: null,
        suspects: [],
        timeline: [],
      });

      const res = await request(app)
        .patch(`/api/incidents/${id.toString()}/status`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'RESOLVED' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('ROOT_CAUSE_REQUIRED');
    });

    it('rejects setting rootCause while status is OPEN with 409 INVALID_STATE_FOR_ROOT_CAUSE', async () => {
      const id = new mongoose.Types.ObjectId();
      setupStatefulIncident({
        _id: id,
        title: 'Latency spike',
        serviceId: new mongoose.Types.ObjectId(),
        status: 'OPEN',
        rootCause: null,
        suspects: [
          {
            deploymentId: new mongoose.Types.ObjectId(),
            serviceName: 'auth-service',
          },
        ],
        timeline: [],
      });

      const res = await request(app)
        .patch(`/api/incidents/${id.toString()}/root-cause`)
        .set('Authorization', makeAuthHeader())
        .send({ rootCause: 'auth-service' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_STATE_FOR_ROOT_CAUSE');
    });

    it('rejects invalid rootCause value in INVESTIGATING with 400 INVALID_ROOT_CAUSE', async () => {
      const id = new mongoose.Types.ObjectId();
      setupStatefulIncident({
        _id: id,
        title: 'Latency spike',
        serviceId: new mongoose.Types.ObjectId(),
        status: 'INVESTIGATING',
        rootCause: null,
        suspects: [
          {
            deploymentId: new mongoose.Types.ObjectId(),
            serviceName: 'auth-service',
          },
        ],
        timeline: [],
      });

      const res = await request(app)
        .patch(`/api/incidents/${id.toString()}/root-cause`)
        .set('Authorization', makeAuthHeader())
        .send({ rootCause: 'unrelated-service' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_ROOT_CAUSE');
    });

    it('completes the full lifecycle OPEN -> INVESTIGATING -> rootCause -> MITIGATED -> RESOLVED with timeline entries', async () => {
      const id = new mongoose.Types.ObjectId();
      const deployId = new mongoose.Types.ObjectId();
      setupStatefulIncident({
        _id: id,
        title: '502 on api-gateway',
        serviceId: new mongoose.Types.ObjectId(),
        status: 'OPEN',
        rootCause: null,
        suspects: [
          {
            deploymentId: deployId,
            serviceName: 'auth-service',
            score: 78,
          },
        ],
        timeline: [
          { user: 'eng@example.com', action: 'Incident opened', timestamp: new Date() },
        ],
      });

      const auth = makeAuthHeader('lead@example.com');

      const step1 = await request(app)
        .patch(`/api/incidents/${id.toString()}/status`)
        .set('Authorization', auth)
        .send({ status: 'INVESTIGATING' });
      expect(step1.status).toBe(200);
      expect(step1.body.incident.status).toBe('INVESTIGATING');

      const step2 = await request(app)
        .patch(`/api/incidents/${id.toString()}/root-cause`)
        .set('Authorization', auth)
        .send({ rootCause: 'auth-service' });
      expect(step2.status).toBe(200);
      expect(step2.body.incident.rootCause).toBe('auth-service');

      const step3 = await request(app)
        .patch(`/api/incidents/${id.toString()}/status`)
        .set('Authorization', auth)
        .send({ status: 'MITIGATED' });
      expect(step3.status).toBe(200);
      expect(step3.body.incident.status).toBe('MITIGATED');

      const step4 = await request(app)
        .patch(`/api/incidents/${id.toString()}/status`)
        .set('Authorization', auth)
        .send({ status: 'RESOLVED' });
      expect(step4.status).toBe(200);
      expect(step4.body.incident.status).toBe('RESOLVED');
      expect(step4.body.incident.timeline).toHaveLength(5);
      expect(step4.body.incident.timeline.map((t) => t.action)).toEqual([
        'Incident opened',
        'Status changed from OPEN to INVESTIGATING',
        'Root cause confirmed: auth-service',
        'Status changed from INVESTIGATING to MITIGATED',
        'Status changed from MITIGATED to RESOLVED',
      ]);
      expect(step4.body.incident.timeline[4].user).toBe('lead@example.com');
    });
  });
});
