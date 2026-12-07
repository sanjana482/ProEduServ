import base64
import os
import random
from datetime import timedelta

from django.conf import settings
from django.core.mail import EmailMultiAlternatives, get_connection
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


def send_portal_email(recipient: str, subject: str, body_html: str, template_slug: str = "", extra_console_note: str = "") -> tuple[bool, str]:
    """
    Single provider-agnostic email service built on Django SMTP (django.core.mail).
    Reads DB EmailConfig first, falling back to .env variables.
    If SMTP is not configured, prints to console (local testing) and logs it.
    """
    cfg = EmailConfig.objects.first()
    env_user = os.getenv("EMAIL_HOST_USER", "").strip()
    host = (cfg.host if cfg and cfg.host else os.getenv("EMAIL_HOST", "smtp.gmail.com" if env_user else "")).strip()
    port = cfg.port if cfg and cfg.port else int(os.getenv("EMAIL_PORT", "587"))
    username = (cfg.username if cfg and cfg.username else env_user).strip()
    password = decode_secret(cfg.password_encrypted) if cfg and cfg.password_encrypted else os.getenv("EMAIL_HOST_PASSWORD", "")
    use_tls = cfg.use_tls if cfg else os.getenv("EMAIL_USE_TLS", "True").lower() in ("true", "1", "yes")
    use_ssl = cfg.use_ssl if cfg else False
    from_name = (cfg.from_name if cfg and cfg.from_name else "ProEduServ").strip()
    from_email = (cfg.from_email if cfg and cfg.from_email else os.getenv("DEFAULT_FROM_EMAIL", "noreply@proeduserv.com")).strip()
    formatted_from = f"{from_name} <{from_email}>" if "<" not in from_email else from_email

    if not host or not username:
        # Localhost / unconfigured SMTP console fallback
        print(f"[ProEduServ SMTP Console] To: {recipient} | Subject: {subject} | {extra_console_note}")
        EmailLog.objects.create(
            recipient=recipient,
            subject=subject,
            template_slug=template_slug,
            status="console",
            error_message=extra_console_note or "SMTP not configured; printed to backend console.",
        )
        return True, "console"

    try:
        conn = get_connection(
            backend="django.core.mail.backends.smtp.EmailBackend",
            host=host,
            port=port,
            username=username,
            password=password,
            use_tls=use_tls,
            use_ssl=use_ssl,
            fail_silently=False,
        )
        msg = EmailMultiAlternatives(subject=subject, body=body_html, from_email=formatted_from, to=[recipient], connection=conn)
        msg.attach_alternative(body_html, "text/html")
        msg.send()
        EmailLog.objects.create(recipient=recipient, subject=subject, template_slug=template_slug, status="sent")
        return True, "sent"
    except Exception as exc:
        EmailLog.objects.create(
            recipient=recipient,
            subject=subject,
            template_slug=template_slug,
            status="failed",
            error_message=str(exc),
        )
        return False, str(exc)


