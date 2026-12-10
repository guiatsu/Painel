from __future__ import annotations

import asyncio
import json
import os
import re
import urllib.error
import urllib.request
from urllib.parse import urlsplit
from typing import Any, Callable


_SKIP_UNAVAILABLE = {"action": "skip", "reason": "authorization-unavailable"}
_SKIP_DENIED = {"action": "skip", "reason": "authorization-denied"}
_TELEGRAM_ID = re.compile(r"^[1-9]\d{0,19}$")


def _message_payload(event: Any) -> dict[str, str] | None:
    source = getattr(event, "source", None)
    if getattr(source, "platform", None) != "telegram":
        return None
    if getattr(source, "chat_type", None) != "dm":
        return None

    user_id = getattr(source, "user_id", None)
    if isinstance(user_id, bool) or not isinstance(user_id, (str, int)):
        return None

    telegram_user_id = str(user_id)
    if not _TELEGRAM_ID.fullmatch(telegram_user_id):
        return None

    return {
        "platform": "telegram",
        "chatType": "dm",
        "telegramUserId": telegram_user_id,
        "action": "message",
    }


def authorize_inbound(
    event: Any,
    authorize: Callable[[dict[str, str]], bool],
) -> dict[str, str]:
    payload = _message_payload(event)
    if payload is None:
        return _SKIP_DENIED.copy()

    try:
        if authorize(payload) is True:
            return {"action": "allow"}
    except Exception:
        return _SKIP_UNAVAILABLE.copy()

    return _SKIP_DENIED.copy()


class _RejectRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, file, code, message, headers, new_url):
        return None


def _safe_endpoint(url: str) -> bool:
    parts = urlsplit(url)
    local_http = parts.scheme == "http" and parts.hostname in {"localhost", "127.0.0.1", "::1"}
    if parts.scheme != "https" and not local_http:
        return False
    return bool(
        parts.hostname
        and parts.path == "/api/bot/authorize"
        and not parts.username
        and not parts.password
        and not parts.query
        and not parts.fragment
    )


def _post_authorization(payload: dict[str, str]) -> bool:
    endpoint = os.environ.get("PAINEL_BOT_API_URL", "")
    token = os.environ.get("PAINEL_BOT_API_TOKEN", "")
    if len(token) < 43 or not _safe_endpoint(endpoint):
        return False

    request = urllib.request.Request(
        endpoint,
        data=json.dumps(payload, separators=(",", ":")).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    opener = urllib.request.build_opener(_RejectRedirect())

    try:
        with opener.open(request, timeout=3) as response:
            if response.status != 200:
                return False
            body = response.read(129)
            if len(body) > 128:
                return False
            result = json.loads(body)
            return isinstance(result, dict) and result == {"authorized": True}
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        return False


async def _pre_gateway_dispatch(event: Any, **_kwargs: Any) -> dict[str, str]:
    try:
        return await asyncio.to_thread(authorize_inbound, event, _post_authorization)
    except Exception:
        return _SKIP_UNAVAILABLE.copy()


def register(ctx: Any) -> None:
    ctx.register_hook("pre_gateway_dispatch", _pre_gateway_dispatch)
