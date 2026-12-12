import base64
import urllib.request
import urllib.error
import ssl
import socket
import smtplib
import json
import os
import random
import re
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import EmailMultiAlternatives, get_connection
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from django.utils import timezone

from .models import (
    AuditLog,
    CaptchaChallenge,
    Coupon,
    EmailConfig,
    EmailLog,
    EmailTemplate,
    MasterDataItem,
    Notification,
    OtpChallenge,
    Plan,
    SiteConfig,
    StaffPermission,
    VersionSnapshot,
)


def get_client_ip(request) -> str:
    xff = request.META.get("HTTP_X_FORWARDED_FOR")
    if xff:
        return xff.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR", "")


def has_module_permission(user, module: str, action: str) -> bool:
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    if not user.is_staff:
        return False
    perm = StaffPermission.objects.filter(user=user, module=module).first()
    if not perm:
        return False
    field = f"can_{action}"
    return bool(getattr(perm, field, False))


def log_audit(request, module: str, action: str, object_id="", object_label="", old_value=None, new_value=None, reason=""):
    actor_name = getattr(request.user, "username", "System") if getattr(request, "user", None) and request.user.is_authenticated else "System"
    actor_id = request.user.id if getattr(request, "user", None) and request.user.is_authenticated else None
    return AuditLog.objects.create(
        actor_name=actor_name,
        actor_id=actor_id,
        module=module,
        action=action,
        object_id=str(object_id),
        object_label=str(object_label)[:255],
        old_value=old_value or {},
        new_value=new_value or {},
        ip_address=get_client_ip(request) if request else "",
        reason=reason,
    )


def create_snapshot(module: str, object_id: str, object_label: str, action: str, before_data: dict, after_data: dict, actor_name="Admin"):
    return VersionSnapshot.objects.create(
        module=module,
        object_id=str(object_id),
        object_label=str(object_label)[:255],
        action=action,
        before_data=before_data or {},
        after_data=after_data or {},
        actor_name=actor_name,
    )


def notify_user(user_email: str, title: str, body: str = "", notif_type: str = "info", link: str = "/"):
    return Notification.objects.create(
        user_email=user_email or "",
        notif_type=notif_type,
        title=title[:255],
        body=body,
        link=link,
    )


def encode_secret(raw: str) -> str:
    if not raw:
        return ""
    return base64.b64encode(raw.encode("utf-8")).decode("utf-8")


def decode_secret(enc: str) -> str:
    if not enc:
        return ""
    try:
        return base64.b64decode(enc.encode("utf-8")).decode("utf-8")
    except Exception:
        return enc


def get_superadmin_email_addresses() -> dict:
    """Read configurable From / To / Lead emails from Super Admin SiteConfig & EmailConfig."""
    cfg = EmailConfig.objects.first()
    sc = SiteConfig.objects.filter(key="site_settings").first()
    val = sc.value if sc and isinstance(sc.value, dict) else {}
    comm = val.get("emailSettings") if isinstance(val.get("emailSettings"), dict) else val
    from_email = (
        (comm.get("fromEmail") or comm.get("from_email") or "")
        or (cfg.from_email if cfg else "")
        or os.getenv("DEFAULT_FROM_EMAIL", "noreply@proeduserv.com")
    ).strip()
    to_email = (
        (comm.get("toEmail") or comm.get("to_email") or "")
        or os.getenv("ADMIN_NOTIFICATION_EMAIL", "")
        or from_email
    ).strip()
    lead_email = (
        (comm.get("leadEmail") or comm.get("lead_email") or "")
        or to_email
    ).strip()
    return {"from_email": from_email, "to_email": to_email, "lead_email": lead_email}


def _render_placeholders(text: str, data: dict) -> str:
    out = str(text or "")
    for k, v in (data or {}).items():
        val = "" if v is None else str(v)
        out = out.replace(f"{{{{{k}}}}}", val).replace(f"{{{k}}}", val)
    return out


def _connect_ipv4(host: str, port: int, timeout: float):
    """Connect strictly over IPv4 (AF_INET) so missing IPv6 routes never cause [Errno 101]."""
    infos = socket.getaddrinfo(host, port, socket.AF_INET, socket.SOCK_STREAM)
    last_err = None
    for af, socktype, proto, _canon, sa in infos:
        sock = None
        try:
            sock = socket.socket(af, socktype, proto)
            sock.settimeout(timeout)
            sock.connect(sa)
            return sock
        except OSError as exc:
            last_err = exc
            if sock is not None:
                try:
                    sock.close()
                except Exception:
                    pass
    if last_err:
        raise last_err
    raise OSError(f"Could not resolve IPv4 address for {host}:{port}")


