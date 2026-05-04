const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: [
      'user_login', 'user_logout', 'user_register',
      'video_upload', 'video_processed', 'video_failed',
      'alert_created', 'alert_resolved',
      'face_captured', 'ai_analysis_start', 'ai_analysis_complete',
      'system_start', 'system_error', 'seed_complete',
    ]
  },
  message: { type: String, default: '' },
  level: {
    type: String,
    enum: ['info', 'warning', 'error', 'success'],
    default: 'info'
  },
  userId: { type: String, default: '' },
  userName: { type: String, default: 'System' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  ip: { type: String, default: '' },
}, { timestamps: true });

logSchema.index({ createdAt: -1 });
logSchema.index({ action: 1 });
logSchema.index({ level: 1 });

module.exports = mongoose.model('Log', logSchema);
