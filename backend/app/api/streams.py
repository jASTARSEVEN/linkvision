"""
Stream API routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, WebSocket
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.stream import (
    StreamCreate, StreamUpdate, StreamResponse,
    StreamSessionResponse, StreamStats
)
from app.services.stream import StreamService
from app.dependencies import get_current_user
from app.models.user import User
from app.models.stream import Stream, StreamStatus


router = APIRouter(prefix="/streams", tags=["Streams"])


@router.post("/", response_model=StreamResponse, status_code=status.HTTP_201_CREATED)
def create_stream(
    stream_data: StreamCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new stream
    """
    try:
        stream = StreamService.create_stream(db, current_user, stream_data)
        return stream
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=List[StreamResponse])
def list_streams(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    """
    List public live streams
    """
    streams = StreamService.get_live_streams(db, limit=limit)
    return streams


@router.get("/my", response_model=List[StreamResponse])
def get_my_streams(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's streams
    """
    streams = StreamService.get_user_streams(db, current_user.id)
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
    
    # Check if stream is public or user is owner
    if not stream.is_public:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Stream is private"
        )
    
    return stream


@router.put("/{stream_id}", response_model=StreamResponse)
def update_stream(
    stream_id: int,
    stream_data: StreamUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update stream
    """
    stream = db.query(Stream).filter(Stream.id == stream_id).first()
    
    if not stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stream not found"
        )
    
    # Check ownership
    if stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this stream"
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
    
    # Check ownership
    if stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this stream"
        )
    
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
    
    # Check ownership
    if stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to start this stream"
        )
    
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
    
    # Check ownership
    if stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to stop this stream"
        )
    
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
    
    # Check ownership
    if stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this stream's sessions"
        )
    
    sessions = StreamService.get_stream_sessions(db, stream_id)
    return sessions

