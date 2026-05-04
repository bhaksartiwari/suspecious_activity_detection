const mongoose = require('mongoose');

const faceSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true },
  cameraId: { type: String, default: 'CAM-01' },
  cameraName: { type: String, default: 'Main Entrance' },
  confidence: { type: Number, default: 0 },
  personLabel: { type: String, default: 'Unknown' },
  videoSource: { type: String, default: '' },
  embedding: { type: [Number], default: [] },
}, { timestamps: true });

faceSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Face', faceSchema);
