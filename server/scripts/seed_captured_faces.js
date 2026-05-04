const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const Face = require('../models/Face');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha';
const FACES_DIR = path.join(__dirname, '../../data/faces');

async function seedCapturedFaces() {
  try {
    console.log(`📡 Connecting to MongoDB: ${MONGODB_URI}`);
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to Database');

    if (!fs.existsSync(FACES_DIR)) {
      console.error(`❌ Faces directory not found: ${FACES_DIR}`);
      process.exit(1);
    }

    const files = fs.readdirSync(FACES_DIR).filter(f => f.endsWith('.jpg') || f.endsWith('.png'));
    console.log(`🔍 Found ${files.length} captured faces on disk.`);

    let addedCount = 0;
    let skippedCount = 0;

    for (const file of files) {
      const imageUrl = `/faces/${file}`;
      
      // Check if already in DB
      const existing = await Face.findOne({ imageUrl });
      if (existing) {
        skippedCount++;
        continue;
      }

      // Extract metadata from filename if possible
      let cameraId = 'CAM-01';
      let personLabel = 'Suspect';
      
      if (file.includes('cam')) {
        const match = file.match(/cam(\d+)/i);
        if (match) cameraId = `CAM-0${match[1]}`;
      } else if (file.includes('criminal')) {
          personLabel = 'Confirmed Suspect';
      }

      const face = new Face({
        imageUrl,
        cameraId,
        cameraName: `Auto-Recovered ${cameraId}`,
        confidence: 0.90,
        personLabel,
        videoSource: cameraId.toLowerCase().replace('-', '')
      });

      await face.save();
      addedCount++;
    }

    console.log(`\n🎉 SEEDING COMPLETE!`);
    console.log(`✅ New Faces Added: ${addedCount}`);
    console.log(`⏭️ Faces Skipped (Already in DB): ${skippedCount}`);
    console.log(`🖼️ Total Gallery Size: ${await Face.countDocuments()}`);

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seedCapturedFaces();
