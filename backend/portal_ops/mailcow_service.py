import json
import os
import re
import ssl
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from django.conf import settings

DEFAULT_MAILBOX_QUOTA_MB = 1024
DOMAIN_QUOTA_MB = int(os.getenv("MAIL_DOMAIN_QUOTA_MB", "10240"))
MIN_MAILBOX_QUOTA_MB = 10
LOCAL_PART_RE = re.compile(r"^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$")
EMAIL_RE = re.compile(r"^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$", re.IGNORECASE)
RESERVED_LOCAL_PARTS = frozenset(
    {
        "postmaster",
        "hostmaster",
        "abuse",
        "mailer-daemon",
        "root",
        "www-data",
        "nobody",
    }
)
ALLOWED_MAILCOW_ENDPOINTS = frozenset(
    {
        "get/mailbox/all",
        "add/mailbox",
        "edit/mailbox",
        "delete/mailbox",
        "get/alias/all",
        "add/alias",
        "delete/alias",
    }
)


class MailcowError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class MailcowConfigError(MailcowError):
    pass


class MailcowValidationError(MailcowError):
    pass


def get_mailcow_config() -> dict[str, Any]:
    raw_url = (
        os.getenv("MAILCOW_URL", "")
        or getattr(settings, "MAILCOW_URL", "")
        or ""
    ).strip().rstrip("/")
    api_key = (
        os.getenv("MAILCOW_API_KEY", "")
        or getattr(settings, "MAILCOW_API_KEY", "")
        or ""
    ).strip()
    domain = (
        os.getenv("MAIL_DOMAIN", "")
        or getattr(settings, "MAIL_DOMAIN", "")
        or "proeduserv.com"
    ).strip().lower()
    if domain.startswith("@"):
        domain = domain[1:]
    configured = bool(raw_url and api_key and domain)
    webmail_url = f"{raw_url}/SOGo" if raw_url.startswith(("https://", "http://")) else ""
    return {
        "url": raw_url,
        "api_key": api_key,
        "domain": domain,
        "webmail_url": webmail_url,
        "configured": configured,
    }


def _validate_mailcow_url(url: str) -> str:
    parsed = urllib.parse.urlparse(url)
    host = (parsed.hostname or "").lower()
    is_local = host in ("localhost", "127.0.0.1")
    if parsed.scheme != "https" and not (parsed.scheme == "http" and is_local):
        raise MailcowConfigError(
            "MAILCOW_URL must use HTTPS (e.g. https://mail.proeduserv.com).",
            status_code=503,
        )
    if not host:
        raise MailcowConfigError("MAILCOW_URL is invalid.", status_code=503)
    return url.rstrip("/")


def validate_local_part(raw_name: str, allow_reserved: bool = False) -> str:
    name = (raw_name or "").strip().lower()
    if "@" in name:
        raise MailcowValidationError(
            "Enter only the mailbox name before @ (for example 'admissions', not full email)."
        )
    if not name or len(name) < 2 or len(name) > 64:
        raise MailcowValidationError(
            "Mailbox name must be between 2 and 64 characters."
        )
    if ".." in name or "._" in name or "_." in name:
        raise MailcowValidationError(
            "Mailbox name cannot contain consecutive dots or mixed dot/underscore sequences."
        )
    if not LOCAL_PART_RE.match(name):
        raise MailcowValidationError(
            "Mailbox name can only contain lowercase letters, digits, dots, hyphens, and underscores, starting and ending with a letter or digit."
        )
    if not allow_reserved and name in RESERVED_LOCAL_PARTS:
        raise MailcowValidationError(
            f"'{name}' is a reserved system mailbox name and cannot be created here."
        )
    return name


def validate_strong_password(password: str) -> str:
    pw = str(password or "")
    if len(pw) < 10 or len(pw) > 128:
        raise MailcowValidationError(
            "Password must be between 10 and 128 characters."
        )
    if any(ch in pw for ch in ("\r", "\n", "\x00")):
        raise MailcowValidationError("Password contains invalid control characters.")
    if not re.search(r"[A-Z]", pw):
        raise MailcowValidationError(
            "Password must contain at least 1 uppercase letter (A-Z)."
        )
    if not re.search(r"[a-z]", pw):
        raise MailcowValidationError(
            "Password must contain at least 1 lowercase letter (a-z)."
        )
    if not re.search(r"[0-9]", pw):
        raise MailcowValidationError("Password must contain at least 1 digit (0-9).")
    if not re.search(r"[^A-Za-z0-9]", pw):
        raise MailcowValidationError(
            "Password must contain at least 1 special character (e.g. !@#$%&*)."
        )
    weak_words = ("password", "123456", "qwerty", "admin123", "proeduserv")
    low = pw.lower()
    if any(w in low for w in weak_words):
        raise MailcowValidationError(
            "Password is too predictable; avoid common words like 'password', '123456', or brand names."
        )
    return pw


