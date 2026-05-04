require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Alert = require('../models/Alert');
const Face = require('../models/Face');
const Video = require('../models/Video');
const Log = require('../models/Log');
const fs = require('fs');
const path = require('path');

const ACTIVITY_TYPES = ['fight', 'theft', 'weapon', 'intrusion', 'loitering', 'running', 'suspicious_movement'];
const PRIORITIES = { fight: 'high', theft: 'high', weapon: 'high', intrusion: 'medium', loitering: 'low', running: 'low', suspicious_movement: 'medium' };
const CAMERA_IDS = ['CAM-01', 'CAM-02', 'CAM-03', 'CAM-04', 'CAM-05', 'CAM-06'];
const CAMERA_NAMES = ['Main Entrance', 'Parking Lot', 'Server Room', 'Warehouse', 'Lobby', 'Back Alley'];

const DESCRIPTIONS = {
  fight: ['Physical altercation detected between two individuals', 'Aggressive confrontation observed near entrance', 'Multiple persons involved in physical dispute'],
  theft: ['Suspicious removal of object detected', 'Individual observed taking unattended bag', 'Potential shoplifting activity detected'],
  weapon: ['Possible weapon detected in frame', 'Sharp object identified on individual', 'Concealed weapon alert triggered'],
  intrusion: ['Unauthorized entry in restricted zone', 'Person detected in off-limits area after hours', 'Perimeter breach detected'],
  loitering: ['Individual lingering in area for extended period', 'Suspicious loitering near entrance', 'Person standing idle in restricted zone'],
  running: ['Person running through monitored area', 'Rapid movement detected in hallway', 'Individual sprinting near exit'],
  suspicious_movement: ['Unusual movement pattern detected', 'Erratic behavior observed', 'Abnormal trajectory detected in zone'],
};

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDate(daysBack) {
  const now = new Date();
  const past = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
  return new Date(past.getTime() + Math.random() * (now.getTime() - past.getTime()));
}

