const Service = require('../models/Service');
const AppError = require('../utils/AppError');
const { hashApiKey } = require('../utils/apiKey');

async function requireApiKey(req, _res, next) {
  try {
    const rawKey = req.get('x-api-key');
    if (!rawKey || !rawKey.trim()) {
      throw new AppError(401, 'UNAUTHORIZED', 'Missing x-api-key header');
    }

    const apiKeyHash = hashApiKey(rawKey.trim());
    const service = await Service.findOne({ apiKeyHash });
    if (!service) {
      throw new AppError(401, 'INVALID_API_KEY', 'Invalid API key');
    }

    req.service = service;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = { requireApiKey };
