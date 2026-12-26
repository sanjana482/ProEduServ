import csv
import io
import json
import re
from datetime import timedelta

from django.contrib.auth import authenticate, get_user_model
from django.db.models import Count, Q
from django.http import HttpResponse
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import status
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from colleges.models import BoardingSchool, College, CounsellingLead
from .models import (
    AuditLog,
    ContentItem,
    CookieConsentRecord,
    Coupon,
    EmailConfig,
    EmailLog,
    EmailTemplate,
    EnquiryTicket,
    InstitutionEnquiry,
    InstitutionRank,
    LandingPageRecord,
    LandingVersionSnapshot,
    MasterDataItem,
    Notification,
    OtpChallenge,
    ParentReview,
    ParentShortlist,
    PaymentInvoice,
    PendingChangeRequest,
    PermissionRequest,
    Plan,
    PopupSubmission,
    PortalAccount,
    RedirectRule,
    SearchLog,
    SiteConfig,
    StaffPermission,
    Subscription,
    TicketReply,
    TrashItem,
    UserActivity,
    VersionSnapshot,
)
from .services import (
    create_captcha_challenge,
    create_snapshot,
    encode_secret,
    ensure_defaults,
    has_module_permission,
    log_audit,
    notify_user,
    send_otp_code,
    resolve_institution,
    resolve_linked_institution,
    send_email,
    send_portal_email,
    verify_captcha_challenge,
    verify_captcha_challenge_detailed,
    verify_otp_code,
)

User = get_user_model()


