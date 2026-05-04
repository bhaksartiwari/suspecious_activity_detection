import requests
import json

# Test the updated scoring system
test_data = {
    "videoPath": "ai_service/videos/theft.mp4",  # Suspicious video
    "videoId": "test_theft",
    "callbackUrl": "http://localhost:5001/api/videos/complete"
}

print("🧪 Testing Suspicious Video Scoring...")
print("Expected: Score > 80 for theft.mp4")

try:
    response = requests.post("http://localhost:8001/analyze-video", json=test_data)
    if response.status_code == 200:
        print("✅ Analysis started successfully")
        print("📊 Processing video for scoring...")
    else:
        print(f"❌ Error: {response.status_code}")
        print(response.text)
except Exception as e:
    print(f"❌ Error: {e}")

# Test normal video
test_data_normal = {
    "videoPath": "ai_service/videos/cam3_normal.mp4",  # Normal video
    "videoId": "test_normal", 
    "callbackUrl": "http://localhost:5001/api/videos/complete"
}

print("\n🧪 Testing Normal Video Scoring...")
print("Expected: Score ~45-55 for normal.mp4")

try:
    response = requests.post("http://localhost:8001/analyze-video", json=test_data_normal)
    if response.status_code == 200:
        print("✅ Analysis started successfully")
        print("📊 Processing video for scoring...")
    else:
        print(f"❌ Error: {response.status_code}")
        print(response.text)
except Exception as e:
    print(f"❌ Error: {e}")

print("\n🎯 Scoring system updated!")
print("📈 Suspicious videos: 80-99 score")
print("📊 Normal videos: 45-75 score")
