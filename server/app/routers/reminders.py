"""Study Quest review reminders: one web push a day when a player has topics due for review.

Why this lives on the server: sending a web push needs the VAPID private key (a secret) and something that runs on a
schedule, and a browser page can do neither. A GitHub Actions workflow (.github/workflows/study-reminders.yml) calls
POST /v1/internal/reminders every hour with the CRON_SECRET; this endpoint does the rest.

Data: study.push_subscriptions (written by the /tracker page) and study.tracker_progress.due_at (the moment a passed
topic's retention falls to 50%). The server connects as the table owner, so row-level security does not apply here.
Nothing here touches game progress.
"""
import asyncio
import hmac
import json
import logging
from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import get_settings
from ..db import get_session

router = APIRouter()
log = logging.getLogger(__name__)

# no reminders this late in the player's evening, even if the morning run was missed
LAST_HOUR = 21


def local_now(tz: str, now: datetime) -> datetime:
    try:
        return now.astimezone(ZoneInfo(tz))
    except Exception:
        return now.astimezone(timezone.utc)


def should_send(tz: str, remind_hour: int, last_sent_on: date | None, due: int, now: datetime) -> bool:
    """Send once per local day, at or after the chosen hour (so a late or skipped hourly run still delivers)."""
    if due <= 0:
        return False
    local = local_now(tz, now)
    if not (remind_hour <= local.hour <= LAST_HOUR):
        return False
    return last_sent_on is None or last_sent_on < local.date()


def message(due: int) -> dict:
    topics = "1 topic is" if due == 1 else f"{due} topics are"
    return {"title": "Study Quest", "body": f"{topics} ready for review. A quick quiz keeps it fresh.", "url": "/tracker/"}


def _push(sub: dict, payload: dict, key: str, subject: str) -> int:
    """send one push; returns the HTTP status (201 ok, 404/410 = the browser dropped the subscription)"""
    from pywebpush import WebPushException, webpush

    try:
        r = webpush(
            subscription_info={"endpoint": sub["endpoint"], "keys": {"p256dh": sub["p256dh"], "auth": sub["auth"]}},
            data=json.dumps(payload),
            vapid_private_key=key,
            vapid_claims={"sub": subject},
            ttl=12 * 3600,
            timeout=15,
        )
        return getattr(r, "status_code", 201)
    except WebPushException as e:
        return getattr(e.response, "status_code", 0) or 0
    except Exception:  # network trouble: try again on the next run
        return 0


@router.post("/v1/internal/reminders")
async def send_reminders(x_cron_secret: str = Header(default=""), session: AsyncSession = Depends(get_session)) -> dict:
    s = get_settings()
    if not s.cron_secret or not hmac.compare_digest(x_cron_secret, s.cron_secret):
        raise HTTPException(403, "forbidden")
    if not s.vapid_private_key:
        return {"ok": False, "reason": "VAPID_PRIVATE_KEY is not set"}
    if session.bind.dialect.name != "postgresql":
        return {"ok": True, "checked": 0, "sent": 0, "dropped": 0}

    now = datetime.now(timezone.utc)
    rows = (await session.execute(text(
        """SELECT s.user_id, s.endpoint, s.p256dh, s.auth, s.tz, s.remind_hour, s.last_sent_on,
                  (SELECT count(*) FROM study.tracker_progress p WHERE p.user_id = s.user_id AND p.due_at <= :now) AS due
           FROM study.push_subscriptions s"""), {"now": now})).mappings().all()

    sent = dropped = failed = 0
    for r in rows:
        if not should_send(r["tz"], r["remind_hour"], r["last_sent_on"], r["due"], now):
            continue
        status = await asyncio.to_thread(_push, dict(r), message(r["due"]), s.vapid_private_key, s.vapid_subject)
        key = {"u": r["user_id"], "e": r["endpoint"]}
        if status in (404, 410):
            await session.execute(text("DELETE FROM study.push_subscriptions WHERE user_id = :u AND endpoint = :e"), key)
            dropped += 1
        elif 200 <= status < 300:
            await session.execute(text("UPDATE study.push_subscriptions SET last_sent_on = :d WHERE user_id = :u AND endpoint = :e"),
                                  {**key, "d": local_now(r["tz"], now).date()})
            sent += 1
        else:
            failed += 1
            log.warning("reminder push failed with status %s", status)
    await session.commit()
    return {"ok": True, "checked": len(rows), "sent": sent, "dropped": dropped, "failed": failed}
