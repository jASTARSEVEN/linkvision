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

@router.get("/my", response_model=List[OutputStreamResponse])
def get_my_streams(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's streams
    """
    streams = OutputStreamService.get_user_output_streams(db, current_user)
    return streams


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
        output_stream = OutputStreamService.create_output_stream(
            db,
            tenant_id=current_user.tenant_id,
            output_data=output_data
        )
        return output_stream
    except Exception as e:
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
    # Show tenant's streams if user has a tenant
    if current_user.tenant_id:
        output_streams = OutputStreamService.get_tenant_output_streams(db, current_user.tenant_id)
    else:
        # Super admin can see all streams
        output_streams = OutputStreamService.get_tenant_output_streams(db)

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

    # Check access - user must be in same tenant or be super admin
    if (output_stream.tenant_id != current_user.tenant_id and
        current_user.role != UserRole.SUPER_ADMIN and
        current_user.role != UserRole.TENANT_ADMIN):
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

    # Check access - user must be in same tenant or be super admin
    if (output_stream.tenant_id != current_user.tenant_id and
        current_user.role != UserRole.SUPER_ADMIN and current_user.role != UserRole.TENANT_ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update this output stream"
        )

    try:
        updated_stream = OutputStreamService.update_output_stream(db, output_stream, output_data)
        return updated_stream
    except Exception as e:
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

    # Check access - user must be in same tenant or be super admin
    if (output_stream.tenant_id != current_user.tenant_id and
        current_user.role != UserRole.SUPER_ADMIN and current_user.role != UserRole.TENANT_ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this output stream"
        )

    OutputStreamService.delete_output_stream(db, output_stream)
    return None


@router.get("/by-playback-url/{protocol}/{playback_url:path}", response_model=OutputStreamResponse)
def get_output_stream_by_playback_url(
    protocol: str,
    playback_url: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get output stream by playback URL and protocol
    """
    output_stream = OutputStreamService.get_output_by_playback_url(db, protocol, playback_url)

    if not output_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Output stream not found for the given playback URL"
        )

    # Check access - user must be in same tenant or be super admin
    if (output_stream.tenant_id != current_user.tenant_id and
        current_user.role != UserRole.SUPER_ADMIN and current_user.role != UserRole.TENANT_ADMIN):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this output stream"
        )

    return output_stream


@router.get("/by-tenant-input/{tenant_id}/{input_uid}", response_model=OutputStreamResponse)
def get_output_stream_by_tenant_input(
    tenant_id: int,
    input_uid: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get output stream by tenant_id and input_uid
    """
    output_stream = OutputStreamService.get_output_by_tenant_and_input_uid(db, tenant_id, input_uid)

    if not output_stream:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Output stream not found for the given tenant_id and input_uid"
        )

     

    return output_stream

