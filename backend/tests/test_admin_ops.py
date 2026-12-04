import json
from datetime import datetime, timedelta, timezone

import pytest

from app.core.settings import settings
from app.core.security import create_signed_token
from app.models.admin_user import AdminUser
from app.models.audit_log import AuditLog
from app.models.runtime_config import RuntimeConfig
from app.routers.auth import get_current_admin


@pytest.fixture
def ops_admin(test_client, db_session):
    admin = AdminUser(
        name="Ops Admin",
        email="ops@example.com",
        password_hash="not-used",
        role="superadmin",
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    test_client.app.dependency_overrides[get_current_admin] = lambda: admin
    yield admin
    test_client.app.dependency_overrides.pop(get_current_admin, None)


def _network_payload(cidrs=None, event_mode="lan_offline"):
    return {
        "allowed_admin_cidrs": cidrs if cidrs is not None else ["127.0.0.1/32"],
        "event_mode": event_mode,
    }


@pytest.mark.parametrize(
    ("cidrs", "expected_detail"),
    [
        (["not-a-cidr"], "CIDR no válido"),
        ([], "La lista de CIDR no puede estar vacía"),
    ],
)
def test_network_config_rejects_invalid_or_empty_cidrs(
    test_client, ops_admin, cidrs, expected_detail
):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json=_network_payload(cidrs),
    )
    assert response.status_code == 422
    assert response.json()["detail"] == expected_detail


def test_network_config_rejects_locking_out_effective_client(test_client, ops_admin):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json=_network_payload(["10.0.0.0/8"]),
        headers={"X-Real-IP": "203.0.113.12"},
    )
    assert response.status_code == 400


def test_named_networks_reject_locking_out_effective_client(test_client, ops_admin):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json={
            "networks": [{"name": "Other LAN", "cidr": "10.0.0.0/8"}],
            "event_mode": "lan_offline",
        },
        headers={"X-Real-IP": "203.0.113.12"},
    )
    assert response.status_code == 400


def test_network_config_update_requires_superadmin(test_client, ops_admin):
    ops_admin.role = "admin"
    response = test_client.put(
        "/api/admin/ops/network-config",
        json=_network_payload(),
    )
    assert response.status_code == 403


def test_audit_log_limit_is_bounded(test_client, ops_admin, db_session):
    db_session.add_all(
        [
            AuditLog(
                event_type=f"event_{index}",
                client_ip="127.0.0.1",
                path="/test",
                status_code=200,
            )
            for index in range(3)
        ]
    )
    db_session.commit()

    assert len(test_client.get("/api/admin/ops/audit-logs?limit=2").json()) == 2
    assert test_client.get("/api/admin/ops/audit-logs?limit=201").status_code == 422
    assert test_client.get("/api/admin/ops/audit-logs?limit=0").status_code == 422


@pytest.mark.parametrize("contents", [None, "not-json", "[]", "invalid-utf8"])
def test_backup_status_falls_back_when_missing_or_invalid(
    test_client, ops_admin, monkeypatch, tmp_path, contents
):
    path = tmp_path / "latest-backup.json"
    if contents == "invalid-utf8":
        path.write_bytes(b"\xff")
    elif contents is not None:
        path.write_text(contents, encoding="utf-8")
    monkeypatch.setattr("app.routers.ops.BACKUP_STATUS_PATH", path)

    response = test_client.get("/api/admin/ops/backup-status")
    assert response.status_code == 200
    assert response.json() == {
        "status": "unavailable",
        "is_stale": True,
        "age_seconds": None,
    }


