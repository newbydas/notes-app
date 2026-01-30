import requests
import uuid
import time

API_URL = "http://localhost:8080/api/notes"

def test_version_ordering_and_catchup():
    # 1. Create 3 notes
    versions = []
    for i in range(3):
        headers = {"Idempotency-Key": str(uuid.uuid4())}
        r = requests.post(API_URL, json={"text": f"Note {i}"}, headers=headers)
        versions.append(r.json()['version'])
    
    last_v = versions[-1]
    
    # 2. Simulate "Disconnect" and "Reconnect" by waiting
    time.sleep(1) 
    since_v = versions[1]
    r = requests.get(f"{API_URL}?since_version={since_v}")
    data = r.json()
    
    assert len(data) == 1
    assert data[0]['version'] > since_v
    assert data[0]['text'] == "Note 2"
    
    r_etag = requests.get(API_URL)
    etag = r_etag.headers.get('ETag')
    assert etag is not None
    
    r_cached = requests.get(API_URL, headers={"If-None-Match": etag})
    assert r_cached.status_code == 304

if __name__ == "__main__":
    test_version_ordering_and_catchup()