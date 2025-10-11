"""
Output Stream service for managing output streams
"""
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.output_stream import OutputStream, OutputStatus
from app.models.input_stream import InputStream
from app.models.user import User
from app.schemas.output_stream import OutputStreamCreate, OutputStreamUpdate


class OutputStreamService:
    """Service for managing output streams"""
    
    @staticmethod
    def create_output_stream(
        db: Session,
        user: User,
        output_data: OutputStreamCreate
    ) -> OutputStream:
        """Create a new output stream"""
        # Verify linked input exists and user has access
        linked_input = db.query(InputStream).filter(
            InputStream.id == output_data.linked_input_id
        ).first()
        
        if not linked_input:
            raise ValueError("Linked input stream not found")
        
        # Check if user has access to the input (either owns it or in same tenant)
        if linked_input.owner_id != user.id and linked_input.tenant_id != user.tenant_id:
            raise ValueError("No access to the specified input stream")
        
        # Create output stream
        output_stream = OutputStream(
            name=output_data.name,
            protocol=output_data.protocol,
            linked_input_id=output_data.linked_input_id,
            target_url=output_data.target_url,
            audio_enabled=output_data.audio_enabled,
            owner_id=user.id,
            tenant_id=user.tenant_id,
            status=OutputStatus.INACTIVE
        )
        
        db.add(output_stream)
        db.commit()
        db.refresh(output_stream)
        
        return output_stream
    
    @staticmethod
    def get_output_stream(db: Session, output_id: int) -> Optional[OutputStream]:
        """Get output stream by ID"""
        return db.query(OutputStream).filter(OutputStream.id == output_id).first()
    
    @staticmethod
    def get_user_output_streams(db: Session, user_id: int, tenant_id: Optional[int] = None) -> List[OutputStream]:
        """Get all output streams for a user or tenant"""
        query = db.query(OutputStream)
        
        if tenant_id is not None:
            # If tenant_id is provided, return all streams in tenant
            query = query.filter(OutputStream.tenant_id == tenant_id)
        else:
            # Otherwise, return user's own streams
            query = query.filter(OutputStream.owner_id == user_id)
        
        return query.all()
    
    @staticmethod
    def update_output_stream(
        db: Session,
        output_stream: OutputStream,
        output_data: OutputStreamUpdate
    ) -> OutputStream:
        """Update an output stream"""
        update_data = output_data.model_dump(exclude_unset=True)
        
        # If updating linked_input_id, verify it exists
        if "linked_input_id" in update_data:
            linked_input = db.query(InputStream).filter(
                InputStream.id == update_data["linked_input_id"]
            ).first()
            
            if not linked_input:
                raise ValueError("Linked input stream not found")
        
        for field, value in update_data.items():
            setattr(output_stream, field, value)
        
        db.commit()
        db.refresh(output_stream)
        
        return output_stream
    
    @staticmethod
    def delete_output_stream(db: Session, output_stream: OutputStream) -> None:
        """Delete an output stream"""
        db.delete(output_stream)
        db.commit()
    
    @staticmethod
    def update_status(db: Session, output_stream: OutputStream, status: OutputStatus) -> OutputStream:
        """Update output stream status"""
        output_stream.status = status
        db.commit()
        db.refresh(output_stream)
        return output_stream
    
    @staticmethod
    def get_outputs_by_input(db: Session, input_id: int) -> List[OutputStream]:
        """Get all output streams linked to a specific input"""
        return db.query(OutputStream).filter(
            OutputStream.linked_input_id == input_id
        ).all()

