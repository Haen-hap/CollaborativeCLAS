import socket

from starlette.requests import Request

from app.core import network_gate


def make_request(client_host: str, real_ip: str) -> Request:
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/",
            "raw_path": b"/",
            "query_string": b"",
            "headers": [(b"x-real-ip", real_ip.encode())],
            "client": (client_host, 12345),
            "server": ("testserver", 80),
        }
    )


def test_resolve_effective_ip_trusts_only_configured_proxy(monkeypatch):
    def resolve_proxy(host, port, **kwargs):
        assert host == "nginx"
        assert port is None
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("172.18.0.6", 80))]

    monkeypatch.setattr(network_gate.settings, "trusted_proxy_hosts", "nginx")
    monkeypatch.setattr(network_gate.socket, "getaddrinfo", resolve_proxy)

    assert network_gate.resolve_effective_ip(
        make_request("172.18.0.6", "10.42.0.24")
    ) == "10.42.0.24"
    assert network_gate.resolve_effective_ip(
        make_request("172.18.0.5", "127.0.0.1")
    ) == "172.18.0.5"


def test_resolve_effective_ip_ignores_proxy_header_when_dns_fails(monkeypatch):
    def fail_resolution(*args, **kwargs):
        raise socket.gaierror("proxy service unavailable")

    monkeypatch.setattr(network_gate.settings, "trusted_proxy_hosts", "nginx")
    monkeypatch.setattr(network_gate.socket, "getaddrinfo", fail_resolution)

    assert network_gate.resolve_effective_ip(
        make_request("172.18.0.6", "127.0.0.1")
    ) == "172.18.0.6"


def test_resolve_effective_ip_preserves_loopback_and_testclient_behavior(monkeypatch):
    def unexpected_resolution(*args, **kwargs):
        raise AssertionError("loopback proxies should not require DNS")

    monkeypatch.setattr(network_gate.socket, "getaddrinfo", unexpected_resolution)

    assert network_gate.resolve_effective_ip(
        make_request("127.0.0.1", "10.42.0.24")
    ) == "10.42.0.24"
    assert network_gate.resolve_effective_ip(
        make_request("testclient", "10.42.0.24")
    ) == "10.42.0.24"


def test_extract_admin_cidrs_supports_legacy_and_named_network_entries():
    assert network_gate.extract_admin_cidrs(
        [
            "192.168.50.0/24",
            {"name": "Wi-Fi GBM", "cidr": "10.42.0.0/24"},
            {"name": "invalid"},
            42,
        ]
    ) == ["192.168.50.0/24", "10.42.0.0/24"]
