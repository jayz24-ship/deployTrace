const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const Service = require('../models/Service');
const Deployment = require('../models/Deployment');
const AppError = require('../utils/AppError');
const { getDependencyHops, scoreDeployments } = require('./ranking.service');

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const NOT_CAUSED_BY_DEPLOY = 'Not caused by a deploy';

const REQUIRED_PREVIOUS_STATUS = {
  INVESTIGATING: 'OPEN',
  MITIGATED: 'INVESTIGATING',
  RESOLVED: 'MITIGATED',
};

const ALLOWED_ROOT_CAUSE_STATUSES = ['INVESTIGATING', 'MITIGATED'];

function assertValidObjectId(id, label = 'id') {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'INVALID_ID', `Invalid ${label}`);
  }
}

function isValidRootCauseCandidate(candidate, suspects = []) {
  if (candidate === NOT_CAUSED_BY_DEPLOY) {
    return true;
  }
  return suspects.some(
    (suspect) =>
      (suspect.deploymentId && suspect.deploymentId.toString() === candidate) ||
      suspect.serviceName === candidate
  );
}

async function listIncidents() {
  return Incident.find().populate('serviceId', 'name').sort({ startedAt: -1 });
}

async function getIncidentById(id) {
  assertValidObjectId(id, 'incident id');

  const incident = await Incident.findById(id).populate('serviceId', 'name');
  if (!incident) {
    throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  }

  return incident;
}

async function createIncident({ title, serviceId, startedAt = new Date() }, userEmail) {
  assertValidObjectId(serviceId, 'service id');

  const services = await Service.find().select('_id name dependsOn');
  const serviceMap = new Map();
  for (const svc of services) {
    const id = svc._id.toString();
    serviceMap.set(id, {
      id,
      name: svc.name,
      dependsOn: Array.isArray(svc.dependsOn) ? svc.dependsOn.map((dep) => dep.toString()) : [],
    });
  }

  const targetServiceId = serviceId.toString();
  if (!serviceMap.has(targetServiceId)) {
    throw new AppError(404, 'NOT_FOUND', 'Service not found');
  }

  const hopMap = getDependencyHops(targetServiceId, serviceMap, 2);
  const reachableServiceIds = Array.from(hopMap.keys());
  const windowStart = new Date(startedAt.getTime() - SIX_HOURS_MS);

  const deployments = await Deployment.find({
    serviceId: { $in: reachableServiceIds },
    deployedAt: { $gte: windowStart, $lte: startedAt },
  });

  const suspects = scoreDeployments(deployments, hopMap, startedAt, serviceMap);

  const incident = await Incident.create({
    title,
    serviceId,
    status: 'OPEN',
    startedAt,
    suspects,
    rootCause: null,
    timeline: [
      {
        user: userEmail,
        action: 'Incident opened',
        timestamp: new Date(),
      },
    ],
  });

  return incident;
}

async function transitionIncidentStatus(id, nextStatus, userEmail) {
  assertValidObjectId(id, 'incident id');

  const requiredPreviousStatus = REQUIRED_PREVIOUS_STATUS[nextStatus];
  if (!requiredPreviousStatus) {
    const existing = await Incident.findById(id);
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Incident not found');
    }
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Cannot transition incident from ${existing.status} to ${nextStatus}`
    );
  }

  const filter = { _id: id, status: requiredPreviousStatus };
  if (nextStatus === 'RESOLVED') {
    filter.rootCause = { $ne: null };
  }

  const updated = await Incident.findOneAndUpdate(
    filter,
    {
      $set: { status: nextStatus },
      $push: {
        timeline: {
          user: userEmail,
          action: `Status changed from ${requiredPreviousStatus} to ${nextStatus}`,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    const existing = await Incident.findById(id);
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Incident not found');
    }
    if (
      nextStatus === 'RESOLVED' &&
      existing.status === 'MITIGATED' &&
      existing.rootCause === null
    ) {
      throw new AppError(
        400,
        'ROOT_CAUSE_REQUIRED',
        'Root cause must be confirmed before resolving an incident'
      );
    }
    throw new AppError(
      409,
      'INVALID_STATE_TRANSITION',
      `Cannot transition incident from ${existing.status} to ${nextStatus}`
    );
  }

  return updated;
}

async function confirmRootCause(id, rootCause, userEmail) {
  assertValidObjectId(id, 'incident id');

  const existing = await Incident.findById(id);
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  }

  if (
    ALLOWED_ROOT_CAUSE_STATUSES.includes(existing.status) &&
    !isValidRootCauseCandidate(rootCause, existing.suspects)
  ) {
    throw new AppError(
      400,
      'INVALID_ROOT_CAUSE',
      'Root cause must match a ranked suspect or "Not caused by a deploy"'
    );
  }

  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: { $in: ALLOWED_ROOT_CAUSE_STATUSES } },
    {
      $set: { rootCause },
      $push: {
        timeline: {
          user: userEmail,
          action: `Root cause confirmed: ${rootCause}`,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!updated) {
    const current = await Incident.findById(id);
    if (!current) {
      throw new AppError(404, 'NOT_FOUND', 'Incident not found');
    }
    throw new AppError(
      409,
      'INVALID_STATE_FOR_ROOT_CAUSE',
      `Cannot confirm root cause when incident status is ${current.status}`
    );
  }

  return updated;
}

module.exports = {
  listIncidents,
  getIncidentById,
  createIncident,
  transitionIncidentStatus,
  confirmRootCause,
};