def normalize_mailbox_email(raw_email: str, domain: str) -> str:
    val = (raw_email or "").strip().lower()
    if "@" not in val:
        local = validate_local_part(val, allow_reserved=True)
        return f"{local}@{domain}"
    local, dom = val.split("@", 1)
    if dom != domain:
        raise MailcowValidationError(
            f"Mailbox must belong to configured MAIL_DOMAIN ({domain})."
        )
    validate_local_part(local, allow_reserved=True)
    return f"{local}@{domain}"


def _parse_mailcow_messages(data: Any) -> tuple[bool, str]:
    items = data if isinstance(data, list) else ([data] if isinstance(data, dict) else [])
    errors: list[str] = []
    for item in items:
        if not isinstance(item, dict):
            continue
        msg_type = str(item.get("type") or "").strip().lower()
        msg_text = item.get("msg")
        if isinstance(msg_text, list):
            msg_str = " ".join(str(x) for x in msg_text if x is not None)
        elif msg_text is not None:
            msg_str = str(msg_text)
        else:
            msg_str = str(item.get("detail") or item.get("message") or "")
        if msg_type in ("danger", "error"):
            errors.append(msg_str or "Mailcow rejected the request.")
        elif msg_type == "" and msg_str.lower() in ("authentication_failed", "unauthorized"):
            errors.append("Mailcow API authentication failed. Verify MAILCOW_API_KEY and IP allowlist.")
    if errors:
        return False, "; ".join(errors)
    return True, "ok"


def _mailcow_request(method: str, endpoint: str, payload: Any = None, timeout: float = 12.0) -> Any:
    if endpoint not in ALLOWED_MAILCOW_ENDPOINTS:
        raise MailcowConfigError("Unsupported Mailcow API route.", status_code=400)
    cfg = get_mailcow_config()
    if not cfg["url"] or not cfg["api_key"] or not cfg["domain"]:
        raise MailcowConfigError(
            "Mailcow is not configured on the backend. Set MAILCOW_URL, MAILCOW_API_KEY, and MAIL_DOMAIN.",
            status_code=503,
        )
    base_url = _validate_mailcow_url(cfg["url"])
    full_url = f"{base_url}/api/v1/{endpoint}"
    headers = {
        "X-API-Key": cfg["api_key"],
        "Accept": "application/json",
        "User-Agent": "ProEduServ-MailcowClient/1.0",
    }
    data_bytes = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data_bytes = json.dumps(payload).encode("utf-8")

    req = urllib.request.Request(full_url, data=data_bytes, headers=headers, method=method.upper())
    ctx = ssl.create_default_context()
    if (urllib.parse.urlparse(base_url).hostname or "").lower() in ("127.0.0.1", "localhost"):
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            raw = resp.read().decode("utf-8", errors="replace").strip()
    except urllib.error.HTTPError as exc:
        err_raw = ""
        try:
            err_raw = exc.read().decode("utf-8", errors="replace").strip()
        except Exception:
            pass
        try:
            parsed_err = json.loads(err_raw) if err_raw else {}
            _ok, err_msg = _parse_mailcow_messages(parsed_err)
            if not _ok:
                raise MailcowError(err_msg, status_code=400 if exc.code < 500 else 502)
        except json.JSONDecodeError:
            pass
        raise MailcowError(
            f"Mailcow server returned HTTP {exc.code}.",
            status_code=502 if exc.code >= 500 else 400,
        )
    except urllib.error.URLError as exc:
        raise MailcowError(
            f"Could not reach Mailcow server: {exc.reason}",
            status_code=502,
        )
    except Exception as exc:
        raise MailcowError(f"Mailcow request failed: {exc}", status_code=502)

    if not raw:
        return []
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        raise MailcowError("Mailcow returned invalid JSON response.", status_code=502)

    ok, err_msg = _parse_mailcow_messages(parsed)
    if not ok:
        low = err_msg.lower()
        code = 409 if ("exists" in low or "duplicate" in low) else 400
        raise MailcowError(err_msg, status_code=code)
    return parsed


