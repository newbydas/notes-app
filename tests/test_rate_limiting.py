import uuid
import requests

API_URL = "http://localhost:8080/api/notes"

def test_rate_limiting():
    # Create 10 notes rapidly
    headers = {"Idempotency-Key": ""} 
    status_codes = []
    
    for i in range(10):
        headers["Idempotency-Key"] = str(uuid.uuid4())
        r = requests.post(API_URL, json={"text": "spam"}, headers=headers)
        status_codes.append(r.status_code)
    
    assert 429 in status_codes
    print("Rate limit 429 correctly triggered.")