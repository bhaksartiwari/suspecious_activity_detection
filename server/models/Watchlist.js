const mongoose = require('mongoose');

const WatchlistSchema = new mongoose.Schema({
  name: {
    type: String,
    default: 'Unknown Suspect'
  },
  imageUrl: {
    type: String,
    required: true
  },
  embedding: {
    type: [Number],
    required: true,
    index: true // Optional: for faster similarity search if needed
  },
  tags: {
    type: [String],
    default: []
  },
  notes: {
    type: String,
    default: ''
  },
  addedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Watchlist', WatchlistSchema);
