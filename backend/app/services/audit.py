import logging
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog

logger = logging.getLogger(__name__)


def record_audit_event(
    db: Session,
    *,
    event_type: str,
    client_ip: str,
    path: str,
    status_code: int,
    actor_id: Optional[int] = None,
    actor_email: Optional[str] = None,
    details: Optional[dict[str, Any]] = None,
) -> None:
    try:
        db.add(
            AuditLog(
                event_type=event_type,
                client_ip=client_ip,
                path=path,
                status_code=status_code,
                actor_id=actor_id,
                actor_email=actor_email,
                details=details,
            )
        )
        db.commit()
    except Exception as exc:
        try:
            db.rollback()
        except Exception:
            pass
        logger.warning("Failed to record audit event %s at %s: %s", event_type, path, exc)