def _quota_bytes_to_mb(val: Any) -> float:
    try:
        num = float(val or 0)
    except (TypeError, ValueError):
        return 0.0
    if num <= 0:
        return 0.0
    if num >= 1048576:
        return round(num / (1024.0 * 1024.0), 2)
    return round(num, 2)


def _used_bytes_to_mb(val: Any) -> float:
    try:
        num = float(val or 0)
    except (TypeError, ValueError):
        return 0.0
    if num <= 0:
        return 0.0
    return round(num / (1024.0 * 1024.0), 2)


def _is_truthy_active(val: Any) -> bool:
    if isinstance(val, bool):
        return val
    return str(val).strip().lower() in ("1", "true", "yes", "active")


def list_mailboxes() -> dict[str, Any]:
    cfg = get_mailcow_config()
    if not cfg["configured"]:
        return {
            "configured": False,
            "domain": cfg["domain"],
            "webmail_url": cfg["webmail_url"],
            "domain_quota_mb": DOMAIN_QUOTA_MB,
            "allocated_mb": 0,
            "total_used_mb": 0,
            "remaining_quota_mb": DOMAIN_QUOTA_MB,
            "mailboxes": [],
        }

    raw = _mailcow_request("GET", "get/mailbox/all")
    rows = raw if isinstance(raw, list) else []
    mailboxes = []
    allocated_mb = 0.0
    total_used_mb = 0.0
    for row in rows:
        if not isinstance(row, dict):
            continue
        dom = str(row.get("domain") or "").strip().lower()
        if cfg["domain"] and dom and dom != cfg["domain"]:
            continue
        username = str(row.get("username") or "").strip().lower()
        quota_mb = _quota_bytes_to_mb(row.get("quota"))
        used_mb = _used_bytes_to_mb(row.get("quota_used"))
        pct = row.get("percent_in_use")
        if pct is None:
            pct = round((used_mb / quota_mb) * 100, 1) if quota_mb > 0 else 0.0
        active = _is_truthy_active(row.get("active_int") if "active_int" in row else row.get("active"))
        allocated_mb += quota_mb
        total_used_mb += used_mb
        mailboxes.append(
            {
                "email": username,
                "local_part": str(row.get("local_part") or (username.split("@", 1)[0] if "@" in username else "")),
                "domain": dom or cfg["domain"],
                "name": str(row.get("name") or ""),
                "quota_mb": int(round(quota_mb)) if quota_mb == int(quota_mb) else quota_mb,
                "used_mb": used_mb,
                "percent_in_use": round(float(pct or 0), 1),
                "active": active,
                "messages": int(row.get("messages") or 0),
            }
        )
    mailboxes.sort(key=lambda m: m["email"])
    return {
        "configured": True,
        "domain": cfg["domain"],
        "webmail_url": cfg["webmail_url"],
        "domain_quota_mb": DOMAIN_QUOTA_MB,
        "allocated_mb": round(allocated_mb, 2),
        "total_used_mb": round(total_used_mb, 2),
        "remaining_quota_mb": max(0.0, round(DOMAIN_QUOTA_MB - allocated_mb, 2)),
        "mailboxes": mailboxes,
    }


def create_mailbox(
    local_part: str,
    password: str,
    display_name: str = "",
    quota_mb: Any = DEFAULT_MAILBOX_QUOTA_MB,
) -> dict[str, Any]:
    cfg = get_mailcow_config()
    clean_local = validate_local_part(local_part)
    validate_strong_password(password)
    try:
        q_mb = int(quota_mb if quota_mb not in (None, "") else DEFAULT_MAILBOX_QUOTA_MB)
    except (TypeError, ValueError):
        raise MailcowValidationError("Quota must be a valid integer in MB.")
    if q_mb < MIN_MAILBOX_QUOTA_MB or q_mb > DOMAIN_QUOTA_MB:
        raise MailcowValidationError(
            f"Mailbox quota must be between {MIN_MAILBOX_QUOTA_MB} MB and {DOMAIN_QUOTA_MB} MB."
        )

    clean_display = re.sub(r"[\r\n<>]+", " ", str(display_name or "")).strip()[:120] or clean_local
    email = f"{clean_local}@{cfg['domain']}"

    # Pre-check existing mailboxes for duplicates and domain quota cap (1024 MB)
    existing = list_mailboxes()
    for mb in existing["mailboxes"]:
        if mb["email"] == email:
            raise MailcowValidationError(
                f"Mailbox {email} already exists.",
                status_code=409,
            )
    if existing["allocated_mb"] + q_mb > DOMAIN_QUOTA_MB:
        raise MailcowValidationError(
            f"Domain quota limit ({DOMAIN_QUOTA_MB} MB) exceeded. Remaining available quota: {existing['remaining_quota_mb']} MB."
        )

    payload = {
        "active": "1",
        "domain": cfg["domain"],
        "local_part": clean_local,
        "name": clean_display,
        "password": password,
        "password2": password,
        "quota": str(q_mb),
        "force_pw_update": "0",
        "sogo_visible": "1",
        "tls_enforce_in": "0",
        "tls_enforce_out": "0",
    }
    _mailcow_request("POST", "add/mailbox", payload)
    return {
        "email": email,
        "local_part": clean_local,
        "domain": cfg["domain"],
        "name": clean_display,
        "quota_mb": q_mb,
        "active": True,
    }