class _IPv4SMTP(smtplib.SMTP):
    def _get_socket(self, host, port, timeout):
        return _connect_ipv4(host, port, timeout)


class _IPv4SMTP_SSL(smtplib.SMTP_SSL):
    def _get_socket(self, host, port, timeout):
        raw_sock = _connect_ipv4(host, port, timeout)
        return self.context.wrap_socket(raw_sock, server_hostname=host)


def _http_post_json(url: str, payload: dict, headers: dict, timeout: float = 12.0) -> tuple[bool, str]:
    body = json.dumps(payload).encode("utf-8")
    req_headers = {"Content-Type": "application/json", "Accept": "application/json", "User-Agent": "ProEduServ/1.0"}
    req_headers.update(headers or {})
    req = urllib.request.Request(url, data=body, headers=req_headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            status_code = getattr(resp, "status", 200)
            resp_text = resp.read().decode("utf-8", errors="replace").strip()
            if 200 <= status_code < 300:
                return True, resp_text
            return False, f"HTTP {status_code}: {resp_text[:300]}"
    except urllib.error.HTTPError as exc:
        err_body = ""
        try:
            err_body = exc.read().decode("utf-8", errors="replace").strip()
        except Exception:
            pass
        return False, f"HTTP {exc.code}: {err_body[:300] or exc.reason}"
    except Exception as exc:
        return False, str(exc)


def _send_via_https_provider(
    recipient: str,
    subject: str,
    body_html: str,
    plain_text: str,
    from_name: str,
    from_email: str,
    template_slug: str,
) -> tuple[bool, str] | None:
    """
    Send email over HTTPS Port 443 (works reliably on Render Free Tier where SMTP 587/465 is blocked).
    Returns None if no HTTPS email provider env var is configured.
    """
    brevo_key = os.getenv("BREVO_API_KEY", "").strip()
    resend_key = os.getenv("RESEND_API_KEY", "").strip()
    webhook_url = os.getenv("EMAIL_WEBHOOK_URL", "").strip()

    if brevo_key:
        sender_email = (
            os.getenv("BREVO_SENDER_EMAIL", "").strip()
            or os.getenv("DEFAULT_FROM_EMAIL", "").strip()
            or os.getenv("EMAIL_HOST_USER", "").strip()
            or from_email
        )
        ok, info = _http_post_json(
            "https://api.brevo.com/v3/smtp/email",
            {
                "sender": {"name": from_name or "ProEduServ", "email": sender_email},
                "to": [{"email": recipient}],
                "subject": subject,
                "htmlContent": body_html or f"<p>{plain_text}</p>",
                "textContent": plain_text,
            },
            {"api-key": brevo_key},
        )
        if ok:
            EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="sent")
            return True, "sent"
        err = f"Brevo API error: {info}"
        print(f"[ProEduServ Brevo Error] To: {recipient} | {err}")
        EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="failed", error_message=err)
        return False, err

    if resend_key:
        sender_email = (
            os.getenv("RESEND_FROM_EMAIL", "").strip()
            or os.getenv("DEFAULT_FROM_EMAIL", "").strip()
            or "onboarding@resend.dev"
        )
        formatted = f"{from_name} <{sender_email}>" if "<" not in sender_email else sender_email
        ok, info = _http_post_json(
            "https://api.resend.com/emails",
            {
                "from": formatted,
                "to": [recipient],
                "subject": subject,
                "html": body_html or f"<p>{plain_text}</p>",
                "text": plain_text,
            },
            {"Authorization": f"Bearer {resend_key}"},
        )
        if ok:
            EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="sent")
            return True, "sent"
        err = f"Resend API error: {info}"
        print(f"[ProEduServ Resend Error] To: {recipient} | {err}")
        EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="failed", error_message=err)
        return False, err

    if webhook_url:
        payload = {
            "to": recipient,
            "subject": subject,
            "html": body_html or f"<p>{plain_text}</p>",
            "text": plain_text,
            "from_name": from_name or "ProEduServ",
            "secret": os.getenv("EMAIL_WEBHOOK_SECRET", "").strip(),
        }
        ok, info = _http_post_json(webhook_url, payload, {}, timeout=15.0)
        if ok:
            # Check if Google Apps Script returned explicit JSON error
            try:
                parsed = json.loads(info) if info else {}
                if isinstance(parsed, dict) and parsed.get("ok") is False:
                    err = f"Email webhook error: {parsed.get('error') or info}"
                    EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="failed", error_message=err)
                    return False, err
            except Exception:
                pass
            EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="sent")
            return True, "sent"
        err = f"Email webhook error: {info}"
        print(f"[ProEduServ Webhook Error] To: {recipient} | {err}")
        EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="failed", error_message=err)
        return False, err

    return None


