const mongoose = require('mongoose');

const { Schema } = mongoose;

const factorSchema = new Schema(
  {
    label: String,
    points: Number,
  },
  { _id: false }
);

const suspectSchema = new Schema(
  {
    deploymentId: Schema.Types.ObjectId,
    serviceId: Schema.Types.ObjectId,
    serviceName: String,
    version: String,
    environment: String,
    deployedAt: Date,
    score: Number,
    factors: [factorSchema],
  },
  { _id: false }
);

const timelineEntrySchema = new Schema(
  {
    user: String,
    action: String,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const incidentSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    status: {
      type: String,
      enum: ['OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED'],
      default: 'OPEN',
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    suspects: [suspectSchema],
    rootCause: {
      type: String,
      default: null,
    },
    timeline: [timelineEntrySchema],
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Incident', incidentSchema);
