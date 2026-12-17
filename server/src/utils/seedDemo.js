const Service = require('../models/Service');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const { generateApiKey, hashApiKey } = require('./apiKey');

const MINUTES_MS = 60 * 1000;

async function createDemoService(name, dependsOn = []) {
  return Service.create({
    name,
    dependsOn,
    apiKeyHash: hashApiKey(generateApiKey()),
    isDemo: true,
  });
}

async function seedDemo(now = new Date()) {
  await Incident.deleteMany({ isDemo: true });
  await Deployment.deleteMany({ isDemo: true });
  await Service.deleteMany({ isDemo: true });

  const postgresCluster = await createDemoService('postgres-cluster', []);
  const billingService = await createDemoService('billing-service', [postgresCluster._id]);
  const authService = await createDemoService('auth-service', [billingService._id]);
  const apiGateway = await createDemoService('api-gateway', [authService._id]);
  const webApp = await createDemoService('web-app', [apiGateway._id]);

  const nowMs = now.getTime();

  const deployments = await Deployment.insertMany([
    {
      serviceId: authService._id,
      version: 'v2.4.1',
      environment: 'production',
      tags: ['config-change'],
      linesChanged: 35,
      deployedAt: new Date(nowMs - 14 * MINUTES_MS),
      isDemo: true,
    },
    {
      serviceId: billingService._id,
      version: 'v1.8.0',
      environment: 'production',
      tags: ['db-migration'],
      linesChanged: 140,
      deployedAt: new Date(nowMs - 45 * MINUTES_MS),
      isDemo: true,
    },
    {
      serviceId: apiGateway._id,
      version: 'v3.1.0',
      environment: 'production',
      tags: [],
      linesChanged: 80,
      deployedAt: new Date(nowMs - 180 * MINUTES_MS),
      isDemo: true,
    },
    {
      serviceId: postgresCluster._id,
      version: 'v15.4.2',
      environment: 'production',
      tags: [],
      linesChanged: 12,
      deployedAt: new Date(nowMs - 30 * MINUTES_MS),
      isDemo: true,
    },
    {
      serviceId: webApp._id,
      version: 'v5.0.3',
      environment: 'production',
      tags: [],
      linesChanged: 24,
      deployedAt: new Date(nowMs - 10 * MINUTES_MS),
      isDemo: true,
    },
  ]);

  return {
    servicesCount: 5,
    deploymentsCount: deployments.length,
    targetServiceId: apiGateway._id.toString(),
  };
}

if (require.main === module) {
  require('dotenv').config();
  const mongoose = require('mongoose');

  (async () => {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error('MONGO_URI environment variable is required');
    }
    await mongoose.connect(mongoUri);
    const summary = await seedDemo();
    console.log('Seeded demo scenario:', summary);
    await mongoose.disconnect();
  })().catch((err) => {
    console.error('Demo seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedDemo };
