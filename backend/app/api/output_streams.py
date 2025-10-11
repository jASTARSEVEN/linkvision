"""
Output Stream API routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.output_stream import (
    OutputStreamCreate, OutputStreamUpdate, OutputStreamResponse
)
from app.services.output_stream import OutputStreamService
from app.dependencies import get_current_user
from app.models.user import User, UserRole


router = APIRouter(prefix="/output-streams", tags=["Output Streams"])


@router.post("/", response_model=OutputStreamResponse, status_code=status.HTTP_201_CREATED)
def create_output_stream(
    output_data: OutputStreamCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new output stream
    """
    try:
        output_stream = OutputStreamService.create_output_stream(db, current_user, output_data)
        return output_stream
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/", response_model=List[OutputStreamResponse])
def list_output_streams(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List all output streams for current user/tenant
    """
    # If tenant admin or regular user, show tenant's streams
    if current_user.role == UserRole.TENANT_ADMIN or (current_user.role == UserRole.USER and current_user.tenant_id):
        output_streams = OutputStreamService.get_user_output_streams(db, current_user.id, current_user.tenant_id)
    else:
        # Super admin or users without tenant see only their own
        output_streams = OutputStreamService.get_user_output_streams(db, current_user.id)
    
    return output_streams


@router.get("/{output_id}", response_model=OutputStreamResponse)
def get_output_stream(
    output_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get output stream by ID
    """
    output_stream = OutputStreamService.get_output_stream(db, output_id)
    
    if not output_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Output stream not found"
        )
    
    # Check access - user must own it or be in same tenant
    if output_stream.owner_id != current_user.id and output_stream.tenant_id != current_user.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this output stream"
        )
    
    return output_stream


@router.put("/{output_id}", response_model=OutputStreamResponse)
def update_output_stream(
    output_id: int,
    output_data: OutputStreamUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update output stream
    """
    output_stream = OutputStreamService.get_output_stream(db, output_id)
    
    if not output_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Output stream not found"
        )
    
    # Check ownership
    if output_stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this output stream"
        )
    
    try:
        updated_stream = OutputStreamService.update_output_stream(db, output_stream, output_data)
        return updated_stream
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{output_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_output_stream(
    output_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete output stream
    """
    output_stream = OutputStreamService.get_output_stream(db, output_id)
    
    if not output_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Output stream not found"
        )
    
    # Check ownership
    if output_stream.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this output stream"
        )
    
    OutputStreamService.delete_output_stream(db, output_stream)
    return None