def _send_smtp_ipv4(
    host: str,
    port: int,
    username: str,
    password: str,
    use_tls: bool,
    use_ssl: bool,
    formatted_from: str,
    recipient: str,
    subject: str,
    plain_text: str,
    body_html: str,
    timeout: float = 8.0,
) -> None:
    msg = EmailMultiAlternatives(
        subject=subject,
        body=plain_text,
        from_email=formatted_from,
        to=[recipient],
    )
    msg.attach_alternative(body_html, "text/html")
    raw_bytes = msg.message().as_bytes()

    if use_ssl or port == 465:
        ctx = ssl.create_default_context()
        with _IPv4SMTP_SSL(host=host, port=port, timeout=timeout, context=ctx) as server:
            server.ehlo()
            server.login(username, password)
            server.sendmail(formatted_from, [recipient], raw_bytes)
    else:
        with _IPv4SMTP(host=host, port=port, timeout=timeout) as server:
            server.ehlo()
            if use_tls:
                server.starttls(context=ssl.create_default_context())
                server.ehlo()
            server.login(username, password)
            server.sendmail(formatted_from, [recipient], raw_bytes)


def send_portal_email(recipient: str, subject: str, body_html: str, template_slug: str = "", extra_console_note: str = "", from_email_override: str = "") -> tuple[bool, str]:
    """
    Provider-agnostic email service for ProEduServ:
    1. Prefers HTTPS Port 443 providers (BREVO_API_KEY, RESEND_API_KEY, or EMAIL_WEBHOOK_URL)
       so Render Free Tier (which blocks outbound SMTP 25/465/587) sends OTPs reliably.
    2. Falls back to IPv4-only SMTP (DB EmailConfig -> .env) with automatic 587->465 fallback
       for Gmail so missing IPv6 routes never cause [Errno 101] Network is unreachable.
    """
    cfg = EmailConfig.objects.first()
    addrs = get_superadmin_email_addresses()
    env_user = os.getenv("EMAIL_HOST_USER", "").strip()
    env_pass = os.getenv("EMAIL_HOST_PASSWORD", "").strip()
    has_db_smtp = bool(cfg and (cfg.host or "").strip() and (cfg.username or "").strip())

    host = ((cfg.host or "").strip() if has_db_smtp else os.getenv("EMAIL_HOST", "smtp.gmail.com" if env_user else "")).strip()
    try:
        port = int(cfg.port) if (has_db_smtp and cfg.port) else int(os.getenv("EMAIL_PORT", "587"))
    except (TypeError, ValueError):
        port = 587
    username = ((cfg.username or "").strip() if has_db_smtp else env_user).strip()
    password = decode_secret(cfg.password_encrypted).strip() if (cfg and cfg.password_encrypted) else env_pass

    if password and "gmail.com" in host.lower():
        password = re.sub(r"\s+", "", password)

    use_tls = bool(cfg.use_tls) if has_db_smtp else os.getenv("EMAIL_USE_TLS", "True").lower() in ("true", "1", "yes")
    use_ssl = bool(cfg.use_ssl) if has_db_smtp else os.getenv("EMAIL_USE_SSL", "False").lower() in ("true", "1", "yes")
    if port == 465:
        use_ssl = True
        use_tls = False
    elif port == 587:
        use_tls = True
        use_ssl = False
    elif use_tls and use_ssl:
        use_ssl = False

    from_name = (cfg.from_name if cfg and cfg.from_name else "ProEduServ").strip()
    raw_from = (from_email_override or addrs["from_email"] or "").strip()
    if "@" in username:
        if not raw_from or raw_from.lower() == "noreply@proeduserv.com":
            raw_from = username
        elif "gmail.com" in host.lower() and raw_from.lower() != username.lower():
            raw_from = username
    from_email = raw_from or "noreply@proeduserv.com"
    formatted_from = f"{from_name} <{from_email}>" if "<" not in from_email else from_email

    if not recipient:
        EmailLog.objects.create(recipient="unknown@missing.local", subject=subject, template_slug=template_slug, status="failed", error_message="Missing recipient email")
        return False, "Missing recipient email"

    plain_text = re.sub(r"<[^>]+>", " ", body_html or "")
    plain_text = re.sub(r"\s+", " ", plain_text).strip() or subject

    # 1. Try HTTPS Port 443 provider first (Brevo / Resend / Google Apps Script Webhook)
    https_result = _send_via_https_provider(
        recipient=recipient,
        subject=subject,
        body_html=body_html,
        plain_text=plain_text,
        from_name=from_name,
        from_email=from_email,
        template_slug=template_slug,
    )
    if https_result is not None:
        return https_result

    # 2. Fallback to IPv4 SMTP
    if not host or not username:
        print(f"[ProEduServ SMTP Console] To: {recipient} | Subject: {subject} | {extra_console_note}")
        EmailLog.objects.create(
            recipient=recipient,
            subject=subject,
            template_slug=template_slug,
            status="console",
            error_message=extra_console_note or "SMTP not configured; printed to backend console.",
        )
        return True, "console"

    if not password:
        err_msg = "SMTP password / Gmail App Password is missing. Add it in Super Admin -> Settings -> Email or backend .env (EMAIL_HOST_PASSWORD)."
        EmailLog.objects.create(
            recipient=recipient,
            subject=subject,
            template_slug=template_slug,
            status="failed",
            error_message=err_msg,
        )
        return False, err_msg

    attempts = [(port, use_tls, use_ssl)]
    if "gmail.com" in host.lower():
        if port == 587:
            attempts.append((465, False, True))
        elif port == 465:
            attempts.append((587, True, False))

    last_err = ""
    for try_port, try_tls, try_ssl in attempts:
        try:
            _send_smtp_ipv4(
                host=host,
                port=try_port,
                username=username,
                password=password,
                use_tls=try_tls,
                use_ssl=try_ssl,
                formatted_from=formatted_from,
                recipient=recipient,
                subject=subject,
                plain_text=plain_text,
                body_html=body_html,
                timeout=8.0,
            )
            EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="sent")
            return True, "sent"
        except Exception as exc:
            last_err = str(exc)
            print(f"[ProEduServ SMTP Error] To: {recipient} | Host: {host}:{try_port} | Error: {last_err}")

    is_network_block = any(
        k in last_err.lower()
        for k in ("network is unreachable", "timed out", "errno 101", "errno 110", "connection refused")
    )
    if is_network_block and (os.getenv("RENDER") or os.getenv("RENDER_EXTERNAL_HOSTNAME")):
        user_err = (
            "Render Free tier blocks outbound Gmail SMTP (ports 587/465). "
            "Add BREVO_API_KEY (free 300 emails/day) or EMAIL_WEBHOOK_URL (free Gmail Apps Script) "
            "in Render Environment Variables to send OTP emails over HTTPS."
        )
    else:
        user_err = last_err

    EmailLog.objects.create(
        recipient=recipient,
        subject=subject,
        template_slug=template_slug,
        status="failed",
        error_message=last_err,
    )
    return False, user_err

