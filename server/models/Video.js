const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  originalName: { type: String, default: '' },
  filepath: { type: String, required: true },
  fileSize: { type: Number, default: 0 },
  duration: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  results: {
    activities: [{
      type: { type: String },
      confidence: Number,
      timestamp: Number,
      endTimestamp: Number,
    }],
    objectsDetected: [{
      label: String,
      count: Number,
      confidence: Number,
    }],
    facesDetected: { type: Number, default: 0 },
    totalFramesProcessed: { type: Number, default: 0 },
    processingTime: { type: Number, default: 0 },
  },
  suspicionScore: { type: Number, default: 0 },
  summary: { type: mongoose.Schema.Types.Mixed, default: {} },
  ui_summary: { type: mongoose.Schema.Types.Mixed, default: {} },
  isDemo: { type: Boolean, default: false },
  processedVideoUrl: { type: String, default: '' },
}, { timestamps: true });

videoSchema.index({ status: 1 });
videoSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Video', videoSchema);
