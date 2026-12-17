const express = require('express');
const { z } = require('zod');
const { requireAuth } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  registerUser,
  loginUser,
  getCurrentUser,
} = require('../controllers/auth.controller');

const router = express.Router();
const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

router.post('/register', validate(credentialsSchema), registerUser);
router.post('/login', validate(credentialsSchema), loginUser);
router.get('/me', requireAuth, getCurrentUser);

module.exports = router;
