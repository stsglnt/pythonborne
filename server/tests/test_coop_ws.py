"""The real /ws endpoint end to end, with the local-only dev tokens."""
from fastapi.testclient import TestClient

from app.config import get_settings
from app.main import app


def until(sock, t, limit=10):
    for _ in range(limit):
        m = sock.receive_json()
        if m["t"] == t:
            return m
    raise AssertionError(f"no {t}")


def test_ws_auth_plant_mirror_summon(monkeypatch):
    monkeypatch.setattr(get_settings(), "dev_auth", True)
    with TestClient(app) as client:
        with client.websocket_connect("/ws") as bad:
            bad.send_json({"t": "auth", "token": "nope"})
            try:
                bad.receive_json()
                raise AssertionError("expected close")
            except Exception:
                pass
        with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b:
            a.send_json({"t": "auth", "token": "dev:wa:a@x.io"})
            b.send_json({"t": "auth", "token": "dev:wb:b@x.io"})
            assert a.receive_json()["t"] == "hello" and b.receive_json()["t"] == "hello"
            b.send_json({"t": "plant", "area": "python-core", "handle": "Bee", "max_hp": 120})
            assert b.receive_json()["t"] == "planted"
            a.send_json({"t": "mirror", "area": "python-core"})
            fl = a.receive_json()
            assert fl["t"] == "flames" and [f["handle"] for f in fl["list"]] == ["Bee"]
            a.send_json({"t": "summon", "target": "wb", "handle": "Ay"})
            req = b.receive_json()
            assert req["t"] == "summon_req" and req["handle"] == "Ay"
            b.send_json({"t": "summon_reply", "from": "wa", "accept": True})
            assert until(a, "session")["role"] == "host"
            assert until(b, "session")["role"] == "phantom"
            a.send_json({"t": "pos", "x": 1, "y": 2})
            assert until(b, "peer_pos")["x"] == 1


def test_dev_tokens_refused_unless_enabled():
    with TestClient(app) as client, client.websocket_connect("/ws") as s:
        s.send_json({"t": "auth", "token": "dev:x:y"})
        try:
            s.receive_json()
            raise AssertionError("expected close")
        except Exception as e:
            assert "expected close" not in str(e)
