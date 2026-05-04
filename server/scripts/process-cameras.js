const axios = require('axios');
const path = require('path');

const AI_SERVICE_URL = 'http://127.0.0.1:8000';
const BACKEND_URL = 'http://127.0.0.1:5000';

// Camera feeds configuration
const cameraFeeds = [
  { id: 'CAM-01', path: 'C:/Users/DELL/OneDrive/Attachments/bhaskar/server/uploads/videos/theft_clear.mp4' },
  { id: 'CAM-02', path: 'C:/Users/DELL/OneDrive/Attachments/bhaskar/server/uploads/videos/robbery_face.mp4' },
  { id: 'CAM-03', path: 'C:/Users/DELL/OneDrive/Attachments/bhaskar/server/uploads/videos/fight_hd.mp4' },
  { id: 'CAM-04', path: 'C:/Users/DELL/OneDrive/Attachments/bhaskar/server/uploads/videos/street_crime_face.mp4' },
  { id: 'CAM-05', path: 'C:/Users/DELL/OneDrive/Attachments/bhaskar/server/uploads/videos/theft_clear.mp4' },
  { id: 'CAM-06', path: 'C:/Users/DELL/OneDrive/Attachments/bhaskar/server/uploads/videos/robbery_face.mp4' }
];

async function startCameraProcessing() {
  console.log('🚀 Starting AI processing for all camera feeds...');
  
  for (const camera of cameraFeeds) {
    try {
      console.log(`📹 Processing ${camera.id}: ${camera.path}`);
      
      const response = await axios.post(`${AI_SERVICE_URL}/analyze-video`, {
        videoPath: camera.path,
        videoId: camera.id,
        callbackUrl: `${BACKEND_URL}/api/detections`
      });
      
      console.log(`✅ ${camera.id} processing started:`, response.data);
      
      // Add delay to avoid overwhelming the AI service
      await new Promise(resolve => setTimeout(resolve, 2000));
      
    } catch (error) {
      console.error(`❌ Failed to start ${camera.id}:`, error.response?.data || error.message);
    }
  }
  
  console.log('🎯 All camera feeds processing initiated!');
}

// Start processing immediately
startCameraProcessing().catch(console.error);

// Also process every 5 minutes for continuous monitoring
setInterval(startCameraProcessing, 5 * 60 * 1000);
