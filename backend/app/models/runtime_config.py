from datetime import datetime
from typing import Optional

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, JSON, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class RuntimeConfig(Base):
    __tablename__ = "runtime_config"
    __table_args__ = (CheckConstraint("id = 1", name="ck_runtime_config_singleton"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    allowed_admin_cidrs: Mapped[
        Optional[list[str | dict[str, str]]]
    ] = mapped_column(
        JSONB().with_variant(JSON(), "sqlite"), nullable=True
    )
    event_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="lan_offline")
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
    updated_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("admin_users.id", ondelete="SET NULL"), nullable=True
    )
