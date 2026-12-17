const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const serviceSchema = new Schema({
  name: {
    type: String,
    required: true,
    unique: true,
  },
  dependsOn: [
    { type: Schema.Types.ObjectId, ref: 'Service' },
  ],
  apiKeyHash: {
    type: String,
    required: true,
    unique: true,
  },
  isDemo: {
    type: Boolean,
    default: false,
  },
});

serviceSchema.index({ apiKeyHash: 1 }, { unique: true });

module.exports = mongoose.model('Service', serviceSchema);