const express = require('express');
const { z } = require('zod');
const { requireApiKey } = require('../middleware/apiKeyAuth');
const { validate } = require('../middleware/validate');
const { ingestDeploymentHandler } = require('../controllers/webhook.controller');

const router = express.Router();

const createDeploymentSchema = z.object({
  version: z.string().trim().min(1, 'Version is required'),
  environment: z.enum(['production', 'staging', 'development']),
  tags: z.array(z.string()).optional().default([]),
  linesChanged: z.number().int().nonnegative().optional().default(0),
  deployedAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .default(() => new Date().toISOString())
    .transform((val) => new Date(val)),
});

router.post(
  '/deployments',
  requireApiKey,
  validate(createDeploymentSchema),
  ingestDeploymentHandler
);

module.exports = router;
