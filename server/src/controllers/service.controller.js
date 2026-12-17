const {
  listServices,
  createService,
  updateService,
  deleteService,
} = require('../services/service.service');

async function getServices(_req, res, next) {
  try {
    const services = await listServices();
    return res.status(200).json({ services });
  } catch (err) {
    return next(err);
  }
}

async function createServiceHandler(req, res, next) {
  try {
    const result = await createService(req.body);
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
}

async function updateServiceHandler(req, res, next) {
  try {
    const service = await updateService(req.params.id, req.body);
    return res.status(200).json({ service });
  } catch (err) {
    return next(err);
  }
}

async function deleteServiceHandler(req, res, next) {
  try {
    const result = await deleteService(req.params.id);
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getServices,
  createServiceHandler,
  updateServiceHandler,
  deleteServiceHandler,
};
