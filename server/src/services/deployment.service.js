const Deployment = require('../models/Deployment');

async function recordDeployment({
  serviceId,
  version,
  environment,
  tags = [],
  linesChanged = 0,
  deployedAt = new Date(),
}) {
  const deployment = await Deployment.create({
    serviceId,
    version,
    environment,
    tags,
    linesChanged,
    deployedAt,
  });

  return deployment;
}

module.exports = { recordDeployment };
