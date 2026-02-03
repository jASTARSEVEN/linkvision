"""
Streaming service for managing video streams
"""
import secrets
import requests
import uuid
import asyncio
import httpx
from typing import List, Optional, Tuple
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.stream import Stream, StreamSession
from app.models.user import User
from app.models.tenant import Tenant
from app.models.cloudflare_token import Cloudflare
from app.schemas.stream import StreamCreate, StreamUpdate
from app.config import settings
from app.models.user import UserRole
from app.models.assign_manager import AssignManager
from app.models.output_stream import OutputStream, OutputProtocol
from app.websocket import manager
 
# Shared HTTP timeout for Cloudflare API calls to avoid blocking other actions
HTTPX_TIMEOUT = httpx.Timeout(30.0, connect=15.0)

def get_cloudflare_credentials(db: Session) -> Tuple[Optional[str], Optional[str]]:
    """Get Cloudflare credentials from database. Returns (api_token, account_id)"""
    cloudflare_config = db.query(Cloudflare).first()
    if cloudflare_config:
        return cloudflare_config.api_token, cloudflare_config.account_id
    # Fallback to settings if not found in database
    return settings.cloudflare_api_token, settings.cloudflare_account_id

def get_cf_base_url(db: Session) -> str:
    """Get Cloudflare base URL using credentials from database"""
    _, account_id = get_cloudflare_credentials(db)
    return f"https://api.cloudflare.com/client/v4/accounts/{account_id}/stream/live_inputs"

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
    def enrich_stream_with_output_data(db: Session, stream: Stream) -> Stream:
        """Add output stream data to stream object"""
        if stream.input_uid:
            output_stream = db.query(OutputStream).filter(
                OutputStream.input_uid == stream.input_uid
            ).first()
            
            if output_stream:
                stream.protocol = output_stream.protocol.value if output_stream.protocol else None
                stream.output_status = output_stream.status
                stream.display_order = output_stream.display_order
                stream.webrtc_playback_url = output_stream.webrtc_playback_url
                stream.hls_playback_url = output_stream.hls_playback_url
                stream.dash_playback_url = output_stream.dash_playback_url
                stream.srt_playback_url = output_stream.srt_playback_url
                stream.rtmp_playback_url = output_stream.rtmp_playback_url
        return stream
    
    @staticmethod
    def create_stream(
        db: Session, 
        stream_data: StreamCreate
    ) -> Stream:
        """Create a new stream""" 
        # Get Input Stream URL and Stream Key using Cloudflare API
        api_token, _ = get_cloudflare_credentials(db)
        cf_base_url = get_cf_base_url(db)
        headers = {"Authorization": f"Bearer {api_token}", "Content-Type": "application/json"}
        data = {"meta": {"name": stream_data.name}, "recording": {"mode": "automatic"}}
        res = requests.post(cf_base_url, headers=headers, json=data, timeout=15)
        result = res.json()["result"]
         
        # Create stream
        stream = Stream(
            name=stream_data.name,
            input_protocol=stream_data.input_protocol,
            input_uid=result["uid"],
            input_url_rtmp=result["rtmps"]["url"],
            input_url_rtmp_streamkey=result["rtmps"]["streamKey"],
            input_url_srt=result["srt"]["url"],
            input_url_srt_streamid=result["srt"]["streamId"],
            input_url_srt_passphrase=result["srt"]["passphrase"],
            input_url_webRTC=result["webRTC"]["url"],
            tenant_id=stream_data.tenant_id,
            status=True,
        )
         
        output_stream = OutputStream(
            protocol=stream_data.output_protocol,
            tenant_id=stream_data.tenant_id,
            input_uid=result["uid"],
            audio_enabled=True, 
            rtmp_playback_url=result["rtmpsPlayback"]["url"]+result["rtmpsPlayback"]["streamKey"],
            srt_playback_url=result["srtPlayback"]["url"]+'?passphrase='+result["srtPlayback"]["passphrase"]+'&streamid='+result["srtPlayback"]["streamId"],
            webrtc_playback_url=result["webRTCPlayback"]["url"],
            hls_playback_url="xxx",
            dash_playback_url="xxx",
        )
 
        db.add(stream)
        db.add(output_stream)
        db.commit()
        db.refresh(stream)
        db.refresh(output_stream)

        return stream
    
    @staticmethod
    def update_stream(
        db: Session,
        stream: Stream,
        stream_data: StreamUpdate
    ) -> Stream:
        """Update a stream"""
        update_data = stream_data.model_dump(exclude_unset=True)

        # Handle output_protocol update for related OutputStream
        if 'output_protocol' in update_data:
            output_protocol = update_data.pop('output_protocol')  # Remove from stream update data

            # Find related OutputStream using input_uid
            output_stream = db.query(OutputStream).filter(
                OutputStream.input_uid == stream.input_uid
            ).first()

            if output_stream:
                # Update the OutputStream protocol field
                # Convert string to enum if needed
                if output_protocol:
                    try:
                        # Try to convert string to OutputProtocol enum
                        output_stream.protocol = output_protocol
                    except ValueError:
                        # If conversion fails, keep existing protocol or use default
                        print(f"⚠️ Invalid output_protocol value: {output_protocol}. Keeping existing protocol.")
                else:
                    # Set default protocol if None/empty
                    output_stream.protocol = OutputProtocol.HLS

                output_stream.updated_at = datetime.now()
                print(f"🔄 Updated OutputStream protocol for input_uid: {stream.input_uid}")

        # Update stream fields
        for field, value in update_data.items():
            setattr(stream, field, value)

        db.commit()
        db.refresh(stream)

        return stream
    
    @staticmethod
    def delete_stream(db: Session, stream: Stream) -> None:
        """Delete a stream and related output streams"""
        # Store info before deletion for WebSocket broadcast
        input_uid = stream.input_uid
        tenant_id = stream.tenant_id
        
        # First, delete output streams that reference this stream's input_uid
        if stream.input_uid:
            output_streams_to_delete = db.query(OutputStream).filter(
                OutputStream.input_uid == stream.input_uid
            ).all()
            for output_stream in output_streams_to_delete:
                db.delete(output_stream)
 
            api_token, _ = get_cloudflare_credentials(db)
            cf_base_url = get_cf_base_url(db)
            res = requests.delete(
                f"{cf_base_url}/{stream.input_uid}",
                headers={"Authorization": f"Bearer {api_token}"},
                timeout=15
            )
            res.raise_for_status() 
            print(f"🔄 Deleted output streams for input_uid: {stream.input_uid}")
            print(f"🔄 Response: {res.json()}")

        # Then delete the stream itself
        db.delete(stream)
        db.commit()
        
        # Broadcast stream deletion via WebSocket
        manager.broadcast_sync({
            "event": "stream_stopped",
            "input_uid": input_uid,
            "tenant_id": tenant_id,
            "status": False
        })
        print(f"📡 Broadcasted stream deletion via WebSocket for input_uid: {input_uid}")
    
    @staticmethod
    def start_stream(db: Session, stream: Stream) -> StreamSession:
        """Start a streaming session"""
        if stream.status:
            raise ValueError("Stream is already live")
        
        # Update stream status
        stream.status = True
        
        # Create session
        session = StreamSession(
            stream_id=stream.id,
            session_id=StreamService.generate_session_id(),
            started_at=datetime.now()
        )
        
        db.add(session)
        db.commit()
        
        # Already live (boolean true)
        db.commit()
        
        db.refresh(session)
        return session
    
    @staticmethod
    def stop_stream(db: Session, stream: Stream) -> None:
        """Stop a streaming session"""
        if not stream.status:
            raise ValueError("Stream is not live")

        # Update stream status
        stream.status = False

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

        stream.status = False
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
    def get_live_streams(db: Session, current_user: User, limit: int = 50) -> List[Stream]:
        """Get all live streams"""
        from sqlalchemy import nullslast
        
        if current_user.role == UserRole.SUPER_ADMIN or current_user.role == UserRole.VIDEO_CONTRIBUTOR:
            # Join with output_streams to order by display_order
            streams = (
                db.query(Stream)
                .outerjoin(OutputStream, Stream.input_uid == OutputStream.input_uid)
                .order_by(
                    nullslast(OutputStream.display_order.asc()),
                    Stream.id.asc()
                )
                .limit(limit)
                .all()
            )
        elif current_user.role == UserRole.TENANT_ADMIN:
            # Resolve tenant_ids from AssignManager using current user's id
            assignments = db.query(AssignManager).filter(
                AssignManager.global_manager_id == current_user.id
            ).all()

            tenant_ids = [assignment.tenant_id for assignment in assignments]

            if not tenant_ids:
                streams = []
            else:
                # Join with output_streams to order by display_order
                streams = (
                    db.query(Stream)
                    .filter(Stream.tenant_id.in_(tenant_ids))
                    .outerjoin(OutputStream, Stream.input_uid == OutputStream.input_uid)
                    .order_by(
                        nullslast(OutputStream.display_order.asc()),
                        Stream.id.asc()
                    )
                    .limit(limit)
                    .all()
                )
        
        # Enrich streams with tenant and output data
        enriched_streams = []
        for stream in streams:
            stream = StreamService.enrich_stream_with_tenant(db, stream)
            stream = StreamService.enrich_stream_with_output_data(db, stream)
            enriched_streams.append(stream)
        
        return enriched_streams
    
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
    async def watch_stream_and_manage_output(input_uid: str, tenant_id: Optional[int] = None) -> None:
        """Watch a stream and manage output"""
        """
        Watches a Cloudflare Live Input:
        - Creates output when stream goes live
        - Deletes output when stream stops (optional)
        """
        print(f"🔍 Watching Live Input: {input_uid} with tenant_id: {tenant_id} ...")

        # Get database session (this is a simplified approach - in production you'd want to handle this better)
        from app.database import SessionLocal
        db = SessionLocal()

        try:
            # Get stream from database using input_uid
            stream = db.query(Stream).filter(Stream.input_uid == input_uid).first()
            if not stream:
                print(f"❌ Stream not found for input_uid: {input_uid}")
                return

            # Use provided tenant_id or fall back to stream's tenant_id
            effective_tenant_id = tenant_id if tenant_id is not None else stream.tenant_id

            print(f"📊 Stream found: {stream.name}, tenant_id: {effective_tenant_id}")
            
            output_id: Optional[str] = None
            was_live = False

            # Get Cloudflare credentials
            api_token, account_id = get_cloudflare_credentials(db)

            while True:
                result = await get_live_input_status(input_uid, api_token, account_id)
                # Handle case where API call fails and returns None
                if result is None:
                    print(f"❌ Failed to get status for input_uid: {input_uid}, retrying...")
                    await asyncio.sleep(5)  # Wait before retrying
                    continue

                status = result.get("status") 

                # When stream starts
                if status and not was_live:
                    print("✅ Stream is LIVE! Creating RTMP output...")
                    output_result = await create_output(input_uid, api_token, account_id) 
                    # Check if OutputStream record already exists
                    existing_output_stream = db.query(OutputStream).filter(
                        OutputStream.tenant_id == effective_tenant_id,
                        OutputStream.input_uid == input_uid
                    ).first()

                    if existing_output_stream:
                        # Update existing record 
                        existing_output_stream.hls_playback_url = output_result[0]["playback"]["hls"]
                        existing_output_stream.dash_playback_url = output_result[0]["playback"]["dash"]
                        print(f"🔄 Updated existing OutputStream for input_uid: {input_uid}")

                        # Send WebSocket signal to frontend
                        asyncio.create_task(manager.broadcast({
                            "event": "output_stream_updated",
                            "tenant_id": effective_tenant_id,
                            "input_uid": input_uid,
                            "output_stream": {
                                "id": input_uid, 
                                "hls_playback_url": output_result[0]["playback"]["hls"],
                                "dash_playback_url": output_result[0]["playback"]["dash"],
                                "webrtc_playback_url": result["webRTCPlayback"]["url"],
                                "rtmp_playback_url": result["rtmpsPlayback"]["url"]+result["rtmpsPlayback"]["streamKey"],
                                "srt_playback_url": result["srtPlayback"]["url"]+'?passphrase='+result["srtPlayback"]["passphrase"]+'&streamid='+result["srtPlayback"]["streamId"]
                            }
                        }))
                    else:
                        # Create new record if it doesn't exist
                        output_stream = OutputStream(
                            tenant_id=effective_tenant_id,
                            input_uid=input_uid,
                            protocol="WebRTC",
                            audio_enabled=True,
                            webrtc_playback_url=result["webRTCPlayback"]["url"],
                            hls_playback_url=output_result[0]["playback"]["hls"],
                            dash_playback_url=output_result[0]["playback"]["dash"],
                        )
                        db.add(output_stream)
                        print(f"✨ Created new OutputStream for input_uid: {input_uid}")

                        # Send WebSocket signal to frontend
                        asyncio.create_task(manager.broadcast({
                            "event": "output_stream_created",
                            "tenant_id": effective_tenant_id,
                            "input_uid": input_uid,
                            "data": {
                                "hls_playback_url": output_result[0]["playback"]["hls"],
                                "dash_playback_url": output_result[0]["playback"]["dash"],
                                "webrtc_playback_url": result["webRTCPlayback"]["url"]
                            }
                        }))

                    db.commit()
                    db.refresh(stream) 
                    was_live = True 
                    break

                # When stream stops
                elif not status and not was_live:
                    print("⚠️ Stream stopped or status unavailable.")

                await asyncio.sleep(5)  # Check every 5 seconds

        finally:
            db.close()

    @staticmethod
    async def start_watch_background(input_uid: str, tenant_id: Optional[int] = None) -> None:
        """Async wrapper to run the watcher in a background task"""
        asyncio.create_task(
            StreamService.watch_stream_and_manage_output(input_uid, tenant_id)
        )
 
    @staticmethod
    async def get_streams_status_by_Cloudflare(db: Session) -> List[Stream]:
        """Get all streams status by Cloudflare"""
        # Get all input_uid from Stream model
        streams = db.query(Stream).filter(Stream.input_uid.isnot(None)).all()
        
        # Get Cloudflare credentials
        api_token, account_id = get_cloudflare_credentials(db)
        
        # Process each stream
        for stream in streams:
            if not stream.input_uid:
                continue
                
            try:
                # Call get_live_input_status for each input_uid
                result = await get_live_input_status(stream.input_uid, api_token, account_id)
                
                # Handle case where API call fails and returns None
                if result is None:
                    print(f"❌ Failed to get status for input_uid: {stream.input_uid}")
                    continue
                
                # Update status field of OutputStream model according to stream value
                output_stream = db.query(OutputStream).filter(
                    OutputStream.input_uid == stream.input_uid
                ).first()
                
                print(f"🔍 OutputStream: status result {output_stream}")

                if output_stream:
                    if result.get("status") is None:
                        output_stream.status = False
                    else:
                        output_stream.status = result["status"]["current"]["state"] == True if result["status"]["current"]["state"] == "connected" else False
                        print(f"🔍 OutputStream: status result######################################## {result["status"]}")

                    db.commit()
                    db.refresh(output_stream)
                    
                    # Send websocket signal
                    asyncio.create_task(manager.broadcast({
                        "event": "stream_status_changed",
                        "stream_id": output_stream.input_uid,
                        "status": output_stream.status,
                        "tenant_id": output_stream.tenant_id
                    }))
                    print(f"✅ Updated status for input_uid: {stream.input_uid}, status: {stream.status}")
                else:
                    print(f"⚠️ OutputStream not found for input_uid: {stream.input_uid}")
                    
            except Exception as e:
                print(f"❌ Error processing input_uid {stream.input_uid}: {e}")
                continue
        
        return db.query(Stream).all()