def _require_admin_perm(request, module: str, action: str):
    if not request.user or not request.user.is_authenticated:
        return Response({"error": "Authentication required."}, status=status.HTTP_401_UNAUTHORIZED)
    if not has_module_permission(request.user, module, action):
        return Response(
            {"error": f"Permission denied for {module}:{action}."},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None


def _jwt_for_user(user):
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


# ==============================================================================
# 1. PORTAL AUTH (CAPTCHA, OTP, REGISTER, LOGIN, PASSWORD RESET)
# ==============================================================================


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_captcha(request):
    ensure_defaults()
    resp = Response(create_captcha_challenge())
    resp["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    resp["Pragma"] = "no-cache"
    resp["Expires"] = "0"
    return resp


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_send_otp(request):
    email = (request.data.get("email") or "").strip().lower()
    purpose = request.data.get("purpose") or "register"
    cap_token = request.data.get("captchaToken") or ""
    cap_ans = request.data.get("captchaAnswer") or ""

    if not email or "@" not in email:
        return Response({"error": "Valid email address is required."}, status=400)
    if purpose in ("register", "parent_register", "school_register") and User.objects.filter(Q(username=email) | Q(email__iexact=email)).exists():
        return Response({"error": "This email is already registered. Please login instead."}, status=400)
    cap_ok, cap_err = verify_captcha_challenge_detailed(cap_token, cap_ans, consume=False)
    if not cap_ok:
        return Response({"error": cap_err or "Incorrect security CAPTCHA code.", "code": "captcha_invalid"}, status=400)

    ok, msg, mode = send_otp_code(email, purpose)
    if not ok:
        return Response({"error": msg}, status=429 if mode == "cooldown" else 502)
    verify_captcha_challenge_detailed(cap_token, cap_ans, consume=True)
    return Response({"ok": True, "message": msg, "mode": mode})


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_verify_otp(request):
    email = (request.data.get("email") or "").strip().lower()
    otp = (request.data.get("otp") or "").strip()
    ok, msg = verify_otp_code(email, otp)
    if not ok:
        return Response({"error": msg}, status=400)
    return Response({"ok": True, "verified": True, "message": msg})


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_parent_register(request):
    data = request.data
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    parent_name = (f"{(data.get('firstName') or '').strip()} {(data.get('lastName') or '').strip()}".strip() or (data.get("parentName") or "")).strip()
    student_name = (data.get("studentName") or "").strip()
    mobile = (data.get("mobile") or "").strip()

    if not email or len(password) < 6 or not parent_name:
        return Response({"error": "Name, email, and password (min 6 chars) are required."}, status=400)

    _purge_orphan_portal_user(email)
    if User.objects.filter(Q(username=email) | Q(email=email)).exists():
        return Response({"error": "An account with this email already exists."}, status=400)

    otp_val = (data.get("otp") or data.get("otpCode") or "").strip()
    if otp_val:
        ok_otp, otp_msg = verify_otp_code(email, otp_val)
        if not ok_otp:
            return Response({"error": otp_msg}, status=400)
    elif not OtpChallenge.objects.filter(email=email, is_verified=True, expires_at__gt=timezone.now()).exists():
        return Response({"error": "Please verify your 6-digit Email OTP before completing registration."}, status=400)

    user = User.objects.create_user(username=email, email=email, password=password, first_name=parent_name[:30])
    acc = PortalAccount.objects.create(
        user=user,
        role="parent",
        full_name=parent_name,
        student_name=student_name,
        email=email,
        mobile=mobile,
        looking_for_class=data.get("lookingForClass") or "Class 5",
        admission_type=data.get("admissionType") or "Boarding School",
        preferred_city=data.get("preferredCity") or "",
        preferred_board=data.get("preferredBoard") or "CBSE",
        status="approved",
        profile_completion=90,
    )
    access, refresh = _jwt_for_user(user)
    log_audit(request, "auth", "register", acc.id, f"Parent: {parent_name}")
    try:
        send_email("user_registration", "parent", {"name": parent_name, "email": email, "institution": "ProEduServ"})
        send_email("user_registration", "admin", {
            "role": "Parent / Student",
            "name": parent_name,
            "user_email": email,
            "mobile": mobile,
            "institution": f"Parent Registration ({data.get('admissionType') or 'School'})",
            "city_state": data.get("preferredCity") or "India",
        })
    except Exception as _mail_err:
        print(f"[ProEduServ parent register mail err] {_mail_err}")
    return Response(
        {
            "token": access,
            "refresh": refresh,
            "user": {
                "id": acc.id,
                "role": "parent",
                "name": acc.full_name,
                "studentName": acc.student_name,
                "email": acc.email,
                "mobile": acc.mobile,
                "profileCompletion": acc.profile_completion,
            },
        }
    )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_school_register(request):
    data = request.data
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    contact_person = (f"{(data.get('firstName') or '').strip()} {(data.get('lastName') or '').strip()}".strip() or (data.get("contactPerson") or "")).strip()
    institution_name = (data.get("institutionName") or "").strip()

    if not email or len(password) < 6 or not contact_person or not institution_name:
        return Response({"error": "Contact person, institution name, email, and password are required."}, status=400)
    _purge_orphan_portal_user(email)
    if User.objects.filter(Q(username=email) | Q(email=email)).exists():
        return Response({"error": "An account with this email already exists."}, status=400)

    otp_val = (data.get("otp") or data.get("otpCode") or "").strip()
    if otp_val:
        ok_otp, otp_msg = verify_otp_code(email, otp_val)
        if not ok_otp:
            return Response({"error": otp_msg}, status=400)
    elif not OtpChallenge.objects.filter(email=email, is_verified=True, expires_at__gt=timezone.now()).exists():
        return Response({"error": "Please verify your 6-digit Email OTP before completing registration."}, status=400)

    user = User.objects.create_user(username=email, email=email, password=password, first_name=contact_person[:30])
    selected_id = data.get("selectedSchoolId")
    acc = PortalAccount.objects.create(
        user=user,
        role="school",
        full_name=contact_person,
        designation=data.get("designation") or "",
        institution_name=institution_name,
        linked_school_id=selected_id,
        email=email,
        mobile=(data.get("mobile") or "").strip(),
        city=(data.get("city") or "").strip(),
        state=(data.get("state") or "").strip(),
        claim_proof=data.get("claimProof") or "",
        status="pending",
        school_link_status="pending_claim" if selected_id else "pending_new",
    )
    _matched_obj, _matched_kind = resolve_institution(
        sid=selected_id,
        name=institution_name,
        kind=(data.get("selectedSchoolKind") or data.get("institutionKind") or ""),
    )
    if _matched_obj:
        selected_id = _matched_obj.id
        acc.linked_school_id = _matched_obj.id
        acc.save(update_fields=["linked_school_id"])
    PendingChangeRequest.objects.create(
        owner=acc,
        institution_id=selected_id,
        institution_kind=_matched_kind if _matched_obj else (data.get("selectedSchoolKind") or "school"),
        request_type="claim_school" if selected_id else "new_school",
        title=f"{'Claim' if selected_id else 'New School'} Request: {institution_name}",
        old_data={},
        new_data={"institutionName": institution_name, "city": acc.city, "state": acc.state, "claimProof": acc.claim_proof},
        status="pending",
    )
    notify_user("", f"New School Owner Registration: {institution_name}", f"Submitted by {contact_person}", "approval", "/super-admin")
    notify_user(
        email,
        "Registration Pending Admin Approval",
        f"Your institution registration for {institution_name} has been sent to Super Admin and is currently pending approval.",
        "approval",
        "/school",
    )
    log_audit(request, "auth", "register", acc.id, f"School Owner: {institution_name}")
    try:
        send_email("user_registration", "school", {"name": contact_person, "email": email, "institution": institution_name})
        send_email("user_registration", "admin", {
            "role": "School / Institution Owner",
            "name": contact_person,
            "user_email": email,
            "mobile": acc.mobile or "",
            "institution": institution_name,
            "city_state": ", ".join([x for x in (acc.city, acc.state) if x]) or "India",
        })
    except Exception as _mail_err:
        print(f"[ProEduServ school register mail err] {_mail_err}")
    access, refresh = _jwt_for_user(user)
    return Response(
        {
            "token": access,
            "refresh": refresh,
            "user": {
                "id": acc.id,
                "role": "school",
                "name": acc.full_name,
                "institutionName": acc.institution_name,
                "email": acc.email,
                "mobile": acc.mobile,
                "status": acc.status,
                "schoolLinkStatus": acc.school_link_status,
            },
        }
    )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_login(request):
    identifier = (request.data.get("identifier") or "").strip()
    password = request.data.get("password") or ""
    role = request.data.get("role") or "parent"
    cap_token = request.data.get("captchaToken") or ""
    cap_ans = request.data.get("captchaAnswer") or ""

    if cap_token:
        cap_ok, cap_err = verify_captcha_challenge_detailed(cap_token, cap_ans, consume=True)
        if not cap_ok:
            return Response({"error": cap_err or "Incorrect security CAPTCHA code.", "code": "captcha_invalid"}, status=400)

    acc = PortalAccount.objects.filter(Q(email__iexact=identifier) | Q(mobile=identifier)).first()
    username = acc.user.username if acc and acc.user else identifier
    user = authenticate(username=username, password=password)
    if not user:
        return Response({"error": "Invalid credentials."}, status=401)
    if acc and acc.status == "suspended":
        return Response({"error": "Account suspended by administrator."}, status=403)

    access, refresh = _jwt_for_user(user)
    resolved_role = acc.role if acc else ("admin" if user.is_superuser else role)
    log_audit(request, "auth", "login", user.id, user.username)
    return Response(
        {
            "token": access,
            "refresh": refresh,
            "user": {
                "id": acc.id if acc else user.id,
                "role": resolved_role,
                "name": acc.full_name if acc else user.username,
                "institutionName": acc.institution_name if acc else "",
                "studentName": acc.student_name if acc else "",
                "email": user.email,
                "mobile": acc.mobile if acc else "",
                "status": acc.status if acc else "approved",
                "schoolLinkStatus": acc.school_link_status if acc else "none",
            },
        }
    )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_reset_password(request):
    email = (request.data.get("email") or "").strip().lower()
    otp = (request.data.get("otp") or "").strip()
    new_pw = request.data.get("newPassword") or ""
    ok, msg = verify_otp_code(email, otp)
    if not ok:
        return Response({"error": msg}, status=400)
    user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
    if not user:
        return Response({"error": "No account found with that email."}, status=404)
    user.set_password(new_pw)
    user.save()
    log_audit(request, "auth", "reset_password", user.id, email)
    return Response({"ok": True, "message": "Password updated successfully. Please sign in."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_change_password(request):
    cur = request.data.get("currentPassword") or ""
    new_pw = request.data.get("newPassword") or ""
    if not request.user.check_password(cur):
        return Response({"error": "Current password is incorrect."}, status=400)
    if len(new_pw) < 6:
        return Response({"error": "New password must be at least 6 characters."}, status=400)
    request.user.set_password(new_pw)
    request.user.save()
    log_audit(request, "auth", "change_password", request.user.id, request.user.username)
    return Response({"ok": True, "message": "Password updated successfully."})


# ==============================================================================
# 2. SUPER ADMIN OVERVIEW, TEAM & RBAC, APPROVALS, DUPLICATES, TICKETS
# ==============================================================================


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_overview(request):
    denied = _require_admin_perm(request, "overview", "view")
    if denied:
        return denied
    ensure_defaults()
    total_revenue = sum(float(inv.total_amount) for inv in PaymentInvoice.objects.filter(status="paid"))
    zero_searches = SearchLog.objects.filter(results_count=0).count()
    return Response(
        {
            "counts": {
                "colleges": College.objects.count(),
                "boarding_schools": BoardingSchool.objects.count(),
                "leads": CounsellingLead.objects.count(),
                "tickets_open": EnquiryTicket.objects.exclude(status="closed").count(),
                "pending_approvals": PendingChangeRequest.objects.filter(status="pending").count(),
                "subscriptions_active": Subscription.objects.filter(status="active").count(),
                "revenue_inr": round(total_revenue, 2),
                "portal_users": PortalAccount.objects.count(),
                "zero_result_searches": zero_searches,
                "permission_requests": PermissionRequest.objects.filter(status="pending").count(),
            },
            "recent_audits": [
                {
                    "id": a.id,
                    "actor": a.actor_name,
                    "module": a.module,
                    "action": a.action,
                    "label": a.object_label,
                    "created_at": a.created_at,
                }
                for a in AuditLog.objects.all()[:8]
            ],
        }
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_team(request):
    if request.method == "GET":
        denied = _require_admin_perm(request, "team", "view")
        if denied:
            return denied
        staff_users = User.objects.filter(is_staff=True).order_by("-date_joined")
        rows = []
        for u in staff_users:
            perms = {
                p.module: {
                    "view": p.can_view,
                    "create": p.can_create,
                    "edit": p.can_edit,
                    "delete": p.can_delete,
                    "approve": p.can_approve,
                    "export": p.can_export,
                    "revert": p.can_revert,
                }
                for p in StaffPermission.objects.filter(user=u)
            }
            rows.append(
                {
                    "id": u.id,
                    "username": u.username,
                    "email": u.email,
                    "is_superuser": u.is_superuser,
                    "is_active": u.is_active,
                    "last_login": u.last_login,
                    "permissions": perms,
                }
            )
        return Response({"results": rows})

    denied = _require_admin_perm(request, "team", "create")
    if denied:
        return denied
    username = (request.data.get("username") or "").strip()
    email = (request.data.get("email") or "").strip().lower()
    password = request.data.get("password") or "Staff@123"
    matrix = request.data.get("permissions") or {}
    if not username or not email:
        return Response({"error": "Username and email required."}, status=400)
    if User.objects.filter(username=username).exists():
        return Response({"error": "Username already exists."}, status=400)
    u = User.objects.create_user(username=username, email=email, password=password, is_staff=True)
    for mod, actions in matrix.items():
        StaffPermission.objects.create(
            user=u,
            module=mod,
            can_view=bool(actions.get("view", True)),
            can_create=bool(actions.get("create", False)),
            can_edit=bool(actions.get("edit", False)),
            can_delete=bool(actions.get("delete", False)),
            can_approve=bool(actions.get("approve", False)),
            can_export=bool(actions.get("export", False)),
            can_revert=bool(actions.get("revert", False)),
        )
    log_audit(request, "team", "create", u.id, username, new_value={"email": email, "matrix": matrix})
    return Response({"ok": True, "id": u.id})


@api_view(["POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_team_detail(request, user_id):
    u = User.objects.filter(id=user_id).first()
    if not u:
        return Response({"error": "User not found."}, status=404)
    if request.method == "DELETE":
        denied = _require_admin_perm(request, "team", "delete")
        if denied:
            return denied
        if u.is_superuser:
            return Response({"error": "Cannot delete main Super Admin."}, status=400)
        u.is_active = False
        u.save()
        log_audit(request, "team", "delete", u.id, u.username)
        return Response({"ok": True})

    denied = _require_admin_perm(request, "team", "edit")
    if denied:
        return denied
    matrix = request.data.get("permissions") or {}
    for mod, actions in matrix.items():
        StaffPermission.objects.update_or_create(
            user=u,
            module=mod,
            defaults={
                "can_view": bool(actions.get("view", True)),
                "can_create": bool(actions.get("create", False)),
                "can_edit": bool(actions.get("edit", False)),
                "can_delete": bool(actions.get("delete", False)),
                "can_approve": bool(actions.get("approve", False)),
                "can_export": bool(actions.get("export", False)),
                "can_revert": bool(actions.get("revert", False)),
            },
        )
    if "is_active" in request.data and not u.is_superuser:
        u.is_active = bool(request.data["is_active"])
        u.save()
    log_audit(request, "team", "edit", u.id, u.username, new_value={"matrix": matrix})
    return Response({"ok": True})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_permission_requests(request):
    if request.method == "GET":
        qs = PermissionRequest.objects.all().order_by("-created_at")
        return Response(
            {
                "results": [
                    {
                        "id": pr.id,
                        "staff_username": pr.staff_user.username,
                        "module": pr.module,
                        "requested_actions": pr.requested_actions,
                        "reason": pr.reason,
                        "status": pr.status,
                        "review_reason": pr.review_reason,
                        "created_at": pr.created_at,
                    }
                    for pr in qs
                ]
            }
        )
    pr = PermissionRequest.objects.create(
        staff_user=request.user,
        module=request.data.get("module") or "colleges",
        requested_actions=request.data.get("requested_actions") or ["edit"],
        reason=request.data.get("reason") or "",
    )
    notify_user("", f"Permission Request from {request.user.username}", f"Module: {pr.module}", "permission", "/super-admin")
    return Response({"ok": True, "id": pr.id})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_permission_request_decide(request, req_id):
    if not request.user.is_superuser:
        return Response({"error": "Only main Super Admin can decide permission requests."}, status=403)
    pr = PermissionRequest.objects.filter(id=req_id).first()
    if not pr:
        return Response({"error": "Not found."}, status=404)
    decision = request.data.get("decision")  # approve | reject
    reason = (request.data.get("reason") or "").strip()
    if not reason:
        return Response({"error": "Written reason is mandatory."}, status=400)
    pr.status = "approved" if decision == "approve" else "rejected"
    pr.reviewed_by = request.user
    pr.review_reason = reason
    pr.save()
    if pr.status == "approved":
        perm, _ = StaffPermission.objects.get_or_create(user=pr.staff_user, module=pr.module)
        for act in pr.requested_actions:
            if hasattr(perm, f"can_{act}"):
                setattr(perm, f"can_{act}", True)
        perm.save()
    notify_user(pr.staff_user.email, f"Permission Request {pr.status.title()}", reason, "permission", "/super-admin")
    log_audit(request, "team", pr.status, pr.id, f"{pr.staff_user.username}:{pr.module}", reason=reason)
    return Response({"ok": True, "status": pr.status})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_approvals_list(request):
    denied = _require_admin_perm(request, "approvals", "view")
    if denied:
        return denied
    status_filter = request.GET.get("status", "")
    qs = PendingChangeRequest.objects.select_related("owner").all()
    if status_filter:
        qs = qs.filter(status=status_filter)
    return Response(
        {
            "results": [
                {
                    "id": r.id,
                    "owner_name": r.owner.full_name,
                    "owner_email": r.owner.email,
                    "institution_id": r.institution_id,
                    "request_type": r.request_type,
                    "title": r.title,
                    "old_data": r.old_data,
                    "new_data": r.new_data,
                    "status": r.status,
                    "review_reason": r.review_reason,
                    "reviewed_by": r.reviewed_by,
                    "created_at": r.created_at,
                }
                for r in qs[:200]
            ]
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_approval_decide(request, req_id):
    denied = _require_admin_perm(request, "approvals", "approve")
    if denied:
        return denied
    req_obj = PendingChangeRequest.objects.select_related("owner").filter(id=req_id).first()
    if not req_obj:
        return Response({"error": "Change request not found."}, status=404)
    decision = request.data.get("decision")  # approve | reject
    reason = (request.data.get("reason") or "").strip()
    if not reason:
        return Response({"error": "A written reason is mandatory for approval or rejection."}, status=400)

    before_snap = {"status": req_obj.status, "old_data": req_obj.old_data, "owner_status": req_obj.owner.status}
    req_obj.status = "approved" if decision == "approve" else "rejected"
    req_obj.review_reason = reason
    req_obj.reviewed_by = request.user.username
    req_obj.reviewed_at = timezone.now()
    req_obj.save()

    # PES_PLAN_APPROVAL_V12_DECIDE
    if req_obj.request_type == "plan_purchase":
        from sections.models import FeaturedInstitution, RecommendedInstitution
        from .services import ensure_workflow_email_templates
        nd = req_obj.new_data or {}
        plan_id = nd.get("planId")
        sub_id = nd.get("subscriptionId")
        inv_id = nd.get("invoiceId")
        plan_obj = Plan.objects.filter(id=plan_id).first() if plan_id else None
        sub_obj = Subscription.objects.filter(id=sub_id).first() if sub_id else None
        inv_obj = PaymentInvoice.objects.filter(id=inv_id).first() if inv_id else None
        plan_name = nd.get("planName") or (plan_obj.name if plan_obj else req_obj.title)
        leads_inc = int(nd.get("leadsIncluded") or (plan_obj.leads_included if plan_obj else 0) or 0)
        val_days = int(nd.get("validityDays") or (plan_obj.validity_days if plan_obj else 365) or 365)

        if req_obj.status == "approved":
            today = timezone.now().date()
            end_dt = today + timedelta(days=val_days)
            if sub_obj:
                sub_obj.status = "active"
                sub_obj.leads_allocated = leads_inc
                sub_obj.start_date = today
                sub_obj.end_date = end_dt
                sub_obj.save()
            else:
                sub_obj = Subscription.objects.create(
                    owner_name=req_obj.owner.full_name,
                    owner_email=req_obj.owner.email,
                    institution_name=req_obj.owner.institution_name,
                    plan=plan_obj,
                    plan_name=plan_name,
                    status="active",
                    leads_allocated=leads_inc,
                    end_date=end_dt,
                )
            if inv_obj:
                inv_obj.status = "paid"
                inv_obj.save(update_fields=["status"])
            if req_obj.owner.status == "approved" and (req_obj.owner.linked_school_id or req_obj.owner.institution_name):
                l_obj, l_kind = resolve_linked_institution(req_obj.owner)
                g_feat = bool((plan_obj and plan_obj.grants_featured) or nd.get("grantsFeatured"))
                g_rec = bool((plan_obj and plan_obj.grants_recommended) or nd.get("grantsRecommended"))
                if l_obj and l_kind == "boarding_school":
                    if g_feat:
                        FeaturedInstitution.objects.get_or_create(boarding_school=l_obj, defaults={"section": "boarding_school", "badge": "Featured"})
                    if g_rec:
                        RecommendedInstitution.objects.get_or_create(boarding_school=l_obj, defaults={"section": "boarding_school", "badge": "Recommended"})
                elif l_obj and l_kind == "college":
                    sec = "engineering" if "engineering" in [s.lower() for s in (getattr(l_obj, "sections", None) or [])] else "management"
                    if g_feat:
                        FeaturedInstitution.objects.get_or_create(college=l_obj, defaults={"section": sec, "badge": "Featured"})
                    if g_rec:
                        RecommendedInstitution.objects.get_or_create(college=l_obj, defaults={"section": sec, "badge": "Recommended"})
        else:
            if sub_obj:
                sub_obj.status = "cancelled"
                sub_obj.leads_allocated = 0
                sub_obj.save()
            if inv_obj:
                inv_obj.status = "rejected"
                inv_obj.save(update_fields=["status"])

        snap = create_snapshot(
            "approvals",
            req_obj.id,
            req_obj.title,
            req_obj.status,
            before_snap,
            {"status": req_obj.status, "new_data": req_obj.new_data},
            request.user.username,
        )
        log_audit(request, "approvals", req_obj.status, req_obj.id, req_obj.title, before_snap, {"status": req_obj.status}, reason)
        try:
            ensure_workflow_email_templates()
            send_email(
                "plan_approved" if req_obj.status == "approved" else "plan_rejected",
                "school",
                {
                    "name": req_obj.owner.full_name or "Institution Partner",
                    "email": req_obj.owner.email,
                    "institution": req_obj.owner.institution_name or req_obj.title,
                    "plan_name": plan_name,
                    "leads_included": leads_inc,
                    "reason": reason,
                },
            )
        except Exception as _plan_mail_err:
            print(f"[ProEduServ plan decision mail err] {_plan_mail_err}")
        notify_user(
            req_obj.owner.email,
            f"Plan {req_obj.status.title()}: {plan_name}",
            f"+{leads_inc} leads activated. {reason}" if req_obj.status == "approved" else f"Plan request rejected: {reason}",
            "billing",
            "/school",
        )
        return Response({"ok": True, "status": req_obj.status, "snapshot_id": snap.id})

    if req_obj.status == "approved":
        req_obj.owner.status = "approved"
        req_obj.owner.school_link_status = "approved"
        req_obj.owner.edit_approval_status = "approved"
        if not req_obj.institution_id and req_obj.request_type == "new_school":
            from django.utils.text import slugify
            inst_name = req_obj.new_data.get("institutionName") or req_obj.owner.institution_name or f"Institution {req_obj.owner.id}"
            base_slug = slugify(inst_name) or f"inst-{req_obj.owner.id}"
            slug = base_slug
            idx = 1
            while College.objects.filter(slug=slug).exists():
                idx += 1
                slug = f"{base_slug}-{idx}"
            col = College.objects.create(
                canonical_key=slug,
                name=inst_name,
                slug=slug,
                city=req_obj.new_data.get("city") or req_obj.owner.city or "",
                state=req_obj.new_data.get("state") or req_obj.owner.state or "",
                sections=["engineering"],
                rating=4.5,
            )
            req_obj.institution_id = col.id
            req_obj.owner.linked_school_id = col.id
            req_obj.save(update_fields=["institution_id"])
        req_obj.owner.save()
        target_obj, target_kind = resolve_institution(
            sid=req_obj.institution_id or req_obj.owner.linked_school_id,
            name=req_obj.owner.institution_name or (req_obj.new_data or {}).get("institutionName", ""),
            kind=req_obj.institution_kind or "",
        )
        if target_obj:
            req_obj.owner.linked_school_id = target_obj.id
            req_obj.owner.save(update_fields=["linked_school_id"])
            if req_obj.request_type == "school_delete":
                deleted_name = target_obj.name
                target_obj.delete()
                req_obj.owner.linked_school_id = None
                req_obj.owner.school_link_status = "none"
                req_obj.owner.save(update_fields=["linked_school_id", "school_link_status"])
            elif req_obj.request_type == "profile_edit":
                for field, val in (req_obj.new_data or {}).items():
                    if field not in ("id", "pk", "slug", "canonical_key") and hasattr(target_obj, field) and val not in (None, ""):
                        setattr(target_obj, field, val)
                target_obj.save()
    else:
        req_obj.owner.edit_approval_status = "rejected"
        req_obj.owner.save()

    snap = create_snapshot(
        "approvals",
        req_obj.id,
        req_obj.title,
        req_obj.status,
        before_snap,
        {"status": req_obj.status, "new_data": req_obj.new_data},
        request.user.username,
    )
    log_audit(request, "approvals", req_obj.status, req_obj.id, req_obj.title, before_snap, {"status": req_obj.status}, reason)
    _tpl = (
        ("school_delete_approved" if req_obj.status == "approved" else "school_delete_rejected")
        if req_obj.request_type == "school_delete"
        else ("admin_approval" if req_obj.status == "approved" else "admin_rejection")
    )
    send_email(
        _tpl,
        "school",
        {"name": req_obj.owner.full_name, "email": req_obj.owner.email, "institution": (req_obj.new_data or {}).get("institutionName") or req_obj.owner.institution_name or req_obj.title, "reason": reason},
    )
    notify_user(req_obj.owner.email, f"Submission {req_obj.status.title()}: {req_obj.title}", reason, "approval", "/school")
    return Response({"ok": True, "status": req_obj.status, "snapshot_id": snap.id})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_duplicates(request):
    denied = _require_admin_perm(request, "colleges", "view")
    if denied:
        return denied
    dups = (
        College.objects.values("name", "city")
        .annotate(cnt=Count("id"))
        .filter(cnt__gt=1)
        .order_by("-cnt")[:50]
    )
    groups = []
    for d in dups:
        items = list(
            College.objects.filter(name=d["name"], city=d["city"]).values("id", "name", "city", "state", "phone", "website", "slug")
        )
        groups.append({"name": d["name"], "city": d["city"], "count": d["cnt"], "items": items})
    return Response({"results": groups})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_tickets(request):
    if request.method == "GET":
        denied = _require_admin_perm(request, "tickets", "view")
        if denied:
            return denied
        qs = EnquiryTicket.objects.prefetch_related("replies").all()
        return Response(
            {
                "results": [
                    {
                        "id": t.id,
                        "ticket_no": t.ticket_no,
                        "source": t.source,
                        "sender_name": t.sender_name,
                        "sender_email": t.sender_email,
                        "sender_phone": t.sender_phone,
                        "subject": t.subject,
                        "message": t.message,
                        "status": t.status,
                        "priority": t.priority,
                        "assigned_to": t.assigned_to,
                        "created_at": t.created_at,
                        "replies": [
                            {"id": r.id, "author": r.author_name, "role": r.author_role, "message": r.message, "created_at": r.created_at}
                            for r in t.replies.all()
                        ],
                    }
                    for t in qs[:200]
                ]
            }
        )

    t_no = f"TKT-{int(timezone.now().timestamp())}"
    t = EnquiryTicket.objects.create(
        ticket_no=t_no,
        source=request.data.get("source") or "public",
        sender_name=request.data.get("sender_name") or request.user.username,
        sender_email=request.data.get("sender_email") or request.user.email or "user@proeduserv.com",
        sender_phone=request.data.get("sender_phone") or "",
        subject=request.data.get("subject") or "Support Request",
        message=request.data.get("message") or "",
        priority=request.data.get("priority") or "medium",
    )
    notify_user("", f"New Ticket {t_no}: {t.subject}", t.message[:120], "ticket", "/super-admin")
    return Response({"ok": True, "id": t.id, "ticket_no": t_no})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_ticket_reply(request, ticket_id):
    denied = _require_admin_perm(request, "tickets", "edit")
    if denied:
        return denied
    t = EnquiryTicket.objects.filter(id=ticket_id).first()
    if not t:
        return Response({"error": "Ticket not found."}, status=404)
    msg = (request.data.get("message") or "").strip()
    if request.data.get("status"):
        t.status = request.data["status"]
    if request.data.get("priority"):
        t.priority = request.data["priority"]
    if request.data.get("assigned_to") is not None:
        t.assigned_to = request.data["assigned_to"]
    t.save()
    if msg:
        TicketReply.objects.create(ticket=t, author_name=request.user.username, author_role="staff", message=msg)
        notify_user(t.sender_email, f"Reply on {t.ticket_no}", msg[:120], "ticket", "/parent")
        from .services import get_superadmin_email_addresses
        _addrs = get_superadmin_email_addresses()
        _reply_to = (_addrs.get("to_email") or _addrs.get("from_email") or "").strip()
        send_portal_email(
            t.sender_email,
            f"Update on Ticket {t.ticket_no}",
            f"<p>Hello {t.sender_name},</p><p>{msg}</p>",
            "ticket_reply",
            reply_to=_reply_to,
            reply_to_name="ProEduServ Support",
            from_name_override="ProEduServ Support",
        )
    log_audit(request, "tickets", "reply", t.id, t.ticket_no, new_value={"status": t.status, "reply": msg})
    return Response({"ok": True})


# ==============================================================================
# 3. PLANS, COUPONS, SUBSCRIPTIONS, INVOICES
# ==============================================================================


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_plans(request):
    ensure_defaults()
    if request.method == "GET":
        return Response(
            {
                "plans": [
                    {
                        "id": p.id,
                        "name": p.name,
                        "slug": p.slug,
                        "plan_type": p.plan_type,
                        "price": float(p.price),
                        "gst_percent": float(p.gst_percent),
                        "validity_days": p.validity_days,
                        "listing_limit": p.listing_limit,
                        "team_member_limit": p.team_member_limit,
                        "leads_included": p.leads_included,
                        "featured_slots": p.featured_slots,
                        "description": p.description,
                        "features": p.features,
                        "is_popular": p.is_popular,
                        "is_active": p.is_active,
                    }
                    for p in Plan.objects.all()
                ],
                "subscriptions": [
                    {
                        "id": s.id,
                        "owner_name": s.owner_name,
                        "owner_email": s.owner_email,
                        "institution_name": s.institution_name,
                        "plan_id": s.plan_id,
                        "plan_name": s.plan_name,
                        "status": s.status,
                        "proration_mode": s.proration_mode,
                        "leads_allocated": s.leads_allocated,
                        "leads_used": s.leads_used,
                        "start_date": s.start_date,
                        "end_date": s.end_date,
                    }
                    for s in Subscription.objects.all()[:100]
                ],
                "invoices": [
                    {
                        "id": i.id,
                        "invoice_number": i.invoice_number,
                        "recipient_name": i.recipient_name,
                        "plan_description": i.plan_description,
                        "total_amount": float(i.total_amount),
                        "status": i.status,
                        "issued_at": i.issued_at,
                    }
                    for i in PaymentInvoice.objects.all()[:100]
                ],
                "coupons": [
                    {"id": c.id, "code": c.code, "discount_percent": c.discount_percent, "is_active": c.is_active}
                    for c in Coupon.objects.all()
                ],
                "plan_requests": [
                    {
                        "id": pr.id,
                        "owner_name": pr.owner.full_name,
                        "owner_email": pr.owner.email,
                        "institution_name": pr.owner.institution_name,
                        "title": pr.title,
                        "new_data": pr.new_data,
                        "status": pr.status,
                        "review_reason": pr.review_reason,
                        "reviewed_by": pr.reviewed_by,
                        "created_at": pr.created_at,
                    }
                    for pr in PendingChangeRequest.objects.filter(request_type="plan_purchase").select_related("owner").order_by("-created_at")[:100]
                ],
            }
        )

    denied = _require_admin_perm(request, "plans", "create")
    if denied:
        return denied
    d = request.data
    p = Plan.objects.create(
        name=d.get("name") or "New Plan",
        slug=slugify(d.get("slug") or d.get("name") or f"plan-{int(timezone.now().timestamp())}"),
        plan_type=d.get("plan_type") or "yearly",
        price=d.get("price") or 0,
        gst_percent=d.get("gst_percent") or 18,
        validity_days=d.get("validity_days") or 365,
        listing_limit=d.get("listing_limit") or 1,
        team_member_limit=d.get("team_member_limit") or 3,
        leads_included=d.get("leads_included") or 100,
        featured_slots=d.get("featured_slots") or 0,
        description=d.get("description") or "",
        features=d.get("features") or [],
        is_popular=bool(d.get("is_popular", False)),
        is_active=bool(d.get("is_active", True)),
    )
    create_snapshot("plans", p.id, p.name, "create", {}, {"name": p.name, "price": float(p.price)}, request.user.username)
    log_audit(request, "plans", "create", p.id, p.name, new_value={"price": float(p.price)})
    return Response({"ok": True, "id": p.id})


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_plan_detail(request, plan_id):
    p = Plan.objects.filter(id=plan_id).first()
    if not p:
        return Response({"error": "Plan not found."}, status=404)
    before = {"name": p.name, "price": float(p.price), "is_active": p.is_active, "leads_included": p.leads_included}
    if request.method == "DELETE":
        denied = _require_admin_perm(request, "plans", "delete")
        if denied:
            return denied
        TrashItem.objects.create(module="plans", object_id=str(p.id), object_label=p.name, payload=before, deleted_by=request.user.username)
        p.delete()
        log_audit(request, "plans", "delete", plan_id, before["name"], before, {})
        return Response({"ok": True})

    denied = _require_admin_perm(request, "plans", "edit")
    if denied:
        return denied
    for fld in ["name", "plan_type", "price", "gst_percent", "validity_days", "listing_limit", "team_member_limit", "leads_included", "featured_slots", "description", "features", "is_popular", "is_active"]:
        if fld in request.data:
            setattr(p, fld, request.data[fld])
    p.save()
    after = {"name": p.name, "price": float(p.price), "is_active": p.is_active, "leads_included": p.leads_included}
    create_snapshot("plans", p.id, p.name, "edit", before, after, request.user.username)
    log_audit(request, "plans", "edit", p.id, p.name, before, after)
    return Response({"ok": True})


@api_view(["POST", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_subscription_manage(request, sub_id=None):
    if request.method == "POST":
        denied = _require_admin_perm(request, "plans", "create")
        if denied:
            return denied
        plan = Plan.objects.filter(id=request.data.get("plan_id")).first()
        sub = Subscription.objects.create(
            owner_name=request.data.get("owner_name") or "Owner",
            owner_email=request.data.get("owner_email") or "",
            institution_name=request.data.get("institution_name") or "",
            plan=plan,
            plan_name=plan.name if plan else (request.data.get("plan_name") or "Custom Plan"),
            leads_allocated=plan.leads_included if plan else int(request.data.get("leads_allocated") or 100),
            end_date=timezone.now().date() + timedelta(days=plan.validity_days if plan else 365),
        )
        create_snapshot("subscriptions", sub.id, sub.institution_name, "create", {}, {"plan_name": sub.plan_name}, request.user.username)
        log_audit(request, "subscriptions", "create", sub.id, sub.institution_name, new_value={"plan": sub.plan_name})
        return Response({"ok": True, "id": sub.id})

    sub = Subscription.objects.filter(id=sub_id).first()
    if not sub:
        return Response({"error": "Subscription not found."}, status=404)
    before = {"plan_name": sub.plan_name, "status": sub.status, "leads_allocated": sub.leads_allocated}
    if request.method == "DELETE":
        denied = _require_admin_perm(request, "plans", "delete")
        if denied:
            return denied
        TrashItem.objects.create(module="subscriptions", object_id=str(sub.id), object_label=sub.institution_name, payload=before, deleted_by=request.user.username)
        sub.delete()
        log_audit(request, "subscriptions", "delete", sub_id, before["plan_name"], before, {})
        return Response({"ok": True})

    denied = _require_admin_perm(request, "plans", "edit")
    if denied:
        return denied
    if "plan_id" in request.data:
        new_plan = Plan.objects.filter(id=request.data["plan_id"]).first()
        if new_plan:
            sub.plan = new_plan
            sub.plan_name = new_plan.name
            sub.leads_allocated = new_plan.leads_included
    if "status" in request.data:
        sub.status = request.data["status"]
    if "proration_mode" in request.data:
        sub.proration_mode = request.data["proration_mode"]
    sub.save()
    after = {"plan_name": sub.plan_name, "status": sub.status, "leads_allocated": sub.leads_allocated}
    create_snapshot("subscriptions", sub.id, sub.institution_name, "edit", before, after, request.user.username)
    log_audit(request, "subscriptions", "edit", sub.id, sub.institution_name, before, after)
    return Response({"ok": True})


# ==============================================================================
# 4. CONTENT CRUD, SEO LANDING PAGES, REDIRECTS, SITE CONTROL, MASTER DATA
# ==============================================================================


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_content(request):
    if request.method == "GET":
        ctype = request.GET.get("type", "")
        qs = ContentItem.objects.all()
        if ctype:
            qs = qs.filter(content_type=ctype)
        return Response(
            {
                "results": [
                    {
                        "id": c.id,
                        "content_type": c.content_type,
                        "title": c.title,
                        "slug": c.slug,
                        "excerpt": c.excerpt,
                        "body": c.body,
                        "category": c.category,
                        "tags": c.tags,
                        "image_url": c.image_url,
                        "video_url": c.video_url,
                        "seo_title": c.seo_title,
                        "seo_description": c.seo_description,
                        "author_name": c.author_name,
                        "status": c.status,
                        "scheduled_at": c.scheduled_at,
                        "view_count": int(c.view_count or 0),
                        "extra_views": int(c.extra_views or 0),
                        "total_views": c.total_views,
                        "created_at": c.created_at,
                        "updated_at": c.updated_at,
                    }
                    for c in qs[:200]
                ]
            }
        )

    denied = _require_admin_perm(request, "content", "create")
    if denied:
        return denied
    d = request.data
    if d.get("action") == "bulk_publish":
        ids = d.get("ids") or []
        sched = d.get("scheduled_at") or None
        upd = {"status": "scheduled" if sched else "published", "scheduled_at": sched}
        updated_count = ContentItem.objects.filter(id__in=ids).update(**upd)
        log_audit(request, "content", "bulk_publish", 0, f"{updated_count} item(s)")
        return Response({"ok": True, "updated": updated_count})

    c = ContentItem.objects.create(
        content_type=d.get("content_type") or "blog",
        title=d.get("title") or "Untitled",
        slug=slugify(d.get("slug") or d.get("title") or f"item-{int(timezone.now().timestamp())}"),
        excerpt=d.get("excerpt") or "",
        body=d.get("body") or "",
        category=d.get("category") or "",
        tags=d.get("tags") or [],
        image_url=d.get("image_url") or "",
        video_url=d.get("video_url") or "",
        seo_title=d.get("seo_title") or "",
        seo_description=d.get("seo_description") or "",
        author_name=d.get("author_name") or "ProEduServ Editorial",
        status=d.get("status") or "published",
        scheduled_at=d.get("scheduled_at") or None,
        extra_views=max(0, int(d.get("extra_views") or 0)),
    )
    create_snapshot("content", c.id, c.title, "create", {}, {"title": c.title, "status": c.status}, request.user.username)
    log_audit(request, "content", "create", c.id, c.title)
    return Response({"ok": True, "id": c.id})


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_content_detail(request, item_id):
    c = ContentItem.objects.filter(id=item_id).first()
    if not c:
        return Response({"error": "Not found."}, status=404)
    before = {"title": c.title, "status": c.status, "body": c.body[:120]}
    if request.method == "DELETE":
        denied = _require_admin_perm(request, "content", "delete")
        if denied:
            return denied
        TrashItem.objects.create(module="content", object_id=str(c.id), object_label=c.title, payload=before, deleted_by=request.user.username)
        c.delete()
        log_audit(request, "content", "delete", item_id, before["title"])
        return Response({"ok": True})

    denied = _require_admin_perm(request, "content", "edit")
    if denied:
        return denied
    for fld in ["title", "slug", "excerpt", "body", "category", "tags", "image_url", "video_url", "seo_title", "seo_description", "author_name", "status", "scheduled_at"]:
        if fld in request.data:
            setattr(c, fld, request.data[fld])
    if "extra_views" in request.data:
        try:
            c.extra_views = max(0, int(request.data.get("extra_views") or 0))
        except (TypeError, ValueError):
            pass
    c.save()
    create_snapshot("content", c.id, c.title, "edit", before, {"title": c.title, "status": c.status}, request.user.username)
    log_audit(request, "content", "edit", c.id, c.title, before, {"title": c.title})
    return Response({"ok": True})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_landing_pages(request):
    if request.method == "GET":
        qs = LandingPageRecord.objects.all().order_by("-updated_at")
        return Response(
            {
                "results": [
                    {
                        "id": lp.id,
                        "urlPath": lp.url_path,
                        "status": lp.status,
                        "city": lp.city,
                        "state": lp.state,
                        "type": lp.inst_type,
                        "board": lp.board,
                        "gender": lp.gender,
                        "feeTo": lp.fee_to,
                        "lowFees": lp.low_fees,
                        "defaultSort": lp.default_sort,
                        "metaTitle": lp.meta_title,
                        "metaDescription": lp.meta_description,
                        "canonicalUrl": lp.canonical_url,
                        "noIndex": lp.no_index,
                        "breadcrumbLabel": lp.breadcrumb_label,
                        "h1": lp.h1,
                        "introText": lp.intro_text,
                        "overviewText": lp.overview_text,
                        "whyPopularText": lp.why_popular_text,
                        "customFaqs": lp.custom_faqs or [],
                        "admissionProcessText": lp.admission_process_text,
                        "howToChooseText": lp.how_to_choose_text,
                        "methodologyText": lp.methodology_text,
                        "bottomText": lp.bottom_text,
                        "authorName": lp.author_name,
                        "authorRole": lp.author_role,
                        "authorBio": lp.author_bio,
                        "institutionCount": lp.institution_count,
                        "feeMin": lp.fee_min,
                        "feeMax": lp.fee_max,
                        "avgFee": lp.avg_fee,
                        "avgRating": lp.avg_rating,
                        "reviewCount": lp.review_count,
                        "rankingMode": lp.ranking_mode,
                        "ratingWeight": lp.rating_weight,
                        "feeWeight": lp.fee_weight,
                    }
                    for lp in qs[:200]
                ]
            }
        )

    denied = _require_admin_perm(request, "seo", "create")
    if denied:
        return denied
    d = request.data
    lp, created = LandingPageRecord.objects.update_or_create(
        url_path=d.get("urlPath") or "/engineering-colleges",
        defaults={
            "status": d.get("status") or "published",
            "city": d.get("city") or "",
            "state": d.get("state") or "",
            "inst_type": d.get("type") or "",
            "board": d.get("board") or "",
            "gender": d.get("gender") or "",
            "fee_to": d.get("feeTo"),
            "low_fees": bool(d.get("lowFees", False)),
            "default_sort": d.get("defaultSort") or "weighted",
            "meta_title": d.get("metaTitle") or "",
            "meta_description": d.get("metaDescription") or "",
            "canonical_url": d.get("canonicalUrl") or "",
            "no_index": bool(d.get("noIndex", False)),
            "breadcrumb_label": d.get("breadcrumbLabel") or "",
            "h1": d.get("h1") or "",
            "intro_text": d.get("introText") or "",
            "overview_text": d.get("overviewText") or "",
            "why_popular_text": d.get("whyPopularText") or "",
            "custom_faqs": d.get("customFaqs") if isinstance(d.get("customFaqs"), list) else [],
            "admission_process_text": d.get("admissionProcessText") or "",
            "how_to_choose_text": d.get("howToChooseText") or "",
            "methodology_text": d.get("methodologyText") or "",
            "bottom_text": d.get("bottomText") or "",
            "author_name": d.get("authorName") or "",
            "author_role": d.get("authorRole") or "",
            "author_bio": d.get("authorBio") or "",
            "institution_count": int(d.get("institutionCount") or 0),
            "fee_min": int(d.get("feeMin") or 0),
            "fee_max": int(d.get("feeMax") or 0),
            "avg_fee": int(d.get("avgFee") or 0),
            "avg_rating": float(d.get("avgRating") or 4.5),
            "review_count": int(d.get("reviewCount") or 0),
            "ranking_mode": d.get("rankingMode") or "weighted",
            "rating_weight": float(d.get("ratingWeight") or 0.7),
            "fee_weight": float(d.get("feeWeight") or 0.3),
        },
    )
    LandingVersionSnapshot.objects.create(landing_page=lp, snapshot_data=d, created_by=request.user.username, note="Saved from SEO Manager")
    log_audit(request, "seo", "create" if created else "edit", lp.id, lp.url_path)
    return Response({"ok": True, "id": lp.id})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_landing_recalculate(request, lp_id):
    lp = LandingPageRecord.objects.filter(id=lp_id).first()
    if not lp:
        return Response({"error": "Landing page not found."}, status=404)
    qs = College.objects.filter(status="published")
    if lp.city:
        qs = qs.filter(city__iexact=lp.city)
    if lp.state:
        qs = qs.filter(state__iexact=lp.state)
    if lp.inst_type:
        qs = qs.filter(sections__contains=[lp.inst_type.lower()]) if False else qs.filter(institution_type__icontains=lp.inst_type)
    lp.institution_count = qs.count()
    lp.save()
    return Response({"ok": True, "institutionCount": lp.institution_count})


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_redirects(request, rule_id=None):
    if request.method == "GET":
        return Response({"results": list(RedirectRule.objects.values("id", "source_path", "target_url", "status_code", "is_active"))})
    if request.method == "DELETE" and rule_id:
        RedirectRule.objects.filter(id=rule_id).delete()
        return Response({"ok": True})
    r, _ = RedirectRule.objects.update_or_create(
        source_path=request.data.get("source_path") or "/old-path",
        defaults={"target_url": request.data.get("target_url") or "/", "status_code": int(request.data.get("status_code") or 301), "is_active": True},
    )
    log_audit(request, "seo", "redirect", r.id, r.source_path)
    return Response({"ok": True, "id": r.id})


@api_view(["GET"])
@permission_classes([AllowAny])
def public_redirects(request):
    rules = list(
        RedirectRule.objects.filter(is_active=True).values(
            "source_path", "target_url", "status_code"
        )
    )
    return Response({"results": rules})


@api_view(["GET"])
@permission_classes([AllowAny])
def public_site_config(request):
    ensure_defaults()
    # PES_UNIFIED_CATEGORY_CONTACTS_V15
    keys = ["contact_settings", "home_seo", "popup_config", "homepage_cms", "category_contacts"]
    out = {}
    for cfg in SiteConfig.objects.filter(key__in=keys):
        out[cfg.key] = cfg.value

    # Live DB stats for Auto counters (Hero, States, Branches, CTA)
    try:
        col_qs = College.objects.all()
        bs_qs = BoardingSchool.objects.all()
        total_colleges = col_qs.count()
        total_boarding = bs_qs.count()
        total_institutes = total_colleges + total_boarding

        col_states = list(col_qs.exclude(state="").values_list("state", flat=True))
        bs_states = list(bs_qs.exclude(state="").values_list("state", flat=True))
        state_counts = {}
        for st in col_states + bs_states:
            k = str(st).strip()
            if k:
                state_counts[k] = state_counts.get(k, 0) + 1

        col_cities_raw = list(col_qs.exclude(city="").values_list("city", flat=True))
        bs_cities_raw = list(bs_qs.exclude(city="").values_list("city", flat=True))
        city_counts = {}
        boarding_city_counts = {}
        college_city_counts = {}
        for c in col_cities_raw:
            k = str(c).strip()
            if k:
                kl = k.lower()
                city_counts[kl] = city_counts.get(kl, 0) + 1
                college_city_counts[kl] = college_city_counts.get(kl, 0) + 1
        for c in bs_cities_raw:
            k = str(c).strip()
            if k:
                kl = k.lower()
                city_counts[kl] = city_counts.get(kl, 0) + 1
                boarding_city_counts[kl] = boarding_city_counts.get(kl, 0) + 1

        total_engineering = col_qs.filter(sections__contains=["engineering"]).count()
        total_management = col_qs.filter(sections__contains=["management"]).count()

        exam_counts = {}
        try:
            from colleges.models import CollegeEntranceExam
            for ex in CollegeEntranceExam.objects.values_list("exam", flat=True):
                ek = str(ex or "").strip().upper()
                if ek:
                    exam_counts[ek] = exam_counts.get(ek, 0) + 1
        except Exception:
            exam_counts = {}

        out["db_stats"] = {
            "totalInstitutes": total_institutes,
            "totalColleges": total_colleges,
            "totalBoarding": total_boarding,
            "totalEngineering": total_engineering,
            "totalManagement": total_management,
            "totalStates": max(len(state_counts), 28) if state_counts else 28,
            "actualStates": len(state_counts),
            "totalCities": len(city_counts),
            "stateCounts": state_counts,
            "cityCounts": city_counts,
            "boardingCityCounts": boarding_city_counts,
            "collegeCityCounts": college_city_counts,
            "examCounts": exam_counts,
        }
    except Exception:
        out["db_stats"] = {
            "totalInstitutes": 0,
            "totalColleges": 0,
            "totalBoarding": 0,
            "totalStates": 28,
            "actualStates": 0,
            "totalCities": 0,
            "stateCounts": {},
            "cityCounts": {},
            "boardingCityCounts": {},
            "collegeCityCounts": {},
            "examCounts": {},
        }
    return Response(out)


@api_view(["POST"])
@permission_classes([AllowAny])
def portal_cookie_consent(request):
    d = request.data or {}
    email = request.user.email if request.user and request.user.is_authenticated else (d.get("email") or "")
    rec = CookieConsentRecord.objects.create(
        user_email=str(email)[:254],
        essential=True,
        preferences=bool(d.get("preferences", False)),
        analytics=bool(d.get("analytics", False)),
        marketing=bool(d.get("marketing", False)),
        user_agent=str(request.META.get("HTTP_USER_AGENT", ""))[:300],
    )
    return Response({"ok": True, "id": rec.id})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_site_config(request):
    ensure_defaults()
    if request.method == "GET":
        return Response({cfg.key: cfg.value for cfg in SiteConfig.objects.all()})

    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied
    key = request.data.get("key")
    val = request.data.get("value")
    if not key:
        return Response({"error": "Config key required."}, status=400)
    old_obj = SiteConfig.objects.filter(key=key).first()
    old_val = old_obj.value if old_obj else {}
    SiteConfig.objects.update_or_create(key=key, defaults={"value": val})

    # Keep category_contacts, contact_settings, and homepage_cms (15C + Footer) 100% in sync
    try:
        if key == "category_contacts" and isinstance(val, dict):
            b_ph = str(val.get("boardingPhone") or "").strip()
            e_ph = str(val.get("engineeringPhone") or "").strip()
            m_ph = str(val.get("managementPhone") or "").strip()
            f_em = str(val.get("footerEmail") or val.get("toEmail") or "").strip()

            cs_obj = SiteConfig.objects.filter(key="contact_settings").first()
            cs_val = dict(cs_obj.value) if (cs_obj and isinstance(cs_obj.value, dict)) else {}
            if b_ph:
                cs_val["boarding_phone"] = b_ph
                cs_val["support_phone"] = b_ph
            if e_ph:
                cs_val["engineering_phone"] = e_ph
            if m_ph:
                cs_val["management_phone"] = m_ph
            if f_em:
                cs_val["support_email"] = f_em
            SiteConfig.objects.update_or_create(key="contact_settings", defaults={"value": cs_val})

            cms_obj = SiteConfig.objects.filter(key="homepage_cms").first()
            cms_val = dict(cms_obj.value) if (cms_obj and isinstance(cms_obj.value, dict)) else {}
            ch = dict(cms_val.get("categoryHelplines") or {})
            for cid, ph, lbl, btn in (
                ("boarding", b_ph, "Boarding School Admission Helpline", "Call Admission Desk"),
                ("engineering", e_ph, "Engineering Admission Helpline", "Call Engineering Desk"),
                ("management", m_ph, "MBA / PGDM Admission Helpline", "Call MBA Desk"),
            ):
                if ph:
                    cur = dict(ch.get(cid) or {})
                    cur.setdefault("label", lbl)
                    cur.setdefault("callButtonText", btn)
                    cur["phone"] = ph
                    ch[cid] = cur
            if ch:
                cms_val["categoryHelplines"] = ch
            ftr = dict(cms_val.get("footer") or {})
            if b_ph:
                ftr["helpline"] = b_ph
            if f_em:
                ftr["email"] = f_em
            if ftr:
                cms_val["footer"] = ftr
            if cms_val:
                SiteConfig.objects.update_or_create(key="homepage_cms", defaults={"value": cms_val})

        elif key == "homepage_cms" and isinstance(val, dict):
            ch = val.get("categoryHelplines") or {}
            ftr = val.get("footer") or {}
            b_ph = str((ch.get("boarding") or {}).get("phone") or ftr.get("helpline") or "").strip()
            e_ph = str((ch.get("engineering") or {}).get("phone") or "").strip()
            m_ph = str((ch.get("management") or {}).get("phone") or "").strip()
            f_em = str(ftr.get("email") or "").strip()

            cc_obj = SiteConfig.objects.filter(key="category_contacts").first()
            cc_val = dict(cc_obj.value) if (cc_obj and isinstance(cc_obj.value, dict)) else {}
            if b_ph:
                cc_val["boardingPhone"] = b_ph
            if e_ph:
                cc_val["engineeringPhone"] = e_ph
            if m_ph:
                cc_val["managementPhone"] = m_ph
            if f_em:
                cc_val["footerEmail"] = f_em
            if cc_val:
                SiteConfig.objects.update_or_create(key="category_contacts", defaults={"value": cc_val})

            cs_obj = SiteConfig.objects.filter(key="contact_settings").first()
            cs_val = dict(cs_obj.value) if (cs_obj and isinstance(cs_obj.value, dict)) else {}
            if b_ph:
                cs_val["boarding_phone"] = b_ph
                cs_val["support_phone"] = b_ph
            if e_ph:
                cs_val["engineering_phone"] = e_ph
            if m_ph:
                cs_val["management_phone"] = m_ph
            if f_em:
                cs_val["support_email"] = f_em
            SiteConfig.objects.update_or_create(key="contact_settings", defaults={"value": cs_val})
    except Exception:
        pass

    create_snapshot("site_config", key, key, "edit", {"value": old_val}, {"value": val}, request.user.username)
    log_audit(request, "settings", "edit", key, key, old_val, val)
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_upload_media(request):
    """Upload a CMS/counsellor image to MEDIA_ROOT/cms/ and return its relative /media/ URL."""
    import os
    import uuid
    from django.conf import settings

    if "/superadmin/" in request.path:
        denied = _require_admin_perm(request, "settings", "edit")
        if denied:
            return denied

    uploaded = request.FILES.get("file")
    if not uploaded:
        return Response({"error": "No file provided."}, status=400)

    ext = os.path.splitext(uploaded.name or "")[1].lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"}:
        return Response({"error": "Unsupported image format. Use JPG, PNG, WebP, GIF, or SVG."}, status=400)

    if uploaded.size > 5 * 1024 * 1024:
        return Response({"error": "Image size must be 5 MB or less."}, status=400)

    cms_dir = os.path.join(settings.MEDIA_ROOT, "cms")
    os.makedirs(cms_dir, exist_ok=True)
    fname = f"{uuid.uuid4().hex[:16]}{ext}"
    dest = os.path.join(cms_dir, fname)
    with open(dest, "wb+") as out:
        for chunk in uploaded.chunks():
            out.write(chunk)

    media_url = (settings.MEDIA_URL or "/media/").rstrip("/")
    return Response({"url": f"{media_url}/cms/{fname}"}, status=201)


@api_view(["POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_showcase_clear(request):
    """Bulk remove or clear all items from Featured, Top Ranked, or Recommended showcase."""
    from sections.models import FeaturedInstitution, RecommendedInstitution, TransparentRanking

    denied = _require_admin_perm(request, "cms", "edit")
    if denied:
        return denied

    target = str((request.data or {}).get("target") or request.GET.get("target") or "featured").strip().lower()
    ids = (request.data or {}).get("ids")
    model_map = {
        "featured": FeaturedInstitution,
        "rankings": TransparentRanking,
        "recommended": RecommendedInstitution,
    }
    model = model_map.get(target)
    if not model:
        return Response({"error": "Invalid showcase target."}, status=400)

    qs = model.objects.all()
    if isinstance(ids, list) and len(ids) > 0:
        qs = qs.filter(id__in=ids)
    deleted_count, _ = qs.delete()
    return Response({"ok": True, "target": target, "deleted": deleted_count})


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_master_data(request, item_id=None):
    ensure_defaults()
    if request.method == "GET":
        kind = request.GET.get("kind", "")
        qs = MasterDataItem.objects.all()
        if kind:
            qs = qs.filter(kind=kind)
        return Response({"results": list(qs.values("id", "kind", "name", "slug", "parent_name", "aliases", "sort_order", "is_active"))})
    if request.method == "DELETE" and item_id:
        MasterDataItem.objects.filter(id=item_id).delete()
        return Response({"ok": True})
    d = request.data
    m = MasterDataItem.objects.create(
        kind=d.get("kind") or "synonym",
        name=d.get("name") or "",
        slug=slugify(d.get("slug") or d.get("name") or ""),
        parent_name=d.get("parent_name") or "",
        aliases=d.get("aliases") or [],
        sort_order=int(d.get("sort_order") or 0),
    )
    log_audit(request, "master_data", "create", m.id, f"{m.kind}:{m.name}")
    return Response({"ok": True, "id": m.id})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_email_settings(request):
    denied = _require_admin_perm(request, "settings", "view" if request.method == "GET" else "edit")
    if denied:
        return denied
    ensure_defaults()
    cfg, _ = EmailConfig.objects.get_or_create(id=1)
    if request.method == "GET":
        return Response(
            {
                "config": {
                    "host": cfg.host,
                    "port": cfg.port,
                    "username": cfg.username,
                    "password_masked": "••••••••" if cfg.password_encrypted else "",
                    "use_tls": cfg.use_tls,
                    "use_ssl": cfg.use_ssl,
                    "from_name": cfg.from_name,
                    "from_email": cfg.from_email,
                },
                "templates": list(EmailTemplate.objects.values("id", "slug", "event", "receiver_type", "name", "subject", "body_html", "variables")),
                "logs": list(EmailLog.objects.values("id", "recipient", "subject", "template_slug", "status", "error_message", "created_at")[:100]),
            }
        )

    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied
    d = request.data
    if "template" in d:
        t = d["template"]
        EmailTemplate.objects.update_or_create(
            slug=t["slug"],
            defaults={
                "event": t.get("event", ""),
                "receiver_type": t.get("receiver_type", ""),
                "name": t.get("name", t["slug"]),
                "subject": t.get("subject", ""),
                "body_html": t.get("body_html", ""),
            },
        )
        return Response({"ok": True})

    cfg.host = str(d.get("host", cfg.host) or "").strip()
    try:
        cfg.port = int(d.get("port") or cfg.port or 587)
    except (TypeError, ValueError):
        cfg.port = 587
    cfg.username = str(d.get("username", cfg.username) or "").strip()
    raw_password = d.get("password")
    if raw_password and raw_password != "••••••••":
        cleaned_pw = str(raw_password).strip()
        if "gmail.com" in cfg.host.lower():
            cleaned_pw = re.sub(r"\s+", "", cleaned_pw)
        cfg.password_encrypted = encode_secret(cleaned_pw)
    cfg.use_tls = bool(d.get("use_tls", cfg.use_tls))
    cfg.use_ssl = bool(d.get("use_ssl", cfg.use_ssl))
    if cfg.port == 465:
        cfg.use_ssl = True
        cfg.use_tls = False
    elif cfg.port == 587:
        cfg.use_tls = True
        cfg.use_ssl = False
    elif cfg.use_tls and cfg.use_ssl:
        cfg.use_ssl = False
    cfg.from_name = str(d.get("from_name", cfg.from_name) or "ProEduServ").strip()
    cfg.from_email = str(d.get("from_email", cfg.from_email) or "").strip()
    if (not cfg.from_email or cfg.from_email.lower() == "noreply@proeduserv.com") and "@" in cfg.username:
        cfg.from_email = cfg.username
    cfg.save()
    log_audit(request, "settings", "email_config", cfg.id, cfg.host)
    return Response({"ok": True})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_send_test_email(request):
    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied
    to_email = (request.data.get("email") or request.user.email or "").strip()
    if not to_email:
        return Response({"error": "Recipient email required."}, status=400)
    ok, info = send_portal_email(to_email, "ProEduServ SMTP Test Email", "<p>This is a live SMTP test email from ProEduServ Super Admin.</p>", "test")
    if not ok:
        return Response({"ok": False, "error": info, "info": info}, status=400)
    return Response({"ok": True, "info": info})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_rankings(request):
    denied = _require_admin_perm(request, "rankings", "view" if request.method == "GET" else "edit")
    if denied:
        return denied
    if request.method == "GET":
        return Response({"results": list(InstitutionRank.objects.values("id", "institution_id", "institution_kind", "institution_name", "scope", "scope_value", "rank_position", "is_pinned"))})
    denied = _require_admin_perm(request, "rankings", "edit")
    if denied:
        return denied
    d = request.data
    obj, _ = InstitutionRank.objects.update_or_create(
        institution_id=int(d["institution_id"]),
        scope=d.get("scope") or "global",
        scope_value=d.get("scope_value") or "",
        defaults={
            "institution_kind": d.get("institution_kind") or "college",
            "institution_name": d.get("institution_name") or "",
            "rank_position": int(d.get("rank_position") or 1),
            "is_pinned": bool(d.get("is_pinned", False)),
        },
    )
    create_snapshot("rankings", obj.id, obj.institution_name, "edit", {}, {"rank": obj.rank_position}, request.user.username)
    log_audit(request, "rankings", "edit", obj.id, obj.institution_name, new_value={"rank": obj.rank_position})
    return Response({"ok": True, "id": obj.id})


# ==============================================================================
# 5. LOGS, REVERT SYSTEM, EXPORTS, BROADCASTS, GLOBAL ADMIN SEARCH
# ==============================================================================


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_logs(request):
    kind = request.GET.get("kind", "audit")
    if kind == "snapshots":
        return Response({"results": list(VersionSnapshot.objects.values("id", "module", "object_id", "object_label", "action", "before_data", "after_data", "actor_name", "is_reverted", "revert_reason", "created_at")[:150])})
    if kind == "email":
        return Response({"results": list(EmailLog.objects.values("id", "recipient", "subject", "template_slug", "status", "error_message", "created_at")[:150])})
    if kind == "search":
        return Response({"results": list(SearchLog.objects.values("id", "query", "results_count", "language", "created_at")[:150])})
    if kind == "trash":
        return Response({"results": list(TrashItem.objects.filter(restored_at__isnull=True).values("id", "module", "object_id", "object_label", "deleted_by", "deleted_at")[:150])})
    return Response({"results": list(AuditLog.objects.values("id", "actor_name", "module", "action", "object_id", "object_label", "old_value", "new_value", "ip_address", "reason", "created_at")[:150])})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_revert_snapshot(request, snap_id):
    snap = VersionSnapshot.objects.filter(id=snap_id).first()
    if not snap:
        return Response({"error": "Snapshot not found."}, status=404)
    denied = _require_admin_perm(request, snap.module if snap.module in ("approvals", "plans", "content", "seo", "rankings") else "overview", "revert")
    if denied:
        return denied
    reason = (request.data.get("reason") or "").strip()
    if not reason:
        return Response({"error": "Revert reason is mandatory."}, status=400)
    if snap.is_reverted:
        return Response({"error": "This snapshot has already been reverted."}, status=400)

    # Apply revert on supported modules
    if snap.module == "site_config":
        SiteConfig.objects.update_or_create(key=snap.object_id, defaults={"value": snap.before_data.get("value", {})})
    elif snap.module == "approvals":
        req_obj = PendingChangeRequest.objects.filter(id=snap.object_id).first()
        if req_obj:
            req_obj.status = "pending"
            req_obj.save()
            req_obj.owner.edit_approval_status = "pending"
            req_obj.owner.save()
            notify_user(req_obj.owner.email, f"Decision Reverted: {req_obj.title}", reason, "approval", "/school")

    snap.is_reverted = True
    snap.reverted_by = request.user.username
    snap.revert_reason = reason
    snap.reverted_at = timezone.now()
    snap.save()
    log_audit(request, snap.module, "revert", snap.object_id, snap.object_label, snap.after_data, snap.before_data, reason)
    return Response({"ok": True, "message": "Reverted successfully."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_export(request, kind):
    fmt = request.GET.get("format", "csv").lower()
    rows = []
    if kind == "audit":
        rows = list(AuditLog.objects.values("id", "actor_name", "module", "action", "object_label", "ip_address", "reason", "created_at")[:500])
    elif kind == "colleges":
        rows = list(College.objects.values("id", "name", "city", "state", "institution_type", "rating", "status")[:1000])
    elif kind == "search":
        rows = list(SearchLog.objects.values("id", "query", "results_count", "language", "created_at")[:500])
    elif kind == "email":
        rows = list(EmailLog.objects.values("id", "recipient", "subject", "status", "error_message", "created_at")[:500])

    if fmt == "json":
        return Response({"data": rows})

    buf = io.StringIO()
    if rows:
        writer = csv.DictWriter(buf, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        for r in rows:
            writer.writerow({k: str(v) for k, v in r.items()})
    resp = HttpResponse(buf.getvalue(), content_type="text/csv")
    resp["Content-Disposition"] = f'attachment; filename="proeduserv_{kind}.csv"'
    return resp


DEFAULT_PROEDUSERV_EMAIL_TEMPLATES = {
    "institution_registration": {
        "name": "Institution Registration",
        "event": "Triggered when an Institution Owner registers",
        "recipient": "Registered Owner",
        "subject": "Welcome to ProEduServ, {name}!",
        "body": "<p>Hello <b>{name}</b>,</p><p>Thank you for registering your institution on ProEduServ. Our team is reviewing your profile.</p>",
        "enabled": True,
    },
    "student_registration": {
        "name": "Student / Parent Registration",
        "event": "Triggered when a Student/Parent registers",
        "recipient": "Registered Student/Parent",
        "subject": "Welcome to ProEduServ, {name}!",
        "body": "<p>Hello <b>{name}</b>,</p><p>Your ProEduServ account is ready. Compare colleges, fees, and admissions across India.</p>",
        "enabled": True,
    },
    "approval": {
        "name": "Account / Profile Approval",
        "event": "Triggered when Admin approves an Owner or Student",
        "recipient": "Institution / Student",
        "subject": "Approved on ProEduServ!",
        "body": "<p>Congratulations <b>{name}</b>,</p><p>Your ProEduServ profile has been approved and is now live.</p>",
        "enabled": True,
    },
    "rejection": {
        "name": "Account / Profile Rejection",
        "event": "Triggered when Admin rejects an application",
        "recipient": "Institution / Student",
        "subject": "Update on your ProEduServ application",
        "body": "<p>Hello <b>{name}</b>,</p><p>Your application could not be approved at this time. Please contact support for details.</p>",
        "enabled": True,
    },
    "plan_purchase": {
        "name": "Plan Purchase",
        "event": "Triggered when an Institution purchases a plan",
        "recipient": "Institution",
        "subject": "Plan Activated on ProEduServ",
        "body": "<p>Hello <b>{name}</b>,</p><p>Thank you for purchasing your ProEduServ membership plan. Your benefits are now active.</p>",
        "enabled": True,
    },
    "enquiry_received": {
        "name": "New Enquiry Notification (Privacy-Safe)",
        "event": "Triggered when an enquiry form is submitted",
        "recipient": "Institution",
        "subject": "New Admission Enquiry on ProEduServ",
        "body": "<p>Hello Team,</p><p>A new admission enquiry has arrived in your ProEduServ dashboard. Parent phone and email are protected for privacy.</p>",
        "enabled": True,
    },
    "broadcast_promo": {
        "name": "Admission Season Promotion",
        "event": "Broadcast / Promotion template",
        "recipient": "Owners / Students / Both",
        "subject": "Admissions 2027-28 Open on ProEduServ!",
        "body": "<p>Hello <b>{name}</b>,</p><p>Explore top colleges, verified fees, and admission dates on ProEduServ today!</p>",
        "enabled": True,
    },
}


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_email_templates(request):
    ensure_defaults()
    cfg, _ = SiteConfig.objects.get_or_create(
        key="email_templates",
        defaults={"value": DEFAULT_PROEDUSERV_EMAIL_TEMPLATES},
    )
    templates = dict(DEFAULT_PROEDUSERV_EMAIL_TEMPLATES)
    if isinstance(cfg.value, dict):
        templates.update(cfg.value)

    if request.method == "GET":
        from .services import get_superadmin_email_addresses
        _addrs = get_superadmin_email_addresses()
        return Response({"ok": True, "templates": templates, "emailLogoUrl": _addrs.get("raw_logo_url", ""), "siteUrl": _addrs.get("site_url", "https://pro-edu-serv-one.vercel.app"), "fromEmail": _addrs.get("from_email", ""), "toEmail": _addrs.get("to_email", ""), "leadEmail": _addrs.get("lead_email", "")})

    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied

    new_tpls = request.data.get("templates")
    if not isinstance(new_tpls, dict):
        return Response({"error": "Invalid templates payload"}, status=400)
    cfg.value = new_tpls
    cfg.save()
    _email_cfg_keys = ("emailLogoUrl", "siteUrl", "fromEmail", "toEmail", "leadEmail")
    if any(k in request.data for k in _email_cfg_keys):
        cat_sc, _ = SiteConfig.objects.get_or_create(key="category_contacts", defaults={"value": {}})
        cval = dict(cat_sc.value) if isinstance(cat_sc.value, dict) else {}
        for k in _email_cfg_keys:
            if k in request.data:
                cval[k] = str(request.data.get(k) or "").strip()
        cat_sc.value = cval
        cat_sc.save()
    for slug_k, tdata in (new_tpls or {}).items():
        if isinstance(tdata, dict):
            EmailTemplate.objects.filter(slug=slug_k).update(
                subject=str(tdata.get("subject") or "")[:240],
                body_html=str(tdata.get("bodyHtml") or tdata.get("body") or ""),
            )
    return Response({"ok": True, "templates": new_tpls, "emailLogoUrl": str(request.data.get("emailLogoUrl") or "").strip()})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_broadcast(request):
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    segment = request.data.get("segment") or "all"
    state_filter = (request.data.get("state") or "").strip()
    city_filter = (request.data.get("city") or "").strip()
    template_key = (request.data.get("template_key") or "").strip()
    title = (request.data.get("title") or "").strip()
    body = (request.data.get("body") or "").strip()
    if template_key:
        cfg = SiteConfig.objects.filter(key="email_templates").first()
        tpls = dict(DEFAULT_PROEDUSERV_EMAIL_TEMPLATES)
        if cfg and isinstance(cfg.value, dict):
            tpls.update(cfg.value)
        tpl = tpls.get(template_key)
        if tpl and isinstance(tpl, dict):
            title = title or tpl.get("subject", "")
            body = body or tpl.get("bodyHtml") or tpl.get("body") or ""
        if not title or not body:
            db_tpl = EmailTemplate.objects.filter(slug=template_key).first()
            if db_tpl:
                title = title or db_tpl.subject or ""
                body = body or db_tpl.body_html or ""
    if not title or not body:
        return Response({"error": "Select a template or provide title & message body."}, status=400)
    qs = PortalAccount.objects.select_related("institution").all()
    if segment == "parents":
        qs = qs.filter(role="parent")
    elif segment == "owners":
        qs = qs.filter(role="school")
    if state_filter:
        qs = qs.filter(Q(city__icontains=state_filter) | Q(institution__state__icontains=state_filter))
    if city_filter:
        qs = qs.filter(Q(city__icontains=city_filter) | Q(institution__city__icontains=city_filter))

    recipients = []
    seen_emails = set()
    for acc in qs[:300]:
        em = (acc.email or "").strip().lower()
        if not em or em in seen_emails:
            continue
        seen_emails.add(em)
        inst_name = (acc.institution.name if getattr(acc, "institution", None) else "") or "Your Institution"
        recipients.append({
            "email": em,
            "name": acc.full_name or "User",
            "institution": inst_name,
            "city": acc.city or "",
        })

    if not recipients:
        return Response({"ok": False, "error": "No recipients matched the selected filters.", "sent": 0}, status=400)

    def _fill_vars(text_val, r):
        out = str(text_val or "")
        for k, v in (
            ("name", r["name"]),
            ("institution", r["institution"]),
            ("school_name", r["institution"]),
            ("city", r["city"]),
        ):
            out = out.replace("{{" + k + "}}", v).replace("{" + k + "}", v)
        return out

    def _deliver_one(r):
        rendered_subj = _fill_vars(title, r)
        rendered_body = _fill_vars(body, r)
        html_payload = rendered_body if "<" in rendered_body else f"<p>{rendered_body}</p>"
        try:
            notify_user(r["email"], rendered_subj, rendered_body, "broadcast", "/")
        except Exception:
            pass
        try:
            ok, err = send_portal_email(r["email"], rendered_subj, html_payload, "broadcast")
            return ok, err
        except Exception as exc:
            return False, str(exc)

    if len(recipients) <= 15:
        from concurrent.futures import ThreadPoolExecutor
        sent = 0
        failed = 0
        last_err = ""
        with ThreadPoolExecutor(max_workers=5) as ex:
            for ok, err in ex.map(_deliver_one, recipients):
                if ok:
                    sent += 1
                else:
                    failed += 1
                    if err:
                        last_err = err
        log_audit(request, "broadcast", "send", segment, title, new_value={"recipients": sent, "failed": failed, "state": state_filter, "city": city_filter})
        if sent == 0 and failed > 0:
            return Response({"ok": False, "error": f"Email delivery failed: {last_err or 'Check email settings on Render'}", "sent": 0, "failed": failed}, status=500)
        msg = f"Broadcast sent to {sent} of {len(recipients)} recipient(s)!" + (f" ({failed} failed)" if failed else "")
        return Response({"ok": True, "sent": sent, "failed": failed, "total": len(recipients), "message": msg})
    else:
        import threading
        def _bg_broadcast(items):
            for item in items:
                _deliver_one(item)
        threading.Thread(target=_bg_broadcast, args=(list(recipients),), daemon=True).start()
        log_audit(request, "broadcast", "send", segment, title, new_value={"recipients": len(recipients), "queued": True, "state": state_filter, "city": city_filter})
        return Response({"ok": True, "sent": len(recipients), "total": len(recipients), "queued": True, "message": f"Broadcast queued in background for {len(recipients)} recipients!"})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_global_search(request):
    q = (request.GET.get("q") or "").strip()
    if len(q) < 2:
        return Response({"colleges": [], "users": [], "tickets": [], "pages": []})
    return Response(
        {
            "colleges": list(College.objects.filter(Q(name__icontains=q) | Q(city__icontains=q)).values("id", "name", "city", "slug")[:10]),
            "users": list(PortalAccount.objects.filter(Q(full_name__icontains=q) | Q(email__icontains=q)).values("id", "full_name", "email", "role")[:10]),
            "tickets": list(EnquiryTicket.objects.filter(Q(subject__icontains=q) | Q(ticket_no__icontains=q)).values("id", "ticket_no", "subject", "status")[:10]),
            "pages": list(LandingPageRecord.objects.filter(Q(url_path__icontains=q) | Q(h1__icontains=q)).values("id", "url_path", "h1")[:10]),
        }
    )


# ==============================================================================
# 6. SMART MULTILINGUAL SEARCH, NOTIFICATIONS, POPUP & RECOMMENDATIONS
# ==============================================================================

TRANSLIT_MAP = {
    "इंजीनियरिंग": "engineering",
    "मैनेजमेंट": "management",
    "बोर्डिंग": "boarding",
    "स्कूल": "school",
    "कॉलेज": "college",
    "पुणे": "pune",
    "मुंबई": "mumbai",
    "दिल्ली": "delhi",
    "बेंगलुरु": "bengaluru",
    "देहरादून": "dehradun",
    "ingineering": "engineering",
    "skool": "school",
    "kolej": "college",
    "mba": "management",
    "btech": "engineering",
    "b.tech": "engineering",
}


@api_view(["GET"])
@permission_classes([AllowAny])
def smart_search(request):
    raw_q = (request.GET.get("q") or "").strip()
    if not raw_q:
        return Response({"institutions": [], "pages": [], "cities": [], "message": ""})

    norm_q = raw_q.lower()
    for src, dst in TRANSLIT_MAP.items():
        norm_q = norm_q.replace(src, dst)

    # Apply DB synonyms
    for syn in MasterDataItem.objects.filter(kind="synonym", is_active=True):
        for al in syn.aliases or []:
            if al.lower() in norm_q:
                norm_q = norm_q.replace(al.lower(), syn.name.lower())

    # Intent parsing
    limit = 10
    m_top = re.search(r"\btop\s+(\d+)\b", norm_q)
    if m_top:
        limit = min(30, max(1, int(m_top.group(1))))
        norm_q = re.sub(r"\btop\s+\d+\b", "", norm_q)
    norm_q = re.sub(r"\b(best|top|colleges|college|schools|school|in|under|lakh|lakhs)\b", " ", norm_q).strip()
    tokens = [t for t in norm_q.split() if len(t) >= 2]

    qs = College.objects.filter(status="published")
    for tok in tokens[:5]:
        qs = qs.filter(Q(name__icontains=tok) | Q(city__icontains=tok) | Q(state__icontains=tok) | Q(institution_type__icontains=tok))

    institutions = list(
        qs.order_by("-rating", "name").values("id", "name", "slug", "city", "state", "institution_type", "rating", "sections")[:limit]
    )
    pages_qs = LandingPageRecord.objects.filter(status="published")
    for tok in tokens[:3]:
        pages_qs = pages_qs.filter(Q(url_path__icontains=tok) | Q(h1__icontains=tok) | Q(city__icontains=tok))
    pages = list(pages_qs.values("id", "url_path", "h1", "city", "state")[:5])

    total_found = len(institutions) + len(pages)
    SearchLog.objects.create(query=raw_q[:255], results_count=total_found, language="hi" if any(ord(c) > 127 for c in raw_q) else "en")

    return Response(
        {
            "query": raw_q,
            "parsed_tokens": tokens,
            "institutions": institutions,
            "pages": pages,
            "message": "No results found" if total_found == 0 else "",
        }
    )


@api_view(["GET", "POST", "DELETE"])
@permission_classes([AllowAny])
def notifications_api(request, notif_id=None):
    user_email = request.user.email if request.user and request.user.is_authenticated else (request.GET.get("email") or "")
    if request.method == "GET":
        is_admin = bool(request.user and request.user.is_authenticated and (request.user.is_staff or request.user.is_superuser))
        qs = Notification.objects.filter(Q(user_email="") | Q(user_email__iexact=user_email)) if user_email else Notification.objects.filter(user_email="")
        if not is_admin:
            qs = qs.exclude(link__startswith="/super-admin")
        unread = qs.filter(is_read=False).count()
        return Response(
            {
                "unread_count": unread,
                "results": [
                    {
                        "id": n.id,
                        "type": n.notif_type,
                        "title": n.title,
                        "body": n.body,
                        "link": n.link,
                        "is_read": n.is_read,
                        "created_at": n.created_at,
                    }
                    for n in qs[:30]
                ],
            }
        )

    if request.method == "DELETE" and notif_id:
        Notification.objects.filter(id=notif_id).delete()
        return Response({"ok": True})

    if request.data.get("mark_all"):
        Notification.objects.filter(Q(user_email="") | Q(user_email__iexact=user_email)).update(is_read=True)
        return Response({"ok": True})
    if notif_id:
        Notification.objects.filter(id=notif_id).update(is_read=True)
    return Response({"ok": True})


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def entry_popup_api(request):
    ensure_defaults()
    cfg_obj, _ = SiteConfig.objects.get_or_create(key="popup_config", defaults={"value": {"enabled": True}})
    cfg = cfg_obj.value
    if request.method == "GET":
        if request.GET.get("track") == "view":
            cfg["views"] = int(cfg.get("views", 0)) + 1
            cfg_obj.value = cfg
            cfg_obj.save()
        return Response(cfg)

    if request.data.get("action") == "dismiss":
        cfg["dismisses"] = int(cfg.get("dismisses", 0)) + 1
        cfg_obj.value = cfg
        cfg_obj.save()
        return Response({"ok": True})

    d = request.data
    email = (d.get("email") or "").strip().lower()
    if cfg.get("require_otp", True):
        ok, msg = verify_otp_code(email, (d.get("otp") or "").strip())
        if not ok:
            return Response({"error": msg}, status=400)
    PopupSubmission.objects.create(
        name=d.get("name") or "",
        email=email,
        phone=d.get("phone") or "",
        interest=d.get("interest") or "",
        city=d.get("city") or "",
    )
    cfg["submits"] = int(cfg.get("submits", 0)) + 1
    cfg_obj.value = cfg
    cfg_obj.save()
    try:
        c_ctx = {
            "name": (d.get("name") or "Student/Parent").strip(),
            "email": email,
            "phone": (d.get("phone") or "").strip(),
            "interest": (d.get("interest") or "Admissions").strip(),
            "city": (d.get("city") or "India").strip(),
            "message": "Entry Counselling Popup Request",
        }
        if email:
            send_email("counsellor_request", "parent", c_ctx)
        send_email("counsellor_request", "admin", c_ctx)
    except Exception:
        pass
    return Response({"ok": True, "message": "Thank you! Our admission counselor will contact you shortly."})


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def recommendations_api(request):
    if request.method == "POST":
        if request.data.get("clear"):
            skey = request.data.get("session_key") or ""
            UserActivity.objects.filter(session_key=skey).delete()
            return Response({"ok": True})
        UserActivity.objects.create(
            session_key=request.data.get("session_key") or "anon",
            user_email=request.user.email if request.user and request.user.is_authenticated else "",
            activity_type=request.data.get("activity_type") or "view",
            institution_id=int(request.data.get("institution_id") or 0),
            city=request.data.get("city") or "",
            state=request.data.get("state") or "",
            category=request.data.get("category") or "",
        )
        return Response({"ok": True})

    skey = request.GET.get("session_key") or "anon"
    recent = UserActivity.objects.filter(session_key=skey).order_by("-created_at")[:5]
    cities = [r.city for r in recent if r.city]
    qs = College.objects.filter(status="published")
    if cities:
        qs = qs.filter(city__in=cities)
    recs = list(qs.order_by("-rating")[:6].values("id", "name", "slug", "city", "state", "rating", "institution_type"))
    if not recs:
        recs = list(College.objects.filter(status="published").order_by("-rating")[:6].values("id", "name", "slug", "city", "state", "rating", "institution_type"))
    return Response({"personalized": bool(cities), "results": recs})


@api_view(["POST"])
@permission_classes([AllowAny])
def portal_enquiries_create(request):
    d = request.data
    inst_name = (d.get("schoolName") or d.get("institutionName") or "").strip()
    child_name = (d.get("childName") or "").strip()
    class_name = (d.get("className") or "").strip()
    parent_name = (d.get("parentName") or "").strip()
    mobile = (d.get("mobile") or "").strip()
    if not inst_name or not child_name or not parent_name or not mobile:
        return Response({"error": "Institution, student name, parent name, and mobile are required."}, status=400)

    enq = InstitutionEnquiry.objects.create(
        institution_id=d.get("schoolId") or d.get("institutionId"),
        institution_name=inst_name,
        institution_city=(d.get("institutionCity") or "").strip(),
        child_name=child_name,
        class_name=class_name or "Class 5",
        session=(d.get("session") or "2027-28").strip(),
        parent_name=parent_name,
        relation=(d.get("relation") or "Mother").strip(),
        mobile=mobile,
        email=(d.get("email") or "").strip(),
        user_city=(d.get("city") or "").strip(),
        note=(d.get("note") or "").strip(),
    )
    notify_user("", f"New Institution Enquiry: {inst_name}", f"{parent_name} ({child_name} - {class_name})", "enquiry", "/super-admin")
    log_audit(request, "enquiries", "create", enq.id, f"{parent_name} -> {inst_name}")
    enq_ctx = {
        "name": parent_name,
        "email": enq.email,
        "institution": inst_name,
        "child_name": child_name,
        "class_name": enq.class_name,
        "city": enq.user_city or enq.institution_city or "India",
    }
    owner_acc = PortalAccount.objects.filter(role="school").filter(
        Q(institution_name__iexact=inst_name) | (Q(linked_school_id=enq.institution_id) if enq.institution_id else Q(pk=-1))
    ).first()
    school_reply = (owner_acc.email or "").strip() if owner_acc and owner_acc.email else ""
    if enq.email:
        try:
            send_email("enquiry_submitted", "parent", {**enq_ctx, "school_reply_email": school_reply})
        except Exception:
            pass
    if owner_acc and owner_acc.email:
        try:
            send_email(
                "enquiry_submitted",
                "school",
                {
                    **enq_ctx,
                    "email": owner_acc.email,
                    "user_email": enq.email or "",
                    "reply_to": enq.email or "",
                    "reply_to_name": parent_name,
                },
            )
        except Exception:
            pass
    try:
        from .services import ensure_workflow_email_templates
        ensure_workflow_email_templates()
        lead_payload = {
            **enq_ctx,
            "mobile": mobile,
            "user_email": enq.email or "Not provided",
        }
        send_email("enquiry_submitted", "lead", lead_payload)
        send_email("enquiry_submitted", "admin", lead_payload)
    except Exception as _enq_mail_err:
        print(f"[ProEduServ enquiry mail err] {_enq_mail_err}")
    return Response({"ok": True, "id": enq.id, "message": "Enquiry submitted successfully!"})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_enquiries_list(request):
    denied = _require_admin_perm(request, "overview", "view")
    if denied:
        return denied
    enqs = [
        {
            "id": e.id,
            "institution_id": e.institution_id,
            "institution_name": e.institution_name,
            "institution_city": e.institution_city,
            "child_name": e.child_name,
            "class_name": e.class_name,
            "session": e.session,
            "parent_name": e.parent_name,
            "relation": e.relation,
            "mobile": e.mobile,
            "email": e.email,
            "user_city": e.user_city,
            "note": e.note,
            "status": e.status,
            "created_at": e.created_at,
        }
        for e in InstitutionEnquiry.objects.all()[:200]
    ]
    counselling = [
        {
            "id": c.id,
            "name": c.name,
            "phone": c.phone,
            "email": c.email,
            "stream_interest": c.stream_interest,
            "city_preference": c.city_preference,
            "budget_range": c.budget_range,
            "message": c.message,
            "created_at": c.created_at,
        }
        for c in CounsellingLead.objects.all()[:200]
    ]
    return Response({"institution_enquiries": enqs, "counselling_leads": counselling})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_enquiry_status(request, enq_id):
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    enq = InstitutionEnquiry.objects.filter(id=enq_id).first()
    if not enq:
        return Response({"error": "Enquiry not found."}, status=404)
    new_status = request.data.get("status") or enq.status
    old_status = enq.status
    enq.status = new_status
    enq.save()
    log_audit(request, "enquiries", "status", enq.id, enq.institution_name, {"status": old_status}, {"status": new_status})
    return Response({"ok": True, "status": enq.status})


def _purge_orphan_portal_user(email: str) -> None:
    """If an owner/parent was deleted leaving an orphan non-staff Django User, remove it so the email can register again."""
    clean = (email or "").strip().lower()
    if not clean:
        return
    for u in list(User.objects.filter(email__iexact=clean)):
        if u.is_superuser or u.is_staff:
            continue
        if not PortalAccount.objects.filter(user=u).exists():
            try:
                u.delete()
            except Exception:
                pass


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal_check_email(request):
    email = (request.GET.get("email") or "").strip().lower()
    if not email:
        return Response({"exists": False})
    exists = User.objects.filter(Q(username=email) | Q(email__iexact=email)).exists()
    return Response({"exists": exists})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_coupons(request):
    if request.method == "GET":
        coupons = [
            {
                "id": c.id,
                "code": c.code,
                "discount_percent": c.discount_percent,
                "max_discount_inr": c.max_discount_inr,
                "is_active": c.is_active,
                "expires_at": c.expires_at.isoformat() if c.expires_at else None,
            }
            for c in Coupon.objects.all().order_by("-id")
        ]
        return Response({"ok": True, "coupons": coupons})

    denied = _require_admin_perm(request, "plans", "edit")
    if denied:
        return denied
    code = (request.data.get("code") or "").strip().upper()
    if not code:
        return Response({"error": "Coupon code required."}, status=400)
    if Coupon.objects.filter(code__iexact=code).exists():
        return Response({"error": "Coupon code already exists."}, status=400)
    c = Coupon.objects.create(
        code=code,
        discount_percent=int(request.data.get("discount_percent") or 10),
        max_discount_inr=int(request.data.get("max_discount_inr") or 5000),
        is_active=bool(request.data.get("is_active", True)),
        expires_at=request.data.get("expires_at") or None,
    )
    return Response({"ok": True, "id": c.id, "code": c.code}, status=201)


@api_view(["PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_coupon_detail(request, coupon_id):
    denied = _require_admin_perm(request, "plans", "edit")
    if denied:
        return denied
    c = Coupon.objects.filter(id=coupon_id).first()
    if not c:
        return Response({"error": "Coupon not found."}, status=404)
    if request.method == "DELETE":
        c.delete()
        return Response({"ok": True})
    if "is_active" in request.data:
        c.is_active = bool(request.data.get("is_active"))
    if "discount_percent" in request.data:
        c.discount_percent = int(request.data.get("discount_percent"))
    if "max_discount_inr" in request.data:
        c.max_discount_inr = int(request.data.get("max_discount_inr"))
    c.save()
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_portal_users(request):
    denied = _require_admin_perm(request, "overview", "view")
    if denied:
        return denied
    role_filter = (request.GET.get("role") or "").strip()
    qs = PortalAccount.objects.select_related("user").order_by("-created_at")
    if role_filter in ("school", "parent"):
        qs = qs.filter(role=role_filter)

    vault_cfg = SiteConfig.objects.filter(key="portal_password_vault").first()
    pw_vault = vault_cfg.value if vault_cfg and isinstance(vault_cfg.value, dict) else {}

    rows = []
    for acc in qs[:300]:
        reqs = list(
            PendingChangeRequest.objects.filter(owner=acc)
            .order_by("-created_at")
            .values("id", "request_type", "title", "status", "review_reason", "old_data", "new_data", "created_at", "institution_id")
        )
        linked_colleges = []
        if acc.linked_school_id or acc.institution_name:
            l_obj, l_kind = resolve_linked_institution(acc)
            if l_obj:
                linked_colleges.append({
                    "id": l_obj.id,
                    "kind": l_kind,
                    "name": l_obj.name,
                    "city": l_obj.city,
                    "state": l_obj.state,
                    "slug": l_obj.slug,
                    "sections": getattr(l_obj, "sections", ["boarding_school"] if l_kind == "boarding_school" else []),
                })
        rows.append(
            {
                "id": acc.id,
                "role": acc.role,
                "full_name": acc.full_name,
                "student_name": acc.student_name,
                "designation": acc.designation,
                "institution_name": acc.institution_name,
                "linked_school_id": acc.linked_school_id,
                "linked_colleges": linked_colleges,
                "email": acc.email,
                "mobile": acc.mobile,
                "city": acc.city or acc.preferred_city,
                "state": acc.state,
                "admission_type": acc.admission_type,
                "looking_for_class": acc.looking_for_class,
                "status": acc.status,
                "school_link_status": acc.school_link_status,
                "current_password": pw_vault.get((acc.email or "").strip().lower(), ""),
                "created_at": acc.created_at,
                "active_plan": (
                    lambda s: (
                        {
                            "plan_name": s.plan_name,
                            "leads_remaining": max(0, (s.leads_allocated or 0) - (s.leads_used or 0)),
                            "days_remaining": max(0, ((s.end_date.date() if hasattr(s.end_date, "date") else s.end_date) - timezone.localdate()).days) if s.end_date else 0,
                        }
                        if s else None
                    )
                )(Subscription.objects.filter(owner_email__iexact=acc.email, status="active").order_by("-created_at").first()),
                "requests": reqs,
            }
        )
    return Response(rows)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_portal_user_reset_password(request, acc_id):
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    acc = PortalAccount.objects.select_related("user").filter(id=acc_id).first()
    if not acc or not acc.user:
        return Response({"error": "Account not found."}, status=404)
    new_pw = (request.data.get("password") or "").strip()
    if len(new_pw) < 6:
        return Response({"error": "Password must be at least 6 characters."}, status=400)
    acc.user.set_password(new_pw)
    acc.user.save()
    vault_cfg, _ = SiteConfig.objects.get_or_create(key="portal_password_vault", defaults={"value": {}})
    vault = dict(vault_cfg.value) if isinstance(vault_cfg.value, dict) else {}
    vault[(acc.email or "").strip().lower()] = new_pw
    vault_cfg.value = vault
    vault_cfg.save()
    log_audit(request, "users", "reset_password", acc.id, acc.email)
    return Response({"ok": True, "email": acc.email, "password": new_pw})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_reviews_activity(request):
    denied = _require_admin_perm(request, "overview", "view")
    if denied:
        return denied
    reviews_qs = ParentReview.objects.select_related("parent").order_by("-created_at")[:250]
    shortlists_qs = ParentShortlist.objects.select_related("parent").order_by("-created_at")[:250]
    reviews = [
        {
            "id": r.id,
            "parentName": r.parent.full_name or r.parent.email,
            "parentEmail": r.parent.email,
            "institutionId": r.institution_id,
            "institutionName": r.institution_name,
            "institutionKind": r.institution_kind,
            "institutionSlug": r.institution_slug,
            "rating": r.rating,
            "title": r.title,
            "text": r.text,
            "status": r.status or ("approved" if r.is_approved else "pending"),
            "isApproved": r.is_approved,
            "schoolReply": r.school_reply,
            "schoolReplyStatus": r.school_reply_status,
            "schoolReplyBy": r.school_reply_by,
            "createdAt": r.created_at.strftime("%d %b %Y, %I:%M %p"),
        }
        for r in reviews_qs
    ]
    shortlists = [
        {
            "id": s.id,
            "parentName": s.parent.full_name or s.parent.email,
            "parentEmail": s.parent.email,
            "institutionId": s.institution_id,
            "institutionName": s.institution_name,
            "city": s.city,
            "state": s.state,
            "boardOrStream": s.board_or_stream,
            "slug": s.slug,
            "createdAt": s.created_at.strftime("%d %b %Y, %I:%M %p"),
        }
        for s in shortlists_qs
    ]
    return Response(
        {
            "counts": {
                "pendingReviews": sum(1 for x in reviews if x["status"] == "pending"),
                "approvedReviews": sum(1 for x in reviews if x["status"] == "approved"),
                "pendingReplies": sum(1 for x in reviews if x["schoolReplyStatus"] == "pending"),
                "totalShortlists": len(shortlists),
            },
            "reviews": reviews,
            "shortlists": shortlists,
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_review_decide(request, review_id):
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    rev = ParentReview.objects.select_related("parent").filter(id=review_id).first()
    if not rev:
        return Response({"error": "Review not found."}, status=404)
    target = (request.data.get("target") or "review").strip().lower()
    decision = (request.data.get("decision") or "").strip().lower()
    if decision not in ("approve", "reject"):
        return Response({"error": "Decision must be approve or reject."}, status=400)

    def _notify_owners(title, body):
        q = Q()
        if rev.institution_id:
            q |= Q(linked_school_id=rev.institution_id)
        if rev.institution_name:
            q |= Q(institution_name__iexact=rev.institution_name.strip())
        if not q:
            return
        for owner in PortalAccount.objects.filter(role="school").filter(q):
            if owner.email:
                notify_user(owner.email, title, body, "review", "/school?tab=reviews")

    if target == "reply":
        if not rev.school_reply:
            return Response({"error": "No school reply to moderate."}, status=400)
        rev.school_reply_status = "approved" if decision == "approve" else "rejected"
        rev.save(update_fields=["school_reply_status"])
        log_audit(request, "reviews", f"reply_{decision}", rev.id, rev.institution_name)
        if decision == "approve":
            _notify_owners(
                "Official Reply Approved",
                f"Your official reply on {rev.institution_name} is now live on the website.",
            )
            if rev.parent.email:
                notify_user(
                    rev.parent.email,
                    f"{rev.institution_name} Replied to Your Review",
                    rev.school_reply[:160],
                    "review_reply",
                    "/parent?tab=reviews",
                )
        else:
            _notify_owners(
                "Official Reply Not Approved",
                f"Your reply on {rev.institution_name} was rejected by Super Admin.",
            )
        return Response({"ok": True, "schoolReplyStatus": rev.school_reply_status})

    rev.status = "approved" if decision == "approve" else "rejected"
    rev.is_approved = decision == "approve"
    rev.save(update_fields=["status", "is_approved"])
    log_audit(request, "reviews", f"review_{decision}", rev.id, rev.institution_name)
    if decision == "approve":
        if rev.parent.email:
            notify_user(
                rev.parent.email,
                "Your Review Is Live!",
                f"Your {rev.rating}★ review for {rev.institution_name} was approved by Super Admin.",
                "review",
                "/parent?tab=reviews",
            )
        _notify_owners(
            "Parent Review Approved & Published",
            f"A {rev.rating}★ parent review for {rev.institution_name} is now live. You can reply from your dashboard.",
        )
    else:
        if rev.parent.email:
            notify_user(
                rev.parent.email,
                "Review Update",
                f"Your review for {rev.institution_name} was not approved.",
                "review",
                "/parent?tab=reviews",
            )
    return Response({"ok": True, "status": rev.status, "isApproved": rev.is_approved})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def superadmin_institutions_picker(request):
    denied = _require_admin_perm(request, "overview", "view")
    if denied:
        return denied
    cat = (request.GET.get("category") or "engineering").strip().lower()
    q = (request.GET.get("q") or "").strip()
    results = []

    if cat == "boarding":
        qs = BoardingSchool.objects.all()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))
        for b in qs.order_by("-rating", "name")[:30]:
            results.append({
                "id": f"boarding-{b.id}",
                "rawId": b.id,
                "kind": "boarding_school",
                "category": "Boarding School",
                "name": b.name,
                "slug": b.slug,
                "city": b.city or "",
                "state": b.state or "",
                "rating": float(b.rating or 4.5),
                "reviews": 0,
                "image": b.cover_image_url or b.logo_url or "",
                "badge": ", ".join(b.boards or []) or b.boarding_type or "Boarding",
                "description": (b.description or "")[:160],
                "metric1Label": "Annual Fee",
                "metric1Value": f"₹{int(b.annual_fee_min_inr):,}" if b.annual_fee_min_inr else "On Request",
                "metric2Label": "Grades",
                "metric2Value": b.grades_offered or "K–XII",
                "link": f"/boarding-school/{b.slug}",
                "logo": b.logo_url or "",
                "established": b.established_year,
                "boards": list(b.boards or []),
                "boardingType": b.boarding_type or "",
                "gender": b.gender_type or "",
                "feeMin": b.annual_fee_min_inr,
            })
    else:
        qs = College.objects.all()
        if cat == "management":
            qs = qs.filter(
                Q(sections__icontains="management")
                | Q(streams__icontains="management")
                | Q(streams__icontains="mba")
            )
        elif cat == "engineering":
            qs = qs.filter(
                Q(sections__icontains="engineering")
                | Q(streams__icontains="engineering")
                | Q(streams__icontains="b.tech")
            )
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))
        for c in qs.prefetch_related("fees", "courses").order_by("-rating", "name")[:30]:
            fee_vals = [f.annual_fee_min_inr for f in c.fees.all() if f.annual_fee_min_inr is not None]
            if not fee_vals:
                fee_vals = [x.fee_min_inr for x in c.courses.all() if x.fee_min_inr is not None]
            min_fee = min(fee_vals) if fee_vals else None
            results.append({
                "id": f"college-{c.id}",
                "rawId": c.id,
                "kind": "college",
                "category": "Management" if cat == "management" else "Engineering",
                "name": c.name,
                "slug": c.slug,
                "city": c.city or "",
                "state": c.state or "",
                "rating": float(c.rating or 4.5),
                "reviews": 0,
                "image": c.cover_image_url or c.logo_url or "",
                "badge": f"Estd. {c.established_year}" if c.established_year else (c.ownership or "Verified"),
                "description": (c.description or "")[:160],
                "metric1Label": "Min Fee",
                "metric1Value": f"₹{int(min_fee):,}" if min_fee else "Check Fees",
                "metric2Label": "Avg CTC",
                "metric2Value": f"₹{c.average_package_lpa} LPA" if c.average_package_lpa else (c.city or "India"),
                "link": f"/college/{c.slug}",
                "logo": c.logo_url or "",
                "established": c.established_year,
                "boards": [c.affiliation] if c.affiliation else [],
                "feeMin": min_fee,
            })
    return Response({"results": results})


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_listing_overrides(request):
    """Manage A2 State / City wise manual Listing SEO overrides (SEO, About, Highlights, FAQs, Show/Hide)."""
    ensure_defaults()
    cfg, _ = SiteConfig.objects.get_or_create(key="listing_seo_overrides", defaults={"value": {}})
    overrides = dict(cfg.value) if isinstance(cfg.value, dict) else {}

    if request.method == "GET":
        path = (request.GET.get("path") or "").strip().rstrip("/") or ""
        if path:
            return Response({"ok": True, "path": path, "override": overrides.get(path), "allPaths": sorted(overrides.keys())})
        return Response({"ok": True, "overrides": overrides, "allPaths": sorted(overrides.keys())})

    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied

    path = (request.data.get("path") or "").strip().rstrip("/") or "/"
    if request.method == "DELETE":
        overrides.pop(path, None)
        cfg.value = overrides
        cfg.save()
        return Response({"ok": True, "overrides": overrides, "allPaths": sorted(overrides.keys())})

    payload = request.data.get("override")
    if not isinstance(payload, dict):
        return Response({"error": "Invalid override payload"}, status=400)
    overrides[path] = payload
    cfg.value = overrides
    cfg.save()
    log_audit(request, "seo", "listing_override", path, path, {}, payload)
    return Response({"ok": True, "path": path, "override": payload, "allPaths": sorted(overrides.keys())})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_portal_user_approve_stage(request, acc_id):
    """
    Separate 2-step approval for Institution Owners:
      - stage="owner"  -> Approves/Rejects Owner Profile (Stage 1) and sends Owner Approval email.
      - stage="school" -> Approves/Rejects School Listing/Claim (Stage 2), links right BoardingSchool/College,
                          and sends School Approval email.
    """
    denied = _require_admin_perm(request, "approvals", "approve")
    if denied:
        return denied
    acc = PortalAccount.objects.select_related("user").filter(id=acc_id).first()
    if not acc:
        return Response({"error": "Account not found."}, status=404)

    stage = (request.data.get("stage") or "owner").strip().lower()
    decision = (request.data.get("decision") or "approve").strip().lower()
    reason = (request.data.get("reason") or "").strip() or ("Approved by Super Admin" if decision == "approve" else "Rejected by Super Admin")

    inst_obj, inst_kind = resolve_linked_institution(acc)
    inst_name = (inst_obj.name if inst_obj else acc.institution_name) or "Your Institution"

    if stage == "owner":
        acc.status = "approved" if decision == "approve" else "rejected"
        acc.save(update_fields=["status"])
        if decision == "approve":
            send_email("owner_approved", "school", {"name": acc.full_name, "email": acc.email, "institution": inst_name, "reason": reason})
            notify_user(acc.email, "Owner Account Approved", f"Your owner account for {inst_name} is approved. {reason}", "approval", "/school")
        else:
            send_email("admin_rejection", "school", {"name": acc.full_name, "email": acc.email, "institution": inst_name, "reason": reason})
            notify_user(acc.email, "Owner Account Rejected", reason, "approval", "/school")
        log_audit(request, "approvals", f"owner_{decision}", acc.id, f"{acc.full_name} ({inst_name})", reason=reason)
        return Response({"ok": True, "stage": "owner", "status": acc.status, "school_link_status": acc.school_link_status})

    # stage == "school"
    if decision == "approve":
        if inst_obj:
            acc.linked_school_id = inst_obj.id
            acc.institution_name = inst_obj.name
        acc.school_link_status = "approved"
        acc.edit_approval_status = "approved"
        acc.save(update_fields=["linked_school_id", "institution_name", "school_link_status", "edit_approval_status"])
        PendingChangeRequest.objects.filter(owner=acc, status="pending", request_type__in=("claim_school", "new_school")).update(
            status="approved",
            review_reason=reason,
            reviewed_by=request.user.username,
            reviewed_at=timezone.now(),
        )
        send_email("admin_approval", "school", {"name": acc.full_name, "email": acc.email, "institution": inst_name, "reason": reason})
        notify_user(acc.email, f"School Listing Approved: {inst_name}", reason, "approval", "/school")
    else:
        acc.school_link_status = "rejected"
        acc.save(update_fields=["school_link_status"])
        PendingChangeRequest.objects.filter(owner=acc, status="pending", request_type__in=("claim_school", "new_school")).update(
            status="rejected",
            review_reason=reason,
            reviewed_by=request.user.username,
            reviewed_at=timezone.now(),
        )
        send_email("admin_rejection", "school", {"name": acc.full_name, "email": acc.email, "institution": inst_name, "reason": reason})
        notify_user(acc.email, f"School Listing Rejected: {inst_name}", reason, "approval", "/school")

    log_audit(request, "approvals", f"school_{decision}", acc.id, inst_name, reason=reason)
    return Response({"ok": True, "stage": "school", "status": acc.status, "school_link_status": acc.school_link_status})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_portal_user_create(request):
    """Create a new School Owner or Parent account directly from Super Admin."""
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    d = request.data
    role = (d.get("role") or "school").strip().lower()
    if role not in ("school", "parent"):
        role = "school"
    email = (d.get("email") or "").strip().lower()
    password = (d.get("password") or "").strip() or "ProEdu@123"
    full_name = (d.get("full_name") or d.get("name") or "").strip()
    if not email or "@" not in email:
        return Response({"error": "Valid email address is required."}, status=400)
    if not full_name:
        return Response({"error": "Full name is required."}, status=400)
    _purge_orphan_portal_user(email)
    if PortalAccount.objects.filter(email__iexact=email).exists() or User.objects.filter(email__iexact=email).exists():
        return Response({"error": "This email is already registered."}, status=400)

    base_u = email.split("@")[0][:24] or "user"
    uname = base_u
    idx = 1
    while User.objects.filter(username=uname).exists():
        idx += 1
        uname = f"{base_u}_{idx}"
    parts = full_name.split(" ", 1)
    user = User.objects.create_user(
        username=uname,
        email=email,
        password=password,
        first_name=parts[0][:30],
        last_name=(parts[1][:30] if len(parts) > 1 else ""),
    )
    acc = PortalAccount.objects.create(
        user=user,
        role=role,
        full_name=full_name,
        student_name=(d.get("student_name") or "").strip(),
        designation=(d.get("designation") or ("Founder / Principal" if role == "school" else "")).strip(),
        institution_name=(d.get("institution_name") or "").strip(),
        email=email,
        mobile=(d.get("mobile") or "").strip(),
        city=(d.get("city") or "").strip(),
        preferred_city=(d.get("city") or "").strip(),
        state=(d.get("state") or "").strip(),
        admission_type=(d.get("admission_type") or "Engineering").strip(),
        looking_for_class=(d.get("looking_for_class") or "").strip(),
        status=(d.get("status") or "approved").strip(),
        school_link_status=(d.get("school_link_status") or ("approved" if role == "school" and d.get("linked_school_id") else "none")).strip(),
        linked_school_id=d.get("linked_school_id") or None,
    )
    vault_cfg, _ = SiteConfig.objects.get_or_create(key="portal_password_vault", defaults={"value": {}})
    vault = dict(vault_cfg.value) if isinstance(vault_cfg.value, dict) else {}
    vault[email] = password
    vault_cfg.value = vault
    vault_cfg.save()
    log_audit(request, "users", "create_portal_user", acc.id, f"{role}: {email}")
    return Response({"ok": True, "id": acc.id, "email": email})


@api_view(["PATCH", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_portal_user_detail(request, acc_id):
    """Edit or cleanly delete a School Owner or Parent (also removes non-staff Django User so email can re-register!)."""
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    acc = PortalAccount.objects.select_related("user").filter(id=acc_id).first()
    if not acc:
        return Response({"error": "Account not found."}, status=404)

    if request.method == "DELETE":
        email = (acc.email or "").strip().lower()
        u = acc.user
        label = f"{acc.role}: {acc.full_name} ({email})"
        PendingChangeRequest.objects.filter(owner=acc).delete()
        acc.delete()
        if u and not u.is_superuser and not u.is_staff:
            if not PortalAccount.objects.filter(user=u).exists():
                try:
                    u.delete()
                except Exception:
                    pass
        if email:
            try:
                from .models import OtpChallenge as _OtpChallenge
                _OtpChallenge.objects.filter(email__iexact=email).delete()
            except Exception:
                pass
            vault_cfg = SiteConfig.objects.filter(key="portal_password_vault").first()
            if vault_cfg and isinstance(vault_cfg.value, dict) and email in vault_cfg.value:
                v = dict(vault_cfg.value)
                v.pop(email, None)
                vault_cfg.value = v
                vault_cfg.save()
        log_audit(request, "users", "delete_portal_user", acc_id, label)
        return Response({"ok": True, "message": "Account and user login deleted cleanly. This email can register again."})

    # PATCH / PUT edit
    d = request.data
    new_email = (d.get("email") or "").strip().lower()
    if new_email and new_email != (acc.email or "").strip().lower():
        _purge_orphan_portal_user(new_email)
        if PortalAccount.objects.filter(email__iexact=new_email).exclude(id=acc.id).exists():
            return Response({"error": "Another account already uses this email."}, status=400)
        acc.email = new_email
        if acc.user:
            acc.user.email = new_email
            acc.user.save(update_fields=["email"])

    for field in (
        "full_name", "student_name", "designation", "institution_name",
        "mobile", "city", "state", "admission_type", "looking_for_class",
        "status", "school_link_status",
    ):
        if field in d and d.get(field) is not None:
            setattr(acc, field, str(d.get(field)).strip())
    if "city" in d and d.get("city") is not None:
        acc.preferred_city = str(d.get("city")).strip()
    if "linked_school_id" in d:
        lsid = d.get("linked_school_id")
        acc.linked_school_id = int(lsid) if str(lsid or "").isdigit() else None
    acc.save()
    if acc.user and "full_name" in d:
        parts = (acc.full_name or "").split(" ", 1)
        acc.user.first_name = parts[0][:30]
        acc.user.last_name = (parts[1][:30] if len(parts) > 1 else "")
        acc.user.save(update_fields=["first_name", "last_name"])
    log_audit(request, "users", "update_portal_user", acc.id, f"{acc.full_name} ({acc.email})")
    return Response({"ok": True, "id": acc.id})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_portal_user_assign_plan(request, acc_id):
    """Assign or extend a subscription plan & lead credits directly from the Owners table (+ Plan button)."""
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    acc = PortalAccount.objects.filter(id=acc_id).first()
    if not acc:
        return Response({"error": "Owner account not found."}, status=404)
    d = request.data
    plan_name = (d.get("plan_name") or "Featured Annual Plan").strip()
    try:
        leads_total = max(0, int(d.get("leads_total") or 100))
        days_valid = max(1, int(d.get("days_valid") or 365))
        amount = max(0, int(d.get("amount") or 0))
    except (TypeError, ValueError):
        return Response({"error": "Invalid numeric values for leads, days, or amount."}, status=400)

    from datetime import timedelta
    today = timezone.localdate()
    end_dt = today + timedelta(days=days_valid)
    existing = Subscription.objects.filter(owner_email__iexact=acc.email, status="active").order_by("-created_at").first()
    if existing:
        existing.plan_name = plan_name
        existing.leads_allocated = leads_total
        existing.end_date = end_dt
        existing.save()
    else:
        Subscription.objects.create(
            owner_name=acc.full_name or acc.email,
            owner_email=acc.email,
            institution_name=acc.institution_name or acc.full_name or "Institution",
            plan_name=plan_name,
            leads_allocated=leads_total,
            leads_used=0,
            end_date=end_dt,
            status="active",
        )
    if amount > 0:
        try:
            PaymentInvoice.objects.create(
                invoice_number=f"ADM-{acc.id}-{int(timezone.now().timestamp())}",
                recipient_name=acc.full_name or acc.email,
                recipient_email=acc.email,
                plan_description=f"{plan_name} ({leads_total} leads / {days_valid}d)",
                subtotal=amount,
                total_amount=amount,
                payment_mode="ADMIN_ASSIGNED",
                status="paid",
            )
        except Exception:
            pass
    log_audit(request, "plans", "assign_plan", acc.id, f"{plan_name} ({leads_total} leads / {days_valid}d)")
    return Response({"ok": True, "message": f"Plan '{plan_name}' ({leads_total} credits, {days_valid} days) assigned!"})


@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def superadmin_institution_quick_edit(request, kind, inst_id):
    """Fetch or quick-edit a Boarding School or College right from the Owners & Approvals table."""
    denied = _require_admin_perm(request, "overview", "edit")
    if denied:
        return denied
    model_cls = BoardingSchool if kind == "boarding_school" else College
    obj = model_cls.objects.filter(id=inst_id).first()
    if not obj:
        return Response({"error": "Institution not found."}, status=404)

    if request.method == "GET":
        return Response({
            "ok": True,
            "id": obj.id,
            "kind": kind,
            "name": obj.name or "",
            "city": obj.city or "",
            "state": obj.state or "",
            "phone": getattr(obj, "phone", "") or "",
            "email": getattr(obj, "email", "") or "",
            "website": getattr(obj, "website", "") or "",
            "description": getattr(obj, "description", "") or "",
            "address": getattr(obj, "address", "") or "",
            "annual_fee_min": getattr(obj, "annual_fee_min", None) or getattr(obj, "fees_min", None) or "",
            "annual_fee_max": getattr(obj, "annual_fee_max", None) or getattr(obj, "fees_max", None) or "",
            "is_verified": bool(getattr(obj, "is_verified", False)),
            "slug": obj.slug,
        })

    d = request.data
    for f in ("name", "city", "state", "phone", "email", "website", "description", "address"):
        if f in d and hasattr(obj, f):
            setattr(obj, f, str(d.get(f) or "").strip())
    if "is_verified" in d and hasattr(obj, "is_verified"):
        obj.is_verified = bool(d.get("is_verified"))
    for fee_in, model_flds in (
        ("annual_fee_min", ("annual_fee_min", "fees_min")),
        ("annual_fee_max", ("annual_fee_max", "fees_max")),
    ):
        if fee_in in d and str(d.get(fee_in) or "").strip().isdigit():
            for mf in model_flds:
                if hasattr(obj, mf):
                    setattr(obj, mf, int(str(d.get(fee_in)).strip()))
    obj.save()
    log_audit(request, "institutions", "quick_edit", obj.id, f"{kind}: {obj.name}")
    return Response({"ok": True, "message": f"Updated '{obj.name}' successfully!"})


# ==============================================================================
# MAILBOX & ALIAS MANAGEMENT (MAILCOW HTTPS API, RBAC + AUDIT LOGGED)
# ==============================================================================


@api_view(["GET", "POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_mailboxes(request):
    action = "view" if request.method == "GET" else "edit"
    denied = _require_admin_perm(request, "settings", action)
    if denied:
        return denied

    from . import mailcow_service

    try:
        if request.method == "GET":
            return Response({"ok": True, **mailcow_service.list_mailboxes()})

        if request.method == "DELETE":
            target = (request.data.get("email") or request.GET.get("email") or "").strip()
            res = mailcow_service.delete_mailbox(target)
            log_audit(request, "settings", "mailbox_delete", res["email"], res["email"])
            return Response({"ok": True, **res})

        d = request.data or {}
        local_part = (d.get("name") or d.get("local_part") or d.get("localPart") or "").strip()
        display_name = (d.get("display_name") or d.get("displayName") or "").strip()
        password = d.get("password") or ""
        quota_mb = d.get("quota_mb", d.get("quotaMb", mailcow_service.DEFAULT_MAILBOX_QUOTA_MB))
        created = mailcow_service.create_mailbox(
            local_part=local_part,
            password=password,
            display_name=display_name,
            quota_mb=quota_mb,
        )
        # Never store or log mailbox passwords in AuditLog
        log_audit(
            request,
            "settings",
            "mailbox_create",
            created["email"],
            created["email"],
            new_value={"quota_mb": created["quota_mb"], "active": True},
        )
        return Response({"ok": True, "mailbox": created}, status=201)
    except mailcow_service.MailcowError as exc:
        return Response({"ok": False, "error": exc.message}, status=exc.status_code)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_mailbox_reset_password(request):
    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied

    from . import mailcow_service

    d = request.data or {}
    email = (d.get("email") or "").strip()
    new_password = d.get("password") or ""
    try:
        res = mailcow_service.reset_mailbox_password(email, new_password)
        # Never store or log mailbox passwords in AuditLog
        log_audit(
            request,
            "settings",
            "mailbox_reset_password",
            res["email"],
            res["email"],
            new_value={"password_reset": True},
        )
        return Response({"ok": True, **res})
    except mailcow_service.MailcowError as exc:
        return Response({"ok": False, "error": exc.message}, status=exc.status_code)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def superadmin_mailbox_toggle_status(request):
    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied

    from . import mailcow_service

    d = request.data or {}
    email = (d.get("email") or "").strip()
    if "active" not in d:
        return Response({"ok": False, "error": "'active' boolean field is required."}, status=400)
    active = bool(d.get("active"))
    try:
        res = mailcow_service.set_mailbox_active(email, active)
        log_audit(
            request,
            "settings",
            "mailbox_status",
            res["email"],
            res["email"],
            new_value={"active": res["active"]},
        )
        return Response({"ok": True, **res})
    except mailcow_service.MailcowError as exc:
        return Response({"ok": False, "error": exc.message}, status=exc.status_code)


@api_view(["POST", "DELETE"])
@permission_classes([IsAuthenticated])
def superadmin_mailbox_delete(request):
    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied

    from . import mailcow_service

    d = request.data or {}
    email = (d.get("email") or request.GET.get("email") or "").strip()
    try:
        res = mailcow_service.delete_mailbox(email)
        log_audit(request, "settings", "mailbox_delete", res["email"], res["email"])
        return Response({"ok": True, **res})
    except mailcow_service.MailcowError as exc:
        return Response({"ok": False, "error": exc.message}, status=exc.status_code)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_mailbox_aliases(request):
    action = "view" if request.method == "GET" else "edit"
    denied = _require_admin_perm(request, "settings", action)
    if denied:
        return denied

    from . import mailcow_service

    try:
        if request.method == "GET":
            return Response({"ok": True, **mailcow_service.list_aliases()})

        d = request.data or {}
        address = (d.get("address") or d.get("name") or "").strip()
        goto = (d.get("goto") or "").strip()
        active = bool(d.get("active", True))
        created = mailcow_service.create_alias(address, goto, active=active)
        log_audit(
            request,
            "settings",
            "alias_create",
            created["address"],
            f"{created['address']} -> {created['goto']}",
        )
        return Response({"ok": True, "alias": created}, status=201)
    except mailcow_service.MailcowError as exc:
        return Response({"ok": False, "error": exc.message}, status=exc.status_code)


@api_view(["DELETE", "POST"])
@permission_classes([IsAuthenticated])
def superadmin_mailbox_alias_delete(request, alias_id=None):
    denied = _require_admin_perm(request, "settings", "edit")
    if denied:
        return denied

    from . import mailcow_service

    target_id = str(alias_id or (request.data or {}).get("id") or request.GET.get("id") or "").strip()
    try:
        res = mailcow_service.delete_alias(target_id)
        log_audit(request, "settings", "alias_delete", res["id"], f"alias:{res['id']}")
        return Response({"ok": True, **res})
    except mailcow_service.MailcowError as exc:
        return Response({"ok": False, "error": exc.message}, status=exc.status_code)
