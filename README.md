# Real-Time Notes Service (WS with SSE Fallback)

A real-time notes app using **WebSockets**, with **Server-Sent Events (SSE)** as a fallback when WebSockets fail.  
This project demonstrates real-time communication with **multiple backend replicas**, shared state, and safe retries.

---

## High-Level Architecture

**How data flows:**

1. **Nginx (Reverse Proxy)**
   - Routes requests to frontend and backend
   - Handles WebSocket upgrades
   - Load balances API replicas

2. **Backend API (Python / Flask)**
   - Stateless API containers
   - Uses Gunicorn + Eventlet to handle many WS/SSE connections
   - Scalable to multiple replicas

3. **Redis**
   - Pub/Sub for syncing events across replicas
   - Global rate limiting across containers

4. **PostgreSQL**
   - Stores notes
   - Handles idempotency (safe retries)
   - Single source of truth

5. **Frontend (React + TypeScript)**
   - Tries WebSocket first
   - Falls back to SSE automatically

---

## Project Structure

```text
notes-app/
├── api/                    # Flask backend
│   ├── app.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/               # React + TypeScript
│   ├── src/
│   │   └── hooks/          # WS → SSE fallback logic
│   ├── Dockerfile
│   └── nginx.conf
├── proxy/                  # Nginx reverse proxy
│   ├── nginx.conf
│   └── Dockerfile
├── tests/                  # Integration tests
├── docker-compose.yml
├── Makefile
└── README.md
```text
---

## Why These Choices?

### PostgreSQL (not SQLite)
- Works correctly with multiple API replicas
- Avoids file-locking issues
- Auto-increment IDs give reliable version ordering

### Redis
- Keeps all replicas in sync
- Rate limits are enforced globally

### Eventlet
- Allows one worker to handle many WS/SSE connections
- Prevents blocking on long-lived connections

---

## Installations

>> cd api
>> pip install -r requirements.txt

>> cd ../frontend
>> npm install

>> cd ..

---

## How to Run

### Start the full system (2 API replicas)

Note: Make sure to return back to root

RUN
>> make up-scale

### Run automated tests

RUN
>> make test

### Manual Testing

Go to http://localhost:8080

A. Real-Time Sync

Open the app in two browser windows
Create a note in one window
Note appears in the other window almost instantly

B. Force SSE Fallback

Open Chrome DevTools → Network
Block requests matching: */api/ws*
Refresh the page
App switches from WS to SSE

C. Rate Limiting

Click POST rapidly more than 5 times
The 6th request is rejected.

D. Replica Failure

Create a few notes

RUN
>> make kill-one

App reconnects to another replica
No data loss or duplication


### Stop all services

RUN 
>> make down

### Check Health Status

RUN
>>docker ps

---

Key Features
1. Idempotency

Each create request requires an Idempotency-Key

Retries never create duplicate notes

Same response returned for repeated requests

2. WS → SSE Fallback

Frontend attempts WebSocket connection
Automatically switches to SSE if WS fails within 5 seconds

3. Reconnection Safety

On reconnect, client fetches:
   GET /api/notes?since_version=X
Prevents missing or duplicated notes

4. Basic Security Hardening

Containers run as non-root users
Supports read-only file systems
Strict Content Security Policy via Nginx

---