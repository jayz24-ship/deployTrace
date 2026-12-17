const {
  listIncidents,
  getIncidentById,
  createIncident,
  transitionIncidentStatus,
  confirmRootCause,
} = require('../services/incident.service');

async function getIncidentsHandler(_req, res, next) {
  try {
    const incidents = await listIncidents();
    return res.status(200).json({ incidents });
  } catch (err) {
    return next(err);
  }
}

async function createIncidentHandler(req, res, next) {
  try {
    const incident = await createIncident(req.body, req.user.email);
    return res.status(201).json({ incident });
  } catch (err) {
    return next(err);
  }
}

async function getIncidentByIdHandler(req, res, next) {
  try {
    const incident = await getIncidentById(req.params.id);
    return res.status(200).json({ incident });
  } catch (err) {
    return next(err);
  }
}

async function updateIncidentStatusHandler(req, res, next) {
  try {
    const incident = await transitionIncidentStatus(
      req.params.id,
      req.body.status,
      req.user.email
    );
    return res.status(200).json({ incident });
  } catch (err) {
    return next(err);
  }
}

async function updateRootCauseHandler(req, res, next) {
  try {
    const incident = await confirmRootCause(
      req.params.id,
      req.body.rootCause,
      req.user.email
    );
    return res.status(200).json({ incident });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getIncidentsHandler,
  createIncidentHandler,
  getIncidentByIdHandler,
  updateIncidentStatusHandler,
  updateRootCauseHandler,
};
