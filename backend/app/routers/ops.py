import ipaddress
import json
from pathlib import Path
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.network_gate import get_effective_admin_cidrs, resolve_effective_ip
from app.models.admin_user import AdminUser
from app.models.audit_log import AuditLog
from app.models.runtime_config import RuntimeConfig
from app.routers.auth import get_current_admin
from app.services.audit import record_audit_event

router = APIRouter(prefix="/api/admin/ops", tags=["admin-ops"])
BACKUP_STATUS_PATH = Path("/run/cclas-backups/latest-backup.json")
DEFAULT_EVENT_MODE = "lan_offline"


class NetworkConfigUpdate(BaseModel):
    allowed_admin_cidrs: list[str]
    event_mode: Literal["lan_offline", "corporate_lan", "public_domain"]


def _suggested_cidr(client_ip: str) -> Optional[str]:
    try:
        address = ipaddress.ip_address(client_ip)
    except ValueError:
        return None
    prefix = 24 if address.version == 4 else 64
    return str(ipaddress.ip_network(f"{address}/{prefix}", strict=False))


@router.get("/audit-logs")
def read_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
) -> list[dict]:
    records = (
        db.query(AuditLog)
        .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": record.id,
            "created_at": record.created_at,
            "event_type": record.event_type,
            "actor_id": record.actor_id,
            "actor_email": record.actor_email,
            "client_ip": record.client_ip,
            "path": record.path,
            "status_code": record.status_code,
            "details": record.details,
        }
        for record in records
    ]


@router.get("/backup-status")
def read_backup_status(
    _admin: AdminUser = Depends(get_current_admin),
) -> dict:
    try:
        with BACKUP_STATUS_PATH.open(encoding="utf-8") as status_file:
            data = json.load(status_file)
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return {"status": "unavailable"}
    return data if isinstance(data, dict) else {"status": "unavailable"}


@router.get("/network-config")
def read_network_config(
    request: Request,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
) -> dict:
    client_ip = resolve_effective_ip(request)
    allowed_cidrs, source = get_effective_admin_cidrs(db)
    config = (
        db.query(RuntimeConfig)
        .filter(RuntimeConfig.id == 1)
        .populate_existing()
        .first()
    )
    return {
        "allowed_admin_cidrs": allowed_cidrs,
        "event_mode": config.event_mode if config is not None else DEFAULT_EVENT_MODE,
        "source": source,
        "client_ip": client_ip,
        "suggested_cidr": _suggested_cidr(client_ip),
    }


@router.put("/network-config")
def update_network_config(
    payload: NetworkConfigUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin),
) -> dict:
    if current_admin.role != "superadmin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Se requiere rol superadmin",
        )
    if not payload.allowed_admin_cidrs:
        raise HTTPException(status_code=422, detail="La lista de CIDR no puede estar vacía")

    try:
        networks = [
            ipaddress.ip_network(raw.strip(), strict=False)
            for raw in payload.allowed_admin_cidrs
        ]
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="CIDR no válido") from exc

    client_ip = resolve_effective_ip(request)
    try:
        parsed_client_ip = ipaddress.ip_address(client_ip)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="No se pudo validar la IP efectiva") from exc
    if not any(parsed_client_ip in network for network in networks):
        raise HTTPException(
            status_code=400,
            detail="La configuración bloquearía la IP efectiva de este cliente",
        )

    config = (
        db.query(RuntimeConfig)
        .filter(RuntimeConfig.id == 1)
        .populate_existing()
        .first()
    )
    if config is None:
        config = RuntimeConfig(id=1)
        db.add(config)
    config.allowed_admin_cidrs = [str(network) for network in networks]
    config.event_mode = payload.event_mode
    config.updated_by_id = current_admin.id
    db.commit()
    db.refresh(config)

    record_audit_event(
        db,
        event_type="runtime_config_updated",
        client_ip=client_ip,
        path=request.url.path,
        status_code=status.HTTP_200_OK,
        actor_id=current_admin.id,
        actor_email=current_admin.email,
        details={
            "allowed_admin_cidrs": config.allowed_admin_cidrs,
            "event_mode": config.event_mode,
        },
    )

    return {
        "allowed_admin_cidrs": config.allowed_admin_cidrs,
        "event_mode": config.event_mode,
        "source": "database",
        "client_ip": client_ip,
        "suggested_cidr": _suggested_cidr(client_ip),
    }
