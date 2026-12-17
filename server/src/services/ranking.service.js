const MAX_LOOKBACK_MINUTES = 360;
const MS_PER_MINUTE = 60 * 1000;

const PROXIMITY_FACTOR = {
  0: { label: 'Failing service', points: 30 },
  1: { label: 'Direct dependency (1 hop)', points: 15 },
  2: { label: 'Transitive dependency (2 hops)', points: 5 },
};

function getMapEntry(collection, key) {
  if (!collection) return undefined;
  return collection instanceof Map ? collection.get(key) : collection[key];
}

function extractId(value) {
  if (value && typeof value === 'object' && value._id !== undefined) {
    return String(value._id);
  }
  return value !== undefined && value !== null ? String(value) : '';
}

/**
 * Run BFS from startServiceId along dependsOn up to maxDepth.
 * Marks nodes as visited when enqueuing so diamond graphs lock in shortest hop distance.
 */
function getDependencyHops(startServiceId, serviceMap, maxDepth = 2) {
  const hopMap = new Map();
  if (startServiceId === undefined || startServiceId === null) {
    return hopMap;
  }

  const startId = String(startServiceId);
  if (!getMapEntry(serviceMap, startId)) {
    return hopMap;
  }

  const visited = new Set([startId]);
  hopMap.set(startId, 0);

  const queue = [{ id: startId, depth: 0 }];
  let head = 0;

  while (head < queue.length) {
    const { id, depth } = queue[head++];
    if (depth >= maxDepth) {
      continue;
    }

    const service = getMapEntry(serviceMap, id);
    const deps = service && Array.isArray(service.dependsOn) ? service.dependsOn : [];

    for (const rawDepId of deps) {
      const depId = extractId(rawDepId);
      if (!depId || visited.has(depId) || !getMapEntry(serviceMap, depId)) {
        continue;
      }

      visited.add(depId);
      const nextDepth = depth + 1;
      hopMap.set(depId, nextDepth);
      queue.push({ id: depId, depth: nextDepth });
    }
  }

  return hopMap;
}

/**
 * Score and rank candidate deployments within 6 hours before incidentStartedAt.
 */
function scoreDeployments(deployments, hopMap, incidentStartedAt, serviceMap = null) {
  const startedAtMs = new Date(incidentStartedAt).getTime();
  if (Number.isNaN(startedAtMs) || !Array.isArray(deployments)) {
    return [];
  }

  const suspects = [];

  for (const deployment of deployments) {
    const serviceId = extractId(deployment.serviceId);
    const hop = getMapEntry(hopMap, serviceId);
    if (hop === undefined) {
      continue;
    }

    const deployedAt = new Date(deployment.deployedAt);
    const deployedAtMs = deployedAt.getTime();
    if (Number.isNaN(deployedAtMs)) {
      continue;
    }

    const minutesBefore = (startedAtMs - deployedAtMs) / MS_PER_MINUTE;
    if (minutesBefore < 0 || minutesBefore > MAX_LOOKBACK_MINUTES) {
      continue;
    }

    const factors = [];

    const recencyPoints = Math.round(40 * (1 - minutesBefore / MAX_LOOKBACK_MINUTES));
    factors.push({
      label: `Recency (${Math.round(minutesBefore)}m before)`,
      points: recencyPoints,
    });

    const proximity = PROXIMITY_FACTOR[hop];
    if (proximity) {
      factors.push({ ...proximity });
    }

    const tags = Array.isArray(deployment.tags) ? deployment.tags : [];
    const riskReasons = [];
    if (tags.includes('db-migration')) riskReasons.push('db-migration');
    if (tags.includes('config-change')) riskReasons.push('config-change');
    if (Number(deployment.linesChanged || 0) > 500) riskReasons.push('>500 lines');

    if (riskReasons.length > 0) {
      factors.push({
        label: `Risk (${riskReasons.join(', ')})`,
        points: 15,
      });
    }

    if (deployment.environment === 'production') {
      factors.push({
        label: 'Production environment',
        points: 10,
      });
    }

    const score = factors.reduce((sum, factor) => sum + factor.points, 0);

    const mappedService = getMapEntry(serviceMap, serviceId);
    const populatedName =
      deployment.serviceId && typeof deployment.serviceId === 'object'
        ? deployment.serviceId.name
        : undefined;

    suspects.push({
      deploymentId: extractId(deployment._id || deployment.deploymentId || deployment.id),
      serviceId,
      serviceName: deployment.serviceName || populatedName || mappedService?.name || serviceId,
      version: deployment.version,
      environment: deployment.environment,
      deployedAt,
      score,
      factors,
    });
  }

  suspects.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.deployedAt.getTime() - a.deployedAt.getTime();
  });

  return suspects;
}

module.exports = {
  getDependencyHops,
  scoreDeployments,
};
