const mongoose = require('mongoose');

const { Schema } = mongoose;

const deploymentSchema = new Schema({
  serviceId: {
    type: Schema.Types.ObjectId,
    ref: 'Service',
    required: true,
  },
  version: {
    type: String,
    required: true,
  },
  environment: {
    type: String,
    enum: ['production', 'staging', 'development'],
    required: true,
  },
  tags: {
    type: [String],
    default: [],
  },
  linesChanged: {
    type: Number,
    default: 0,
  },
  deployedAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
  isDemo: {
    type: Boolean,
    default: false,
  },
});

deploymentSchema.index({ serviceId: 1, deployedAt: -1 });

module.exports = mongoose.model('Deployment', deploymentSchema);
