const express = require('express');
const Log = require('../models/Log');
const auth = require('../middleware/auth');
const router = express.Router();

// Get logs with pagination and filters
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 50, level, action } = req.query;
    const filter = {};
    if (level) filter.level = level;
    if (action) filter.action = action;

    const logs = await Log.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Log.countDocuments(filter);

    res.json({
      logs,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch logs.' });
  }
});

// Get log stats
router.get('/stats', auth, async (req, res) => {
  try {
    const total = await Log.countDocuments();
    const errors = await Log.countDocuments({ level: 'error' });
    const warnings = await Log.countDocuments({ level: 'warning' });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await Log.countDocuments({ createdAt: { $gte: today } });

    const byAction = await Log.aggregate([
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({ total, errors, warnings, todayCount, byAction });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch log stats.' });
  }
});

// Create log entry (internal use / AI service)
router.post('/', async (req, res) => {
  try {
    const log = new Log(req.body);
    await log.save();
    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create log.' });
  }
});

module.exports = router;
