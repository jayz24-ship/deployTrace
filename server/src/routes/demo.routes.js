const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { loadDemoHandler } = require('../controllers/demo.controller');

const router = express.Router();

router.post('/load', requireAuth, loadDemoHandler);

module.exports = router;
