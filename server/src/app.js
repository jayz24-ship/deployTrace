const express = require('express');
const cors = require('cors');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth.routes');
const serviceRoutes = require('./routes/service.routes');
const webhookRoutes = require('./routes/webhook.routes');
const demoRoutes = require('./routes/demo.routes');
const incidentRoutes = require('./routes/incident.routes');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/demo', demoRoutes);
app.use('/api/incidents', incidentRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
