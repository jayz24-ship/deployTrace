const express = require('express');
const { z } = require('zod');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  getIncidentsHandler,
  createIncidentHandler,
  getIncidentByIdHandler,
  updateIncidentStatusHandler,
  updateRootCauseHandler,
} = require('../controllers/incident.controller');

const router = express.Router();

const createIncidentSchema = z.object({
  title: z.string().trim().min(1, 'Incident title is required'),
  serviceId: z.string().trim().min(1, 'Service ID is required'),
  startedAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .default(() => new Date().toISOString())
    .transform((val) => new Date(val)),
});

const updateStatusSchema = z.object({
  status: z.enum(['OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED']),
});

const updateRootCauseSchema = z.object({
  rootCause: z.string().trim().min(1, 'Root cause is required'),
});

router.use(requireAuth);

router.get('/', getIncidentsHandler);
router.post('/', validate(createIncidentSchema), createIncidentHandler);
router.get('/:id', getIncidentByIdHandler);
router.patch('/:id/status', validate(updateStatusSchema), updateIncidentStatusHandler);
router.patch('/:id/root-cause', validate(updateRootCauseSchema), updateRootCauseHandler);

module.exports = router;
