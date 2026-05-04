const express = require('express');
const Face = require('../models/Face');
const Log = require('../models/Log');
const Watchlist = require('../models/Watchlist');
const Alert = require('../models/Alert');
const auth = require('../middleware/auth');
const fs = require('fs');
const path = require('path');
const router = express.Router();

// Get all faces
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const faces = await Face.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Face.countDocuments();
    res.json({ faces, total, page: parseInt(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch faces.' });
  }
});

// Create face entry (used by AI service)
router.post('/', async (req, res) => {
  try {
    const face = new Face(req.body);
    await face.save();

    const io = req.app.get('io');

    // Check against Watchlist if embedding is provided
    if (req.body.embedding && Array.isArray(req.body.embedding)) {
      const suspects = await Watchlist.find();
      let bestMatch = null;
      let minDistance = 0.6; // Threshold

      for (const suspect of suspects) {
        const distance = Math.sqrt(
          suspect.embedding.reduce((acc, val, i) => acc + Math.pow(val - req.body.embedding[i], 2), 0)
        );
        if (distance < minDistance) {
          minDistance = distance;
          bestMatch = suspect;
        }
      }

      if (bestMatch) {
        console.log(`⚠️ Match found in watchlist: ${bestMatch.name}`);
        
        // Create an automated alert for the suspicious person detection
        const alert = new Alert({
          activityType: 'suspicious_person',
          priority: 'high',
          cameraName: face.cameraName || 'AI Analysis',
          cameraId: face.cameraId || 'CAM-AI',
          description: `⚠️ Watchlist Match: ${bestMatch.name} detected!`,
          status: 'detected',
          metadata: {
            faceId: face._id,
            suspectId: bestMatch._id,
            confidence: Math.round((1 - minDistance) * 100)
          }
        });
        await alert.save();

        if (io) {
          io.emit('new-alert', alert);
          io.emit('suspicious-person-detected', {
            alert,
            face,
            suspect: bestMatch
          });
        }
      }
    }
    
    // Log face capture
    try {
      const log = new Log({
        action: 'face_captured',
        message: `New face detected at ${face.cameraName}`,
        level: 'info',
        metadata: { faceId: face._id, cameraId: face.cameraId }
      });
      await log.save();
    } catch (logErr) {
      console.error('Failed to log face capture:', logErr.message);
    }

    if (io) io.emit('new-face', face);
    res.status(201).json(face);
  } catch (err) {
    console.error('Face save error:', err);
    res.status(500).json({ error: 'Failed to save face.' });
  }
});

// Get face stats
router.get('/stats', auth, async (req, res) => {
  try {
    const total = await Face.countDocuments();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await Face.countDocuments({ createdAt: { $gte: today } });
    res.json({ total, todayCount });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch face stats.' });
  }
});

// Delete face entry
router.delete('/:id', auth, async (req, res) => {
  try {
    const face = await Face.findById(req.params.id);
    if (!face) return res.status(404).json({ error: 'Face not found.' });

    // Delete image file from disk
    if (face.imageUrl) {
      // imageUrl is like /faces/face_cam1_1_123456.jpg
      // actual path is ../data/faces/face_cam1_1_123456.jpg
      const fileName = face.imageUrl.split('/').pop();
      const filePath = path.join(__dirname, '..', '..', 'data', 'faces', fileName);
      
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Face.findByIdAndDelete(req.params.id);

    // Create log for deletion
    try {
      const log = new Log({
        action: 'face_deleted',
        message: `Face entry deleted for ${face.personLabel}`,
        level: 'warning',
        metadata: { faceId: face._id, personLabel: face.personLabel }
      });
      await log.save();
    } catch (logErr) {}

    res.json({ message: 'Face successfully deleted.' });
  } catch (err) {
    console.error('Face deletion error:', err);
    res.status(500).json({ error: 'Failed to delete face.' });
  }
});

module.exports = router;
