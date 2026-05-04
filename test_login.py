import requests

# Test login API
login_data = {
    "email": "admin@surksha.com",
    "password": "admin123"
}

try:
    response = requests.post("http://localhost:5001/api/auth/login", json=login_data)
    print(f"Status Code: {response.status_code}")
    print(f"Response: {response.text}")
    
    if response.status_code == 200:
        data = response.json()
        if "token" in data:
            print("✅ Login successful!")
            print(f"Token: {data['token'][:50]}...")
        else:
            print("❌ Login failed - no token")
    else:
        print("❌ Login failed")
        
except Exception as e:
    print(f"❌ Error: {e}")