async def get_live_input_status(input_uid: str, api_token: str, account_id: str):
    cf_base_url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/stream/live_inputs"
    async with httpx.AsyncClient(timeout=HTTPX_TIMEOUT) as client:
        try:
            res = await client.get(
                f"{cf_base_url}/{input_uid}",
                headers={"Authorization": f"Bearer {api_token}"}
            )
            res.raise_for_status()
            return res.json()["result"]
        except httpx.ConnectTimeout:
            print("❌ Connection timed out (Cloudflare API not reachable). Retrying...")
        except httpx.RequestError as e:
            print(f"❌ Request error: {e}")
        except Exception as e:
            print(f"❌ Unexpected error: {e}")
            raise e


async def create_output(input_uid: str, api_token: str, account_id: str):
    cf_base_url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/stream/live_inputs"
    async with httpx.AsyncClient(timeout=HTTPX_TIMEOUT) as client:
        res = await client.get(
            f"{cf_base_url}/{input_uid}/videos",
            headers={
                "Authorization": f"Bearer {api_token}",
                "Content-Type": "application/json"
            } 
        )
        res.raise_for_status()
        return res.json()["result"]
        


async def delete_output(input_uid: str, output_id: str, api_token: str, account_id: str):
    cf_base_url = f"https://api.cloudflare.com/client/v4/accounts/{account_id}/stream/live_inputs"
    async with httpx.AsyncClient(timeout=HTTPX_TIMEOUT) as client:
        res = await client.delete(
            f"{cf_base_url}/{input_uid}/outputs/{output_id}",
            headers={"Authorization": f"Bearer {api_token}"}
        )
        res.raise_for_status()
        return res.json()


