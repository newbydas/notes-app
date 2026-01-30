# from flask_sqlalchemy import SQLAlchemy
# from datetime import datetime, timezone
# import uuid

# db = SQLAlchemy()

# class Note(db.Model):

#     id = db.Column(db.Integer, primary_key=True, autoincrement=True)
#     external_id = db.Column(db.String(36), default=lambda: str(uuid.uuid4()))
#     text = db.Column(db.Text, nullable=False)
#     created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

#     def to_dict(self):
#         return {
#             "id": self.external_id,
#             "text": self.text,
#             "version": self.id,
#             "created_at": self.created_at.isoformat().replace("+00:00", "Z")
#         }

# class IdempotencyRecord(db.Model):
#     key = db.Column(db.String(36), primary_key=True)
#     response_body = db.Column(db.Text)
#     status_code = db.Column(db.Integer)
#     created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

# from flask_sqlalchemy import SQLAlchemy
# from datetime import datetime, timezone
# import uuid

# db = SQLAlchemy()

# class Note(db.Model):
#     __tablename__ = 'notes'
    
#     version = db.Column(db.Integer, primary_key=True, autoincrement=True)
    
#     public_id = db.Column(db.String(36), default=lambda: str(uuid.uuid4()), unique=True)
    
#     text = db.Column(db.Text, nullable=False)
#     created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

#     def to_dict(self):
#         return {
#             "id": self.public_id,
#             "text": self.text,
#             "version": self.version,
#             "created_at": self.created_at.isoformat()
#         }

# class IdempotencyRecord(db.Model):
#     __tablename__ = 'idempotency_records'
    
#     key = db.Column(db.String(100), primary_key=True)
    
#     response_body = db.Column(db.Text, nullable=False)
    
#     status_code = db.Column(db.Integer, nullable=False)
    
#     created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))