def create_captcha_challenge():
    chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789"
    code = "".join(random.choice(chars) for _ in range(6))
    token = "".join(random.choice("abcdef0123456789") for _ in range(24))
    CaptchaChallenge.objects.create(
        token=token,
        answer=code,
        expires_at=timezone.now() + timedelta(minutes=10),
    )

    colors = ["#4a1272", "#6b21a8", "#ea580c", "#2d0a4e", "#7c3aed"]
    chars_svg = "".join(
        f'<text x="{16 + idx * 19}" y="{30 + random.randint(-4, 4)}" '
        f'transform="rotate({random.randint(-16, 16)} {16 + idx * 19} 30)" '
        f'font-family="monospace,serif" font-size="21" font-weight="800" fill="{colors[idx % len(colors)]}">{ch}</text>'
        for idx, ch in enumerate(code)
    )
    noise_lines = "".join(
        f'<path d="M4 {random.randint(6, 40)} Q{random.randint(40, 100)} {random.randint(4, 44)} 136 {random.randint(6, 40)}" '
        f'stroke="#c4b5fd" stroke-width="1.3" fill="none" opacity="0.85"/>'
        for _ in range(4)
    )
    dots = "".join(
        f'<circle cx="{random.randint(6, 134)}" cy="{random.randint(6, 42)}" r="1.2" fill="#9b8bb1" opacity="0.55"/>'
        for _ in range(18)
    )
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="48" viewBox="0 0 140 48">'
        '<defs><linearGradient id="capBg" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0%" stop-color="#f5eaff"/><stop offset="100%" stop-color="#fff7ed"/>'
        "</linearGradient></defs>"
        '<rect width="140" height="48" rx="24" fill="url(#capBg)" stroke="#fdba74" stroke-width="1.5"/>'
        f"{dots}{noise_lines}{chars_svg}</svg>"
    )
    return {"token": token, "svg": svg}


def verify_captcha_challenge(token: str, answer: str) -> bool:
    if not token or not answer:
        return False
    ch = CaptchaChallenge.objects.filter(token=token, expires_at__gt=timezone.now()).first()
    if not ch:
        return False
    ok = ch.answer.strip().lower() == answer.strip().lower()
    if ok:
        ch.delete()
    return ok


def send_otp_code(email: str, purpose: str = "register") -> tuple[bool, str, str]:
    email = email.strip().lower()
    # Cooldown check (30s)
    recent = OtpChallenge.objects.filter(
        email=email, purpose=purpose, created_at__gt=timezone.now() - timedelta(seconds=30)
    ).first()
    if recent:
        return False, "Please wait 30 seconds before requesting another OTP.", ""

    code = f"{random.randint(100000, 999999)}"
    OtpChallenge.objects.create(
        email=email,
        purpose=purpose,
        code=code,
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    tpl = EmailTemplate.objects.filter(slug="otp").first()
    subject = tpl.subject.replace("{otp}", code) if tpl else f"ProEduServ Verification Code: {code}"
    body = (
        tpl.body_html.replace("{otp}", code).replace("{email}", email)
        if tpl
        else f"<p>Your ProEduServ 6-digit verification code is <strong>{code}</strong>. Valid for 10 minutes.</p>"
    )
    ok, mode = send_portal_email(email, subject, body, template_slug="otp", extra_console_note=f"OTP={code}")
    return True, f"Verification code sent to {email}." + (f" (Console/Test OTP: {code})" if mode == "console" else ""), mode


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

    default_templates = [
        ("otp", "Email OTP Verification", "ProEduServ Verification Code: {otp}", "<p>Your ProEduServ OTP is <b>{otp}</b>. Valid for 10 minutes.</p>", ["otp", "email"]),
        ("popup_verify", "Entry Popup Verification", "Verify your ProEduServ Counselling Request", "<p>Your verification code is <b>{otp}</b>.</p>", ["otp", "name"]),
        ("approval", "Owner Change Approved", "Your ProEduServ Profile Update is Approved", "<p>Congratulations {name}, your changes for {institution} are now live.</p>", ["name", "institution"]),
        ("rejection", "Owner Change Rejected", "Action Required: ProEduServ Submission Update", "<p>Hello {name}, your request was not approved. Reason: {reason}</p>", ["name", "reason"]),
        ("ticket_reply", "Support Ticket Reply", "Update on Ticket #{ticket_no}", "<p>Hello {name}, our team replied: {reply}</p>", ["name", "ticket_no", "reply"]),
        ("welcome", "Welcome to ProEduServ", "Welcome to ProEduServ!", "<p>Welcome {name}! Your account is ready.</p>", ["name"]),
        ("password_reset", "Password Reset", "ProEduServ Password Reset Code", "<p>Use code <b>{otp}</b> to reset your password.</p>", ["otp"]),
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