@pytest.mark.parametrize(
    ("age", "expected_stale"),
    [(99, False), (201, True)],
)
def test_backup_status_reports_age_and_staleness(
    test_client, ops_admin, monkeypatch, tmp_path, age, expected_stale
):
    monkeypatch.setattr("app.routers.ops.BACKUP_INTERVAL_SECONDS", 100)
    path = tmp_path / "latest-backup.json"
    timestamp = datetime.now(timezone.utc) - timedelta(seconds=age)
    path.write_text(
        json.dumps({"status": "ok", "timestamp": timestamp.isoformat()}),
        encoding="utf-8",
    )
    monkeypatch.setattr("app.routers.ops.BACKUP_STATUS_PATH", path)

    response = test_client.get("/api/admin/ops/backup-status")

    assert response.status_code == 200
    assert response.json()["is_stale"] is expected_stale
    assert isinstance(response.json()["age_seconds"], int)


def test_backup_status_marks_invalid_timestamp_stale(
    test_client, ops_admin, monkeypatch, tmp_path
):
    path = tmp_path / "latest-backup.json"
    path.write_text(
        json.dumps({"status": "ok", "timestamp": "not-a-timestamp"}),
        encoding="utf-8",
    )
    monkeypatch.setattr("app.routers.ops.BACKUP_STATUS_PATH", path)

    response = test_client.get("/api/admin/ops/backup-status")

    assert response.status_code == 200
    assert response.json()["is_stale"] is True
    assert response.json()["age_seconds"] is None


def test_network_config_uses_environment_default_when_database_config_absent(
    test_client, ops_admin, monkeypatch
):
    monkeypatch.setattr(settings, "admin_allowed_cidrs", "127.0.0.1/32, ::1/128")
    response = test_client.get("/api/admin/ops/network-config")

    assert response.status_code == 200
    assert response.json() == {
        "allowed_admin_cidrs": ["127.0.0.1/32", "::1/128"],
        "networks": [
            {"name": "Servidor local", "cidr": "127.0.0.1/32", "is_system": True},
            {"name": "Localhost IPv6", "cidr": "::1/128", "is_system": True},
        ],
        "event_mode": "lan_offline",
        "source": "env_default",
        "client_ip": "127.0.0.1",
        "suggested_cidr": "127.0.0.0/24",
    }


def test_network_config_labels_known_system_networks(
    test_client, ops_admin, monkeypatch
):
    monkeypatch.setattr(
        settings,
        "admin_allowed_cidrs",
        "172.16.0.0/12, 10.42.0.0/24, 10.42.0.1/32",
    )

    response = test_client.get("/api/admin/ops/network-config")

    assert response.status_code == 200
    assert response.json()["networks"] == [
        {"name": "Red interna Docker", "cidr": "172.16.0.0/12", "is_system": True},
        {"name": "Hotspot de campo", "cidr": "10.42.0.0/24", "is_system": True},
        {"name": "Hotspot de campo", "cidr": "10.42.0.1/32", "is_system": True},
    ]


def test_network_config_falls_back_when_database_cidrs_are_null(
    test_client, ops_admin, db_session
):
    db_session.add(RuntimeConfig(id=1, allowed_admin_cidrs=None, event_mode="corporate_lan"))
    db_session.commit()

    response = test_client.get("/api/admin/ops/network-config")

    assert response.status_code == 200
    assert response.json()["source"] == "env_default"
    assert response.json()["event_mode"] == "corporate_lan"


def test_auth_status_reads_current_database_network_config(test_client, db_session):
    config = RuntimeConfig(id=1, allowed_admin_cidrs=["10.0.0.0/8"])
    db_session.add(config)
    db_session.commit()

    assert test_client.get("/api/auth/status").json()["network_allowed"] is False
    config.allowed_admin_cidrs = ["127.0.0.1/32"]
    db_session.commit()
    assert test_client.get("/api/auth/status").json()["network_allowed"] is True