CAPTCHA_SIGNER_SALT = "proeduserv-captcha-v2"
CAPTCHA_MAX_AGE_SECONDS = 900  # 15 minutes


def create_captcha_challenge():
    # Unambiguous uppercase + digits (no 0/O, 1/I/L, B/8, S/5, Z/2, no lowercase)
    chars = "ACDEFGHJKMNPQRTUVWXY346789"
    code = "".join(random.choice(chars) for _ in range(5))
    nonce = secrets.token_hex(8)
    signed_token = TimestampSigner(salt=CAPTCHA_SIGNER_SALT).sign(f"{nonce}:{code.lower()}")
    try:
        CaptchaChallenge.objects.create(
            token=nonce,
            answer=code,
            expires_at=timezone.now() + timedelta(seconds=CAPTCHA_MAX_AGE_SECONDS),
        )
    except Exception:
        # Signed token works statelessly even if DB storage is unavailable/ephemeral
        pass

    colors = ["#4a1272", "#6b21a8", "#ea580c", "#2d0a4e", "#7c3aed"]
    chars_svg = "".join(
        f'<text x="{18 + idx * 24}" y="{32 + random.randint(-3, 3)}" '
        f'transform="rotate({random.randint(-9, 9)} {18 + idx * 24} 30)" '
        f'font-family="Arial, Helvetica, sans-serif" font-size="23" font-weight="800" '
        f'letter-spacing="1" fill="{colors[idx % len(colors)]}">{ch}</text>'
        for idx, ch in enumerate(code)
    )
    noise_lines = "".join(
        f'<path d="M6 {random.randint(8, 40)} Q{random.randint(45, 105)} {random.randint(6, 42)} 142 {random.randint(8, 40)}" '
        f'stroke="#c4b5fd" stroke-width="1.2" fill="none" opacity="0.5"/>'
        for _ in range(2)
    )
    dots = "".join(
        f'<circle cx="{random.randint(8, 140)}" cy="{random.randint(6, 42)}" r="1.1" fill="#9b8bb1" opacity="0.38"/>'
        for _ in range(10)
    )
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="148" height="48" viewBox="0 0 148 48">'
        '<defs><linearGradient id="capBg" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%" stop-color="#f5eaff"/><stop offset="100%" stop-color="#fff7ed"/>'
        "</linearGradient></defs>"
        '<rect width="148" height="48" rx="24" fill="url(#capBg)" stroke="#fdba74" stroke-width="1.5"/>'
        f"{dots}{noise_lines}{chars_svg}</svg>"
    )
    return {"token": signed_token, "svg": svg}


