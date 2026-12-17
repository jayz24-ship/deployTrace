const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const deploymentSchema = new Schema({
  serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  version: { type: String, required: true },
  environment: { type: String, default: 'development' },
  tags: [{ type: String }],
  linesChanged: { type: Number, default: 0 },
  deployedAt: { type: Date, required: true },
  isDemo: { type: Boolean, default: false },
});

// Compound index on (serviceId, deployedAt)
deploymentSchema.index({ serviceId: 1, deployedAt: -1 });

module.exports = mongoose.model('Deployment', deploymentSchema);