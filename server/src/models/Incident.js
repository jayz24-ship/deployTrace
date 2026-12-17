const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const factorSchema = new Schema({
  label: { type: String, required: true },
  points: { type: Number, required: true },
}, { _id: false });

const suspectSchema = new Schema({
  deploymentId: { type: Schema.Types.ObjectId, ref: 'Deployment', required: true },
  serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  serviceName: { type: String, required: true },
  version: { type: String, required: true },
  environment: { type: String, required: true },
  deployedAt: { type: Date, required: true },
  score: { type: Number, required: true },
  factors: [factorSchema],
}, { _id: false });

const timelineEntrySchema = new Schema({
  user: { type: String, required: true },
  action: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const incidentSchema = new Schema({
  title: { type: String, required: true },
  serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  status: {
    type: String,
    enum: ['OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED'],
    default: 'OPEN',
  },
  startedAt: { type: Date, default: Date.now },
  suspects: [suspectSchema],
  rootCause: { type: String, default: null },
  timeline: [timelineEntrySchema],
  isDemo: { type: Boolean, default: false },
});

module.exports = mongoose.model('Incident', incidentSchema);