def verify_captcha_challenge_detailed(token: str, answer: str, consume: bool = True) -> tuple[bool, str]:
    clean_token = str(token or "").strip()
    clean_ans = re.sub(r"\s+", "", str(answer or "")).lower()

    if not clean_token:
        return False, "Security CAPTCHA did not load. Please click Refresh and try again."
    if clean_token == "mock-captcha-token":
        return False, "Offline CAPTCHA detected. Please click Refresh to load a live server CAPTCHA."
    if not clean_ans:
        return False, "Please enter the security CAPTCHA characters shown."

    # 1. Stateless HMAC-signed token verification (immune to restarts / multiple workers)
    signer = TimestampSigner(salt=CAPTCHA_SIGNER_SALT)
    try:
        raw = signer.unsign(clean_token, max_age=CAPTCHA_MAX_AGE_SECONDS)
        if ":" in raw:
            nonce, expected = raw.split(":", 1)
            if clean_ans != expected.strip().lower():
                return False, "Incorrect security CAPTCHA code. Please check the characters and try again."
            if consume:
                try:
                    CaptchaChallenge.objects.filter(token=nonce).delete()
                except Exception:
                    pass
            return True, ""
    except SignatureExpired:
        return False, "Security CAPTCHA expired. Please enter the new code shown."
    except BadSignature:
        pass

    # 2. Legacy DB token fallback (for already-open browser tabs)
    ch = CaptchaChallenge.objects.filter(token=clean_token).first()
    if not ch:
        return False, "Security CAPTCHA expired or already used. Please enter the new code."
    if ch.expires_at <= timezone.now():
        try:
            ch.delete()
        except Exception:
            pass
        return False, "Security CAPTCHA expired. Please enter the new code."
    if ch.answer.strip().lower() != clean_ans:
        return False, "Incorrect security CAPTCHA code. Please check the characters and try again."
    if consume:
        try:
            ch.delete()
        except Exception:
            pass
    return True, ""


def verify_captcha_challenge(token: str, answer: str, consume: bool = True) -> bool:
    ok, _ = verify_captcha_challenge_detailed(token, answer, consume=consume)
    return ok


