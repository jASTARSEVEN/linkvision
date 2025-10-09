"""
Streaming service for managing video streams
"""
import secrets
import uuid
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.stream import Stream, StreamStatus, StreamQuality, StreamSession
from app.models.user import User
from app.schemas.stream import StreamCreate, StreamUpdate
from app.config import settings


class StreamService:
    """Service for managing video streams"""
    
    @staticmethod
    def generate_stream_key() -> str:
        """Generate a unique stream key"""
        return secrets.token_urlsafe(32)
    
    @staticmethod
    def generate_session_id() -> str:
        """Generate a unique session ID"""
        return str(uuid.uuid4())
    
    @staticmethod
    def create_stream(
        db: Session,
        user: User,
        stream_data: StreamCreate
    ) -> Stream:
        """Create a new stream"""
        # Check user's stream limit
        user_streams = db.query(Stream).filter(Stream.owner_id == user.id).count()
        
        if user_streams >= settings.max_streams_per_user:
            raise ValueError(f"User has reached maximum number of streams ({settings.max_streams_per_user})")
        
        # Generate stream key and URL
        stream_key = StreamService.generate_stream_key()
        stream_url = f"{settings.rtmp_server_url}/live/{stream_key}"
        
        # Create stream
        stream = Stream(
            title=stream_data.title,
            description=stream_data.description,
            stream_key=stream_key,
            stream_url=stream_url,
            owner_id=user.id,
            tenant_id=user.tenant_id,
            is_public=stream_data.is_public,
            quality=stream_data.quality,
            max_viewers=stream_data.max_viewers,
            settings=stream_data.settings
        )
        
        db.add(stream)
        db.commit()
        db.refresh(stream)
        
        return stream
    
    @staticmethod
    def update_stream(
        db: Session,
        stream: Stream,
        stream_data: StreamUpdate
    ) -> Stream:
        """Update a stream"""
        update_data = stream_data.model_dump(exclude_unset=True)
        
        for field, value in update_data.items():
            setattr(stream, field, value)
        
        db.commit()
        db.refresh(stream)
        
        return stream
    
    @staticmethod
    def delete_stream(db: Session, stream: Stream) -> None:
        """Delete a stream"""
        db.delete(stream)
        db.commit()
    
    @staticmethod
    def start_stream(db: Session, stream: Stream) -> StreamSession:
        """Start a streaming session"""
        if stream.status == StreamStatus.LIVE:
            raise ValueError("Stream is already live")
        
        # Update stream status
        stream.status = StreamStatus.STARTING
        stream.last_live_at = datetime.utcnow()
        
        # Create session
        session = StreamSession(
            stream_id=stream.id,
            session_id=StreamService.generate_session_id(),
            started_at=datetime.utcnow()
        )
        
        db.add(session)
        db.commit()
        
        # Update to live
        stream.status = StreamStatus.LIVE
        db.commit()
        
        db.refresh(session)
        return session
    
    @staticmethod
    def stop_stream(db: Session, stream: Stream) -> None:
        """Stop a streaming session"""
        if stream.status != StreamStatus.LIVE:
            raise ValueError("Stream is not live")
        
        # Update stream status
        stream.status = StreamStatus.STOPPING
        stream.current_viewers = 0
        
        # End active session
        active_session = db.query(StreamSession).filter(
            StreamSession.stream_id == stream.id,
            StreamSession.ended_at.is_(None)
        ).first()
        
        if active_session:
            active_session.ended_at = datetime.utcnow()
            active_session.duration = (
                active_session.ended_at - active_session.started_at
            ).total_seconds()
            
            # Update total duration
            stream.total_duration += active_session.duration
        
        stream.status = StreamStatus.OFFLINE
        db.commit()
    
    @staticmethod
    def update_viewer_count(db: Session, stream: Stream, count: int) -> None:
        """Update current viewer count"""
        stream.current_viewers = count
        
        # Update session peak viewers
        active_session = db.query(StreamSession).filter(
            StreamSession.stream_id == stream.id,
            StreamSession.ended_at.is_(None)
        ).first()
        
        if active_session and count > active_session.peak_viewers:
            active_session.peak_viewers = count
        
        db.commit()
    
    @staticmethod
    def get_user_streams(db: Session, user_id: int) -> List[Stream]:
        """Get all streams for a user"""
        return db.query(Stream).filter(Stream.owner_id == user_id).all()
    
    @staticmethod
    def get_live_streams(db: Session, limit: int = 50) -> List[Stream]:
        """Get all live streams"""
        return db.query(Stream).filter(
            Stream.status == StreamStatus.LIVE,
            Stream.is_public == True
        ).limit(limit).all()
    
    @staticmethod
    def get_stream_sessions(db: Session, stream_id: int) -> List[StreamSession]:
        """Get all sessions for a stream"""
        return db.query(StreamSession).filter(
            StreamSession.stream_id == stream_id
        ).order_by(StreamSession.started_at.desc()).all()