async function seedDatabase() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surksha';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(uri);
    }
    console.log('🌱 Starting database seed...');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Alert.deleteMany({}),
      Face.deleteMany({}),
      Video.deleteMany({}),
      Log.deleteMany({}),
    ]);

    // Create default admin user
    const admin = new User({
      name: 'Admin',
      email: 'admin@surksha.com',
      password: 'admin123',
      role: 'admin',
    });
    await admin.save();
    console.log('✅ Admin user created (admin@surksha.com / admin123)');

    // Create demo operator
    const operator = new User({
      name: 'Operator',
      email: 'operator@surksha.com',
      password: 'operator123',
      role: 'operator',
    });
    await operator.save();
    console.log('✅ Operator user created');

    // Generate 45 demo alerts spread across the last 7 days
    const alerts = [];
    for (let i = 0; i < 45; i++) {
      const actType = ACTIVITY_TYPES[randomBetween(0, ACTIVITY_TYPES.length - 1)];
      const camIdx = randomBetween(0, CAMERA_IDS.length - 1);
      const descs = DESCRIPTIONS[actType];

      alerts.push({
        activityType: actType,
        confidence: randomBetween(65, 98),
        priority: PRIORITIES[actType],
        cameraId: CAMERA_IDS[camIdx],
        cameraName: CAMERA_NAMES[camIdx],
        description: descs[randomBetween(0, descs.length - 1)],
        resolved: Math.random() > 0.4,
        createdAt: randomDate(7),
      });
    }
    await Alert.insertMany(alerts);
    console.log(`✅ ${alerts.length} demo alerts created`);

    // Generate 20 demo face captures
    const faces = [];
    const faceLabels = ['Unknown', 'Person A', 'Person B', 'Person C', 'Visitor', 'Unknown', 'Person D', 'Unknown'];
    for (let i = 0; i < 20; i++) {
      const camIdx = randomBetween(0, CAMERA_IDS.length - 1);
      faces.push({
        imageUrl: `/api/faces/placeholder/${i}`,
        cameraId: CAMERA_IDS[camIdx],
        cameraName: CAMERA_NAMES[camIdx],
        confidence: randomBetween(70, 99),
        personLabel: faceLabels[randomBetween(0, faceLabels.length - 1)],
        createdAt: randomDate(5),
      });
    }
    await Face.insertMany(faces);
    console.log(`✅ ${faces.length} demo face captures created`);

    // Generate demo video entries
    const demoVideos = [
      {
        filename: 'demo_fight_scene.mp4',
        originalName: 'Fight Scene - Parking Lot.mp4',
        filepath: 'uploads/videos/demo_fight_scene.mp4',
        status: 'completed',
        isDemo: true,
        duration: 45,
        results: {
          activities: [
            { type: 'fight', confidence: 94, timestamp: 8, endTimestamp: 22 },
            { type: 'running', confidence: 78, timestamp: 23, endTimestamp: 30 },
          ],
          objectsDetected: [
            { label: 'person', count: 3, confidence: 96 },
          ],
          facesDetected: 3,
          totalFramesProcessed: 450,
          processingTime: 12.5,
        },
        createdAt: randomDate(3),
      },
      {
        filename: 'demo_theft_scenario.mp4',
        originalName: 'Theft Scenario - Lobby.mp4',
        filepath: 'uploads/videos/demo_theft_scenario.mp4',
        status: 'completed',
        isDemo: true,
        duration: 60,
        results: {
          activities: [
            { type: 'suspicious_movement', confidence: 82, timestamp: 5, endTimestamp: 15 },
            { type: 'theft', confidence: 91, timestamp: 18, endTimestamp: 35 },
          ],
          objectsDetected: [
            { label: 'person', count: 2, confidence: 94 },
            { label: 'bag', count: 1, confidence: 88 },
          ],
          facesDetected: 2,
          totalFramesProcessed: 600,
          processingTime: 18.3,
        },
        createdAt: randomDate(2),
      },
      {
        filename: 'demo_normal_activity.mp4',
        originalName: 'Normal Activity - Main Entrance.mp4',
        filepath: 'uploads/videos/demo_normal_activity.mp4',
        status: 'completed',
        isDemo: true,
        duration: 30,
        results: {
          activities: [
            { type: 'walking', confidence: 95, timestamp: 0, endTimestamp: 30 },
          ],
          objectsDetected: [
            { label: 'person', count: 5, confidence: 97 },
            { label: 'bag', count: 2, confidence: 85 },
          ],
          facesDetected: 5,
          totalFramesProcessed: 300,
          processingTime: 8.1,
        },
        createdAt: randomDate(1),
      },
      {
        filename: 'demo_intrusion_alert.mp4',
        originalName: 'Intrusion Alert - Server Room.mp4',
        filepath: 'uploads/videos/demo_intrusion_alert.mp4',
        status: 'completed',
        isDemo: true,
        duration: 25,
        results: {
          activities: [
            { type: 'intrusion', confidence: 89, timestamp: 3, endTimestamp: 20 },
            { type: 'loitering', confidence: 76, timestamp: 12, endTimestamp: 25 },
          ],
          objectsDetected: [
            { label: 'person', count: 1, confidence: 93 },
          ],
          facesDetected: 1,
          totalFramesProcessed: 250,
          processingTime: 6.7,
        },
        createdAt: randomDate(1),
      },
    ];
    // Scan uploads/videos for additional CCTV/Demo videos
    const videosDir = path.join(__dirname, '..', 'uploads', 'videos');
    if (fs.existsSync(videosDir)) {
      const files = fs.readdirSync(videosDir).filter(f => f.endsWith('.mp4'));
      for (const file of files) {
        // Skip if already in demoVideos
        if (demoVideos.some(v => v.filename === file)) continue;

        demoVideos.push({
          filename: file,
          originalName: file.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
          filepath: `uploads/videos/${file}`,
          status: 'completed',
          isDemo: true,
          duration: 30,
          results: {
            activities: [{ type: 'walking', confidence: 85, timestamp: 0, endTimestamp: 30 }],
            objectsDetected: [{ label: 'person', count: 2, confidence: 90 }],
            facesDetected: 1,
            totalFramesProcessed: 100,
            processingTime: 5.0,
          },
          createdAt: randomDate(5),
        });
      }
    }

    await Video.insertMany(demoVideos);
    console.log(`✅ ${demoVideos.length} demo/CCTV videos created from uploads folder`);

    // Generate demo log entries
    const LOG_ACTIONS = ['user_login', 'video_upload', 'video_processed', 'alert_created', 'alert_resolved', 'face_captured', 'ai_analysis_complete', 'system_start'];
    const LOG_LEVELS = { user_login: 'info', video_upload: 'info', video_processed: 'success', alert_created: 'warning', alert_resolved: 'success', face_captured: 'info', ai_analysis_complete: 'success', system_start: 'info' };
    const LOG_MESSAGES = {
      user_login: ['Admin logged in successfully', 'Operator logged in from new device', 'Admin session renewed'],
      video_upload: ['Fight Scene - Parking Lot.mp4 uploaded', 'Theft Scenario - Lobby.mp4 uploaded', 'New surveillance footage uploaded for analysis'],
      video_processed: ['Video analysis completed – 3 activities detected', 'Video processing finished in 12.5 seconds', 'AI pipeline completed with 94% confidence'],
      alert_created: ['High priority alert: Fight detected at Parking Lot', 'Medium alert: Suspicious movement near Server Room', 'Intrusion alert triggered at Back Alley'],
      alert_resolved: ['Fight alert resolved by admin@surksha.com', 'Loitering alert marked as resolved', 'Intrusion alert cleared after review'],
      face_captured: ['New face captured from CAM-01 Main Entrance', 'Face detected and saved from video analysis', '2 new faces extracted from uploaded footage'],
      ai_analysis_complete: ['YOLOv8n processed 450 frames successfully', 'Activity classification completed for 4 segments', 'Object detection pipeline finished'],
      system_start: ['SURKSHA Backend started on port 5000', 'MongoDB connection established', 'Socket.io ready for real-time connections'],
    };
    const logs = [];
    for (let i = 0; i < 30; i++) {
      const action = LOG_ACTIONS[randomBetween(0, LOG_ACTIONS.length - 1)];
      const msgs = LOG_MESSAGES[action];
      logs.push({
        action,
        message: msgs[randomBetween(0, msgs.length - 1)],
        level: LOG_LEVELS[action],
        userName: action === 'system_start' ? 'System' : (Math.random() > 0.5 ? 'Admin' : 'Operator'),
        userId: action === 'system_start' ? '' : admin._id.toString(),
        createdAt: randomDate(7),
      });
    }
    await Log.insertMany(logs);
    console.log(`✅ ${logs.length} demo log entries created`);

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  Login: admin@surksha.com / admin123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  } catch (err) {
    console.error('❌ Seed error:', err);
  }
}

// Run directly
if (require.main === module) {
  seedDatabase().then(() => {
    setTimeout(() => process.exit(0), 1000);
  });
}

module.exports = { seedDatabase };
