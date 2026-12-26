import base64
import urllib.request
import urllib.error
import ssl
import socket
import smtplib
import html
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


def _safe_logo_url(raw: str) -> str:
    val = (raw or "").strip()
    if not val:
        return ""
    if val.startswith(("http://", "https://")):
        return val
    if val.startswith("/"):
        base = (
            os.getenv("BACKEND_PUBLIC_URL")
            or os.getenv("RENDER_EXTERNAL_URL")
            or "https://proeduserv-backend.onrender.com"
        ).rstrip("/")
        return f"{base}{val}"
    return ""


def get_superadmin_email_addresses() -> dict:
    """Read configurable From / To / Lead emails & Email Header Logo from Super Admin SiteConfig & EmailConfig."""
    cfg = EmailConfig.objects.first()
    cat_sc = SiteConfig.objects.filter(key="category_contacts").first()
    cat_val = cat_sc.value if cat_sc and isinstance(cat_sc.value, dict) else {}

    sc = SiteConfig.objects.filter(key="site_settings").first()
    val = sc.value if sc and isinstance(sc.value, dict) else {}
    comm = val.get("emailSettings") if isinstance(val.get("emailSettings"), dict) else val
    brand_val = val.get("branding") if isinstance(val.get("branding"), dict) else {}

    from_email = (
        (cat_val.get("fromEmail") or cat_val.get("from_email") or "")
        or (comm.get("fromEmail") or comm.get("from_email") or "")
        or (cfg.from_email if cfg else "")
        or os.getenv("DEFAULT_FROM_EMAIL", "noreply@proeduserv.com")
    ).strip()
    to_email = (
        (cat_val.get("toEmail") or cat_val.get("to_email") or "")
        or (comm.get("toEmail") or comm.get("to_email") or "")
        or os.getenv("ADMIN_NOTIFICATION_EMAIL", "")
        or from_email
    ).strip()
    lead_email = (
        (cat_val.get("leadEmail") or cat_val.get("lead_email") or "")
        or (comm.get("leadEmail") or comm.get("lead_email") or "")
        or to_email
    ).strip()
    raw_logo = (
        (cat_val.get("emailLogoUrl") or cat_val.get("logoUrl") or "")
        or (comm.get("logoUrl") or comm.get("emailLogoUrl") or "")
        or (brand_val.get("logoUrl") or "")
    ).strip()
    raw_site = (
        (cat_val.get("siteUrl") or cat_val.get("websiteUrl") or "")
        or (comm.get("siteUrl") or comm.get("websiteUrl") or "")
        or os.getenv("FRONTEND_URL", "")
        or os.getenv("SITE_URL", "")
        or "https://pro-edu-serv-one.vercel.app"
    ).strip().rstrip("/")
    if not (raw_site.startswith("https://") or raw_site.startswith("http://")) or any(ch in raw_site for ch in ('"', "'", "<", ">", " ")):
        raw_site = "https://pro-edu-serv-one.vercel.app"
    return {
        "from_email": from_email,
        "to_email": to_email,
        "lead_email": lead_email,
        "logo_url": _safe_logo_url(raw_logo),
        "raw_logo_url": raw_logo,
        "site_url": raw_site,
    }


def apply_email_logo(html_body: str, logo_url: str = "") -> str:
    if not html_body:
        return html_body
    safe_logo = _safe_logo_url(logo_url)
    if not safe_logo:
        return html_body.replace("{{email_logo}}", "").replace("{email_logo}", "")
    img_block = (
        '<div style="margin-bottom:8px;">'
        f'<img src="{safe_logo}" alt="ProEduServ" '
        'style="max-height:48px;max-width:220px;width:auto;height:auto;display:block;border-radius:6px;background:rgba(255,255,255,0.96);padding:4px 10px;" />'
        '</div>'
    )
    out = html_body.replace("{{email_logo}}", img_block).replace("{email_logo}", img_block)
    text_brand = '<div style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#fdba74;">ProEduServ · Verified Education Portal</div>'
    if text_brand in out:
        out = out.replace(text_brand, img_block, 1)
    return out


def _html_to_plain_text(html_body: str, fallback: str = "") -> str:
    import html as _html_mod
    raw = str(html_body or "")
    if not raw:
        return str(fallback or "")
    cleaned = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", raw)
    cleaned = re.sub(r"(?i)<br\s*/?>", "\n", cleaned)
    cleaned = re.sub(r"(?i)</(p|div|tr|li|h[1-6]|table)>", "\n", cleaned)
    cleaned = re.sub(r"(?i)<li[^>]*>", "• ", cleaned)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = _html_mod.unescape(cleaned)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in cleaned.splitlines()]
    text = "\n".join([ln for ln in lines if ln])
    return text or str(fallback or "")


def _apply_site_url(html_body: str, site_url: str) -> str:
    if not html_body:
        return html_body
    base = (site_url or "https://pro-edu-serv-one.vercel.app").strip().rstrip("/")
    out = html_body
    for old_base in (
        "https://www.proeduserv.com",
        "https://proeduserv.com",
        "https://www.proeduserv.in",
        "https://proeduserv.in",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ):
        out = out.replace(old_base, base)
    return out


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


def _clean_header_value(val: str) -> str:
    return re.sub(r"[\r\n]+", " ", str(val or "")).strip()


def _clean_header_name(val: str) -> str:
    return re.sub(r"[\r\n<>\"]+", " ", str(val or "")).strip()[:100]


def _format_reply_to_header(email_addr: str, display_name: str = "") -> str:
    clean_addr = _clean_header_value(email_addr)
    clean_name = _clean_header_name(display_name)
    if not clean_addr or "@" not in clean_addr:
        return ""
    if clean_name:
        return f"{clean_name} <{clean_addr}>"
    return clean_addr


def _inject_sender_attribution(
    body_html: str,
    sender_label: str,
    sender_email: str,
    official_from_email: str,
    reply_to_email: str = "",
) -> str:
    """Append a clear professional attribution banner showing who submitted/sent the email, via which official address, and where replies go."""
    if not body_html or 'data-pes-attribution="1"' in body_html:
        return body_html
    safe_sender = html.escape(sender_label or "ProEduServ")
    safe_sender_email = html.escape(sender_email or "")
    safe_official = html.escape(official_from_email or "noreply@proeduserv.com")
    safe_reply = html.escape(reply_to_email or official_from_email or "")
    sender_part = f"<strong>{safe_sender}</strong>" + (f" ({safe_sender_email})" if safe_sender_email else "")
    banner = (
        '<div data-pes-attribution="1" style="margin:18px 0 4px;padding:12px 14px;background:#faf7fc;'
        'border:1px solid #e7dcf5;border-left:4px solid #6b21a8;border-radius:10px;font-size:12px;line-height:1.55;color:#475569;">'
        f'<div><strong>From:</strong> {sender_part}</div>'
        f'<div><strong>Delivered via:</strong> ProEduServ Official Mail (<code>{safe_official}</code>)</div>'
        + (f'<div><strong>Reply-To:</strong> Clicking <em>Reply</em> sends directly to <code>{safe_reply}</code></div>' if safe_reply else '')
        + '</div>'
    )
    marker = '<tr><td style="background:#faf7fc;border-top:1px solid #ede4f7;'
    if marker in body_html:
        return body_html.replace(marker, f'<tr><td style="padding:0 30px 18px;">{banner}</td></tr>{marker}', 1)
    if "</body>" in body_html:
        return body_html.replace("</body>", banner + "</body>", 1)
    return body_html + banner


