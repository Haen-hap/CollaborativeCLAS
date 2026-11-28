from sqlalchemy import JSON, Column, DateTime, Integer, String, func
from sqlalchemy.dialects.postgresql import JSONB

from app.core.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
    event_type = Column(String(64), nullable=False, index=True)
    actor_id = Column(Integer, nullable=True)
    actor_email = Column(String(255), nullable=True)
    client_ip = Column(String(64), nullable=False, index=True)
    path = Column(String(255), nullable=False)
    status_code = Column(Integer, nullable=False)
    details = Column(JSONB().with_variant(JSON(), "sqlite"), nullable=True)
