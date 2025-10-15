"""
Streaming service for managing video streams
"""
import secrets
import requests
import uuid
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.stream import Stream, StreamSession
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

        # Get Input Stream URL and Stream Key using Cloudflare API 
        ACCOUNT_ID = settings.CLOUDFLARE_ACCOUNT_ID
        API_TOKEN = settings.CLOUDFLARE_API_TOKEN
        url = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/stream/live_inputs"
        headers = {"Authorization": f"Bearer {API_TOKEN}", "Content-Type": "application/json"}
        data = {"meta": {"name": stream_data.name}, "recording": {"mode": "automatic"}}
        res = requests.post(url, headers=headers, json=data)
        result = res.json()["result"]
        
        # get Output Stream URL using Cloudflare API
        url = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/stream/live_inputs/{result["uid"]}/videos"
        headers = {"Authorization": f"Bearer {API_TOKEN}", "Content-Type": "application/json"} 
        res_output = requests.get(url, headers=headers)
        result_output = res_output.json()["result"]

        # print("@result_output#", f"{result_output}")
        # thumbnail_url = result_output["thumbnail"]
        # output_url_hls = result_output["preview"]["playback"]["hls"]
        # output_url_dash = result_output["preview"]["playback"]["dash"]

        # rtmp_input_url = result["rtmps"]["url"]
        # rtmp_stream_key=result["rtmps"]["streamKey"]
        # srt_input_url = result["srt"]["url"]
        # srt_stream_key=result["srt"]["streamId"] 
        if stream_data.input_protocol.lower()=="rtmp":
            input_url = result["rtmps"]["url"]
            stream_key=result["rtmps"]["streamKey"]
        else: 
            input_url = result["srt"]["url"]
            stream_key=result["srt"]["streamId"] 

             
        # Create stream
        stream = Stream(
            name=stream_data.name,
            input_uid=result["uid"],
            input_protocol=stream_data.input_protocol,
            input_url=input_url,
            output_protocol=stream_data.output_protocol,
            output_url="xxx",
            stream_key=stream_key,
            audio_enabled=stream_data.audio_enabled,
            encryption=stream_data.encryption,
            status=0,  # 0 = online
            owner_id=user.id,
            tenant_id=user.tenant_id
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
        if stream.status == 2:  # 2 = live
            raise ValueError("Stream is already live")
        
        # Update stream status
        stream.status = 1  # 1 = starting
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
        stream.status = 2  # 2 = live
        db.commit()
        
        db.refresh(session)
        return session
    
    @staticmethod
    def stop_stream(db: Session, stream: Stream) -> None:
        """Stop a streaming session"""
        if stream.status != 2:  # 2 = live
            raise ValueError("Stream is not live")

        # Update stream status
        stream.status = 3  # 3 = stopping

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

        stream.status = 0  # 0 = offline
        db.commit()
    
    @staticmethod
    def update_viewer_count(db: Session, stream: Stream, count: int) -> None:
        """Update current viewer count"""
        # Update session peak viewers (current_viewers field removed from unified model)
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
            Stream.status == 0  # 0 = live
        ).limit(limit).all()
    
    @staticmethod
    def get_stream_sessions(db: Session, stream_id: int) -> List[StreamSession]:
        """Get all sessions for a stream"""
        return db.query(StreamSession).filter(
            StreamSession.stream_id == stream_id
        ).order_by(StreamSession.started_at.desc()).all()

