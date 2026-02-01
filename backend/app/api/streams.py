"""
Stream API routes
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, BackgroundTasks, Query
from sqlalchemy.orm import Session
from app.models.user import UserRole

from app.database import get_db
from app.schemas.stream import (
    StreamCreate, StreamUpdate, StreamResponse,
    StreamSessionResponse, StreamStats
)
from app.services.stream import StreamService
from app.dependencies import get_current_user
from app.models.user import User
from app.models.stream import Stream


router = APIRouter(prefix="/streams", tags=["Streams"])


@router.post("/", response_model=StreamResponse, status_code=status.HTTP_201_CREATED)
def create_stream(
    stream_data: StreamCreate, 
    db: Session = Depends(get_db)
):
    """
    Create a new stream
    """
    try:
        stream = StreamService.create_stream(db, stream_data) 
        return stream

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post("/watch", status_code=status.HTTP_202_ACCEPTED)
def watch_stream(
    input_uid: str = Query(...),
    tenant_id: Optional[int] = Query(None),
    background_tasks: BackgroundTasks = None,
):
    """
    Start background watcher for a Cloudflare live input.
    """
    if background_tasks is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="BackgroundTasks not provided")

    # Run watcher in background using sync wrapper
    background_tasks.add_task(StreamService.start_watch_background, input_uid, tenant_id)
    return {"message": "Watcher started for input", "input_uid": input_uid, "tenant_id": tenant_id}


@router.get("/status", response_model=List[StreamResponse])
async def get_streams_status(
    db: Session = Depends(get_db)
):
    """
    Get all streams status
    """
    return await StreamService.get_streams_status_by_Cloudflare(db)


@router.get("/", response_model=List[StreamResponse])
def list_streams(
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List public live streams
    """
    streams = StreamService.get_live_streams(db, current_user, limit=limit) 
    return streams

@router.get("/{stream_id}", response_model=StreamResponse)
def get_stream(stream_id: int, db: Session = Depends(get_db)):
    """
    Get stream by ID
    """
    stream = db.query(Stream).filter(Stream.id == stream_id).first()

    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )

    # For now, all streams are accessible (removed is_public field from unified model)
    # TODO: Implement proper visibility controls if needed

    # Enrich stream with tenant and output stream information
    stream = StreamService.enrich_stream_with_tenant(db, stream)
    stream = StreamService.enrich_stream_with_output_data(db, stream)
    return stream


@router.put("/{stream_id}", response_model=StreamResponse)
def update_stream(
    stream_id: int,
    stream_data: StreamUpdate, 
    db: Session = Depends(get_db)
):
    """
    Update stream
    """
    print("###_update_###", stream_data)
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        ) 
    
    try:
        updated_stream = StreamService.update_stream(db, stream, stream_data)
        return updated_stream
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{stream_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_stream(
    stream_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete stream
    """
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )
    
    # Optional: authorization based on tenant
    if stream.tenant_id is not None and current_user.tenant_id != stream.tenant_id and current_user.role != UserRole.SUPER_ADMIN and current_user.role != UserRole.TENANT_ADMIN and current_user.role != UserRole.VIDEO_CONTRIBUTOR:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this tenant")
    
    StreamService.delete_stream(db, stream)
    return None


@router.post("/{stream_id}/start", response_model=StreamSessionResponse)
def start_stream(
    stream_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Start a stream
    """
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )
    
    # Optional: authorization based on tenant
    if stream.tenant_id is not None and current_user.tenant_id != stream.tenant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this tenant")
    
    try:
        session = StreamService.start_stream(db, stream)
        return session
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/{stream_id}/stop", status_code=status.HTTP_204_NO_CONTENT)
def stop_stream(
    stream_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Stop a stream
    """
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )
    
    # Optional: authorization based on tenant
    if stream.tenant_id is not None and current_user.tenant_id != stream.tenant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this tenant")
    
    try:
        StreamService.stop_stream(db, stream)
        return None
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/{stream_id}/sessions", response_model=List[StreamSessionResponse])
def get_stream_sessions(
    stream_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get stream sessions/history
    """
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )
    
    # Optional: authorization based on tenant
    if stream.tenant_id is not None and current_user.tenant_id != stream.tenant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this tenant")
    
    sessions = StreamService.get_stream_sessions(db, stream_id)
    return sessions


@router.get("/{stream_id}/tenant")
def get_stream_tenant(stream_id: int, db: Session = Depends(get_db)):
    """
    Get tenant name for a stream
    """
    from app.models.tenant import Tenant
    
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )
    
    if not stream.tenant_id:
        return {"tenant_name": None}
    
    tenant = db.query(Tenant).filter(Tenant.id == stream.tenant_id).first()
    
    if not tenant:
        return {"tenant_name": None}
    
    return {"tenant_name": tenant.name}

