"""
Streaming service for managing video streams
"""
import secrets
import requests
import uuid
import asyncio
import httpx
from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.stream import Stream, StreamSession
from app.models.user import User
from app.models.tenant import Tenant
from app.schemas.stream import StreamCreate, StreamUpdate
from app.config import settings
from app.models.user import UserRole
from app.models.assign_manager import AssignManager
 
CF_BASE_URL = f"https://api.cloudflare.com/client/v4/accounts/{settings.CLOUDFLARE_ACCOUNT_ID}/stream/live_inputs"
CLOUDFLARE_API_TOKEN = settings.CLOUDFLARE_API_TOKEN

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
    def enrich_stream_with_tenant(db: Session, stream: Stream) -> Stream:
        """Add tenant name to stream object"""
        if stream.tenant_id is not None:
            tenant = db.query(Tenant).filter(Tenant.id == stream.tenant_id).first()
            if tenant:
                stream.tenant_name = tenant.name
        return stream
    
    @staticmethod
    def create_stream(
        db: Session, 
        stream_data: StreamCreate
    ) -> Stream:
        """Create a new stream""" 
        # Get Input Stream URL and Stream Key using Cloudflare API 
        headers = {"Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}", "Content-Type": "application/json"}
        data = {"meta": {"name": stream_data.name}, "recording": {"mode": "automatic"}}
        res = requests.post(CF_BASE_URL, headers=headers, json=data)
        result = res.json()["result"]
        
        # print("@result#", result)    
        # Create stream
        stream = Stream(
            name=stream_data.name,
            input_protocol=stream_data.input_protocol,
            output_protocol=stream_data.output_protocol,
            input_uid=result["uid"], 
            input_url_rtmp=result["rtmps"]["url"], 
            input_url_rtmp_streamkey=result["rtmps"]["streamKey"], 
            input_url_srt=result["srt"]["url"], 
            input_url_srt_streamid=result["srt"]["streamId"], 
            input_url_srt_passphrase=result["srt"]["passphrase"], 
            input_url_webRTC=result["webRTC"]["url"], 
            tenant_id=stream_data.tenant_id,
            status=0,  # 0 = offline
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
    def get_user_streams(db: Session, user: User) -> List[Stream]:
        """Get all streams for a user's tenant"""
        streams = db.query(Stream).filter(Stream.tenant_id == user.tenant_id if user.tenant_id is not None else None).all()
        return [StreamService.enrich_stream_with_tenant(db, stream) for stream in streams]
    
    @staticmethod
    def get_live_streams(db: Session, current_user: User, limit: int = 50) -> List[Stream]:
        """Get all live streams"""
        if current_user.role == UserRole.SUPER_ADMIN:
            streams = db.query(Stream).filter(
                Stream.status == 0  # 0 = live
            ).limit(limit).all()
        elif current_user.role == UserRole.TENANT_ADMIN:
            # Resolve tenant_ids from AssignManager using current user's id
            assignments = db.query(AssignManager).filter(
                AssignManager.global_manager_id == current_user.id
            ).all()

            tenant_ids = [assignment.tenant_id for assignment in assignments]

            if not tenant_ids:
                streams = []
            else:
                streams = db.query(Stream).filter(
                    Stream.status == 0,  # 0 = live
                    Stream.tenant_id.in_(tenant_ids)
                ).limit(limit).all()
        return [StreamService.enrich_stream_with_tenant(db, stream) for stream in streams]
    
    @staticmethod
    def get_stream_sessions(db: Session, stream_id: int) -> List[StreamSession]:
        """Get all sessions for a stream"""
        return db.query(StreamSession).filter(
            StreamSession.stream_id == stream_id
        ).order_by(StreamSession.started_at.desc()).all()

    # ============================================================
    # 🔹 Stream watcher logic
    # ============================================================

    @staticmethod
    async def watch_stream_and_manage_output(input_uid: str) -> None:
        """Watch a stream and manage output"""
        """
        Watches a Cloudflare Live Input:
        - Creates output when stream goes live
        - Deletes output when stream stops (optional)
        """
        print(f"🔍 Watching Live Input: {input_uid} ...")
        output_id: Optional[str] = None
        was_live = False

        while True:
            try:
                result = await get_live_input_status(input_uid)
                status = result.get("status", {}).get("state")
                print(f"[{input_uid}] Current status: {status}")

                # When stream starts
                if status == "connected" and not was_live:
                    print("✅ Stream is LIVE! Creating RTMP output...")
                    output_result = await create_output(input_uid) 

                    output_id = output_result["uid"]
                    output_url_hls = output_result["playback"]["hls"]
                    output_url_dash = output_result["playback"]["dash"]
                    was_live = True
                    print(f"📡 Output created: {output_id}")
                    break

                # When stream stops
                elif status == "disconnected" and was_live:
                    print("⚠️ Stream stopped.")  
                    break

            except Exception as e:
                print(f"❌ Error checking input: {e}")

            await asyncio.sleep(5)  # Check every 5 seconds

    @staticmethod
    def start_watch_background(input_uid: str) -> None:
        """Sync wrapper to run the async watcher in a background task"""
        asyncio.run(StreamService.watch_stream_and_manage_output(input_uid))
 


async def get_live_input_status(input_uid: str):
    async with httpx.AsyncClient() as client:
        res = await client.get(
            f"{CF_BASE_URL}/{input_uid}",
            headers={"Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}"}
        )
        res.raise_for_status()
        return res.json()["result"]


async def create_output(input_uid: str, output_url: str, stream_key: str):
    async with httpx.AsyncClient() as client:
        res = await client.post(
            f"{CF_BASE_URL}/{input_uid}/videos",
            headers={
                "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}",
                "Content-Type": "application/json"
            } 
        )
        res.raise_for_status()
        return res.json()["result"]
        


async def delete_output(input_uid: str, output_id: str):
    async with httpx.AsyncClient() as client:
        res = await client.delete(
            f"{CF_BASE_URL}/{input_uid}/outputs/{output_id}",
            headers={"Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}"}
        )
        res.raise_for_status()
        return res.json()


