import requests

url = "http://localhost:5001/api/alerts"
payload = {
    "activityType": "theft",
    "confidence": 95,
    "priority": "high",
    "cameraId": "CAM-01",
    "cameraName": "Main Entrance",
    "description": "SIMULATED ALERT: Manual trigger test"
}

try:
    response = requests.post(url, json=payload, timeout=5)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
