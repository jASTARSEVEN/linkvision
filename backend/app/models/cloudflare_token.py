from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from app.database import Base

class Cloudflare(Base):
    __tablename__ = "cloudflare"
    id = Column(Integer, primary_key=True, index=True)
    api_token = Column(String, nullable=True, default=None)
    account_id = Column(String, nullable=True, default=None)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
