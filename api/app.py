import os, json, time, uuid, logging
from flask import Flask, request, jsonify, Response, stream_with_context
from flask_socketio import SocketIO
from flask_limiter import Limiter
from flask_limiter.errors import RateLimitExceeded
from flask_limiter.util import get_remote_address
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
import redis
from datetime import datetime, timezone

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("notes-api")

app = Flask(__name__)
REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379/0")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:pass@db:5432/notes")

app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
r = redis.from_url(REDIS_URL)

socketio = SocketIO(app, message_queue=REDIS_URL, cors_allowed_origins="*", path='/api/ws')
limiter = Limiter(get_remote_address, app=app, storage_uri=REDIS_URL, strategy="fixed-window")

class Note(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    public_id = db.Column(db.String(36), default=lambda: str(uuid.uuid4()), unique=True)
    text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.public_id,
            "text": self.text,
            "version": self.id,
            "created_at": self.created_at.isoformat()
        }

class Idempotency(db.Model):
    key = db.Column(db.String(100), primary_key=True)
    response_json = db.Column(db.Text)

with app.app_context():
    try:
        db.create_all()
    except Exception as e:
        logger.error(f"Waiting for DB... {e}")

@app.route('/api/notes', methods=['POST'])
@limiter.limit("5 per minute")
def create_note():
    ikey = request.headers.get('Idempotency-Key')
    if not ikey:
        return jsonify({"error": "Missing Idempotency-Key"}), 400

    existing = Idempotency.query.get(ikey)
    if existing:
        return Response(existing.response_json, status=200, mimetype='application/json')

    data = request.get_json() or {}
    text = data.get('text', '')

    try:
        new_note = Note(text=text)
        db.session.add(new_note)
        db.session.flush()

        res_body = json.dumps(new_note.to_dict())
        db.session.add(Idempotency(key=ikey, response_json=res_body))
        db.session.commit()

        r.publish('notes_chan', res_body)
        socketio.emit('note_created', new_note.to_dict())
        
        return Response(res_body, status=201, mimetype='application/json')

    except IntegrityError:
        db.session.rollback()
        existing = Idempotency.query.get(ikey)
        if existing:
            return Response(existing.response_json, status=200, mimetype='application/json')
        return jsonify({"error": "Conflict"}), 409
    except Exception as e:
        db.session.rollback()
        logger.error(f"Error: {e}")
        return jsonify({"error": "Internal Server Error"}), 500

@app.route('/api/notes', methods=['GET'])
def get_notes():
    since = request.args.get('since_version', default=0, type=int)
    notes = Note.query.filter(Note.id > since).order_by(Note.id.asc()).all()
    
    max_v = db.session.query(func.max(Note.id)).scalar() or 0
    etag = f'W/"{max_v}"'
    if request.headers.get('If-None-Match') == etag:
        return '', 304

    return jsonify([n.to_dict() for n in notes]), 200, {'ETag': etag}

@app.route('/api/stream')
def sse_stream():
    def event_stream():
        pubsub = r.pubsub()
        pubsub.subscribe('notes_chan')
        yield "data: {\"status\": \"connected\"}\n\n"
        while True:
            msg = pubsub.get_message(timeout=10)
            if msg and msg['type'] == 'message':
                yield f"data: {msg['data'].decode('utf-8')}\n\n"
            else:
                yield ": ping\n\n"
    return Response(stream_with_context(event_stream()), mimetype="text/event-stream")

# @app.errorhandler(429)
# def ratelimit_handler(e):
#     global METRICS
#     METRICS["rate_limit_hits"] = METRICS.get("rate_limit_hits", 0) + 1
    
#     return jsonify({
#         "status": "error",
#         "error": "Rate limit exceeded",
#         "message": "You are creating notes too fast. Please wait a minute."
#     }), 429

@app.errorhandler(RateLimitExceeded)
def ratelimit_handler(e):
    return jsonify({
        "status": "error",
        "error": "Rate limit exceeded",
        "message": "You are creating notes too fast. Please wait a minute."
    }), 429

@app.route('/healthz')
def healthz(): return "OK", 200

@app.route('/metrics')
def metrics():
    count = db.session.query(func.count(Note.id)).scalar()
    return jsonify({"notes_created_total": count})

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000)