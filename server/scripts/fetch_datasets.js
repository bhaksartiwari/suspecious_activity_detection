require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const Video = require('../models/Video');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'videos');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

async function downloadAndSeed() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha';
  await mongoose.connect(uri);
  console.log('✅ MongoDB connected');

  // Install yt-dlp if not installed
  try {
    execSync('python -m yt_dlp --version', { stdio: 'ignore' });
  } catch (e) {
    console.log('⏳ Installing yt-dlp via pip... please wait');
    execSync('python -m pip install yt-dlp', { stdio: 'inherit' });
  }

  const QUERIES = [
    { q: 'ytsearch1:cctv stealing phone short', file: 'cam1_theft.mp4', name: 'Theft Dataset (CAM-01)' },
    { q: 'ytsearch1:cctv fight street short', file: 'cam2_fight.mp4', name: 'Fight Dataset (CAM-02)' },
    { q: 'ytsearch1:cctv people walking fast short', file: 'cam3_normal.mp4', name: 'Normal Activity Dataset (CAM-03)' },
  ];

  for (const item of QUERIES) {
    const targetPath = path.join(UPLOAD_DIR, item.file);
    if (!fs.existsSync(targetPath) || fs.statSync(targetPath).size < 10000) {
      console.log(`\n🔍 Downloading ${item.file}...`);
      try {
        // Use yt-dlp to download the top result directly into the target path.
        const cmd = `python -m yt_dlp -f "best[ext=mp4][height<=480]" -o "${targetPath}" "${item.q}"`;
        execSync(cmd, { stdio: 'inherit' });
      } catch (err) {
        console.log(`❌ Failed to download ${item.file}. Skipping.`);
        continue;
      }
    } else {
      console.log(`✅ ${item.file} already exists.`);
    }

    if (fs.existsSync(targetPath)) {
      const stats = fs.statSync(targetPath);
      // Create Video Record
      const video = new Video({
        filename: item.file,
        originalName: item.name,
        filepath: targetPath,
        fileSize: stats.size,
        status: 'processing',
        isDemo: true
      });
      await video.save();
      
      console.log(`📡 Sending ${item.file} to AI Service...`);
      try {
        await axios.post('http://127.0.0.1:8000/analyze-video', {
          videoPath: targetPath.replace(/\\/g, '/'), // send safe path format
          videoId: video._id.toString(),
          callbackUrl: `http://127.0.0.1:5000/api/videos/${video._id}/results`
        });
        console.log(`✅ ${item.file} triggered successfully.`);
      } catch (err) {
        console.error(`❌ Failed to trigger AI service for ${item.file}:`, err.message);
      }
    }
  }

  console.log('\n🎉 Dataset fetch completed. Video processing started in the background!');
  setTimeout(() => process.exit(0), 1000);
}

downloadAndSeed();
