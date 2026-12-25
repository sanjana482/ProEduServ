"""
Concurrency-safe, proxy-aware view counter for ProEduServ.
- Issues 1-year httpOnly 'vid' cookie.
- Max 1 view per visitor (vid) per post per IST day.
- Max N views per IP per post per IST day (N loaded live from ViewCountSettings DB table, default 20).
- Stores HMAC-SHA256 hashes only (never plain IPs).
- Atomic conditional SQL update guarantees concurrent requests can never exceed N.
"""
import hashlib
import hmac
import ipaddress
import os
import re
import secrets

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import F
from django.utils import timezone

from .models import ViewCountSettings, ViewIpDailyCount, ViewVisitorLog

VID_COOKIE_NAME = "vid"
VID_COOKIE_MAX_AGE = 365 * 24 * 60 * 60  # 1 year
DEFAULT_IP_DAILY_LIMIT = 10
MIN_IP_DAILY_LIMIT = 1
MAX_IP_DAILY_LIMIT = 1000
_VID_RE = re.compile(r"^[A-Za-z0-9_-]{16,128}$")


class _IpDailyLimitReached(Exception):
    pass


def _hash_secret() -> bytes:
    secret = (os.getenv("VIEW_HASH_SECRET") or getattr(settings, "SECRET_KEY", "") or "proeduserv-view-secret").strip()
    return secret.encode("utf-8")


def hash_identifier(namespace: str, raw_value: str) -> str:
    msg = f"{namespace}:{raw_value}".encode("utf-8")
    return hmac.new(_hash_secret(), msg, hashlib.sha256).hexdigest()


def _parse_valid_ip(candidate: str) -> str:
    if not candidate:
        return ""
    raw = candidate.strip().strip('"').strip("'")
    # Strip IPv6 brackets and optional port (e.g. [::1]:8000 or 1.2.3.4:5678)
    if raw.startswith("[") and "]" in raw:
        raw = raw[1:raw.index("]")]
    elif raw.count(":") == 1 and "." in raw:
        raw = raw.split(":", 1)[0]
    try:
        addr = ipaddress.ip_address(raw)
        if isinstance(addr, ipaddress.IPv6Address) and addr.ipv4_mapped:
            return str(addr.ipv4_mapped)
        return str(addr)
    except ValueError:
        return ""


def get_client_ip(request) -> str:
    """Extract real client IP safely behind Render / Cloudflare / Nginx / Vercel proxies."""
    meta = getattr(request, "META", {}) or {}

    cf_ip = _parse_valid_ip(meta.get("HTTP_CF_CONNECTING_IP", ""))
    if cf_ip:
        return cf_ip

    xff = meta.get("HTTP_X_FORWARDED_FOR", "")
    if xff:
        for part in xff.split(","):
            ip = _parse_valid_ip(part)
            if ip:
                return ip

    real_ip = _parse_valid_ip(meta.get("HTTP_X_REAL_IP", ""))
    if real_ip:
        return real_ip

    remote = _parse_valid_ip(meta.get("REMOTE_ADDR", ""))
    return remote or "0.0.0.0"


def get_or_create_vid(request) -> str:
    raw = (getattr(request, "COOKIES", {}) or {}).get(VID_COOKIE_NAME, "")
    if isinstance(raw, str) and _VID_RE.match(raw):
        return raw
    return secrets.token_urlsafe(24)


def _is_https_request(request) -> bool:
    if request.is_secure():
        return True
    proto = (request.META.get("HTTP_X_FORWARDED_PROTO") or "").split(",")[0].strip().lower()
    if proto == "https":
        return True
    return not getattr(settings, "DEBUG", False)


def attach_vid_cookie(response, request, vid: str):
    is_https = _is_https_request(request)
    response.set_cookie(
        key=VID_COOKIE_NAME,
        value=vid,
        max_age=VID_COOKIE_MAX_AGE,
        httponly=True,
        secure=is_https,
        samesite="None" if is_https else "Lax",
        path="/",
    )
    return response


def get_view_settings_obj() -> ViewCountSettings:
    """Always read directly from DB so admin changes take effect immediately without restart."""
    obj, _ = ViewCountSettings.objects.get_or_create(
        pk=1,
        defaults={"ip_daily_limit": DEFAULT_IP_DAILY_LIMIT},
    )
    return obj


def get_ip_daily_limit() -> int:
    try:
        val = int(get_view_settings_obj().ip_daily_limit)
        return max(MIN_IP_DAILY_LIMIT, min(MAX_IP_DAILY_LIMIT, val))
    except Exception:
        return DEFAULT_IP_DAILY_LIMIT


def record_unique_view(request, content_type: str, object_id: int, increment_fn):
    """
    Atomically verifies:
      1) This 'vid' has not counted a view on (content_type, object_id) today (IST).
      2) This hashed IP has counted fewer than N views on (content_type, object_id) today.
    If both pass, calls increment_fn() inside the same atomic transaction.
    Returns (counted: bool, reason: str, vid: str).
    """
    vid = get_or_create_vid(request)
    client_ip = get_client_ip(request)
    vid_hash = hash_identifier("vid", vid)
    ip_hash = hash_identifier("ip", client_ip)
    today = timezone.localdate()
    ip_limit = get_ip_daily_limit()

    try:
        with transaction.atomic():
            # Rule 2: 1 view per vid per post per day (DB UniqueConstraint stops concurrent duplicates)
            try:
                with transaction.atomic():
                    ViewVisitorLog.objects.create(
                        content_type=content_type,
                        object_id=int(object_id),
                        view_date=today,
                        vid_hash=vid_hash,
                    )
            except IntegrityError:
                return False, "already_viewed_today", vid

            # Rule 3 & 5: Max N views per IP per post per day (row-locked atomic SQL UPDATE)
            try:
                with transaction.atomic():
                    ip_row, _ = ViewIpDailyCount.objects.get_or_create(
                        content_type=content_type,
                        object_id=int(object_id),
                        view_date=today,
                        ip_hash=ip_hash,
                        defaults={"count": 0},
                    )
            except IntegrityError:
                ip_row = ViewIpDailyCount.objects.get(
                    content_type=content_type,
                    object_id=int(object_id),
                    view_date=today,
                    ip_hash=ip_hash,
                )

            updated = ViewIpDailyCount.objects.filter(
                pk=ip_row.pk,
                count__lt=ip_limit,
            ).update(count=F("count") + 1, updated_at=timezone.now())

            if updated == 0:
                raise _IpDailyLimitReached()

            increment_fn()
            return True, "counted", vid
    except _IpDailyLimitReached:
        return False, "ip_daily_limit_reached", vid