def reset_mailbox_password(email_or_local: str, new_password: str) -> dict[str, Any]:
    cfg = get_mailcow_config()
    target_email = normalize_mailbox_email(email_or_local, cfg["domain"])
    validate_strong_password(new_password)
    payload = {
        "items": [target_email],
        "attr": {
            "password": new_password,
            "password2": new_password,
            "force_pw_update": "0",
        },
    }
    _mailcow_request("POST", "edit/mailbox", payload)
    return {"email": target_email, "password_reset": True}


def set_mailbox_active(email_or_local: str, active: bool) -> dict[str, Any]:
    cfg = get_mailcow_config()
    target_email = normalize_mailbox_email(email_or_local, cfg["domain"])
    flag = "1" if active else "0"
    payload = {
        "items": [target_email],
        "attr": {
            "active": flag,
        },
    }
    _mailcow_request("POST", "edit/mailbox", payload)
    return {"email": target_email, "active": bool(active)}


def delete_mailbox(email_or_local: str) -> dict[str, Any]:
    cfg = get_mailcow_config()
    target_email = normalize_mailbox_email(email_or_local, cfg["domain"])
    _mailcow_request("POST", "delete/mailbox", [target_email])
    return {"email": target_email, "deleted": True}


def list_aliases() -> dict[str, Any]:
    cfg = get_mailcow_config()
    if not cfg["configured"]:
        return {"configured": False, "domain": cfg["domain"], "aliases": []}
    raw = _mailcow_request("GET", "get/alias/all")
    rows = raw if isinstance(raw, list) else []
    aliases = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        dom = str(row.get("domain") or "").strip().lower()
        address = str(row.get("address") or "").strip().lower()
        if cfg["domain"] and dom and dom != cfg["domain"]:
            continue
        if cfg["domain"] and not dom and "@" in address and address.split("@", 1)[1] != cfg["domain"]:
            continue
        aliases.append(
            {
                "id": str(row.get("id") or ""),
                "address": address,
                "goto": str(row.get("goto") or ""),
                "active": _is_truthy_active(row.get("active_int") if "active_int" in row else row.get("active")),
                "domain": dom or cfg["domain"],
            }
        )
    aliases.sort(key=lambda a: a["address"])
    return {"configured": True, "domain": cfg["domain"], "aliases": aliases}


def create_alias(alias_name_or_address: str, goto_raw: str, active: bool = True) -> dict[str, Any]:
    cfg = get_mailcow_config()
    address = normalize_mailbox_email(alias_name_or_address, cfg["domain"])
    raw_targets = [t.strip().lower() for t in str(goto_raw or "").split(",") if t.strip()]
    if not raw_targets:
        raise MailcowValidationError("At least one destination email (goto) is required.")
    for target in raw_targets:
        if not EMAIL_RE.match(target):
            raise MailcowValidationError(f"Invalid destination email: {target}")
    goto = ",".join(dict.fromkeys(raw_targets))
    payload = {
        "active": "1" if active else "0",
        "address": address,
        "goto": goto,
        "sogo_visible": "1",
        "sender_allowed": "0",
    }
    _mailcow_request("POST", "add/alias", payload)
    return {"address": address, "goto": goto, "active": bool(active)}


def delete_alias(alias_id: str) -> dict[str, Any]:
    clean_id = str(alias_id or "").strip()
    if not clean_id or not re.match(r"^[0-9]+$", clean_id):
        raise MailcowValidationError("Valid numeric alias ID is required.")
    _mailcow_request("POST", "delete/alias", [clean_id])
    return {"id": clean_id, "deleted": True}
