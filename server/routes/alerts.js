const express = require('express');
const Alert = require('../models/Alert');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all alerts (with pagination and filters)
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 50, priority, activityType, resolved } = req.query;
    const filter = {};
    if (priority) filter.priority = priority;
    if (activityType) filter.activityType = activityType;
    if (resolved !== undefined) filter.resolved = resolved === 'true';

    const alerts = await Alert.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Alert.countDocuments(filter);

    res.json({
      alerts,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch alerts.' });
  }
});

// Get alert stats
router.get('/stats', auth, async (req, res) => {
  try {
    const total = await Alert.countDocuments();
    const unresolved = await Alert.countDocuments({ resolved: false });
    const high = await Alert.countDocuments({ priority: 'high', resolved: false });
    const medium = await Alert.countDocuments({ priority: 'medium', resolved: false });
    const low = await Alert.countDocuments({ priority: 'low', resolved: false });

    // Activity type breakdown
    const byType = await Alert.aggregate([
      { $group: { _id: '$activityType', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Last 7 days trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const dailyTrend = await Alert.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          high: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } },
          medium: { $sum: { $cond: [{ $eq: ['$priority', 'medium'] }, 1, 0] } },
          low: { $sum: { $cond: [{ $eq: ['$priority', 'low'] }, 1, 0] } },
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Hourly pattern
    const hourlyPattern = await Alert.aggregate([
      {
        $group: {
          _id: { $hour: '$createdAt' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Camera-wise distribution
    const byCamera = await Alert.aggregate([
      { $group: { _id: '$cameraName', count: { $sum: 1 }, highCount: { $sum: { $cond: [{ $eq: ['$priority', 'high'] }, 1, 0] } } } },
      { $sort: { count: -1 } }
    ]);

    // Peak hour insight
    let peakHour = null;
    if (hourlyPattern.length > 0) {
      const peak = hourlyPattern.reduce((max, h) => h.count > max.count ? h : max, hourlyPattern[0]);
      peakHour = { hour: peak._id, count: peak.count };
    }

    res.json({ total, unresolved, high, medium, low, byType, dailyTrend, hourlyPattern, byCamera, peakHour });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch alert stats.' });
  }
});

// Create alert (used by AI service callback)
router.post('/', async (req, res) => {
  try {
    const alert = new Alert(req.body);
    await alert.save();

    // Emit via socket.io
    const io = req.app.get('io');
    if (io) {
      io.emit('new-alert', alert);
    }

    res.status(201).json(alert);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create alert.' });
  }
});

// Resolve alert
router.patch('/:id/resolve', auth, async (req, res) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { resolved: true, resolvedAt: new Date(), resolvedBy: req.user.email },
      { new: true }
    );
    if (!alert) return res.status(404).json({ error: 'Alert not found.' });

    const io = req.app.get('io');
    if (io) io.emit('alert-resolved', alert);

    res.json(alert);
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve alert.' });
  }
});

module.exports = router;
