import requests
import uuid
import concurrent.futures

API_URL = "http://localhost:8080/api/notes"

def test_idempotency_parallel():
    ikey = str(uuid.uuid4())
    payload = {"text": "Consistent Note"}
    headers = {"Idempotency-Key": ikey}

    #5 parallel requests
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        futures = [
            executor.submit(lambda: requests.post(API_URL, json=payload, headers=headers))
            for _ in range(5)
        ]
        responses = [f.result() for f in futures]

    for r in responses:
        assert r.status_code in [200, 201]

    first_body = responses[0].json()
    for r in responses:
        assert r.json() == first_body
        assert r.json()['text'] == "Consistent Note"

    print(f"Idempotency Test Passed: version {first_body['version']} assigned.")

if __name__ == "__main__":
    test_idempotency_parallel()