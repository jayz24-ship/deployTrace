const { recordDeployment } = require('../services/deployment.service');

async function ingestDeploymentHandler(req, res, next) {
  try {
    const deployment = await recordDeployment({
      serviceId: req.service._id,
      ...req.body,
    });
    return res.status(201).json({ deployment });
  } catch (err) {
    return next(err);
  }
}

module.exports = { ingestDeploymentHandler };
