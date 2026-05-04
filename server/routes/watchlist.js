const express = require('express');
const Watchlist = require('../models/Watchlist');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all watchlist entries
router.get('/', auth, async (req, res) => {
  try {
    const watchlist = await Watchlist.find().sort({ addedAt: -1 });
    res.json(watchlist);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch watchlist.' });
  }
});

// Add a new suspect to watchlist
router.post('/', auth, async (req, res) => {
  try {
    const { name, imageUrl, embedding, tags, notes } = req.body;
    
    if (!imageUrl || !embedding) {
      return res.status(400).json({ error: 'Image URL and face embedding are required.' });
    }

    const suspect = new Watchlist({
      name: name || 'Unknown Suspect',
      imageUrl,
      embedding,
      tags: tags || [],
      notes: notes || ''
    });

    await suspect.save();
    res.status(201).json(suspect);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add suspect to watchlist.' });
  }
});

// Delete suspect from watchlist
router.delete('/:id', auth, async (req, res) => {
  try {
    const suspect = await Watchlist.findByIdAndDelete(req.params.id);
    if (!suspect) return res.status(404).json({ error: 'Suspect not found.' });
    res.json({ message: 'Suspect removed from watchlist.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove suspect.' });
  }
});

// Search/Compare helper (simplified) - returns most likely matches
router.post('/compare', auth, async (req, res) => {
  try {
    const { embedding } = req.body;
    if (!embedding || !Array.isArray(embedding)) {
      return res.status(400).json({ error: 'Valid face embedding is required for comparison.' });
    }

    // Basic Euclidean distance comparison (simulated here for demonstration)
    // In production, we'd use a more robust similarity search like $vectorSearch in Atlas
    const suspects = await Watchlist.find();
    
    const matches = suspects.map(s => {
      // Calculate simple Euclidean distance
      const distance = Math.sqrt(s.embedding.reduce((acc, val, i) => acc + Math.pow(val - embedding[i], 2), 0));
      return { ...s.toObject(), distance };
    }).sort((a, b) => a.distance - b.distance);

    res.json(matches.filter(m => m.distance < 0.6)); // Typical threshold for face_recognition
  } catch (err) {
    res.status(500).json({ error: 'Comparison failed.' });
  }
});

module.exports = router;
