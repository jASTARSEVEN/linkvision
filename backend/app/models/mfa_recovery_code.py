"""
MFA Recovery Code database model
"""
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class MFARecoveryCode(Base):
    """MFA Recovery Code model"""
    
    __tablename__ = "mfa_recovery_codes"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    code_hash = Column(String, nullable=False)
    used = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user = relationship("User", back_populates="mfa_recovery_codes")
    
    def __repr__(self):
        return f"<MFARecoveryCode(id={self.id}, user_id={self.user_id}, used={self.used})>"

