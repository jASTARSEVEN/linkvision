"""
Output Stream service for managing output streams
"""
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.output_stream import OutputStream
from app.schemas.output_stream import OutputStreamCreate, OutputStreamUpdate
from app.models.user import User
from app.models.user_tenant import UserTenant
from app.models.tenant import Tenant
from app.models.stream import Stream 
from app.websocket import manager


class OutputStreamService:
    """Service for managing output streams"""

    @staticmethod
    def create_output_stream(
        db: Session,
        tenant_id: Optional[int] = None,
        output_data: OutputStreamCreate = None
    ) -> OutputStream:
        """Create a new output stream"""
        # Create output stream with playback URLs
        output_stream = OutputStream(
            protocol=output_data.protocol if output_data else "HLS",
            audio_enabled=output_data.audio_enabled if output_data else True,
            webrtc_playback_url=output_data.webrtc_playback_url if output_data else None,
            hls_playback_url=output_data.hls_playback_url if output_data else None,
            dash_playback_url=output_data.dash_playback_url if output_data else None,
            tenant_id=tenant_id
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
    def get_tenant_output_streams(db: Session, tenant_id: Optional[int] = None) -> List[OutputStream]:
        """Get all output streams for a tenant"""
        query = db.query(OutputStream)

        if tenant_id is not None:
            query = query.filter(OutputStream.tenant_id == tenant_id)

        return query.all()
    
    @staticmethod
    def enrich_output_stream_with_tenant(db: Session, output_stream: OutputStream) -> OutputStream:
        """Add tenant name to output stream object"""
        if output_stream.tenant_id is not None:
            tenant = db.query(Tenant).filter(Tenant.id == output_stream.tenant_id).first()
            if tenant:
                output_stream.tenant_name = tenant.name
        return output_stream

    @staticmethod
    def get_user_output_streams(db: Session, user: User) -> List[OutputStream]:
        """Get all output streams for a user's tenant with enriched data"""
        # Resolve tenant_ids assigned to the user via user_tenants
        user_tenant_rows = db.query(UserTenant).filter(UserTenant.user_id == user.id).all()
        tenant_ids = [row.tenant_id for row in user_tenant_rows]

        if not tenant_ids:
            return []

        # Only include output streams whose related stream (matched by input_uid) is active (status=True)
        output_streams = (
            db.query(OutputStream)
            .join(Stream, Stream.input_uid == OutputStream.input_uid)
            .filter(
                OutputStream.tenant_id.in_(tenant_ids),
                Stream.status.is_(True)
            )
            .all()
        )

        # Enrich each output stream with tenant name and stream name
        for output_stream in output_streams:
            # Add tenant name
            if output_stream.tenant_id is not None:
                tenant = db.query(Tenant).filter(Tenant.id == output_stream.tenant_id).first()
                if tenant:
                    output_stream.tenant_name = tenant.name

            # Add stream name from stream model using input_uid
            if output_stream.input_uid is not None:
                stream = db.query(Stream).filter(Stream.input_uid == output_stream.input_uid).first()
                if stream:
                    output_stream.stream_name = stream.name

        return output_streams

    @staticmethod
    def update_output_stream(
        db: Session,
        output_stream: OutputStream,
        output_data: OutputStreamUpdate
    ) -> OutputStream:
        """Update an output stream"""
        update_data = output_data.model_dump(exclude_unset=True)

        # Check if socketData is present and remove it from update_data
        # (socketData is not a model field, it's just a flag to trigger websocket broadcast)
        socket_data_present = update_data.pop('socketData', None) is not None

        for field, value in update_data.items():
            setattr(output_stream, field, value)

        db.commit()
        db.refresh(output_stream)
        
        # Broadcast websocket event if socketData was present
        print("ldjsfklajslkjdflajslkdfjlasjldf!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!", socket_data_present)
        if not socket_data_present:
            # Use the sync-safe broadcast method that can be called from sync context
            manager.broadcast_sync({
                "event": "stream_status_changed_user",
                "status": output_stream.status,
                "stream_id": output_stream.input_uid,
                "output_stream_id": output_stream.id,
                "tenant_id": output_stream.tenant_id
            })

        return output_stream

    @staticmethod
    def delete_output_stream(db: Session, output_stream: OutputStream) -> None:
        """Delete an output stream"""
        db.delete(output_stream)
        db.commit()

    @staticmethod
    def get_output_by_playback_url(db: Session, protocol: str, playback_url: str) -> Optional[OutputStream]:
        """Get output stream by playback URL and protocol"""
        field_map = {
            "WEBRTC": "webrtc_playback_url",
            "HLS": "hls_playback_url",
            "DASH": "dash_playback_url"
        }

        field_name = field_map.get(protocol)
        if not field_name:
            return None

        return db.query(OutputStream).filter(
            getattr(OutputStream, field_name) == playback_url
        ).first()

    @staticmethod
    def get_output_by_tenant_and_input_uid(db: Session, tenant_id: int, input_uid: str) -> Optional[OutputStream]:
        """Get output stream by tenant_id and input_uid"""
        return db.query(OutputStream).filter(
            OutputStream.tenant_id == tenant_id,
            OutputStream.input_uid == input_uid
        ).first()

