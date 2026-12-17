const mongoose = require('mongoose');

const { Schema } = mongoose;

const serviceSchema = new Schema(
  {
    name: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    dependsOn: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Service',
      },
    ],
    apiKeyHash: {
      type: String,
      required: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

serviceSchema.index({ apiKeyHash: 1 }, { unique: true });

module.exports = mongoose.model('Service', serviceSchema);