def send_otp_code(email: str, purpose: str = "register") -> tuple[bool, str, str]:
    email = email.strip().lower()
    # Cooldown check (30s)
    recent = OtpChallenge.objects.filter(
        email=email, purpose=purpose, created_at__gt=timezone.now() - timedelta(seconds=30)
    ).first()
    if recent:
        return False, "Please wait 30 seconds before requesting another OTP.", "cooldown"

    code = f"{random.randint(100000, 999999)}"
    otp_obj = OtpChallenge.objects.create(
        email=email,
        purpose=purpose,
        code=code,
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    tpl = EmailTemplate.objects.filter(slug="otp").first()
    subject = _render_placeholders(tpl.subject if tpl else "ProEduServ Verification Code: {{otp}}", {"otp": code, "email": email})
    body = _render_placeholders(
        tpl.body_html if tpl else "<p>Your ProEduServ 6-digit verification code is <strong>{{otp}}</strong>. Valid for 10 minutes.</p>",
        {"otp": code, "email": email},
    )
    ok, mode = send_portal_email(email, subject, body, template_slug="otp", extra_console_note=f"OTP={code}")
    if not ok:
        otp_obj.delete()
        return False, f"Failed to send OTP email: {mode}", "failed"
    if mode == "console":
        return True, f"SMTP not configured — local test OTP: {code} (Configure SMTP in Super Admin Settings or .env to send real emails).", mode
    return True, f"Verification code sent to {email}. Please check Inbox or Spam.", mode


def send_email(event: str, receiver_type: str, data: dict | None = None) -> tuple[bool, str]:
    """
    Common template-wise email dispatcher:
    1) Looks up EmailTemplate by (event, receiver_type) or slug fallback.
    2) Replaces {{placeholder}} / {placeholder} tokens from data.
    3) Reads From / To / Lead emails from Super Admin settings.
    4) Sends via SMTP & records EmailLog (sent / failed / console).
    """
    ensure_defaults()
    payload = dict(data or {})
    ev = (event or "").strip().lower()
    rt = (receiver_type or "").strip().lower()
    addrs = get_superadmin_email_addresses()

    tpl = (
        EmailTemplate.objects.filter(event=ev, receiver_type=rt).first()
        or EmailTemplate.objects.filter(slug=f"{ev}_{rt}").first()
        or EmailTemplate.objects.filter(slug=ev).first()
    )
    subject = _render_placeholders(tpl.subject if tpl else f"ProEduServ Notification: {ev.replace('_', ' ').title()}", payload)
    body = _render_placeholders(
        tpl.body_html if tpl else f"<p>Hello {{{{name}}}}, update regarding {ev.replace('_', ' ')}.</p>",
        payload,
    )

    if rt == "admin":
        recipient = (payload.get("email") or addrs["to_email"]).strip()
    elif rt == "lead":
        recipient = (payload.get("email") or addrs["lead_email"]).strip()
    else:
        recipient = (payload.get("email") or "").strip()

    slug_used = tpl.slug if tpl else f"{ev}_{rt}"
    ok, info = send_portal_email(
        recipient=recipient,
        subject=subject,
        body_html=body,
        template_slug=slug_used,
        from_email_override=addrs["from_email"],
    )
    # Also notify configured Lead Email when a lead event happens to an external lead
    if rt == "lead" and addrs["lead_email"] and addrs["lead_email"].lower() != recipient.lower():
        send_portal_email(
            recipient=addrs["lead_email"],
            subject=f"[Lead Copy] {subject}",
            body_html=body,
            template_slug=f"{slug_used}_copy",
            from_email_override=addrs["from_email"],
        )
    return ok, info


sendEmail = send_email


def verify_otp_code(email: str, code: str) -> tuple[bool, str]:
    email = email.strip().lower()
    otp = OtpChallenge.objects.filter(email=email, expires_at__gt=timezone.now()).order_by("-created_at").first()
    if not otp:
        return False, "OTP expired or not found. Please request a new code."
    if otp.attempts >= 5:
        return False, "Maximum OTP attempts exceeded. Please request a new code."
    if otp.code != code.strip():
        otp.attempts += 1
        otp.save(update_fields=["attempts"])
        return False, "Invalid 6-digit OTP code."
    otp.is_verified = True
    otp.save(update_fields=["is_verified"])
    return True, "Email verified successfully."


def ensure_defaults():
    if not Plan.objects.exists():
        Plan.objects.create(
            name="Starter Growth Plan",
            slug="starter-growth",
            plan_type="yearly",
            price=14999,
            gst_percent=18,
            validity_days=365,
            listing_limit=1,
            team_member_limit=3,
            leads_included=100,
            featured_slots=1,
            description="Complete 1-year institutional listing with 100 verified parent leads & verified badge.",
            features=["100 Verified Parent Admission Leads", "365 Days Active Institutional Profile", "Verified School Badge"],
        )
        Plan.objects.create(
            name="Premier Featured Plan",
            slug="premier-featured",
            plan_type="yearly",
            price=29999,
            gst_percent=18,
            validity_days=365,
            listing_limit=5,
            team_member_limit=10,
            leads_included=250,
            featured_slots=3,
            is_popular=True,
            description="Maximum visibility on homepage & city rankings plus 250 verified parent enquiries.",
            features=["250 Verified Parent Admission Leads", "Homepage Featured + Top Rated Badges", "Priority Ranking Placement"],
        )
        Plan.objects.create(
            name="Lead Booster +50",
            slug="booster-50",
            plan_type="topup",
            price=4999,
            gst_percent=18,
            validity_days=365,
            leads_included=50,
            description="Instant +50 parent lead unlock credits.",
            features=["50 Extra Verified Leads"],
        )

    if not Coupon.objects.exists():
        Coupon.objects.create(code="PRO20", discount_percent=20, max_discount_inr=6000)
        Coupon.objects.create(code="SAVE10", discount_percent=10, max_discount_inr=3000)

    event_templates = [
        ("otp", "otp", "parent", "Email OTP Verification", "ProEduServ Verification Code: {{otp}}", "<p>Your ProEduServ OTP is <b>{{otp}}</b>. Valid for 10 minutes.</p>", ["otp", "email"]),
        ("user_registration_parent", "user_registration", "parent", "Parent Registration Confirmed", "Welcome to ProEduServ, {{name}}!", "<p>Hello {{name}}, your parent account is now active on ProEduServ.</p>", ["name", "email"]),
        ("user_registration_lead", "user_registration", "lead", "Lead Enquiry Confirmation", "Thank you for your enquiry, {{name}}", "<p>Hello {{name}}, we received your enquiry for <b>{{institution}}</b>. Our team will contact you shortly.</p>", ["name", "institution", "email"]),
        ("user_registration_school", "user_registration", "school", "School Registration Received", "ProEduServ Registration Pending Approval — {{institution}}", "<p>Hello {{name}}, your school registration for <b>{{institution}}</b> is received and pending Super Admin approval.</p>", ["name", "institution", "email"]),
        ("user_registration_admin", "user_registration", "admin", "New Registration Alert (Admin)", "New Registration Requires Review: {{institution}}", "<p>New registration submitted by <b>{{name}}</b> ({{email}}) for <b>{{institution}}</b>.</p>", ["name", "institution", "email"]),
        ("admin_approval_parent", "admin_approval", "parent", "Parent Request Approved", "Your ProEduServ Request is Approved", "<p>Hello {{name}}, your request on ProEduServ has been approved.</p>", ["name", "reason"]),
        ("admin_approval_lead", "admin_approval", "lead", "Lead Status Approved", "Your Counselling / Admission Lead is Approved", "<p>Hello {{name}}, your enquiry for {{institution}} has been approved. {{reason}}</p>", ["name", "institution", "reason"]),
        ("admin_approval_school", "admin_approval", "school", "School Approved by Admin", "Congratulations! {{institution}} is Approved on ProEduServ", "<p>Hello {{name}}, your changes/registration for <b>{{institution}}</b> are now live. Note: {{reason}}</p>", ["name", "institution", "reason"]),
        ("admin_rejection_parent", "admin_rejection", "parent", "Parent Request Rejected", "Update on Your ProEduServ Request", "<p>Hello {{name}}, your request could not be approved. Reason: {{reason}}</p>", ["name", "reason"]),
        ("admin_rejection_lead", "admin_rejection", "lead", "Lead Status Rejected", "Update on Your Enquiry for {{institution}}", "<p>Hello {{name}}, update on your enquiry for {{institution}}: {{reason}}</p>", ["name", "institution", "reason"]),
        ("admin_rejection_school", "admin_rejection", "school", "School Rejected by Admin", "Action Required: {{institution}} Submission Update", "<p>Hello {{name}}, your submission for {{institution}} was not approved. Reason: {{reason}}</p>", ["name", "institution", "reason"]),
        ("plan_purchase_parent", "plan_purchase", "parent", "Parent Plan Activated", "Plan Activated: {{plan_name}}", "<p>Hello {{name}}, your plan <b>{{plan_name}}</b> is now active.</p>", ["name", "plan_name"]),
        ("plan_purchase_lead", "plan_purchase", "lead", "Lead Plan Activated", "Plan Activated: {{plan_name}}", "<p>Hello {{name}}, plan <b>{{plan_name}}</b> has been activated.</p>", ["name", "plan_name"]),
        ("plan_purchase_school", "plan_purchase", "school", "School Plan Activated", "ProEduServ Plan Activated: {{plan_name}}", "<p>Hello {{name}}, your plan <b>{{plan_name}}</b> for <b>{{institution}}</b> is now active!</p>", ["name", "institution", "plan_name"]),
    ]
    for slug, ev, rt, name, subj, body, vars_list in event_templates:
        EmailTemplate.objects.update_or_create(
            slug=slug,
            defaults={"event": ev, "receiver_type": rt, "name": name, "subject": subj, "body_html": body, "variables": vars_list},
        )

    default_templates = [
        ("popup_verify", "Entry Popup Verification", "Verify your ProEduServ Counselling Request", "<p>Your verification code is <b>{{otp}}</b>.</p>", ["otp", "name"]),
        ("approval", "Owner Change Approved", "Your ProEduServ Profile Update is Approved", "<p>Congratulations {{name}}, your changes for {{institution}} are now live.</p>", ["name", "institution"]),
        ("rejection", "Owner Change Rejected", "Action Required: ProEduServ Submission Update", "<p>Hello {{name}}, your request was not approved. Reason: {{reason}}</p>", ["name", "reason"]),
        ("ticket_reply", "Support Ticket Reply", "Update on Ticket #{{ticket_no}}", "<p>Hello {{name}}, our team replied: {{reply}}</p>", ["name", "ticket_no", "reply"]),
        ("welcome", "Welcome to ProEduServ", "Welcome to ProEduServ!", "<p>Welcome {{name}}! Your account is ready.</p>", ["name"]),
        ("password_reset", "Password Reset", "ProEduServ Password Reset Code", "<p>Use code <b>{{otp}}</b> to reset your password.</p>", ["otp"]),
    ]
    for slug, name, subj, body, vars_list in default_templates:
        EmailTemplate.objects.get_or_create(
            slug=slug, defaults={"name": name, "subject": subj, "body_html": body, "variables": vars_list}
        )

    default_configs = {
        "site_settings": {
            "site_name": "ProEduServ",
            "tagline": "India's Trusted Academic Search Platform",
            "primary_color": "#430d6e",
            "secondary_color": "#fc7129",
            "announcement_bar": "Admissions Open 2027-28 across Top Boarding, Engineering & Management Institutes",
            "contact_email": "admissions@proeduserv.com",
            "contact_phone": "+91 91723 93083",
            "maintenance_mode": False,
        },
        "navbar_items": [
            {"id": "home", "label": "Home", "href": "/", "enabled": True, "order": 1},
            {"id": "boarding", "label": "Boarding Schools", "href": "/boarding-schools", "enabled": True, "order": 2},
            {"id": "engineering", "label": "Engineering", "href": "/engineering-colleges", "enabled": True, "order": 3},
            {"id": "management", "label": "Management", "href": "/management-colleges", "enabled": True, "order": 4},
            {"id": "compare", "label": "Compare", "href": "/compare", "enabled": True, "order": 5},
            {"id": "contact", "label": "Counselling", "href": "/contact", "enabled": True, "order": 6},
            {"id": "login", "label": "Login", "href": "/login", "enabled": True, "order": 7},
        ],
        "footer_config": {
            "copyright": "ProEduServ Academic Search Platform. All rights reserved.",
            "columns": [
                {
                    "title": "Explore",
                    "links": [
                        {"label": "Boarding Schools", "href": "/boarding-schools"},
                        {"label": "Engineering Colleges", "href": "/engineering-colleges"},
                        {"label": "Management Colleges", "href": "/management-colleges"},
                        {"label": "Compare Institutes", "href": "/compare"},
                    ],
                },
                {
                    "title": "Support",
                    "links": [
                        {"label": "Talk to Counselor", "href": "/contact"},
                        {"label": "Parent Portal", "href": "/login?role=parent"},
                        {"label": "School Partner Portal", "href": "/login?role=school"},
                    ],
                },
            ],
        },
        "popup_config": {
            "enabled": True,
            "heading": "Get Free Admission Counselling",
            "subtext": "Register now for verified fee structures, entrance deadlines & 1-on-1 expert guidance.",
            "delay_seconds": 8,
            "frequency_days": 3,
            "require_otp": True,
            "views": 0,
            "submits": 0,
            "dismisses": 0,
        },
        "security_config": {
            "captcha_login": True,
            "captcha_register": True,
            "captcha_enquiry": True,
            "captcha_popup": True,
            "otp_expiry_minutes": 10,
            "otp_max_attempts": 5,
            "session_timeout_minutes": 720,
            "blocked_ips": [],
            "personalization_enabled": True,
        },
        "watermark_config": {
            "enabled": False,
            "text": "ProEduServ",
            "position": "bottom-right",
            "opacity": 0.35,
        },
    }
    for k, v in default_configs.items():
        SiteConfig.objects.get_or_create(key=k, defaults={"value": v})

    if not MasterDataItem.objects.filter(kind="synonym").exists():
        synonyms = [
            ("engineering", ["btech", "b.tech", "be", "ingineering", "इंजीनियरिंग"]),
            ("management", ["mba", "pgdm", "bschool", "b-school", "मैनेजमेंट"]),
            ("boarding", ["boarding school", "residential school", "boarding skool", "बोर्डिंग"]),
        ]
        for term, aliases in synonyms:
            MasterDataItem.objects.create(kind="synonym", name=term, slug=term, aliases=aliases)
