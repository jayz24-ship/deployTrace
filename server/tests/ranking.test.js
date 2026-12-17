const { getDependencyHops, scoreDeployments } = require('../src/services/ranking.service');

const MINUTES_MS = 60 * 1000;

function makeServiceMap(entries) {
  return new Map(entries.map((svc) => [svc.id, svc]));
}

describe('ranking.service pure functions', () => {
  describe('getDependencyHops', () => {
    it('terminates cleanly on cyclic graphs without infinite loops', () => {
      const serviceMap = makeServiceMap([
        { id: 'A', name: 'service-a', dependsOn: ['B'] },
        { id: 'B', name: 'service-b', dependsOn: ['C'] },
        { id: 'C', name: 'service-c', dependsOn: ['A'] },
      ]);

      const hops = getDependencyHops('A', serviceMap, 10);
      expect(hops.get('A')).toBe(0);
      expect(hops.get('B')).toBe(1);
      expect(hops.get('C')).toBe(2);
      expect(hops.size).toBe(3);
    });

    it('assigns shortest hop distance on diamond graphs (A -> B -> D and A -> D => D is hop 1)', () => {
      const serviceMap = makeServiceMap([
        { id: 'A', name: 'service-a', dependsOn: ['B', 'D'] },
        { id: 'B', name: 'service-b', dependsOn: ['D'] },
        { id: 'D', name: 'service-d', dependsOn: [] },
      ]);

      const hops = getDependencyHops('A', serviceMap, 2);
      expect(hops.get('A')).toBe(0);
      expect(hops.get('B')).toBe(1);
      expect(hops.get('D')).toBe(1);

      const startedAt = new Date('2026-12-17T12:00:00.000Z');
      const [suspect] = scoreDeployments(
        [
          {
            _id: 'dep-d',
            serviceId: 'D',
            serviceName: 'service-d',
            version: 'v1.0.0',
            environment: 'staging',
            tags: [],
            linesChanged: 0,
            deployedAt: new Date(startedAt.getTime() - 360 * MINUTES_MS),
          },
        ],
        hops,
        startedAt
      );

      // 0 recency + 15 (1 hop) + 0 risk + 0 production = 15
      expect(suspect.score).toBe(15);
    });

    it('respects maxDepth limit and excludes 3-hop and reverse dependencies', () => {
      const serviceMap = makeServiceMap([
        { id: 'upstream', name: 'upstream', dependsOn: ['A'] },
        { id: 'A', name: 'service-a', dependsOn: ['B'] },
        { id: 'B', name: 'service-b', dependsOn: ['C'] },
        { id: 'C', name: 'service-c', dependsOn: ['D'] },
        { id: 'D', name: 'service-d', dependsOn: [] },
      ]);

      const hops = getDependencyHops('A', serviceMap, 2);
      expect(hops.get('A')).toBe(0);
      expect(hops.get('B')).toBe(1);
      expect(hops.get('C')).toBe(2);
      expect(hops.has('D')).toBe(false);
      expect(hops.has('upstream')).toBe(false);
    });
  });

  describe('scoreDeployments', () => {
    const startedAt = new Date('2026-12-17T12:00:00.000Z');
    const hopMap = new Map([
      ['svc-0', 0],
      ['svc-1', 1],
      ['svc-2', 2],
    ]);

    it('scores each factor individually and caps risk at +15 even with multiple risk triggers', () => {
      const baseDeploy = {
        _id: 'd1',
        serviceId: 'svc-2',
        serviceName: 'svc-2',
        version: 'v1.0.0',
        environment: 'staging',
        tags: [],
        linesChanged: 0,
        deployedAt: new Date(startedAt.getTime() - 360 * MINUTES_MS), // 0 recency pts
      };

      // Proximity 2 hops (+5)
      const [hop2Only] = scoreDeployments([baseDeploy], hopMap, startedAt);
      expect(hop2Only.score).toBe(5);

      // Proximity 0 hops (+30)
      const [hop0Only] = scoreDeployments(
        [{ ...baseDeploy, serviceId: 'svc-0', serviceName: 'svc-0' }],
        hopMap,
        startedAt
      );
      expect(hop0Only.score).toBe(30);

      // Recency at 0 minutes (+40)
      const [recency40] = scoreDeployments(
        [{ ...baseDeploy, deployedAt: startedAt }],
        hopMap,
        startedAt
      );
      expect(recency40.score).toBe(45); // 40 recency + 5 hop2

      // Production (+10)
      const [prodOnly] = scoreDeployments(
        [{ ...baseDeploy, environment: 'production' }],
        hopMap,
        startedAt
      );
      expect(prodOnly.score).toBe(15); // 5 hop2 + 10 prod

      // linesChanged === 500 does not trigger risk; 501 triggers +15
      const [lines500] = scoreDeployments(
        [{ ...baseDeploy, linesChanged: 500 }],
        hopMap,
        startedAt
      );
      expect(lines500.score).toBe(5);

      const [lines501] = scoreDeployments(
        [{ ...baseDeploy, linesChanged: 501 }],
        hopMap,
        startedAt
      );
      expect(lines501.score).toBe(20); // 5 + 15

      // Risk cap: db-migration + config-change + linesChanged 600 => +15 once
      const [multiRisk] = scoreDeployments(
        [
          {
            ...baseDeploy,
            serviceId: 'svc-0',
            serviceName: 'svc-0',
            environment: 'production',
            tags: ['db-migration', 'config-change'],
            linesChanged: 600,
            deployedAt: startedAt,
          },
        ],
        hopMap,
        startedAt
      );
      // Max possible score: 40 + 30 + 15 + 10 = 95
      expect(multiRisk.score).toBe(95);
    });

    it('enforces exact 6-hour boundary and excludes future deploys', () => {
      const deployments = [
        {
          _id: 'at-360',
          serviceId: 'svc-2',
          serviceName: 'svc-2',
          version: 'v1',
          environment: 'staging',
          tags: [],
          linesChanged: 0,
          deployedAt: new Date(startedAt.getTime() - 360 * MINUTES_MS),
        },
        {
          _id: 'at-361',
          serviceId: 'svc-2',
          serviceName: 'svc-2',
          version: 'v2',
          environment: 'staging',
          tags: [],
          linesChanged: 0,
          deployedAt: new Date(startedAt.getTime() - 361 * MINUTES_MS),
        },
        {
          _id: 'future',
          serviceId: 'svc-0',
          serviceName: 'svc-0',
          version: 'v3',
          environment: 'production',
          tags: ['db-migration'],
          linesChanged: 999,
          deployedAt: new Date(startedAt.getTime() + 1 * MINUTES_MS),
        },
      ];

      const suspects = scoreDeployments(deployments, hopMap, startedAt);
      expect(suspects).toHaveLength(1);
      expect(suspects[0].deploymentId).toBe('at-360');
      expect(suspects[0].score).toBe(5); // 0 recency + 5 (2 hops)
      expect(suspects[0].factors).toEqual(
        expect.arrayContaining([expect.objectContaining({ points: 0 })])
      );
    });

    it('breaks score ties by more recent deployedAt first', () => {
      const older = new Date(startedAt.getTime() - 90 * MINUTES_MS);
      const newer = new Date(startedAt.getTime() - 89 * MINUTES_MS);
      // Note: round(40 * (1 - 90/360)) = round(30.0) = 30
      //       round(40 * (1 - 89/360)) = round(30.111) = 30 (identical score!)
      const deployments = [
        {
          _id: 'dep-older',
          serviceId: 'svc-1',
          serviceName: 'svc-1',
          version: 'v1.0.0',
          environment: 'staging',
          tags: [],
          linesChanged: 0,
          deployedAt: older,
        },
        {
          _id: 'dep-newer',
          serviceId: 'svc-1',
          serviceName: 'svc-1',
          version: 'v1.0.1',
          environment: 'staging',
          tags: [],
          linesChanged: 0,
          deployedAt: newer,
        },
      ];

      const suspects = scoreDeployments(deployments, hopMap, startedAt);
      expect(suspects).toHaveLength(2);
      expect(suspects[0].score).toBe(suspects[1].score);
      expect(suspects[0].deploymentId).toBe('dep-newer');
      expect(suspects[1].deploymentId).toBe('dep-older');
    });

    it('matches the exact SPEC.md Demo Scenario scores and exclusions', () => {
      const serviceMap = makeServiceMap([
        { id: 'web-app', name: 'web-app', dependsOn: ['api-gateway'] },
        { id: 'api-gateway', name: 'api-gateway', dependsOn: ['auth-service'] },
        { id: 'auth-service', name: 'auth-service', dependsOn: ['billing-service'] },
        { id: 'billing-service', name: 'billing-service', dependsOn: ['postgres-cluster'] },
        { id: 'postgres-cluster', name: 'postgres-cluster', dependsOn: [] },
      ]);

      const demoHops = getDependencyHops('api-gateway', serviceMap, 2);

      const deployments = [
        {
          _id: 'd-auth',
          serviceId: 'auth-service',
          version: 'v2.4.1',
          environment: 'production',
          tags: ['config-change'],
          linesChanged: 35,
          deployedAt: new Date(startedAt.getTime() - 14 * MINUTES_MS),
        },
        {
          _id: 'd-billing',
          serviceId: 'billing-service',
          version: 'v1.8.0',
          environment: 'production',
          tags: ['db-migration'],
          linesChanged: 140,
          deployedAt: new Date(startedAt.getTime() - 45 * MINUTES_MS),
        },
        {
          _id: 'd-gateway',
          serviceId: 'api-gateway',
          version: 'v3.1.0',
          environment: 'production',
          tags: [],
          linesChanged: 80,
          deployedAt: new Date(startedAt.getTime() - 180 * MINUTES_MS),
        },
        {
          _id: 'd-postgres',
          serviceId: 'postgres-cluster',
          version: 'v15.4.2',
          environment: 'production',
          tags: [],
          linesChanged: 12,
          deployedAt: new Date(startedAt.getTime() - 30 * MINUTES_MS),
        },
        {
          _id: 'd-web',
          serviceId: 'web-app',
          version: 'v5.0.3',
          environment: 'production',
          tags: [],
          linesChanged: 24,
          deployedAt: new Date(startedAt.getTime() - 10 * MINUTES_MS),
        },
      ];

      const suspects = scoreDeployments(deployments, demoHops, startedAt, serviceMap);

      expect(suspects.map((s) => ({ serviceName: s.serviceName, score: s.score }))).toEqual([
        { serviceName: 'auth-service', score: 78 },
        { serviceName: 'billing-service', score: 65 },
        { serviceName: 'api-gateway', score: 60 },
      ]);

      expect(suspects[0]).toEqual(
        expect.objectContaining({
          deploymentId: 'd-auth',
          serviceId: 'auth-service',
          serviceName: 'auth-service',
          version: 'v2.4.1',
          environment: 'production',
          score: 78,
          factors: expect.arrayContaining([
            expect.objectContaining({ points: 38 }),
            expect.objectContaining({ points: 15 }),
            expect.objectContaining({ points: 15 }),
            expect.objectContaining({ points: 10 }),
          ]),
        })
      );
    });

    it('skips dangling dependsOn IDs not in serviceMap and excludes their deployments', () => {
      const serviceMap = makeServiceMap([
        { id: 'A', name: 'service-a', dependsOn: ['deleted-svc', 'B'] },
        { id: 'B', name: 'service-b', dependsOn: [] },
      ]);

      const hops = getDependencyHops('A', serviceMap, 2);
      expect(hops.has('deleted-svc')).toBe(false);
      expect(hops.get('A')).toBe(0);
      expect(hops.get('B')).toBe(1);

      const suspects = scoreDeployments(
        [
          {
            _id: 'd-deleted',
            serviceId: 'deleted-svc',
            serviceName: 'deleted-svc',
            version: 'v1.0.0',
            environment: 'production',
            tags: ['db-migration'],
            linesChanged: 900,
            deployedAt: startedAt,
          },
          {
            _id: 'd-b',
            serviceId: 'B',
            serviceName: 'service-b',
            version: 'v1.0.0',
            environment: 'production',
            tags: [],
            linesChanged: 10,
            deployedAt: startedAt,
          },
        ],
        hops,
        startedAt,
        serviceMap
      );

      expect(suspects).toHaveLength(1);
      expect(suspects[0].serviceId).toBe('B');
    });

    it('returns an empty hopMap when startServiceId is missing or unknown', () => {
      const serviceMap = makeServiceMap([
        { id: 'A', name: 'service-a', dependsOn: [] },
      ]);

      expect(getDependencyHops(undefined, serviceMap).size).toBe(0);
      expect(getDependencyHops(null, serviceMap).size).toBe(0);
      expect(getDependencyHops('nonexistent', serviceMap).size).toBe(0);
    });

    it('scores ISO-string deployedAt and incidentStartedAt identically to Date objects', () => {
      const deployedDate = new Date(startedAt.getTime() - 14 * MINUTES_MS);
      const baseDeployment = {
        _id: 'd-iso',
        serviceId: 'svc-1',
        serviceName: 'svc-1',
        version: 'v1.0.0',
        environment: 'production',
        tags: ['config-change'],
        linesChanged: 20,
      };

      const dateResult = scoreDeployments(
        [{ ...baseDeployment, deployedAt: deployedDate }],
        hopMap,
        startedAt
      );
      const isoResult = scoreDeployments(
        [{ ...baseDeployment, deployedAt: deployedDate.toISOString() }],
        hopMap,
        startedAt.toISOString()
      );

      expect(isoResult).toEqual(dateResult);
    });

    it('treats missing or null tags as empty without throwing or adding risk points', () => {
      const suspects = scoreDeployments(
        [
          {
            _id: 'd-missing-tags',
            serviceId: 'svc-1',
            serviceName: 'svc-1',
            version: 'v1.0.0',
            environment: 'staging',
            linesChanged: 10,
            deployedAt: startedAt,
          },
          {
            _id: 'd-null-tags',
            serviceId: 'svc-1',
            serviceName: 'svc-1',
            version: 'v1.0.1',
            environment: 'staging',
            tags: null,
            linesChanged: 10,
            deployedAt: startedAt,
          },
        ],
        hopMap,
        startedAt
      );

      expect(suspects).toHaveLength(2);
      // 40 recency + 15 (1 hop) + 0 risk + 0 prod = 55
      expect(suspects[0].score).toBe(55);
      expect(suspects[1].score).toBe(55);
    });

    it('falls back to serviceId for serviceName when serviceMap and deployment.serviceName are omitted', () => {
      const [suspect] = scoreDeployments(
        [
          {
            _id: 'd-no-name',
            serviceId: 'svc-1',
            version: 'v1.0.0',
            environment: 'staging',
            tags: [],
            linesChanged: 0,
            deployedAt: startedAt,
          },
        ],
        hopMap,
        startedAt
      );

      expect(suspect.serviceName).toBe('svc-1');
    });
  });
});
