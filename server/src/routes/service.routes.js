const express = require('express');
const { z } = require('zod');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  getServices,
  createServiceHandler,
  updateServiceHandler,
  deleteServiceHandler,
} = require('../controllers/service.controller');

const router = express.Router();

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ObjectId');

const createServiceSchema = z.object({
  name: z.string().trim().min(1, 'Service name is required'),
  dependsOn: z.array(objectIdString).optional().default([]),
});

const updateServiceSchema = z.object({
  name: z.string().trim().min(1, 'Service name cannot be empty').optional(),
  dependsOn: z.array(objectIdString).optional(),
});

router.use(requireAuth);

router.get('/', getServices);
router.post('/', validate(createServiceSchema), createServiceHandler);
router.patch('/:id', validate(updateServiceSchema), updateServiceHandler);
router.delete('/:id', deleteServiceHandler);

module.exports = router;
