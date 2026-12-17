const mongoose = require('mongoose');
const Service = require('../models/Service');
const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const { generateApiKey, hashApiKey } = require('../utils/apiKey');

function sanitizeService(doc) {
  const obj = doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.apiKeyHash;
  return obj;
}

function assertValidObjectId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid service id');
  }
}

function dedupeIds(ids = []) {
  return [...new Set(ids.map((id) => id.toString()))];
}

async function listServices() {
  const services = await Service.find().select('-apiKeyHash').sort({ createdAt: -1 });
  return services.map(sanitizeService);
}

async function createService({ name, dependsOn = [] }) {
  const apiKey = generateApiKey();
  const apiKeyHash = hashApiKey(apiKey);

  const created = await Service.create({
    name,
    dependsOn: dedupeIds(dependsOn),
    apiKeyHash,
  });

  return {
    service: sanitizeService(created),
    apiKey,
  };
}

async function updateService(id, { name, dependsOn }) {
  assertValidObjectId(id);

  const updates = {};
  if (name !== undefined) {
    updates.name = name;
  }
  if (dependsOn !== undefined) {
    const normalizedDependsOn = dedupeIds(dependsOn);
    if (normalizedDependsOn.includes(id.toString())) {
      throw new AppError(400, 'SELF_DEPENDENCY', 'A service cannot depend on itself');
    }
    updates.dependsOn = normalizedDependsOn;
  }

  const updated = await Service.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  }).select('-apiKeyHash');

  if (!updated) {
    throw new AppError(404, 'NOT_FOUND', 'Service not found');
  }

  return sanitizeService(updated);
}

async function deleteService(id) {
  assertValidObjectId(id);

  const activeIncident = await Incident.exists({
    serviceId: id,
    status: { $ne: 'RESOLVED' },
  });

  if (activeIncident) {
    throw new AppError(
      409,
      'ACTIVE_INCIDENT_EXISTS',
      'Cannot delete service referenced by an active incident'
    );
  }

  const deleted = await Service.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError(404, 'NOT_FOUND', 'Service not found');
  }

  await Service.updateMany({ dependsOn: id }, { $pull: { dependsOn: id } });

  return { deleted: true, id: id.toString() };
}

module.exports = {
  listServices,
  createService,
  updateService,
  deleteService,
};
