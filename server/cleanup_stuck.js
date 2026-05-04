const mongoose = require('mongoose');
const Video = require('./models/Video');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha';

async function cleanupStuckVideos() {
  await mongoose.connect(MONGODB_URI);
  const result = await Video.updateMany(
    { status: 'processing' },
    { status: 'failed' }
  );
  console.log(`✅ Cleaned up ${result.modifiedCount} stuck videos.`);
  process.exit(0);
}

cleanupStuckVideos();
