import pymongo
import json

try:
    client = pymongo.MongoClient("mongodb://127.0.0.1:27017/surksha")
    db = client.surksha
    
    alert_count = db.alerts.count_documents({})
    active_alert_count = db.alerts.count_documents({"resolved": False})
    high_alert_count = db.alerts.count_documents({"priority": "high", "resolved": False})
    
    recent_alerts = list(db.alerts.find().sort("createdAt", -1).limit(5))
    
    print(f"Total Alerts: {alert_count}")
    print(f"Active Alerts: {active_alert_count}")
    print(f"High Priority Active Alerts: {high_alert_count}")
    
    for alert in recent_alerts:
        print(f"Alert: {alert.get('activityType')} at {alert.get('cameraName')} (Priority: {alert.get('priority')})")
        
    client.close()
    
except Exception as e:
    print(f"Error: {e}")
