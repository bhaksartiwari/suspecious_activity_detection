import pymongo

try:
    # Connect to MongoDB
    client = pymongo.MongoClient("mongodb://127.0.0.1:27017/surksha")
    db = client.surksha
    
    # Check if users collection exists and has data
    users = db.users.find_one({"email": "admin@surksha.com"})
    
    if users:
        print("✅ Admin user found in database")
        print(f"Email: {users.get('email')}")
        print(f"Name: {users.get('name')}")
        print(f"Role: {users.get('role')}")
        print(f"Password hash present: {'✅' if users.get('password') else '❌'}")
    else:
        print("❌ Admin user not found in database")
    
    client.close()
    
except Exception as e:
    print(f"❌ Database connection error: {e}")
