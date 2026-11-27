from datetime import date, datetime, timezone

from app.config import get_settings
from app.routers.reminders import message, should_send

# 07:30 UTC = 09:30 in Kyiv (UTC+2 in winter)
NOW = datetime(2026, 11, 27, 7, 30, tzinfo=timezone.utc)


def test_sends_once_a_day_from_the_chosen_local_hour():
    assert should_send("Europe/Kyiv", 9, None, 2, NOW)
    assert should_send("Europe/Kyiv", 9, date(2026, 11, 26), 2, NOW)
    assert not should_send("Europe/Kyiv", 9, date(2026, 11, 27), 2, NOW)  # already sent today
    assert not should_send("Europe/Kyiv", 10, None, 2, NOW)  # too early
    assert should_send("Europe/Kyiv", 8, None, 2, NOW)  # a missed earlier run still delivers


def test_nothing_due_or_late_evening_or_bad_time_zone():
    assert not should_send("Europe/Kyiv", 9, None, 0, NOW)
    assert not should_send("America/Los_Angeles", 9, None, 3, NOW)  # 23:30 there: past the last hour
    assert not should_send("Not/AZone", 9, None, 3, NOW)  # falls back to UTC: 07:30, before 9
    assert should_send("Not/AZone", 7, None, 3, NOW)


def test_message():
    assert message(1)["body"].startswith("1 topic is ready")
    assert message(3)["body"].startswith("3 topics are ready")
    assert message(3)["url"] == "/tracker/"


async def test_endpoint_needs_the_cron_secret(as_user, monkeypatch):
    client = as_user(None)
    s = get_settings()
    monkeypatch.setattr(s, "cron_secret", "")
    assert (await client.post("/v1/internal/reminders")).status_code == 403  # no secret configured: always refused
    monkeypatch.setattr(s, "cron_secret", "s3cret")
    assert (await client.post("/v1/internal/reminders", headers={"X-Cron-Secret": "nope"})).status_code == 403
    monkeypatch.setattr(s, "vapid_private_key", "")
    r = await client.post("/v1/internal/reminders", headers={"X-Cron-Secret": "s3cret"})
    assert r.status_code == 200 and r.json()["ok"] is False
    monkeypatch.setattr(s, "vapid_private_key", "k")
    r = await client.post("/v1/internal/reminders", headers={"X-Cron-Secret": "s3cret"})
    assert r.json() == {"ok": True, "checked": 0, "sent": 0, "dropped": 0}
