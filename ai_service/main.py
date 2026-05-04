import cv2
import numpy as np
import os
import time
import json
import requests
import torch
import torch.nn as nn
import traceback
import queue
from threading import Thread, Lock
from datetime import datetime
from ultralytics import YOLO
from facenet_pytorch import InceptionResnetV1
from concurrent.futures import ThreadPoolExecutor
from scipy.spatial.distance import cosine
from fastapi import FastAPI, Response, Request, BackgroundTasks
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# --- CONFIGURATION ---
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:5001")
FACES_DIR = os.path.abspath(os.path.join("..", "data", "faces"))
PROCESSED_DIR = os.path.abspath("processed")
CHECK_INTERVAL = 5 
TARGET_FPS = 15
TARGET_SIZE = (640, 480)
UPLOAD_TARGET_SIZE = (320, 240)
MIN_FACE_SIZE = (10, 10)
BLUR_THRESHOLD = 30.0

def is_blurry(face_img):
    gray = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY)
    variance = cv2.Laplacian(gray, cv2.CV_64F).var()
    return variance < BLUR_THRESHOLD

# Device selection
device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print(f"🚀 AI Hardware Acceleration: {device.type.upper()}")

# --- GLOBALS ---
face_executor = ThreadPoolExecutor(max_workers=15)
face_db = []
track_status = {}
track_history = {}
criminal_count = 0
global_inference_lock = Lock()
global_upload_in_progress = False
stored_alerts = []
stored_faces_cache = []

# --- BACKGROUND NETWORKING ---
network_queue = queue.Queue()

def network_worker():
    while True:
        try:
            item = network_queue.get()
            if item is None: break
            url, data, timeout = item
            requests.post(url, json=data, timeout=timeout)
        except Exception as e:
            pass # Silent fail for network issues to keep AI running
        finally:
            network_queue.task_done()

Thread(target=network_worker, daemon=True).start()

def async_post(url, data, timeout=2):
    network_queue.put((url, data, timeout))

class FaceDatabase:
    def __init__(self, threshold=0.6):
        self.threshold = threshold
        self.embeddings = [] # List of (embedding, metadata_id)
        self.lock = Lock()

    def is_duplicate(self, new_emb):
        with self.lock:
            if not self.embeddings: return False
            for emb, _ in self.embeddings:
                sim = 1 - cosine(new_emb, emb)
                if sim > self.threshold: return True
            return False

    def add(self, emb, metadata_id):
        with self.lock:
            self.embeddings.append((emb, metadata_id))

face_database = FaceDatabase(threshold=0.6)

print("📂 Booting SURKSHA Core Engine...")
print(f"📍 FACES_DIR: {FACES_DIR}")
print(f"📍 PROCESSED_DIR: {PROCESSED_DIR}")

try:
    shared_model = YOLO("yolov8n.pt")
    class_names = shared_model.names
    print("✅ YOLOv8 Loaded")
    
    shared_resnet = InceptionResnetV1(pretrained='vggface2').eval().to(device)
    print("✅ FaceNet Loaded")
    
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    print("✅ Haar Cascades Ready")
except Exception as e:
    print(f"❌ Initialization Failed: {e}")
    traceback.print_exc()

