const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  activityType: {
    type: String,
    required: true,
    enum: ['fight', 'theft', 'weapon', 'intrusion', 'loitering', 'running', 'suspicious_movement', 'unknown']
  },
  confidence: { type: Number, required: true, min: 0, max: 100 },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true
  },
  cameraId: { type: String, default: 'CAM-01' },
  cameraName: { type: String, default: 'Main Entrance' },
  description: { type: String, default: '' },
  thumbnail: { type: String, default: '' },
  videoSource: { type: String, default: '' },
  timestampInVideo: { type: Number, default: 0 },
  resolved: { type: Boolean, default: false },
  resolvedAt: { type: Date },
  resolvedBy: { type: String },
}, { timestamps: true });

alertSchema.index({ createdAt: -1 });
alertSchema.index({ priority: 1 });
alertSchema.index({ activityType: 1 });
alertSchema.index({ resolved: 1 });

module.exports = mongoose.model('Alert', alertSchema);
