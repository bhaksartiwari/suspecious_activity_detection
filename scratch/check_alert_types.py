import pymongo

try:
    client = pymongo.MongoClient("mongodb://127.0.0.1:27017/surksha")
    db = client.surksha
    
    types = db.alerts.distinct("activityType")
    print(f"Distinct activity types: {types}")
    
    for t in types:
        count = db.alerts.count_documents({"activityType": t})
        print(f"Type: {t}, Count: {count}")
        
    client.close()
except Exception as e:
    print(f"Error: {e}")