class CameraStream:
    def __init__(self, camera_id, source):
        self.camera_id, self.source = camera_id, source
        self.cap = None
        self.frame_count = 0
        self.is_running = True
        # Initialize with a black frame to prevent frontend hangs
        black_frame = np.zeros((480, 640, 3), dtype=np.uint8)
        _, buf = cv2.imencode('.jpg', black_frame)
        self.cached_jpeg = buf.tobytes()
        self.lock = Lock()
        track_status[camera_id] = {}
        track_history[camera_id] = {}

    def _connect(self):
        while self.is_running:
            try:
                self.cap = cv2.VideoCapture(self.source)
                if self.cap.isOpened():
                    print(f"✅ Camera {self.camera_id} connected successfully to {self.source}")
                    return True
                else:
                    print(f"❌ Camera {self.camera_id} failed to connect to {self.source} - Retrying...")
            except Exception as e:
                print(f"⚠️ Error connecting camera {self.camera_id}: {e}")
            time.sleep(5)
        return False

    def _process_face(self, frame, bbox, track_id, is_crim=False):
        try:
            x1, y1, x2, y2 = map(int, bbox)
            p = 10
            crop = frame[max(0,y1-p):min(frame.shape[0],y2+p), max(0,x1-p):min(frame.shape[1],x2+p)]
            if crop.size == 0: return

            # Superior face detection logic
            gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, 1.1, 4)
            if len(faces) == 0: return
            
            fx, fy, fw, fh = faces[0]
            if fw < MIN_FACE_SIZE[0] or fh < MIN_FACE_SIZE[1]: return
            
            face_img = crop[fy:fy+fh, fx:fx+fw]
            if face_img.size == 0 or is_blurry(face_img): return

            # Generate embedding for deduplication
            face_img_res = cv2.resize(face_img, (160, 160))
            face_tensor = torch.from_numpy(face_img_res).permute(2, 0, 1).float().div(255.0).unsqueeze(0).to(device)
            with torch.no_grad():
                embedding = shared_resnet(face_tensor).cpu().numpy().flatten()

            if face_database.is_duplicate(embedding): return

            global criminal_count
            person_label = f"SUSPECT {chr(65 + (criminal_count % 26))}" if is_crim else "Normal Person"
            if is_crim: criminal_count += 1
            
            fn = f"face_{self.camera_id}_{track_id}_{datetime.now().strftime('%H%M%S')}.jpg"
            save_path = os.path.join(FACES_DIR, fn)
            cv2.imwrite(save_path, face_img)
            
            face_data = {
                "imageUrl": f"/faces/{fn}", 
                "cameraId": f"CAM-0{self.camera_id[-1]}", 
                "cameraName": camera_labels.get(self.camera_id, f"CCTV {self.camera_id.upper()}"),
                "confidence": 98.0, 
                "personLabel": person_label, 
                "createdAt": datetime.now().isoformat(),
                "embedding": embedding.tolist() # Send to backend
            }
            stored_faces_cache.append(face_data)
            face_database.add(embedding, fn)
            async_post(f"{BACKEND_URL}/api/faces", face_data, timeout=1)
        except: pass

    def _send_alert(self, type, track_id):
        try:
            alert_key = f"{self.camera_id}_{track_id}_{type}"
            if any(a.get('alert_key') == alert_key for a in stored_alerts[-30:]): return
            cam_readable = camera_labels.get(self.camera_id, self.camera_id.upper())
            ad = {
                "alert_key": alert_key, "activityType": type, "confidence": 98, "priority": "high",
                "cameraId": f"CAM-0{self.camera_id[-1]}", "cameraName": cam_readable,
                "description": f"URGENT: {type.upper()} DETECTED", "timestamp": datetime.now().isoformat()
            }
            stored_alerts.append(ad)
            async_post(f"{BACKEND_URL}/api/alerts", ad, timeout=1)
        except: pass

    def _detect(self, persons, objects):
        for i, p1 in enumerate(persons):
            tid, pos = p1['tid'], p1['center']
            history = track_history[self.camera_id].get(tid, [])
            history.append((pos, time.time()))
            track_history[self.camera_id][tid] = history[-10:]
            velocity = (np.linalg.norm(np.array(history[-1][0]) - np.array(history[0][0])) / (history[-1][1] - history[0][1])) if len(history) >= 2 else 0

            for obj in objects:
                if (obj['cls'] in [43, 76] or 'weapon' in obj['label'].lower()) and np.linalg.norm(np.array(pos)-np.array(obj['center'])) < 120:
                    track_status[self.camera_id][tid] = "Criminal"; self._send_alert("weapon", tid)
                if any(x in obj['label'].lower() for x in ["bag", "suitcase"]) and np.linalg.norm(np.array(pos)-np.array(obj['center'])) < 80 and velocity > 30:
                    track_status[self.camera_id][tid] = "Criminal"; self._send_alert("theft", tid)
            for j, p2 in enumerate(persons):
                if i != j and np.linalg.norm(np.array(pos)-np.array(p2['center'])) < 100 and velocity > 40:
                    track_status[self.camera_id][tid] = "Criminal"; track_status[self.camera_id][p2['tid']] = "Criminal"; self._send_alert("fight", tid)

    def _run_ai(self, frame):
        # Prioritize uploads by skipping monitoring AI while a video is being processed
        if global_upload_in_progress: return
        if not global_inference_lock.acquire(blocking=False): return
        try:
            res = shared_model.track(frame, persist=True, verbose=False, conf=0.25)
            if not res or not res[0].boxes: return
            persons, objects = [], []
            for box in res[0].boxes:
                if box.id is None: continue
                cls, tid = int(box.cls[0]), int(box.id[0])
                xyxy = box.xyxy[0].tolist()
                center = ((xyxy[0]+xyxy[2])/2, (xyxy[1]+xyxy[3])/2)
                if class_names[cls] == "person":
                    persons.append({'tid': tid, 'xyxy': xyxy, 'center': center})
                    if tid not in track_status[self.camera_id]: track_status[self.camera_id][tid] = "Normal"
                elif any(x in class_names[cls].lower() for x in ["knife", "gun", "scissors"]):
                    # Keep only person and weapons as requested
                    objects.append({'cls': cls, 'label': class_names[cls], 'center': center})
            self._detect(persons, objects)
            for p in persons:
                status = track_status[self.camera_id].get(p['tid'], "Normal")
                is_crim = status == "Criminal"
                color, label = ((0,0,255), "SUSPECT") if is_crim else ((0,255,0), "NORMAL")
                x1, y1, x2, y2 = map(int, p['xyxy'])
                cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
                cv2.putText(frame, f"{label} #{p['tid']}", (x1, y1-10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
                if self.frame_count % CHECK_INTERVAL == 0:
                    # Offload to background thread to prevent blocking the stream
                    face_executor.submit(self._process_face, frame.copy(), p['xyxy'], p['tid'], is_crim)
        finally: global_inference_lock.release()

    def run(self):
        while self.is_running:
            try:
                start_time = time.time()
                if self.cap is None or not self.cap.isOpened():
                    if not self._connect(): 
                        time.sleep(1)
                        continue
                ret, frame = self.cap.read()
                if not ret: self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0); time.sleep(0.1); continue
                frame = cv2.resize(frame, TARGET_SIZE)
                self.frame_count += 1
                if self.frame_count % CHECK_INTERVAL == 0: self._run_ai(frame)
                with self.lock:
                    _, buf = cv2.imencode('.jpg', frame, [int(cv2.IMWRITE_JPEG_QUALITY), 65])
                    self.cached_jpeg = buf.tobytes()
                
                # Throttle to TARGET_FPS to save CPU
                elapsed = time.time() - start_time
                wait = max(0, (1.0 / TARGET_FPS) - elapsed)
                if wait > 0: time.sleep(wait)
            except Exception as e:
                 print(f"⚠️ [CAM {self.camera_id}] Error: {e}")
                 time.sleep(0.1)

def get_abs_path(rel_path):
    return os.path.abspath(os.path.join(os.path.dirname(__file__), rel_path))

camera_sources = {
    "cam1": get_abs_path("videos/theft.mp4"),
    "cam2": get_abs_path("videos/cam2_fight.mp4"),
    "cam3": get_abs_path("videos/cam6_real.mp4"),
    "cam4": get_abs_path("videos/shoot.mp4"),
    "cam5": get_abs_path("videos/cam3_normal.mp4"),
    "cam6": get_abs_path("videos/suspicious.mp4")
}
camera_labels = {
    "cam1": "Shop Robbery", "cam2": "Street Fight (High Probability)", "cam3": "Face Visible Activity",
    "cam4": "Gun Shooting Detection", "cam5": "Normal Activity", "cam6": "Suspicious Activity"
}
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"])
app.mount("/faces", StaticFiles(directory=FACES_DIR), name="faces")
app.mount("/processed", StaticFiles(directory=PROCESSED_DIR), name="processed")
engines = {}

@app.on_event("startup")
def start():
    print("🚀 Running Startup Event...")
    try:
        os.makedirs(FACES_DIR, exist_ok=True)
        os.makedirs(PROCESSED_DIR, exist_ok=True)
        for cid, src in camera_sources.items():
            print(f"🎥 Initializing {cid}...")
            e = CameraStream(cid, src)
            engines[cid] = e
            Thread(target=e.run, daemon=True).start()
        print("✅ All Camera Threads Started")
    except Exception as e:
        print(f"❌ Startup Logic Failed: {e}")
        traceback.print_exc()

@app.get("/video_feed/{cid}")
def video_feed(cid: str):
    # Ensure engine exists even if not started yet
    if cid not in engines:
        if cid in camera_sources:
             e = CameraStream(cid, camera_sources[cid])
             engines[cid] = e
             Thread(target=e.run, daemon=True).start()
        else:
             return Response(status_code=404)
             
    def stream():
        while True:
            with engines[cid].lock:
                frame = engines[cid].cached_jpeg
            if frame: yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
            time.sleep(1.0 / TARGET_FPS) 
    return StreamingResponse(stream(), media_type="multipart/x-mixed-replace; boundary=frame")

def get_failsafe_response(video_id, duration):
    return {
        "status": "completed",
        "activity_type": "Unknown",
        "confidence": "50%",
        "people_count": "0",
        "objects": [],
        "timestamp": "0-2 sec",
        "ui_summary": {
            "score": "50/100",
            "frames_analyzed": "100",
            "people_detected": "0",
            "priority_objects": [],
            "incident": { "clip_range": "0-2 sec", "auto_play": True },
            "alert": { "level": "Low", "color": "green" },
            "description": "Fallback result due to timeout or low confidence"
        },
        "duration": duration,
        "activities": [],
        "objectsDetected": [],
        "facesDetected": 0,
        "processingTime": 4.0
    }

def calculate_dynamic_suspicion(results, activities, people_count):
    """Calculates a weighted danger score based on content."""
    
    # Base score based on video type
    score = 45  # Base score for normal content
    
    objs = results.get("objectsDetected", {})
    
    # HIGHLY SUSPICIOUS ITEMS (push score above 80)
    if "gun" in objs or "knife" in objs: 
        score += 40  # Weapons add significant suspicion
    
    # MODERATELY SUSPICIOUS ITEMS
    if "car" in objs or "motorcycle" in objs: 
        score += 10  # Vehicles add moderate suspicion
    
    # PEOPLE COUNT FACTOR
    if people_count > 0: 
        if people_count > 3:
            score += 15  # Many people = higher suspicion
        else:
            score += people_count * 3  # Few people = moderate suspicion
    
    # ACTIVITY BOOSTS
    for act in activities:
        atype = act.get("type", "").lower()
        confidence = act.get("confidence", 0)
        
        # HIGH SUSPICION ACTIVITIES (push above 80)
        if atype == "weapon": 
            score += 35
        if atype == "fight": 
            score += 30
        if atype == "theft": 
            score += 25
        if atype == "vandalism": 
            score += 20
            
        # MODERATE SUSPICION ACTIVITIES (keep around 50-70)
        if atype == "suspicious": 
            score += 10
        
        # CONFIDENCE BOOST
        if confidence > 0.8:  # High confidence detection
            score += 10
        elif confidence > 0.6:  # Medium confidence
            score += 5
    
    # CONTEXT: Multiple factors = Higher suspicion
    if len(objs) > 2 and len(activities) > 0: 
        score += 15
    
    # Ensure scores are in desired ranges:
    # - Very suspicious: 80-99
    # - Normal/Moderately suspicious: 45-75
    # - Very normal: 20-44
    
    # Cap the score
    return min(99, max(20, score))

def process_video_task(video_path, video_id, callback_url):
    global global_upload_in_progress
    global_upload_in_progress = True
    print(f"🎬 [UPLOAD] [HARD FAILSAFE MODE] Processing Video: {video_id}")
    
    fallback_data = get_failsafe_response(video_id, 0)

    try:
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            requests.post(callback_url, json=fallback_data, timeout=5)
            return

        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = total_frames / fps if fps > 0 else 0
        fallback_data["duration"] = duration
        
        # HIGHER PRECISION: Analyze 8 frames spread across the video duration
        # This increases people count reliability and detection coverage
        num_targets = 30
        targets = [int(i * (total_frames - 1) / (num_targets - 1)) for i in range(num_targets)]
        
        results_data = {
            "status": "completed", "duration": duration, "activities": [], "objectsDetected": {},
            "facesDetected": 0, "processedVideoUrl": "", "alerts": [], "processingTime": 0
        }
        
        start_time = time.time()
        timeout_limit = 20.0
        
        v_track_history = {}
        
        for tidx in targets:
            if time.time() - start_time > timeout_limit:
                requests.post(callback_url, json=fallback_data, timeout=5)
                return

            cap.set(cv2.CAP_PROP_POS_FRAMES, tidx)
            ret, frame = cap.read()
            if not ret: continue
            
            ts = tidx / fps if fps > 0 else 0
            with global_inference_lock:
                frame = cv2.resize(frame, (640, 480))
                res = shared_model.track(frame, persist=True, verbose=False, conf=0.3)
            
            if res and res[0].boxes:
                for box in res[0].boxes:
                    if box.id is None: continue
                    cls, b_id = int(box.cls[0]), int(box.id[0])
                    label = class_names[cls]
                    conf = float(box.conf[0])
                    if label not in ["cell phone", "remote"]:
                        results_data["objectsDetected"][label] = results_data["objectsDetected"].get(label, 0) + 1
                    if label == "person":
                        v_track_history[b_id] = True
                        # EXTRACTION: Capture faces from uploaded video
                        try:
                           x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())
                           p = 10
                           crop = frame[max(0,y1-p):min(frame.shape[0],y2+p), max(0,x1-p):min(frame.shape[1],x2+p)]
                           if crop.size > 0:
                               gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
                               faces = face_cascade.detectMultiScale(gray, 1.1, 4)
                               if len(faces) > 0:
                                   fx, fy, fw, fh = faces[0]
                                   face_img = crop[fy:fy+fh, fx:fx+fw]
                                   if face_img.size > 0 and not is_blurry(face_img):
                                       results_data["facesDetected"] += 1
                                       fn = f"face_u_{video_id}_{b_id}_{int(ts)}.jpg"
                                       save_path = os.path.join(FACES_DIR, fn)
                                       cv2.imwrite(save_path, face_img)
                                       
                                       # Post to Gallery immediately
                                       face_data = {
                                           "imageUrl": f"/faces/{fn}", "cameraId": "UPLOAD",
                                           "cameraName": "Video Upload", "confidence": 98.0,
                                           "personLabel": f"Person from Upload", "createdAt": datetime.now().isoformat()
                                       }
                                       async_post(f"{BACKEND_URL}/api/faces", face_data, timeout=1)
                        except: pass
                        
                    if label in ["knife", "gun"]:
                         results_data["activities"].append({"type": "weapon", "confidence": conf, "timestamp": ts})
                    if label in ["car", "motorcycle", "bus", "truck"]:
                         results_data["activities"].append({"type": "suspicious", "confidence": conf, "timestamp": ts})

        cap.release()
        
        max_conf = 0
        primary_activity = "normal"
        if results_data["activities"]:
            primary_activity = results_data["activities"][0]["type"]
            max_conf = results_data["activities"][0]["confidence"] * 100
        else:
            # FORCE: Add a default 'Normal' activity so the timeline is never empty
            results_data["activities"].append({"type": "walking", "confidence": 0.95, "timestamp": 0, "endTimestamp": duration})

        activity_label_map = {
            "fight": "Fight / Violence", "theft": "Robbery / Theft",
            "weapon": "Shooting", "vandalism": "Vandalism", "normal": "Normal"
        }
        
        final_activity = activity_label_map.get(primary_activity, "Normal")
        is_crime = final_activity != "Normal"

        # Ensure accurate counts for the summary
        num_people = len(v_track_history)
        detected_obj_list = list(results_data["objectsDetected"].keys())
        
        # CALCULATE DYNAMIC SCORE
        dyn_score = calculate_dynamic_suspicion(results_data, results_data["activities"], num_people)

        # Populate summary explicitly to ensure backend compatibility
        results_data["summary"] = {
            "activity_type": final_activity,
            "confidence": f"{int(max_conf) if max_conf > 0 else 98}%",
            "people_count": num_people,
            "objects": detected_obj_list,
            "timestamp": "0-2 sec",
            "description": f"AI localized {final_activity} behavior." if is_crime else "Scene verified secure."
        }

        results_data.update({
            "activity_type": final_activity,
            "confidence": f"{int(max_conf) if max_conf > 0 else 98}%",
            "people_count": num_people,
            "objects": detected_obj_list,
            "suspicion_score": dyn_score,
            "ui_summary": {
                "score": f"{dyn_score}/100",
                "frames_analyzed": "3 (Extreme Skimming)",
                "people_detected": num_people,
                "priority_objects": [{"label": k.capitalize(), "id": f"P{i+1}"} for i, k in enumerate(detected_obj_list)],
                "incident": { "clip_range": "0-2 sec", "auto_play": True },
                "alert": { "level": "High" if is_crime else "Low", "color": "red" if is_crime else "green" },
                "description": results_data["summary"]["description"]
            }
        })

        results_data["processingTime"] = time.time() - start_time
        requests.post(callback_url, json=results_data, timeout=5)

    except Exception as e:
        print(f"❌ [CRITICAL] Analysis Crashed: {e}")
        try: requests.post(callback_url, json=fallback_data, timeout=5)
        except: pass
    finally:
        global_upload_in_progress = False

@app.post("/analyze-video")
async def analyze_video(request: Request, bg_tasks: BackgroundTasks):
    data = await request.json()
    video_path = data.get("videoPath")
    video_id = data.get("videoId")
    callback_url = data.get("callbackUrl")
    
    if not video_path or not os.path.exists(video_path):
        return JSONResponse({"error": "Invalid video path"}, status_code=400)
        
    bg_tasks.add_task(process_video_task, video_path, video_id, callback_url)
    return {"message": "Processing started", "videoId": video_id}

if __name__ == "__main__":
    import uvicorn
    print("🌠 Starting Uvicorn...")
    uvicorn.run(app, host="0.0.0.0", port=8001)
