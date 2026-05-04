const mongoose = require('mongoose');
require('dotenv').config();

const Video = require('./models/Video');

async function clean() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha');
  const result = await Video.updateMany(
    { status: 'processing' },
    { $set: { status: 'failed', 'results.activities': [{ type: 'system_reset', confidence: 0, timestamp: 0 }] } }
  );
  console.log(`Updated ${result.modifiedCount} stuck videos to failed.`);
  process.exit(0);
}

clean();
