import cv2
import os
import time
from fastapi import FastAPI, Response
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO

app = FastAPI()

# Enable CORS for direct frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration for Diverse Crime Feeds
VIDEO_DIR = os.path.join("server", "uploads", "videos")
VIDEO_SOURCES = {
    "cam1": os.path.join(VIDEO_DIR, "theft_clear.mp4"),
    "cam2": os.path.join(VIDEO_DIR, "fight_hd.mp4"),
    "cam3": os.path.join(VIDEO_DIR, "robbery_face.mp4"),
    "cam4": os.path.join(VIDEO_DIR, "street_crime_face.mp4"),
    "cam5": os.path.join(VIDEO_DIR, "cam1_theft.mp4"),
    "cam6": os.path.join(VIDEO_DIR, "cam2_fight.mp4"),
}

# Optional: Load YOLO for live detection overlays (visual WOW)
print("⌛ Loading YOLOv8 for real-time monitoring...")
model = YOLO("yolov8n.pt")

def generate_frames(cam_id: str):
    # Select the video source for the specific camera
    video_path = VIDEO_SOURCES.get(cam_id, VIDEO_SOURCES["cam1"])
    
    # Fallback to sample.mp4 if source missing
    if not os.path.exists(video_path):
        video_path = "sample.mp4"
            
    cap = cv2.VideoCapture(video_path)

    if not cap.isOpened():
        print(f"❌ Video source for {cam_id} not found at {video_path}")
        return

    while True:
        success, frame = cap.read()
        if not success:
            # Auto-loop for continuous surveillance
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue
        
        # --- Real-time AI Processing (YOLOv8) ---
        # Add bounding boxes to make it look professional
        results = model.track(frame, persist=True, verbose=False)
        if results and results[0].boxes:
            for box in results[0].boxes:
                # Draw boxes for persons
                if int(box.cls[0]) == 0: # 0 is 'person' in COCO
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    # Draw a nice rectangle with detection confidence
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
                    cv2.putText(frame, f"SUSPECT {box.conf[0]:.2f}", (x1, y1 - 10), 
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 2)

        # Encode and Yield for MJPEG
        _, buffer = cv2.imencode('.jpg', frame)
        frame_bytes = buffer.tobytes()

        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')

@app.get("/video_feed/{cam_id}")
def video_feed(cam_id: str):
    # Pass cam_id to frame generator
    return StreamingResponse(generate_frames(cam_id), 
                             media_type='multipart/x-mixed-replace; boundary=frame')

@app.get("/")
def health():
    return {"status": "AI Engine Operational", "engine": "YOLOv8 Live"}

if __name__ == "__main__":
    import uvicorn
    print(f"🚀 SURKSHA AI Engine Starting on Port 8000...")
    uvicorn.run(app, host="0.0.0.0", port=8000)
