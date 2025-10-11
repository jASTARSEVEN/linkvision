"""
Input Stream service for managing input streams
"""
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.input_stream import InputStream, InputStatus
from app.models.user import User
from app.schemas.input_stream import InputStreamCreate, InputStreamUpdate


class InputStreamService:
    """Service for managing input streams"""
    
    @staticmethod
    def create_input_stream(
        db: Session,
        user: User,
        input_data: InputStreamCreate
    ) -> InputStream:
        """Create a new input stream"""
        # Create input stream
        input_stream = InputStream(
            name=input_data.name,
            protocol=input_data.protocol,
            url=input_data.url,
            port=input_data.port,
            stream_key=input_data.stream_key,
            latency=input_data.latency,
            encryption=input_data.encryption,
            audio_enabled=input_data.audio_enabled,
            owner_id=user.id,
            tenant_id=user.tenant_id,
            status=InputStatus.OFFLINE
        )
        
        db.add(input_stream)
        db.commit()
        db.refresh(input_stream)
        
        return input_stream
    
    @staticmethod
    def get_input_stream(db: Session, input_id: int) -> Optional[InputStream]:
        """Get input stream by ID"""
        return db.query(InputStream).filter(InputStream.id == input_id).first()
    
    @staticmethod
    def get_user_input_streams(db: Session, user_id: int, tenant_id: Optional[int] = None) -> List[InputStream]:
        """Get all input streams for a user or tenant"""
        query = db.query(InputStream)
        
        if tenant_id is not None:
            # If tenant_id is provided, return all streams in tenant
            query = query.filter(InputStream.tenant_id == tenant_id)
        else:
            # Otherwise, return user's own streams
            query = query.filter(InputStream.owner_id == user_id)
        
        return query.all()
    
    @staticmethod
    def update_input_stream(
        db: Session,
        input_stream: InputStream,
        input_data: InputStreamUpdate
    ) -> InputStream:
        """Update an input stream"""
        update_data = input_data.model_dump(exclude_unset=True)
        
        for field, value in update_data.items():
            setattr(input_stream, field, value)
        
        db.commit()
        db.refresh(input_stream)
        
        return input_stream
    
    @staticmethod
    def delete_input_stream(db: Session, input_stream: InputStream) -> None:
        """Delete an input stream"""
        db.delete(input_stream)
        db.commit()
    
    @staticmethod
    def update_status(db: Session, input_stream: InputStream, status: InputStatus) -> InputStream:
        """Update input stream status"""
        input_stream.status = status
        db.commit()
        db.refresh(input_stream)
        return input_stream
    
    @staticmethod
    def get_linked_outputs_count(db: Session, input_id: int) -> int:
        """Get count of output streams linked to this input"""
        from app.models.output_stream import OutputStream
        return db.query(func.count(OutputStream.id)).filter(
            OutputStream.linked_input_id == input_id
        ).scalar()

