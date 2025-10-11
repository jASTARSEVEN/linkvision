"""
Input Stream API routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.input_stream import (
    InputStreamCreate, InputStreamUpdate, InputStreamResponse
)
from app.services.input_stream import InputStreamService
from app.dependencies import get_current_user
from app.models.user import User, UserRole


router = APIRouter(prefix="/input-streams", tags=["Input Streams"])


@router.post("/", response_model=InputStreamResponse, status_code=status.HTTP_201_CREATED)
def create_input_stream(
    input_data: InputStreamCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new input stream
    """
    try:
        input_stream = InputStreamService.create_input_stream(db, current_user, input_data)
        # Add linked_outputs count
        input_stream.linked_outputs = InputStreamService.get_linked_outputs_count(db, input_stream.id)
        return input_stream
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=List[InputStreamResponse])
def list_input_streams(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List all input streams for current user/tenant
    """
    # If tenant admin or regular user, show tenant's streams
    if current_user.role == UserRole.TENANT_ADMIN or (current_user.role == UserRole.USER and current_user.tenant_id):
        input_streams = InputStreamService.get_user_input_streams(db, current_user.id, current_user.tenant_id)
    else:
        # Super admin or users without tenant see only their own
        input_streams = InputStreamService.get_user_input_streams(db, current_user.id)
    
    # Add linked_outputs count to each
    for stream in input_streams:
        stream.linked_outputs = InputStreamService.get_linked_outputs_count(db, stream.id)
    
    return input_streams


@router.get("/{input_id}", response_model=InputStreamResponse)
def get_input_stream(
    input_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get input stream by ID
    """
    input_stream = InputStreamService.get_input_stream(db, input_id)
    
    if not input_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Input stream not found"
        )
    
    # Check access - user must own it or be in same tenant
    if input_stream.owner_id != current_user.id and input_stream.tenant_id != current_user.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this input stream"
        )
    
    # Add linked_outputs count
    input_stream.linked_outputs = InputStreamService.get_linked_outputs_count(db, input_stream.id)
    
    return input_stream


@router.put("/{input_id}", response_model=InputStreamResponse)
def update_input_stream(
    input_id: int,
    input_data: InputStreamUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update input stream
    """
    input_stream = InputStreamService.get_input_stream(db, input_id)
    
    if not input_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Input stream not found"
        )
    
    # Check ownership
    if input_stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this input stream"
        )
    
    try:
        updated_stream = InputStreamService.update_input_stream(db, input_stream, input_data)
        # Add linked_outputs count
        updated_stream.linked_outputs = InputStreamService.get_linked_outputs_count(db, updated_stream.id)
        return updated_stream
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{input_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_input_stream(
    input_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete input stream
    """
    input_stream = InputStreamService.get_input_stream(db, input_id)
    
    if not input_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Input stream not found"
        )
    
    # Check ownership
    if input_stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this input stream"
        )
    
    InputStreamService.delete_input_stream(db, input_stream)
    return None