def _send_via_https_provider(
    recipient: str,
    subject: str,
    body_html: str,
    plain_text: str,
    from_name: str,
    from_email: str,
    template_slug: str,
    reply_to: str = "",
    reply_to_name: str = "",
) -> tuple[bool, str] | None:
    """
    Send email over HTTPS Port 443 (works reliably on Render Free Tier where SMTP 587/465 is blocked).
    Returns None if no HTTPS email provider env var is configured.
    """
    brevo_key = os.getenv("BREVO_API_KEY", "").strip()
    resend_key = os.getenv("RESEND_API_KEY", "").strip()
    webhook_url = os.getenv("EMAIL_WEBHOOK_URL", "").strip()

    if brevo_key:
        custom_from = (from_email or "").strip()
        env_brevo_sender = os.getenv("BREVO_SENDER_EMAIL", "").strip()
        _free_domains = ("@gmail.com", "@yahoo.com", "@outlook.com", "@hotmail.com")
        _env_is_verified_domain = bool(env_brevo_sender and "@" in env_brevo_sender and not env_brevo_sender.lower().endswith(_free_domains))
        if _env_is_verified_domain and (not custom_from or custom_from.lower() in ("noreply@proeduserv.com", "noreply@proeduserv.in") or custom_from.lower().endswith(_free_domains)):
            sender_email = env_brevo_sender
        elif custom_from and custom_from.lower() not in ("noreply@proeduserv.com", "noreply@proeduserv.in"):
            sender_email = custom_from
        else:
            sender_email = (
                env_brevo_sender
                or os.getenv("DEFAULT_FROM_EMAIL", "").strip()
                or os.getenv("EMAIL_HOST_USER", "").strip()
                or custom_from
                or "noreply@proeduserv.com"
            )
        explicit_rt = _clean_header_value(reply_to) if reply_to and "@" in reply_to else ""
        reply_to_email = (
            explicit_rt
            or (custom_from if custom_from and "@" in custom_from and custom_from.lower() not in ("noreply@proeduserv.com", "noreply@proeduserv.in") else "")
            or sender_email
        )
        reply_to_hdr_name = _clean_header_name(reply_to_name) or _clean_header_name(from_name) or "ProEduServ"
        ok, info = _http_post_json(
            "https://api.brevo.com/v3/smtp/email",
            {
                "sender": {"name": _clean_header_name(from_name) or "ProEduServ", "email": sender_email},
                "replyTo": {"name": reply_to_hdr_name, "email": reply_to_email},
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
        custom_from = (from_email or "").strip()
        env_resend_sender = os.getenv("RESEND_FROM_EMAIL", "").strip()
        _free_domains_r = ("@gmail.com", "@yahoo.com", "@outlook.com", "@hotmail.com")
        _env_r_domain = bool(env_resend_sender and "@" in env_resend_sender and not env_resend_sender.lower().endswith(_free_domains_r))
        if _env_r_domain and (not custom_from or custom_from.lower() in ("noreply@proeduserv.com", "noreply@proeduserv.in") or custom_from.lower().endswith(_free_domains_r)):
            sender_email = env_resend_sender
        elif custom_from and custom_from.lower() not in ("noreply@proeduserv.com", "noreply@proeduserv.in"):
            sender_email = custom_from
        else:
            sender_email = (
                env_resend_sender
                or os.getenv("DEFAULT_FROM_EMAIL", "").strip()
                or "onboarding@resend.dev"
            )
        explicit_rt_r = _format_reply_to_header(reply_to, reply_to_name)
        resend_reply_to = (
            explicit_rt_r
            or (custom_from if custom_from and "@" in custom_from and custom_from.lower() not in ("noreply@proeduserv.com", "noreply@proeduserv.in") else "")
            or sender_email
        )
        clean_fn_r = _clean_header_name(from_name) or "ProEduServ"
        formatted = f"{clean_fn_r} <{sender_email}>" if "<" not in sender_email else sender_email
        ok, info = _http_post_json(
            "https://api.resend.com/emails",
            {
                "from": formatted,
                "reply_to": resend_reply_to,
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
            "from_name": _clean_header_name(from_name) or "ProEduServ",
            "from_email": (from_email or "").strip(),
            "reply_to": _clean_header_value(reply_to) if reply_to and "@" in reply_to else (from_email or "").strip(),
            "reply_to_name": _clean_header_name(reply_to_name),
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
    reply_to_header: str = "",
) -> None:
    from email.utils import formatdate, make_msgid
    _fallback_reply = formatted_from.split("<", 1)[1].split(">", 1)[0].strip() if "<" in formatted_from else formatted_from
    _reply_addr = _clean_header_value(reply_to_header) if reply_to_header and "@" in reply_to_header else _fallback_reply
    msg = EmailMultiAlternatives(
        subject=subject,
        body=plain_text,
        from_email=formatted_from,
        to=[recipient],
        reply_to=[_reply_addr] if "@" in _reply_addr else None,
        headers={"Date": formatdate(localtime=True), "Message-ID": make_msgid(domain=_reply_addr.split("@")[-1] if "@" in _reply_addr else "proeduserv.com")},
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


def send_portal_email(
    recipient: str,
    subject: str,
    body_html: str,
    template_slug: str = "",
    extra_console_note: str = "",
    from_email_override: str = "",
    reply_to: str = "",
    reply_to_name: str = "",
    from_name_override: str = "",
) -> tuple[bool, str]:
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

    from_name = _clean_header_name(from_name_override) or (cfg.from_name if cfg and cfg.from_name else "ProEduServ").strip()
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

    body_html = _apply_site_url(apply_email_logo(body_html or "", addrs.get("logo_url", "")), addrs.get("site_url", "https://pro-edu-serv-one.vercel.app"))
    plain_text = _html_to_plain_text(body_html or "", subject)

    # 1. Try HTTPS Port 443 provider first (Brevo / Resend / Google Apps Script Webhook)
    https_result = _send_via_https_provider(
        recipient=recipient,
        subject=subject,
        body_html=body_html,
        plain_text=plain_text,
        from_name=from_name,
        from_email=from_email,
        template_slug=template_slug,
        reply_to=reply_to,
        reply_to_name=reply_to_name,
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
                reply_to_header=_format_reply_to_header(reply_to, reply_to_name),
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



# ---------------------------------------------------------------------------
# Institution Resolver (Prevents BoardingSchool vs College Numeric ID Collision)
# ---------------------------------------------------------------------------
def resolve_institution(sid=None, slug: str = "", name: str = "", kind: str = ""):
    """
    Safely resolve (obj, resolved_kind) across BoardingSchool and College without
    numeric PK collision (e.g., BoardingSchool #12 vs College #12).
    """
    from colleges.models import BoardingSchool, College

    clean_kind = str(kind or "").strip().lower()
    clean_slug = str(slug or "").strip()
    clean_name = str(name or "").strip()
    try:
        clean_id = int(sid) if sid not in (None, "", 0, "0") else None
    except (TypeError, ValueError):
        clean_id = None

    def _name_matches(obj_name: str, target: str) -> bool:
        if not obj_name or not target:
            return False
        a = re.sub(r"\s+", " ", obj_name.strip().lower())
        b = re.sub(r"\s+", " ", target.strip().lower())
        return a == b or (len(b) >= 5 and (b in a or a in b))

    # 1. Explicit kind check first
    if clean_kind in ("boarding", "boarding_school", "school"):
        if clean_slug:
            bs = BoardingSchool.objects.filter(slug=clean_slug).first()
            if bs:
                return bs, "boarding_school"
        if clean_id:
            bs = BoardingSchool.objects.filter(id=clean_id).first()
            if bs and (not clean_name or _name_matches(bs.name, clean_name)):
                return bs, "boarding_school"
        if clean_name:
            bs = BoardingSchool.objects.filter(name__iexact=clean_name).first() or BoardingSchool.objects.filter(name__icontains=clean_name).first()
            if bs:
                return bs, "boarding_school"
        if clean_id:
            bs = BoardingSchool.objects.filter(id=clean_id).first()
            if bs:
                return bs, "boarding_school"

    if clean_kind in ("college", "engineering", "management"):
        if clean_slug:
            col = College.objects.filter(slug=clean_slug).first()
            if col:
                return col, "college"
        if clean_id:
            col = College.objects.filter(id=clean_id).first()
            if col and (not clean_name or _name_matches(col.name, clean_name)):
                return col, "college"
        if clean_name:
            col = College.objects.filter(name__iexact=clean_name).first() or College.objects.filter(name__icontains=clean_name).first()
            if col:
                return col, "college"
        if clean_id:
            col = College.objects.filter(id=clean_id).first()
            if col:
                return col, "college"

    # 2. Exact slug match (globally unique per table)
    if clean_slug:
        bs = BoardingSchool.objects.filter(slug=clean_slug).first()
        col = College.objects.filter(slug=clean_slug).first()
        if bs and not col:
            return bs, "boarding_school"
        if col and not bs:
            return col, "college"
        if bs and col:
            if clean_name and _name_matches(bs.name, clean_name):
                return bs, "boarding_school"
            return col, "college"

    # 3. ID match disambiguated by name
    bs_by_id = BoardingSchool.objects.filter(id=clean_id).first() if clean_id else None
    col_by_id = College.objects.filter(id=clean_id).first() if clean_id else None

    if clean_name:
        if bs_by_id and _name_matches(bs_by_id.name, clean_name):
            return bs_by_id, "boarding_school"
        if col_by_id and _name_matches(col_by_id.name, clean_name):
            return col_by_id, "college"
        bs_by_name = BoardingSchool.objects.filter(name__iexact=clean_name).first()
        if bs_by_name:
            return bs_by_name, "boarding_school"
        col_by_name = College.objects.filter(name__iexact=clean_name).first()
        if col_by_name:
            return col_by_name, "college"
        bs_like = BoardingSchool.objects.filter(name__icontains=clean_name).first()
        if bs_like:
            return bs_like, "boarding_school"
        col_like = College.objects.filter(name__icontains=clean_name).first()
        if col_like:
            return col_like, "college"

    if col_by_id:
        return col_by_id, "college"
    if bs_by_id:
        return bs_by_id, "boarding_school"
    return None, clean_kind or "college"


def resolve_linked_institution(acc):
    """Resolve the exact linked BoardingSchool or College for a PortalAccount."""
    if not acc:
        return None, "college"
    from .models import PendingChangeRequest

    latest_req = (
        PendingChangeRequest.objects.filter(owner=acc)
        .exclude(institution_kind="")
        .order_by("-created_at")
        .first()
    )
    hint_kind = ""
    if latest_req and latest_req.institution_kind in ("boarding_school", "college"):
        hint_kind = latest_req.institution_kind
    return resolve_institution(
        sid=acc.linked_school_id,
        name=acc.institution_name or "",
        kind=hint_kind,
    )


# ---------------------------------------------------------------------------
# Branded ProEduServ HTML Email Shell
# ---------------------------------------------------------------------------
def render_branded_email(
    badge: str,
    title: str,
    subtitle: str,
    body_html: str,
    cta_text: str = "",
    cta_url: str = "https://pro-edu-serv.vercel.app",
    accent: str = "#ea580c",
) -> str:
    cta_block = ""
    if cta_text and cta_url:
        cta_block = (
            '<div style="margin:26px 0 8px;text-align:center;">'
            f'<a href="{cta_url}" style="display:inline-block;background:linear-gradient(90deg,#430d6e,{accent});'
            'color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:999px;">'
            f"{cta_text}</a></div>"
        )
    return (
        '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f5f0fb;font-family:Arial,Helvetica,sans-serif;color:#1e1b2e;">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f0fb;padding:28px 12px;">'
        '<tr><td align="center">'
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e7dcf5;box-shadow:0 8px 28px rgba(67,13,110,0.08);">'
        '<tr><td style="background:linear-gradient(135deg,#2d0a4e 0%,#4b1a7a 60%,#6b21a8 100%);padding:26px 30px;color:#ffffff;">'
        '<div style="font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#fdba74;">ProEduServ · Verified Education Portal</div>'
        f'<div style="display:inline-block;margin-top:10px;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);border-radius:999px;padding:4px 12px;font-size:11px;font-weight:700;color:#ffffff;">{badge}</div>'
        f'<h1 style="margin:12px 0 6px;font-size:22px;line-height:1.3;color:#ffffff;font-weight:800;">{title}</h1>'
        f'<p style="margin:0;font-size:13px;line-height:1.5;color:#e9d5ff;">{subtitle}</p>'
        '</td></tr>'
        f'<tr><td style="padding:26px 30px;font-size:14px;line-height:1.65;color:#334155;">{body_html}{cta_block}</td></tr>'
        '<tr><td style="background:#faf7fc;border-top:1px solid #ede4f7;padding:18px 30px;text-align:center;font-size:12px;color:#64748b;">'
        '<div style="font-weight:700;color:#430d6e;">ProEduServ Admissions &amp; Institution Support</div>'
        '<div style="margin-top:4px;">Verified Boarding Schools, Engineering &amp; Management Colleges across India</div>'
        '<div style="margin-top:6px;"><a href="https://pro-edu-serv.vercel.app" style="color:#ea580c;text-decoration:none;font-weight:600;">pro-edu-serv.vercel.app</a></div>'
        '</td></tr></table></td></tr></table></body></html>'
    )


def _proeduserv_branded_templates():
    return [
        (
            "otp",
            "otp",
            "parent",
            "Email OTP Verification",
            "ProEduServ Verification Code: {{otp}}",
            render_branded_email(
                "EMAIL VERIFICATION",
                "Your 6-Digit Verification Code",
                "Use this one-time password to verify your email address on ProEduServ.",
                '<p style="margin:0 0 14px;">Hello,</p>'
                '<p style="margin:0 0 16px;">Enter the 6-digit verification code below to continue your registration or request:</p>'
                '<div style="margin:20px 0;padding:18px;background:#faf5ff;border:2px dashed #7c3aed;border-radius:14px;text-align:center;">'
                '<span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#430d6e;font-family:monospace;">{{otp}}</span>'
                '</div>'
                '<p style="margin:0;font-size:12px;color:#64748b;">This OTP is valid for <strong>10 minutes</strong>. Do not share this code with anyone.</p>',
                "",
                "",
            ),
            ["otp", "email"],
        ),
        (
            "user_registration_parent",
            "user_registration",
            "parent",
            "Parent Registration Congratulations",
            "Congratulations {{name}}! Welcome to ProEduServ",
            render_branded_email(
                "ACCOUNT READY",
                "Congratulations, {{name}}!",
                "Your ProEduServ Parent & Student account is now active.",
                '<p style="margin:0 0 14px;">Dear <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Congratulations on creating your ProEduServ account! You now have full access to verified fees, rankings, reviews, and direct institution enquiries.</p>'
                '<div style="background:#faf7fc;border-left:4px solid #ea580c;border-radius:10px;padding:14px 16px;margin:16px 0;">'
                '<div style="font-weight:700;color:#430d6e;margin-bottom:6px;">What you can do right now:</div>'
                '<ul style="margin:0;padding-left:18px;font-size:13px;color:#475569;">'
                '<li>Shortlist your favourite boarding schools &amp; colleges</li>'
                '<li>Write verified parent &amp; student reviews</li>'
                '<li>Track all your admission enquiries in one dashboard</li>'
                '</ul></div>',
                "Open Parent Dashboard",
                "https://pro-edu-serv.vercel.app/parent",
            ),
            ["name", "email"],
        ),
        (
            "user_registration_school",
            "user_registration",
            "school",
            "School Owner Registration Pending Approval",
            "Registration Received (Pending Admin Approval) — {{institution}}",
            render_branded_email(
                "STAGE 1 & 2 PENDING",
                "Registration Received for {{institution}}",
                "Your Institution Owner account is currently under Super Admin review.",
                '<p style="margin:0 0 14px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Thank you for registering <strong>{{institution}}</strong> on ProEduServ. Our verification team reviews every partner in two steps:</p>'
                '<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:14px 16px;margin:16px 0;">'
                '<p style="margin:0 0 6px;font-size:13px;"><strong>Step 1 — Owner Account Approval:</strong> Pending Super Admin verification.</p>'
                '<p style="margin:0;font-size:13px;"><strong>Step 2 — School Listing Approval:</strong> Once verified, your school profile will be linked &amp; published live.</p>'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">You will receive separate confirmation emails as soon as the Super Admin approves your Owner account and your School listing.</p>',
                "View Owner Portal Status",
                "https://pro-edu-serv.vercel.app/school",
            ),
            ["name", "institution", "email"],
        ),
        (
            "owner_approved_school",
            "owner_approved",
            "school",
            "Owner Account Approved (Stage 1)",
            "Owner Account Approved — {{name}} | ProEduServ",
            render_branded_email(
                "STAGE 1 APPROVED",
                "Your Owner Profile is Approved!",
                "Welcome aboard as a verified ProEduServ institution representative.",
                '<p style="margin:0 0 14px;">Congratulations <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Your Institution Owner account for <strong>{{institution}}</strong> has been <strong>approved by the Super Admin</strong>.</p>'
                '<div style="background:#ecfdf5;border-left:4px solid #10b981;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;color:#065f46;">'
                '<strong>Admin Note:</strong> {{reason}}'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">Next Step: Once your School Listing claim/profile is also approved by the Super Admin, you will receive a separate School Approval confirmation email.</p>',
                "Open Institution Dashboard",
                "https://pro-edu-serv.vercel.app/school",
                "#10b981",
            ),
            ["name", "institution", "reason"],
        ),
        (
            "admin_approval_school",
            "admin_approval",
            "school",
            "School Listing Approved (Stage 2)",
            "Congratulations! {{institution}} is Approved & Live on ProEduServ",
            render_branded_email(
                "SCHOOL APPROVED & LIVE",
                "{{institution}} is Now Approved!",
                "Your institution listing has been verified and linked to your Owner Portal.",
                '<p style="margin:0 0 14px;">Congratulations <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Your school/institution submission for <strong>{{institution}}</strong> has been <strong>approved by the ProEduServ Super Admin</strong> and is now linked &amp; live.</p>'
                '<div style="background:#ecfdf5;border-left:4px solid #10b981;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;color:#065f46;">'
                '<strong>Admin Note:</strong> {{reason}}'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">You can now manage fees, gallery photos, incoming parent enquiries, and respond to parent reviews directly from your dashboard.</p>',
                "Manage Your Institution",
                "https://pro-edu-serv.vercel.app/school",
                "#10b981",
            ),
            ["name", "institution", "reason"],
        ),
        (
            "admin_rejection_school",
            "admin_rejection",
            "school",
            "School / Owner Submission Rejected",
            "Action Required: Update on {{institution}} | ProEduServ",
            render_branded_email(
                "ACTION REQUIRED",
                "Update on Your Submission for {{institution}}",
                "Our verification team needs a quick update before approving.",
                '<p style="margin:0 0 14px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Your submission for <strong>{{institution}}</strong> could not be approved at this time.</p>'
                '<div style="background:#fef2f2;border-left:4px solid #ef4444;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;color:#991b1b;">'
                '<strong>Reason:</strong> {{reason}}'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">Please log in to your Owner Dashboard to update your details or reply to this email for support.</p>',
                "Review in Owner Portal",
                "https://pro-edu-serv.vercel.app/school",
                "#dc2626",
            ),
            ["name", "institution", "reason"],
        ),
        (
            "user_registration_lead",
            "enquiry_submitted",
            "parent",
            "Admission Enquiry Confirmation (Parent)",
            "Enquiry Sent to {{institution}} — ProEduServ",
            render_branded_email(
                "ENQUIRY CONFIRMED",
                "Your Enquiry for {{institution}} is Sent!",
                "The admissions office has received your request.",
                '<p style="margin:0 0 14px;">Dear <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Thank you for submitting an admission enquiry for <strong>{{institution}}</strong> on ProEduServ.</p>'
                '<div style="background:#faf7fc;border:1px solid #e7dcf5;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:13px;">'
                '<p style="margin:0 0 6px;"><strong>Institution:</strong> {{institution}}</p>'
                '<p style="margin:0 0 6px;"><strong>Student / Class:</strong> {{child_name}} ({{class_name}})</p>'
                '<p style="margin:0;"><strong>City:</strong> {{city}}</p>'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">You can track responses and updates anytime inside your Parent Dashboard.</p>',
                "Track My Enquiries",
                "https://pro-edu-serv.vercel.app/parent",
            ),
            ["name", "institution", "child_name", "class_name", "city", "email"],
        ),
        (
            "enquiry_submitted_school",
            "enquiry_submitted",
            "school",
            "New Admission Enquiry Alert (School)",
            "New Admission Enquiry for {{institution}} ({{class_name}})",
            render_branded_email(
                "NEW ADMISSION LEAD",
                "New Parent Enquiry for {{institution}}",
                "A prospective family has enquired about admissions.",
                '<p style="margin:0 0 14px;">Hello <strong>{{institution}}</strong> Team,</p>'
                '<p style="margin:0 0 14px;">You have received a new admission enquiry on ProEduServ:</p>'
                '<div style="background:#fff7ed;border-left:4px solid #ea580c;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;">'
                '<p style="margin:0 0 6px;"><strong>Parent:</strong> {{name}}</p>'
                '<p style="margin:0 0 6px;"><strong>Student / Class:</strong> {{child_name}} ({{class_name}})</p>'
                '<p style="margin:0;"><strong>City:</strong> {{city}}</p>'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">Log in to your Institution Dashboard to unlock and respond to this lead.</p>',
                "View Lead in Dashboard",
                "https://pro-edu-serv.vercel.app/school",
            ),
            ["name", "institution", "child_name", "class_name", "city", "email"],
        ),
        (
            "shortlist_added_parent",
            "shortlist_added",
            "parent",
            "Institution Shortlisted Confirmation",
            "Shortlisted: {{institution}} saved to your ProEduServ list",
            render_branded_email(
                "SHORTLIST SAVED",
                "You Shortlisted {{institution}}",
                "Compare fees, ratings, and facilities side-by-side anytime.",
                '<p style="margin:0 0 14px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;"><strong>{{institution}}</strong> ({{city}}) has been saved to your ProEduServ Shortlist.</p>'
                '<p style="margin:0;font-size:13px;color:#475569;">Visit your Parent Dashboard to compare shortlisted campuses or request direct admission info.</p>',
                "View My Shortlist",
                "https://pro-edu-serv.vercel.app/parent",
            ),
            ["name", "institution", "city", "email"],
        ),
        (
            "review_submitted_parent",
            "review_submitted",
            "parent",
            "Review Submitted Thank You (Parent)",
            "Thank you for reviewing {{institution}} on ProEduServ!",
            render_branded_email(
                "REVIEW RECEIVED",
                "Thank You for Your Review!",
                "Your feedback helps thousands of families choose the right campus.",
                '<p style="margin:0 0 14px;">Dear <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Thank you for sharing your <strong>{{rating}}★ review</strong> for <strong>{{institution}}</strong>.</p>'
                '<div style="background:#faf7fc;border-left:4px solid #7c3aed;border-radius:10px;padding:14px 16px;margin:16px 0;font-size:13px;color:#334155;">'
                '&ldquo;{{review_text}}&rdquo;'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">Our moderation team is reviewing it and it will appear live on the website shortly.</p>',
                "Visit ProEduServ",
                "https://pro-edu-serv.vercel.app/parent",
            ),
            ["name", "institution", "rating", "review_text", "email"],
        ),
        (
            "review_submitted_admin",
            "review_submitted",
            "admin",
            "New Review Pending Moderation (Admin)",
            "New {{rating}}★ Review Pending Approval: {{institution}}",
            render_branded_email(
                "MODERATION NEEDED",
                "New Parent Review for {{institution}}",
                "Submitted by {{name}} ({{email}}) — awaiting Super Admin approval.",
                '<p style="margin:0 0 12px;"><strong>Institution:</strong> {{institution}}</p>'
                '<p style="margin:0 0 12px;"><strong>Rating:</strong> {{rating}} / 5 ★</p>'
                '<div style="background:#faf7fc;border:1px solid #e7dcf5;border-radius:10px;padding:14px;font-size:13px;">{{review_text}}</div>',
                "Moderate in Super Admin",
                "https://pro-edu-serv.vercel.app/super-admin?tab=reviews-activity",
            ),
            ["name", "institution", "rating", "review_text", "email"],
        ),
        (
            "counsellor_request_parent",
            "counsellor_request",
            "parent",
            "Free Counselling Request Confirmation",
            "Your Free Admission Counselling Request is Confirmed — ProEduServ",
            render_branded_email(
                "COUNSELLING CONFIRMED",
                "We Received Your Counselling Request!",
                "A senior ProEduServ admission counsellor will reach out shortly.",
                '<p style="margin:0 0 14px;">Dear <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Thank you for requesting 1-on-1 free admission counselling on ProEduServ. Here is a summary of your request:</p>'
                '<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:13px;">'
                '<p style="margin:0 0 6px;"><strong>Interest / Stream:</strong> {{interest}}</p>'
                '<p style="margin:0 0 6px;"><strong>Preferred City:</strong> {{city}}</p>'
                '<p style="margin:0;"><strong>Phone:</strong> {{phone}}</p>'
                '</div>'
                '<p style="margin:0;font-size:13px;color:#475569;">Our expert counsellor will call you with verified fee structures, eligibility guidance, and shortlisted campuses.</p>',
                "Explore Top Institutions",
                "https://pro-edu-serv.vercel.app",
            ),
            ["name", "interest", "city", "phone", "email"],
        ),
        (
            "counsellor_request_admin",
            "counsellor_request",
            "admin",
            "New Counsellor Callback Request (Admin)",
            "New Counselling Lead: {{name}} ({{interest}})",
            render_branded_email(
                "NEW COUNSELLING LEAD",
                "Callback Requested by {{name}}",
                "A student/parent requested free admission counselling.",
                '<div style="background:#faf7fc;border:1px solid #e7dcf5;border-radius:12px;padding:14px 16px;font-size:13px;">'
                '<p style="margin:0 0 6px;"><strong>Name:</strong> {{name}}</p>'
                '<p style="margin:0 0 6px;"><strong>Phone:</strong> {{phone}}</p>'
                '<p style="margin:0 0 6px;"><strong>Email:</strong> {{email}}</p>'
                '<p style="margin:0 0 6px;"><strong>Interest:</strong> {{interest}}</p>'
                '<p style="margin:0 0 6px;"><strong>City:</strong> {{city}}</p>'
                '<p style="margin:0;"><strong>Message:</strong> {{message}}</p>'
                '</div>',
                "Open Super Admin Leads",
                "https://pro-edu-serv.vercel.app/super-admin",
            ),
            ["name", "phone", "email", "interest", "city", "message"],
        ),
        (
            "user_registration_admin",
            "user_registration",
            "admin",
            "New Registration Alert (Admin)",
            "New Registration Requires Review: {{institution}}",
            render_branded_email(
                "ADMIN ALERT",
                "New Registration: {{institution}}",
                "Submitted by {{name}} ({{email}}).",
                '<div style="background:#faf7fc;border:1px solid #e7dcf5;border-radius:12px;padding:14px 16px;font-size:13px;">'
                '<p style="margin:0 0 6px;"><strong>Name:</strong> {{name}}</p>'
                '<p style="margin:0 0 6px;"><strong>Email:</strong> {{email}}</p>'
                '<p style="margin:0;"><strong>Institution / Role:</strong> {{institution}}</p>'
                '</div>',
                "Review in Super Admin",
                "https://pro-edu-serv.vercel.app/super-admin?tab=approvals",
            ),
            ["name", "institution", "email"],
        ),
        (
            "plan_purchase_school",
            "plan_purchase",
            "school",
            "School Plan Activated",
            "ProEduServ Plan Activated: {{plan_name}}",
            render_branded_email(
                "PLAN ACTIVATED",
                "{{plan_name}} is Now Active!",
                "Your lead credits and featured benefits are ready to use.",
                '<p style="margin:0 0 14px;">Congratulations <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">Your <strong>{{plan_name}}</strong> subscription for <strong>{{institution}}</strong> is now active in your Institution Dashboard.</p>',
                "Open Institution Dashboard",
                "https://pro-edu-serv.vercel.app/school",
                "#10b981",
            ),
            ["name", "institution", "plan_name"],
        ),
    ]




def _pe_email_wrap(
    badge: str,
    title: str,
    subtitle: str,
    body_html: str,
    cta_label: str = "",
    cta_url: str = "",
    accent: str = "#ea580c",
) -> str:
    return render_branded_email(
        badge,
        title,
        subtitle,
        body_html,
        cta_text=cta_label,
        cta_url=cta_url,
        accent=accent,
    )


def ensure_workflow_email_templates():
    """Ensure all registration, approval, action-OTP, school-edit diff, and plan-payment templates exist."""
    workflow_tpls = [
        (
            "action_otp_school",
            "action_otp",
            "school",
            "Action Security OTP (Edit School / Plan Payment)",
            "ProEduServ Verification Code ({action_label}): {{otp}}",
            _pe_email_wrap(
                "Security Verification",
                "Verify Your Action: {{action_label}}",
                "Complete 6-digit Email OTP verification to continue.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 14px;">We received a request to <strong>{{action_label}}</strong> for <strong>{{institution}}</strong>. Enter this 6-digit code to authorize:</p>'
                '<div style="margin:18px 0;text-align:center;"><span style="display:inline-block;padding:14px 28px;background:#faf5ff;border:2px dashed #6b21a8;border-radius:14px;font-size:32px;font-weight:800;letter-spacing:8px;color:#430d6e;font-family:monospace;">{{otp}}</span></div>'
                '<p style="margin:0;font-size:12.5px;color:#64748b;">Valid for 10 minutes. Never share this code with anyone.</p>',
            ),
            ["name", "institution", "action_label", "otp"],
        ),
        (
            "school_edit_submitted_admin",
            "school_edit_submitted",
            "admin",
            "Admin Alert: School Content Changed (With Diff)",
            "School Content Edited: {{institution}} — Review & Approve | ProEduServ",
            _pe_email_wrap(
                "Admin Action Required",
                "School Details Updated — Review Changes",
                "Owner verified Email OTP and submitted content updates.",
                '<p style="margin:0 0 12px;">Hello Admin,</p>'
                '<p style="margin:0 0 12px;"><strong>{{name}}</strong> ({{user_email}}) verified their Email OTP and edited details for <strong>{{institution}}</strong> ({{changed_count}} field(s) changed).</p>'
                '{{diff_html}}'
                '<p style="margin:12px 0 0;font-size:12.5px;color:#64748b;">Public listing remains unchanged until you click Approve in Super Admin.</p>',
                cta_label="Review & Approve Changes in Super Admin",
                cta_url="{{admin_url}}",
            ),
            ["name", "user_email", "institution", "changed_count", "diff_html"],
        ),
        (
            "school_edit_submitted_school",
            "school_edit_submitted",
            "school",
            "School Details Edit Submitted (Owner Confirmation)",
            "Profile Changes Submitted for Review — {{institution}} | ProEduServ",
            _pe_email_wrap(
                "Edit Under Review",
                "Your Institution Changes Are Submitted",
                "Sent to Super Admin for verification.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Thank you for verifying your OTP. Your updated details for <strong>{{institution}}</strong> ({{changed_count}} field(s)) have been submitted to the ProEduServ Admin team.</p>'
                '<p style="margin:0;">You will receive an email as soon as Admin reviews and approves the changes.</p>',
                cta_label="Open School Dashboard",
                cta_url="{{dashboard_url}}",
            ),
            ["name", "institution", "changed_count"],
        ),
        (
            "user_registration_school",
            "user_registration",
            "school",
            "School Owner Verified — Please Login",
            "Thank You! Email Verified — Login to ProEduServ ({{institution}})",
            _pe_email_wrap(
                "Email Verified",
                "Thank You! Your Email Verification Is Complete",
                "Please log in to view your approval status.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Thank you for verifying your email for <strong>{{institution}}</strong> on ProEduServ! Your School Owner profile has been sent to our Super Admin for review.</p>'
                '<p style="margin:0 0 12px;">Click the button below to <strong>Log In</strong> to your account and check your review status.</p>',
                cta_label="Log In to Your Account",
                cta_url="{{login_url}}?role=school&mode=login",
            ),
            ["name", "institution", "email"],
        ),
        (
            "user_registration_parent",
            "user_registration",
            "parent",
            "Parent Verified — Please Login",
            "Thank You! Email Verified — Login to ProEduServ",
            _pe_email_wrap(
                "Email Verified",
                "Thank You! Your Email Verification Is Complete",
                "Your Parent & Student account is ready.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Thank you for verifying your email on ProEduServ! Please click the button below to <strong>Log In</strong> and explore verified schools &amp; colleges.</p>',
                cta_label="Log In to Your Account",
                cta_url="{{login_url}}?role=parent&mode=login",
            ),
            ["name", "email"],
        ),
        (
            "user_registration_admin",
            "user_registration",
            "admin",
            "Admin Alert: New Registration (Approve / Reject)",
            "New {{role}} Registered: {{name}} ({{institution}}) — Review & Approve | ProEduServ",
            _pe_email_wrap(
                "Admin Action Required",
                "New {{role}} Registration Received",
                "Email OTP verified — ready for Admin review.",
                '<p style="margin:0 0 12px;">Hello Admin,</p>'
                '<p style="margin:0 0 12px;">A new <strong>{{role}}</strong> has verified their email OTP and registered on ProEduServ:</p>'
                '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0;background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;">'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Name</td><td style="padding:8px 12px;">{{name}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">School / Institution</td><td style="padding:8px 12px;">{{institution}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Email</td><td style="padding:8px 12px;">{{user_email}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Mobile</td><td style="padding:8px 12px;">{{mobile}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">City / State</td><td style="padding:8px 12px;">{{city_state}}</td></tr>'
                '</table>',
                cta_label="Open Super Admin to Approve / Reject",
                cta_url="{{admin_url}}",
            ),
            ["role", "name", "institution", "user_email", "mobile", "city_state"],
        ),
        (
            "owner_approved_school",
            "owner_approved",
            "school",
            "Congratulations! School Administrator Approved",
            "Congratulations! You Are Now a Verified School Administrator — {{institution}} | ProEduServ",
            _pe_email_wrap(
                "Approved Administrator",
                "Congratulations! You Are Now a School Administrator",
                "Your ProEduServ School Owner profile has been approved.",
                '<p style="margin:0 0 12px;">Congratulations <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Your account for <strong>{{institution}}</strong> has been <strong>approved by our Admin team</strong>. You are now an authorized School Administrator on ProEduServ!</p>'
                '<p style="margin:0;">Log in to your dashboard to manage details, unlock leads, and activate plans.</p>',
                cta_label="Open School Dashboard",
                cta_url="{{dashboard_url}}",
            ),
            ["name", "institution", "reason"],
        ),
    ]
    # PES_WORKFLOW_V4_TEMPLATES
    workflow_tpls.extend([
        (
            "action_verified_school",
            "action_verified",
            "school",
            "Action OTP Verified Successfully (To School Owner)",
            "Verification Successful — {{action_label}} Submitted | ProEduServ",
            _pe_email_wrap(
                "Verified & Submitted",
                "Verification Successful!",
                "Your request has been submitted to Super Admin for approval.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Your 6-digit Email OTP verification for <strong>{{action_label}}</strong> (<strong>{{institution}}</strong>) was successful.</p>'
                '<p style="margin:0 0 12px;">{{summary_text}}</p>'
                '<p style="margin:0;">Our Super Admin team has been notified and will review your request shortly.</p>',
                cta_label="Open School Dashboard",
                cta_url="{{dashboard_url}}",
            ),
            ["name", "institution", "action_label", "summary_text"],
        ),
        (
            "admin_school_add_or_claim_admin",
            "admin_school_add_or_claim",
            "admin",
            "Admin Alert: New Institution Added or Claimed",
            "[Admin Approval] {{action_label}}: {{institution}} by {{owner_name}} | ProEduServ",
            _pe_email_wrap(
                "Admin Approval Required",
                "{{action_label}} Submitted",
                "Owner verified Email OTP — awaiting your review.",
                '<p style="margin:0 0 12px;">Hello Admin,</p>'
                '<p style="margin:0 0 12px;">Institution Owner <strong>{{owner_name}}</strong> ({{owner_email}}) verified their Email OTP and submitted a <strong>{{action_label}}</strong> request:</p>'
                '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0;background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;">'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Request Type</td><td style="padding:8px 12px;">{{action_label}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Institution</td><td style="padding:8px 12px;">{{institution}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">City / State</td><td style="padding:8px 12px;">{{city_state}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Details / Proof</td><td style="padding:8px 12px;">{{details}}</td></tr>'
                '</table>',
                cta_label="Open Super Admin Approvals",
                cta_url="{{admin_url}}",
            ),
            ["action_label", "owner_name", "owner_email", "institution", "city_state", "details"],
        ),
        (
            "admin_school_delete_request_admin",
            "admin_school_delete_request",
            "admin",
            "Admin Alert: Institution Deletion Request",
            "[Admin Approval] Deletion Request: {{institution}} by {{owner_name}} | ProEduServ",
            _pe_email_wrap(
                "Deletion Approval Required",
                "Institution Deletion Requested",
                "Owner verified Email OTP — final Admin approval required.",
                '<p style="margin:0 0 12px;">Hello Admin,</p>'
                '<p style="margin:0 0 12px;">Owner <strong>{{owner_name}}</strong> ({{owner_email}}) verified Email OTP and requested deletion of <strong>{{institution}}</strong>.</p>'
                '<p style="margin:0 0 12px;"><strong>Reason:</strong> {{reason}}</p>',
                cta_label="Review Deletion in Super Admin",
                cta_url="{{admin_url}}",
            ),
            ["owner_name", "owner_email", "institution", "reason"],
        ),
        (
            "enquiry_submitted_lead",
            "enquiry_submitted",
            "lead",
            "Lead Alert: New Parent Admission Enquiry",
            "[New Lead] {{name}} enquired for {{institution}} ({{class_name}}) | ProEduServ",
            _pe_email_wrap(
                "New Admission Lead",
                "New Parent Enquiry Received",
                "Follow up promptly with this prospective family.",
                '<p style="margin:0 0 12px;">Hello Admissions / Admin Team,</p>'
                '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0;background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;">'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Parent Name</td><td style="padding:8px 12px;">{{name}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Mobile</td><td style="padding:8px 12px;">{{mobile}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Email</td><td style="padding:8px 12px;">{{user_email}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Student / Class</td><td style="padding:8px 12px;">{{child_name}} ({{class_name}})</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Institution</td><td style="padding:8px 12px;">{{institution}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">City</td><td style="padding:8px 12px;">{{city}}</td></tr>'
                '</table>',
                cta_label="Open Leads in Super Admin",
                cta_url="{{admin_url}}",
            ),
            ["name", "mobile", "user_email", "child_name", "class_name", "institution", "city"],
        ),
        (
            "enquiry_submitted_admin",
            "enquiry_submitted",
            "admin",
            "Admin Alert: New Parent Admission Enquiry",
            "[New Lead] {{name}} enquired for {{institution}} ({{class_name}}) | ProEduServ",
            _pe_email_wrap(
                "New Admission Lead",
                "New Parent Enquiry Received",
                "A new parent lead has been captured on ProEduServ.",
                '<p style="margin:0 0 12px;">Hello Admin,</p>'
                '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0;background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;">'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Parent Name</td><td style="padding:8px 12px;">{{name}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Mobile</td><td style="padding:8px 12px;">{{mobile}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Email</td><td style="padding:8px 12px;">{{user_email}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Student / Class</td><td style="padding:8px 12px;">{{child_name}} ({{class_name}})</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Institution</td><td style="padding:8px 12px;">{{institution}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">City</td><td style="padding:8px 12px;">{{city}}</td></tr>'
                '</table>',
                cta_label="Open Super Admin Panel",
                cta_url="{{admin_url}}",
            ),
            ["name", "mobile", "user_email", "child_name", "class_name", "institution", "city"],
        ),
    ])
    # PES_PLAN_APPROVAL_V12_TEMPLATES
    workflow_tpls.extend([
        (
            "admin_plan_request_admin",
            "admin_plan_request",
            "admin",
            "Admin Alert: Plan Purchase Pending Approval",
            "[Plan Approval Required] {{plan_name}} (Rs. {{total_amount}}) — {{institution}} | ProEduServ",
            _pe_email_wrap(
                "Plan Approval Required",
                "New Plan Purchase Request Received",
                "Owner verified Email OTP — awaits Super Admin approval before activation.",
                '<p style="margin:0 0 12px;">Hello Admin,</p>'
                '<p style="margin:0 0 12px;">Institution Owner <strong>{{owner_name}}</strong> ({{owner_email}}) submitted a plan purchase request that is waiting for your approval:</p>'
                '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:12px 0;background:#faf5ff;border:1px solid #e9d5ff;border-radius:10px;">'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Institution</td><td style="padding:8px 12px;">{{institution}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Plan Requested</td><td style="padding:8px 12px;">{{plan_name}} (+{{leads_included}} Leads)</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Total Payable</td><td style="padding:8px 12px;">Rs. {{total_amount}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Payment Mode</td><td style="padding:8px 12px;">{{payment_mode}}</td></tr>'
                '<tr><td style="padding:8px 12px;font-weight:700;color:#430d6e;">Ref / UTR Note</td><td style="padding:8px 12px;">{{payment_note}}</td></tr>'
                '</table>',
                cta_label="Approve / Reject Plan in Super Admin",
                cta_url="{{admin_url}}",
            ),
            ["owner_name", "owner_email", "institution", "plan_name", "leads_included", "total_amount", "payment_mode", "payment_note"],
        ),
        (
            "plan_request_submitted_school",
            "plan_request_submitted",
            "school",
            "Plan Request Submitted (Pending Super Admin Approval)",
            "Plan Request Submitted: {{plan_name}} — Pending Admin Approval | ProEduServ",
            _pe_email_wrap(
                "Pending Admin Approval",
                "Your Plan Request Has Been Submitted",
                "Plan & lead credits will activate once Super Admin approves.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">We received your request for <strong>{{plan_name}}</strong> (Total: <strong>Rs. {{total_amount}}</strong>) for <strong>{{institution}}</strong>.</p>'
                '<p style="margin:0 0 12px;">Your request has been forwarded to our <strong>Super Admin</strong> team for verification. Lead credits and featured visibility will be activated only after Admin approval.</p>',
                cta_label="Check Status in Dashboard",
                cta_url="{{dashboard_url}}",
            ),
            ["name", "institution", "plan_name", "total_amount", "leads_included"],
        ),
        (
            "plan_approved_school",
            "plan_approved",
            "school",
            "Plan Approved & Activated (To School Owner)",
            "Approved & Active: {{plan_name}} (+{{leads_included}} Leads) — {{institution}} | ProEduServ",
            _pe_email_wrap(
                "Plan Approved",
                "Your Plan Is Now Active!",
                "Super Admin approved your subscription request.",
                '<p style="margin:0 0 12px;">Congratulations <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Super Admin has <strong>approved</strong> your <strong>{{plan_name}}</strong> request for <strong>{{institution}}</strong>. <strong>+{{leads_included}} Lead Credits</strong> are now live in your account.</p>'
                '<p style="margin:0 0 12px;"><strong>Admin Note:</strong> {{reason}}</p>',
                cta_label="Open School Dashboard",
                cta_url="{{dashboard_url}}",
            ),
            ["name", "institution", "plan_name", "leads_included", "reason"],
        ),
        (
            "plan_rejected_school",
            "plan_rejected",
            "school",
            "Plan Request Rejected (To School Owner)",
            "Plan Request Update: {{plan_name}} Not Approved — {{institution}} | ProEduServ",
            _pe_email_wrap(
                "Plan Request Rejected",
                "Your Plan Request Was Not Approved",
                "Please review Admin remarks below.",
                '<p style="margin:0 0 12px;">Hello <strong>{{name}}</strong>,</p>'
                '<p style="margin:0 0 12px;">Your request for <strong>{{plan_name}}</strong> for <strong>{{institution}}</strong> was <strong>not approved</strong> by Super Admin, so the plan has not been activated.</p>'
                '<p style="margin:0 0 12px;"><strong>Reason:</strong> {{reason}}</p>',
                cta_label="Open Plans & Billing",
                cta_url="{{dashboard_url}}",
            ),
            ["name", "institution", "plan_name", "reason"],
        ),
    ])
    for slug, ev, rt, name, subj, body, phs in workflow_tpls:
        EmailTemplate.objects.get_or_create(
            slug=slug,
            defaults={
                "event": ev,
                "receiver_type": rt,
                "name": name,
                "subject": subj,
                "body_html": body,
                "variables": phs,
            },
        )


def send_email(event: str, receiver_type: str, data: dict | None = None) -> tuple[bool, str]:
    """
    Common template-wise email dispatcher:
    1) Looks up EmailTemplate by (event, receiver_type) or slug fallback.
    2) Replaces {{placeholder}} / {placeholder} tokens from data.
    3) Reads From / To / Lead emails from Super Admin settings.
    4) Sends via SMTP & records EmailLog (sent / failed / console).
    """
    ensure_defaults()
    ensure_workflow_email_templates()
    payload = dict(data or {})
    _su = get_superadmin_email_addresses().get("site_url", "https://pro-edu-serv-one.vercel.app").rstrip("/")
    payload.setdefault("site_url", _su)
    payload.setdefault("login_url", f"{_su}/login")
    payload.setdefault("dashboard_url", f"{_su}/school")
    payload.setdefault("admin_url", f"{_su}/super-admin")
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
        # CRITICAL: Always route admin alerts to Super Admin configured To Email (never user's email!)
        recipient = (payload.get("admin_email") or addrs["to_email"]).strip()
    elif rt == "lead":
        recipient = (payload.get("lead_email") or addrs["lead_email"] or addrs["to_email"]).strip()
    else:
        recipient = (payload.get("email") or "").strip()

    slug_used = tpl.slug if tpl else f"{ev}_{rt}"
    reply_to_addr = _clean_header_value(payload.get("reply_to") or "")
    reply_to_disp = _clean_header_name(payload.get("reply_to_name") or "")
    from_name_ovr = _clean_header_name(payload.get("from_name_override") or "")
    official_from = (addrs["from_email"] or "noreply@proeduserv.com").strip()

    if ev in ("enquiry_submitted", "counsellor_request", "review_submitted"):
        if rt in ("school", "admin", "lead"):
            sender_email = _clean_header_value(payload.get("user_email") or payload.get("email") or "")
            sender_name = _clean_header_name(payload.get("name") or payload.get("parent_name") or "Parent / Student")
            if not reply_to_addr and "@" in sender_email and sender_email.lower() != "not provided":
                reply_to_addr = sender_email
                reply_to_disp = sender_name
            if not from_name_ovr:
                from_name_ovr = f"{sender_name} via ProEduServ"
            body = _inject_sender_attribution(
                body,
                sender_label=sender_name,
                sender_email=sender_email if "@" in sender_email else "",
                official_from_email=official_from,
                reply_to_email=reply_to_addr,
            )
        elif rt == "parent":
            inst_label = _clean_header_name(payload.get("institution") or "ProEduServ Admissions Desk")
            official_reply = _clean_header_value(payload.get("school_reply_email") or "")
            if not official_reply or "@" not in official_reply:
                official_reply = (addrs.get("to_email") or official_from).strip()
            if not reply_to_addr and "@" in official_reply:
                reply_to_addr = official_reply
                reply_to_disp = inst_label
            if not from_name_ovr:
                from_name_ovr = f"{inst_label} via ProEduServ" if payload.get("institution") else "ProEduServ Admissions"
            body = _inject_sender_attribution(
                body,
                sender_label=inst_label,
                sender_email=official_from,
                official_from_email=official_from,
                reply_to_email=reply_to_addr,
            )

    ok, info = send_portal_email(
        recipient=recipient,
        subject=subject,
        body_html=body,
        template_slug=slug_used,
        from_email_override=official_from,
        reply_to=reply_to_addr,
        reply_to_name=reply_to_disp,
        from_name_override=from_name_ovr,
    )
    # Also notify configured Lead Email when a lead event happens to an external lead
    if rt == "lead" and addrs["lead_email"] and addrs["lead_email"].lower() != recipient.lower():
        send_portal_email(
            recipient=addrs["lead_email"],
            subject=f"[Lead Copy] {subject}",
            body_html=body,
            template_slug=f"{slug_used}_copy",
            from_email_override=official_from,
            reply_to=reply_to_addr,
            reply_to_name=reply_to_disp,
            from_name_override=from_name_ovr,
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

    for slug, ev, rt, name, subj, body, vars_list in _proeduserv_branded_templates():
        existing = EmailTemplate.objects.filter(slug=slug).first()
        if not existing:
            EmailTemplate.objects.create(
                slug=slug, event=ev, receiver_type=rt, name=name, subject=subj, body_html=body, variables=vars_list
            )
        elif '<!DOCTYPE html>' not in (existing.body_html or ''):
            # Upgrade legacy plain-<p> defaults to branded HTML UI while keeping custom HTML untouched
            existing.event = ev
            existing.receiver_type = rt
            existing.name = name
            existing.subject = subj
            existing.body_html = body
            existing.variables = vars_list
            existing.save()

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