def test_network_gate_reads_current_database_network_config(
    test_client, db_session
):
    admin = AdminUser(
        name="Network Admin",
        email="network@example.com",
        password_hash="not-used",
        role="superadmin",
    )
    db_session.add(admin)
    config = RuntimeConfig(id=1, allowed_admin_cidrs=["10.0.0.0/8"])
    db_session.add(config)
    db_session.commit()
    db_session.refresh(admin)
    token = create_signed_token(
        {"sub": admin.email, "uid": admin.id, "role": admin.role},
        settings.admin_secret_key,
        token_version=admin.token_version,
    )
    headers = {"Authorization": f"Bearer {token}"}

    assert test_client.get("/api/auth/me", headers=headers).status_code == 403
    config.allowed_admin_cidrs = [
        {"name": "Servidor local", "cidr": "127.0.0.1/32"}
    ]
    db_session.commit()
    assert test_client.get("/api/auth/me", headers=headers).status_code == 200


def test_runtime_config_update_persists_and_audits(test_client, ops_admin, db_session):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json=_network_payload([" 127.0.0.1/24 ", "::1"], "corporate_lan"),
    )

    assert response.status_code == 200
    assert response.json()["allowed_admin_cidrs"] == ["127.0.0.0/24", "::1/128"]
    config = db_session.get(RuntimeConfig, 1)
    assert config is not None
    assert config.updated_by_id == ops_admin.id
    assert config.event_mode == "corporate_lan"
    assert (
        db_session.query(AuditLog)
        .filter(AuditLog.event_type == "runtime_config_updated")
        .count()
        == 1
    )


def test_named_networks_are_cleaned_deduplicated_and_persisted(
    test_client, ops_admin, db_session
):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json={
            "networks": [
                {"name": " Wi-Fi   GBM ", "cidr": "192.168.50.45/24"},
                {"name": "Duplicate", "cidr": "192.168.50.0/24"},
                {"name": "", "cidr": "127.0.0.1/32"},
            ],
            "event_mode": "corporate_lan",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["allowed_admin_cidrs"] == ["192.168.50.0/24", "127.0.0.1/32"]
    assert data["networks"] == [
        {"name": "Wi-Fi GBM", "cidr": "192.168.50.0/24", "is_system": False},
        {"name": "Servidor local", "cidr": "127.0.0.1/32", "is_system": True},
    ]
    config = db_session.get(RuntimeConfig, 1)
    assert config is not None
    assert config.allowed_admin_cidrs == [
        {"name": "Wi-Fi GBM", "cidr": "192.168.50.0/24"},
        {"name": "Servidor local", "cidr": "127.0.0.1/32"},
    ]
    assert config.updated_by_id == ops_admin.id
    refreshed = test_client.get("/api/admin/ops/network-config")
    assert refreshed.status_code == 200
    assert refreshed.json()["networks"] == data["networks"]
    audit = (
        db_session.query(AuditLog)
        .filter(AuditLog.event_type == "runtime_config_updated")
        .one()
    )
    assert audit.details["networks"] == data["networks"]


@pytest.mark.parametrize(
    ("networks", "expected_detail"),
    [
        ([], "La lista de CIDR no puede estar vacía"),
        ([{"name": "Bad", "cidr": "not-a-cidr"}], "CIDR no válido"),
    ],
)
def test_named_networks_reject_empty_or_invalid_values(
    test_client, ops_admin, networks, expected_detail
):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json={"networks": networks, "event_mode": "lan_offline"},
    )
    assert response.status_code == 422
    assert response.json()["detail"] == expected_detail


def test_legacy_cidr_payload_returns_named_networks(test_client, ops_admin):
    response = test_client.put(
        "/api/admin/ops/network-config",
        json=_network_payload(["127.0.0.1/32", "10.42.0.1/32"]),
    )

    assert response.status_code == 200
    assert response.json()["allowed_admin_cidrs"] == [
        "127.0.0.1/32",
        "10.42.0.1/32",
    ]
    assert response.json()["networks"] == [
        {"name": "Servidor local", "cidr": "127.0.0.1/32", "is_system": True},
        {"name": "Hotspot de campo", "cidr": "10.42.0.1/32", "is_system": True},
    ]
