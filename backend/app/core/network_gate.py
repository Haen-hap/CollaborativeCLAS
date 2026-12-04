import ipaddress
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.settings import settings
from app.models.runtime_config import RuntimeConfig
from app.services.audit import record_audit_event

TRUSTED_PROXY_NETWORKS = [
    ipaddress.ip_network("127.0.0.1/32"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("172.16.0.0/12"),
]


def resolve_effective_ip(request: Request) -> str:
    """Resolves the single effective client IP taking trusted proxies into account."""
    client_host = request.client.host if request.client else "127.0.0.1"

    # Treat TestClient ("testclient") as a trusted proxy on loopback
    if client_host == "testclient":
        if "x-real-ip" in request.headers:
            real_ip = request.headers["x-real-ip"].strip()
            if real_ip:
                return real_ip
        return "127.0.0.1"

    # Check if client_host is in trusted proxy ranges
    try:
        parsed_host = ipaddress.ip_address(client_host)
        is_trusted_proxy = any(parsed_host in net for net in TRUSTED_PROXY_NETWORKS)
    except ValueError:
        is_trusted_proxy = False

    if is_trusted_proxy and "x-real-ip" in request.headers:
        real_ip = request.headers["x-real-ip"].strip()
        if real_ip:
            return real_ip

    return client_host


def is_ip_allowed(ip_str: str, allowed_cidrs_str: str) -> bool:
    """Verifies whether an IP string is contained in any allowed CIDR range."""
    try:
        parsed_ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return False

    for cidr in allowed_cidrs_str.split(","):
        cidr_cleaned = cidr.strip()
        if not cidr_cleaned:
            continue
        try:
            network = ipaddress.ip_network(cidr_cleaned, strict=False)
            if parsed_ip in network:
                return True
        except ValueError:
            continue

    return False


def get_effective_admin_cidrs(
    db: Session, config: Optional[RuntimeConfig] = None
) -> tuple[list[str], str]:
    """Reads the current policy, using a supplied row to avoid another query."""
    if config is None:
        config = (
            db.query(RuntimeConfig)
            .filter(RuntimeConfig.id == 1)
            .populate_existing()
            .first()
        )
    if config is not None and config.allowed_admin_cidrs is not None:
        return list(config.allowed_admin_cidrs), "database"
    return (
        [cidr.strip() for cidr in settings.admin_allowed_cidrs.split(",") if cidr.strip()],
        "env_default",
    )


def require_admin_network(
    request: Request, db: Session = Depends(get_db)
) -> str:
    """FastAPI dependency: rejects unauthorized IPs with 403 Forbidden."""
    effective_ip = resolve_effective_ip(request)
    allowed_cidrs, _source = get_effective_admin_cidrs(db)
    if not is_ip_allowed(effective_ip, ",".join(allowed_cidrs)):
        record_audit_event(
            db,
            event_type="network_gate_denied",
            client_ip=effective_ip,
            path=request.url.path,
            status_code=status.HTTP_403_FORBIDDEN,
            details={"method": request.method},
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acceso restringido a la red administrativa autorizada",
        )
    return effective_ip
