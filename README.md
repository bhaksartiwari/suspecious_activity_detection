# SURKSHA AI - Intelligent AI Surveillance System

SURKSHA AI is a state-of-the-art, AI-powered surveillance and crime detection platform designed to enhance security through automated monitoring and real-time threat analysis. It integrates computer vision to detect suspicious activities, recognize faces, and provide actionable insights via a modern dashboard.

![SURKSHA AI Dashboard](https://via.placeholder.com/800x450?text=SURKSHA+AI+Dashboard) *Replace with an actual screenshot*

## 🚀 Key Features

- **Real-Time Threat Detection:** Automatically identifies weapons (guns, knives), physical fights, and theft using YOLOv8.
- **Face Recognition & Gallery:** Captures, identifies, and stores faces of individuals in a searchable gallery using FaceNet and Haar Cascades.
- **Multi-Camera Monitoring:** Supports simultaneous MJPEG streaming from multiple camera sources.
- **Suspicion Scoring:** Calculates a weighted danger score (0-100) based on detected objects and behaviors.
- **Advanced Analytics:** Interactive dashboard visualizing alert trends, camera status, and security metrics.
- **Video Upload Analysis:** Analyze pre-recorded CCTV footage for security audits and incident investigations.
- **Live Alerts:** Instant notifications via Socket.io when high-priority threats are detected.

## 🛠️ Tech Stack

### Frontend
- **Framework:** React.js (Vite)
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Real-time:** Socket.io-client
- **Charts:** Recharts

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB
- **Real-time:** Socket.io
- **Process Management:** Child Processes (FFmpeg for streaming)

### AI Engine
- **Language:** Python
- **Framework:** FastAPI
- **Models:** YOLOv8 (Object Detection/Tracking), InceptionResnetV1 (Face Recognition)
- **Library:** OpenCV, PyTorch, Torchvision

## 📂 Project Structure

```text
SURKSHA-AI/
├── ai_service/      # Python AI Engine (YOLOv8, FaceNet, FastAPI)
├── server/          # Node.js Backend API & Socket Server
├── client/          # React Frontend Dashboard
├── data/            # Shared storage for captured faces and logs
└── yolov8n.pt       # Pre-trained YOLOv8 weights
```

## ⚙️ Installation & Setup

### Prerequisites
- Node.js (v16+)
- Python (v3.8+)
- MongoDB (Running locally or Atlas)
- FFmpeg (Installed in system PATH)

### 1. AI Service Setup
```bash
cd ai_service
pip install -r requirements.txt
python main.py
```
*AI service will run on `http://localhost:8001`*

### 2. Backend Setup
```bash
cd server
npm install
# Create a .env file and add your MONGODB_URI and PORT
npm start
```
*Backend will run on `http://localhost:5001`*

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```
*Frontend will run on `http://localhost:5173`*

## 🛡️ Detection Capabilities
- **Weapons:** Detects guns and knives with high confidence.
- **Violence:** Identifies aggressive physical movements and fights.
- **Theft:** Monitors suspicious behavior around bags and valuable objects.
- **Face Capture:** Automatically crops and saves faces for criminal identification.

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License
This project is licensed under the MIT License.

---
Developed with ❤️ for a safer future.
