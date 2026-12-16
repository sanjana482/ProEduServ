from datetime import timedelta

from django.db.models import F, Q
from django.utils import timezone
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from colleges.models import BoardingSchool, College
from sections.models import FeaturedInstitution, RecommendedInstitution
from .models import (
    ContentItem,
    Coupon,
    InstitutionEnquiry,
    LandingPageRecord,
    ParentReview,
    ParentShortlist,
    PaymentInvoice,
    PendingChangeRequest,
    Plan,
    PortalAccount,
    Subscription,
)
from .view_counter import (
    MAX_IP_DAILY_LIMIT,
    MIN_IP_DAILY_LIMIT,
    attach_vid_cookie,
    get_view_settings_obj,
    record_unique_view,
)
from .services import ensure_defaults, log_audit, notify_user, resolve_institution, resolve_linked_institution, send_email


def _mask_phone(p: str) -> str:
    s = (p or "").strip()
    if len(s) < 6:
        return "98XXXXXX00"
    return f"{s[:2]}XXXXXX{s[-2:]}"


def _mask_email(e: str) -> str:
    s = (e or "").strip()
    if "@" not in s:
        return "****@gmail.com"
    local, dom = s.split("@", 1)
    return f"{local[:2]}****@{dom}"


def _get_account(user):
    acc = PortalAccount.objects.filter(Q(user=user) | Q(email__iexact=user.email)).first()
    if not acc and user and user.is_authenticated and user.email:
        acc = PortalAccount.objects.create(
            user=user,
            email=user.email,
            full_name=(user.get_full_name() or user.username or user.email.split("@")[0]),
            role="parent",
            status="active",
        )
    return acc


def _notify_school_owners(institution_id, institution_name, title, body="", notif_type="info", link="/school"):
    q = Q()
    if institution_id:
        q |= Q(linked_school_id=institution_id)
    if institution_name:
        q |= Q(institution_name__iexact=institution_name.strip())
    if not q:
        return
    owners = PortalAccount.objects.filter(role="school").filter(q)
    seen = set()
    for owner in owners:
        em = (owner.email or "").strip().lower()
        if em and em not in seen:
            seen.add(em)
            notify_user(em, title, body, notif_type, link)


@api_view(["GET"])
@permission_classes([AllowAny])
def portal_schools_search(request):
    from django.db.models import Case, IntegerField, Value, When

    q = (request.GET.get("q") or "").strip()
    if len(q) < 2:
        return Response({"data": []})
    rel_expr = Case(
        When(name__iexact=q, then=Value(0)),
        When(name__istartswith=q, then=Value(1)),
        When(name__icontains=q, then=Value(2)),
        When(city__istartswith=q, then=Value(3)),
        default=Value(4),
        output_field=IntegerField(),
    )
    cols = list(
        College.objects.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))
        .annotate(_rel=rel_expr)
        .order_by("_rel", "name")[:15]
        .values("id", "name", "slug", "city", "state", "institution_type", "_rel")
    )
    bss = list(
        BoardingSchool.objects.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))
        .annotate(_rel=rel_expr)
        .order_by("_rel", "name")[:15]
        .values("id", "name", "slug", "city", "state", "boards", "_rel")
    )
    out = [
        {"schoolId": c["id"], "id": c["id"], "kind": "college", "name": c["name"], "slug": c["slug"], "city": c["city"], "state": c["state"], "board": c["institution_type"] or "College", "_rel": c["_rel"]}
        for c in cols
    ] + [
        {"schoolId": b["id"], "id": b["id"], "kind": "boarding_school", "name": b["name"], "slug": b["slug"], "city": b["city"], "state": b["state"], "board": ", ".join(b["boards"] or ["CBSE"]), "_rel": b["_rel"]}
        for b in bss
    ]
    out.sort(key=lambda x: (x.get("_rel", 4), (x.get("name") or "").lower()))
    for row in out:
        row.pop("_rel", None)
    return Response({"data": out[:25]})

@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
def portal_parent_dashboard(request):
    acc = _get_account(request.user)
    if not acc:
        acc = PortalAccount.objects.create(
            user=request.user,
            role="parent",
            full_name=request.user.first_name or request.user.username,
            email=request.user.email or f"{request.user.username}@proeduserv.com",
            mobile="",
        )

    if request.method == "PUT":
        d = request.data
        for k, fld in [
            ("parentName", "full_name"),
            ("studentName", "student_name"),
            ("mobile", "mobile"),
            ("email", "email"),
            ("lookingForClass", "looking_for_class"),
            ("admissionType", "admission_type"),
            ("preferredCity", "preferred_city"),
            ("preferredBoard", "preferred_board"),
        ]:
            if k in d:
                setattr(acc, fld, d[k] or "")
        acc.profile_completion = 100
        acc.save()
        log_audit(request, "parent", "update_preferences", acc.id, acc.full_name)

    enqs = InstitutionEnquiry.objects.filter(Q(email__iexact=acc.email) | Q(mobile=acc.mobile)).order_by("-created_at")[:50]
    shortlists = ParentShortlist.objects.filter(parent=acc).order_by("-created_at")
    reviews = ParentReview.objects.filter(parent=acc).order_by("-created_at")
    rec_cols = list(College.objects.filter(status="published").order_by("-rating")[:6])
    return Response(
        {
            "profile": {
                "id": acc.id,
                "parentName": acc.full_name,
                "studentName": acc.student_name,
                "mobile": acc.mobile,
                "email": acc.email,
                "lookingForClass": acc.looking_for_class,
                "admissionType": acc.admission_type,
                "preferredCity": acc.preferred_city,
                "preferredBoard": acc.preferred_board,
                "profileCompletion": acc.profile_completion,
            },
            "enquiries": [
                {
                    "id": e.id,
                    "applicationNumber": f"PRO-{str(e.id).zfill(4)}",
                    "schoolId": e.institution_id,
                    "schoolName": e.institution_name,
                    "schoolCity": e.institution_city or e.user_city,
                    "childName": e.child_name,
                    "parentName": e.parent_name,
                    "mobile": e.mobile,
                    "className": e.class_name,
                    "session": e.session,
                    "status": e.status,
                    "isUnlocked": e.status in ("unlocked", "contacted", "converted"),
                    "schoolStatus": e.status,
                    "adminStatus": e.status,
                    "note": e.note,
                    "createdAt": e.created_at,
                }
                for e in enqs
            ],
            "shortlisted": [
                {
                    "schoolId": s.institution_id,
                    "name": s.institution_name,
                    "city": s.city,
                    "state": s.state,
                    "board": s.board_or_stream,
                    "slug": s.slug,
                }
                for s in shortlists
            ],
            "recommendedSchools": [
                {
                    "schoolId": c.id,
                    "name": c.name,
                    "slug": c.slug,
                    "area": c.locality or c.city,
                    "city": c.city,
                    "state": c.state,
                    "board": c.institution_type or "Engineering",
                    "rating": c.rating,
                    "fee": None,
                }
                for c in rec_cols
            ],
            "reviews": [
                {
                    "id": r.id,
                    "schoolName": r.institution_name,
                    "rating": r.rating,
                    "title": r.title,
                    "text": r.text,
                    "status": r.status or ("approved" if r.is_approved else "pending"),
                    "isApproved": r.is_approved,
                    "schoolReply": r.school_reply if r.school_reply_status == "approved" else "",
                    "schoolReplyStatus": r.school_reply_status,
                    "createdAt": r.created_at.strftime("%d %b %Y"),
                }
                for r in reviews
            ],
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_parent_shortlist_toggle(request):
    acc = _get_account(request.user)
    sid = int(request.data.get("schoolId") or 0)
    slug = (request.data.get("slug") or request.data.get("institutionSlug") or "").strip()
    req_kind = (request.data.get("institutionKind") or request.data.get("kind") or "").strip()
    req_name = (request.data.get("schoolName") or request.data.get("institutionName") or "").strip()
    obj, resolved_kind = resolve_institution(sid=sid, slug=slug, name=req_name, kind=req_kind)
    col = obj if resolved_kind == "college" else None
    bs = obj if resolved_kind == "boarding_school" else None
    if not sid and obj:
        sid = obj.id
    if not acc or not sid:
        return Response({"error": "Invalid schoolId."}, status=400)
    existing = ParentShortlist.objects.filter(parent=acc, institution_id=sid).first()
    if existing:
        existing.delete()
        return Response({"ok": True, "shortlisted": False, "message": "Removed from Shortlisted Schools."})
    inst_name = obj.name if obj else (request.data.get("schoolName") or f"Institution #{sid}")
    ParentShortlist.objects.create(
        parent=acc,
        institution_id=sid,
        institution_name=inst_name,
        city=obj.city if obj else "",
        state=obj.state if obj else "",
        board_or_stream=(col.institution_type if col else ", ".join(bs.boards or [])) if obj else "",
        slug=obj.slug if obj else slug,
    )
    actor = acc.full_name or acc.email
    notify_user(
        "",
        "Parent Shortlisted Institution",
        f"{actor} ({acc.email}) shortlisted {inst_name}.",
        "shortlist",
        "/super-admin?tab=reviews-activity",
    )
    _notify_school_owners(
        sid,
        inst_name,
        "New Parent Shortlist",
        f"{actor} shortlisted {inst_name}.",
        "shortlist",
        "/school?tab=dashboard",
    )
    try:
        send_email(
            "shortlist_added",
            "parent",
            {
                "name": actor,
                "email": acc.email,
                "institution": inst_name,
                "city": (obj.city if obj else "") or "India",
            },
        )
    except Exception:
        pass
    return Response({"ok": True, "shortlisted": True, "message": "Added to Shortlisted Schools."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def portal_school_dashboard(request):
    ensure_defaults()
    acc = _get_account(request.user)
    if not acc:
        return Response({"error": "School account not found."}, status=404)

    linked_obj, linked_kind = resolve_linked_institution(acc)
    linked_col = linked_obj if linked_kind == "college" else None
    linked_bs = linked_obj if linked_kind == "boarding_school" else None
    if linked_obj and acc.linked_school_id != linked_obj.id:
        acc.linked_school_id = linked_obj.id
        acc.save(update_fields=["linked_school_id"])
    sub = Subscription.objects.filter(owner_email__iexact=acc.email, status="active").order_by("-created_at").first()
    leads_total = sub.leads_allocated if sub else 0
    leads_used = sub.leads_used if sub else 0
    leads_remaining = max(0, leads_total - leads_used)

    qs_leads = InstitutionEnquiry.objects.all()
    if acc.linked_school_id:
        qs_leads = qs_leads.filter(Q(institution_id=acc.linked_school_id) | Q(institution_name__iexact=acc.institution_name))
    elif acc.institution_name:
        qs_leads = qs_leads.filter(institution_name__icontains=acc.institution_name[:20])

    lead_rows = []
    for l in qs_leads[:100]:
        unlocked = l.status in ("unlocked", "contacted", "converted")
        lead_rows.append(
            {
                "id": l.id,
                "parentName": l.parent_name,
                "relation": l.relation,
                "childName": l.child_name,
                "className": l.class_name,
                "session": l.session,
                "city": l.user_city,
                "preferredLocation": l.institution_city or l.user_city,
                "mobile": l.mobile if unlocked else _mask_phone(l.mobile),
                "email": l.email if unlocked else _mask_email(l.email),
                "note": l.note,
                "status": l.status,
                "adminStatus": l.status,
                "schoolStatus": l.status,
                "isUnlocked": unlocked,
                "unlockedAt": "",
                "schoolNote": "",
                "followupDate": "",
                "leadSourceTag": "Direct Enquiry",
                "createdAt": l.created_at,
            }
        )

    plans = Plan.objects.filter(is_active=True)
    invoices = PaymentInvoice.objects.filter(recipient_email__iexact=acc.email).order_by("-issued_at")[:50]

    inst_q = Q()
    if acc.linked_school_id:
        inst_q |= Q(institution_id=acc.linked_school_id)
    if linked_obj and linked_obj.name:
        inst_q |= Q(institution_name__iexact=linked_obj.name)
    elif acc.institution_name:
        inst_q |= Q(institution_name__iexact=acc.institution_name)

    school_reviews_qs = ParentReview.objects.filter(inst_q).select_related("parent").order_by("-created_at") if inst_q else ParentReview.objects.none()
    school_shortlists_qs = ParentShortlist.objects.filter(inst_q).select_related("parent").order_by("-created_at") if inst_q else ParentShortlist.objects.none()

    school_reviews = [
        {
            "id": r.id,
            "name": r.parent.full_name or r.parent.email,
            "parentEmail": r.parent.email,
            "role": "Parent",
            "rating": r.rating,
            "title": r.title,
            "text": r.text,
            "status": r.status or ("approved" if r.is_approved else "pending"),
            "isApproved": r.is_approved,
            "schoolReply": r.school_reply,
            "schoolReplyStatus": r.school_reply_status,
            "createdAt": r.created_at.strftime("%d %b %Y"),
        }
        for r in school_reviews_qs[:100]
    ]
    shortlisted_by = [
        {
            "id": s.id,
            "parentName": s.parent.full_name or s.parent.email,
            "parentEmail": s.parent.email,
            "city": s.parent.city or s.city,
            "createdAt": s.created_at.strftime("%d %b %Y"),
        }
        for s in school_shortlists_qs[:100]
    ]

    return Response(
        {
            "account": {
                "id": acc.id,
                "contactPerson": acc.full_name,
                "designation": acc.designation,
                "institutionName": acc.institution_name,
                "mobile": acc.mobile,
                "email": acc.email,
                "city": acc.city,
                "state": acc.state,
                "status": acc.status,
                "schoolLinkStatus": acc.school_link_status,
                "editApprovalStatus": acc.edit_approval_status,
                "claimProof": acc.claim_proof,
                "profileCompletion": acc.profile_completion,
                "checklist": [],
            },
            "school": {
                "id": linked_obj.id if linked_obj else acc.linked_school_id,
                "schoolId": linked_obj.id if linked_obj else acc.linked_school_id,
                "kind": "boarding_school" if linked_bs and not linked_col else "college",
                "name": linked_obj.name if linked_obj else acc.institution_name,
                "slug": linked_obj.slug if linked_obj else "",
                "city": linked_obj.city if linked_obj else acc.city,
                "state": linked_obj.state if linked_obj else acc.state,
                "board": (linked_col.institution_type if linked_col else ", ".join(linked_bs.boards or [])) if linked_obj else "CBSE",
                "rating": linked_obj.rating if linked_obj else 4.5,
                "reviews": school_reviews,
                "shortlistedBy": shortlisted_by,
            },
            "credits": {
                "hasActivePlan": bool(sub),
                "activePlanName": sub.plan_name if sub else "Free / No Active Plan",
                "leadsTotal": leads_total,
                "leadsUsed": leads_used,
                "leadsRemaining": leads_remaining,
                "endDate": str(sub.end_date) if sub and sub.end_date else "",
                "daysRemaining": (sub.end_date - timezone.now().date()).days if sub and sub.end_date else 0,
            },
            "stats": {
                "totalLeads": len(lead_rows),
                "unlockedLeads": sum(1 for x in lead_rows if x["isUnlocked"]),
                "pendingLeads": sum(1 for x in lead_rows if not x["isUnlocked"] and x["status"] != "rejected"),
                "rejectedLeads": sum(1 for x in lead_rows if x["status"] == "rejected"),
                "reviewRequestedLeads": 0,
                "shortlists": len(shortlisted_by),
                "reviews": len(school_reviews),
            },
            "recentLeads": lead_rows,
            "memberships": [],
            "invoices": [
                {
                    "id": i.id,
                    "invoiceNumber": i.invoice_number,
                    "planName": i.plan_description,
                    "planDescription": i.plan_description,
                    "subtotal": float(i.subtotal),
                    "discount": float(i.discount),
                    "gstPercent": float(i.gst_percent),
                    "gstAmount": float(i.gst_amount),
                    "totalAmount": float(i.total_amount),
                    "paymentMode": i.payment_mode,
                    "status": i.status,
                    "issuedDate": i.issued_at.strftime("%d %b %Y"),
                    "recipientName": i.recipient_name,
                    "recipientAddress": acc.city,
                }
                for i in invoices
            ],
            "plans": [
                {
                    "id": p.id,
                    "name": p.name,
                    "slug": p.slug,
                    "planType": p.plan_type,
                    "price": float(p.price),
                    "gstPercent": float(p.gst_percent),
                    "validityDays": p.validity_days,
                    "leadsIncluded": p.leads_included,
                    "description": p.description,
                    "features": p.features,
                    "grantsFeatured": p.grants_featured,
                    "grantsRecommended": p.grants_recommended,
                    "grantsTopRated": False,
                    "grantsVerified": True,
                    "isPopular": p.is_popular,
                }
                for p in plans
            ],
            "managedSchools": [],
            "pendingBranchClaims": [],
            # PES_PLAN_APPROVAL_V12
            "planRequests": [
                {
                    "id": pr.id,
                    "planId": (pr.new_data or {}).get("planId"),
                    "planName": (pr.new_data or {}).get("planName") or pr.title,
                    "leadsIncluded": int((pr.new_data or {}).get("leadsIncluded") or 0),
                    "validityDays": int((pr.new_data or {}).get("validityDays") or 365),
                    "totalAmount": float((pr.new_data or {}).get("totalAmount") or 0),
                    "paymentMode": (pr.new_data or {}).get("paymentMode") or "",
                    "paymentNote": (pr.new_data or {}).get("paymentNote") or "",
                    "status": pr.status,
                    "reviewReason": pr.review_reason or "",
                    "reviewedBy": pr.reviewed_by or "",
                    "createdAt": pr.created_at.strftime("%d %b %Y, %I:%M %p"),
                    "reviewedAt": pr.reviewed_at.strftime("%d %b %Y, %I:%M %p") if pr.reviewed_at else "",
                }
                for pr in PendingChangeRequest.objects.filter(owner=acc, request_type="plan_purchase").order_by("-created_at")[:20]
            ],
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_unlock_lead(request, lead_id):
    acc = _get_account(request.user)
    sub = Subscription.objects.filter(owner_email__iexact=acc.email, status="active").order_by("-created_at").first() if acc else None
    if not sub or sub.leads_used >= sub.leads_allocated:
        has_pending_plan = bool(
            acc and PendingChangeRequest.objects.filter(owner=acc, request_type="plan_purchase", status="pending").exists()
        )
        msg = (
            "Your plan request is pending Super Admin approval. Lead credits unlock once Admin approves."
            if has_pending_plan
            else "Not enough lead credits remaining."
        )
        return Response({"error": msg, "code": "NO_CREDITS"}, status=402)
    enq = InstitutionEnquiry.objects.filter(id=lead_id).first()
    if not enq:
        return Response({"error": "Lead not found."}, status=404)
    if enq.status not in ("unlocked", "contacted", "converted"):
        sub.leads_used += 1
        sub.save()
        enq.status = "unlocked"
        enq.save()
    log_audit(request, "leads", "unlock", enq.id, enq.parent_name)
    notify_user(enq.email, f"{enq.institution_name} viewed your enquiry", "Your admission enquiry has been unlocked by the institution.", "enquiry", "/parent")
    return Response(
        {
            "ok": True,
            "message": "Parent contact unlocked! 1 credit used.",
            "lead": {
                "id": enq.id,
                "parentName": enq.parent_name,
                "relation": enq.relation,
                "childName": enq.child_name,
                "className": enq.class_name,
                "session": enq.session,
                "city": enq.user_city,
                "preferredLocation": enq.institution_city,
                "mobile": enq.mobile,
                "email": enq.email,
                "note": enq.note,
                "status": enq.status,
                "isUnlocked": True,
            },
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_update_lead(request, lead_id):
    enq = InstitutionEnquiry.objects.filter(id=lead_id).first()
    if not enq:
        return Response({"error": "Lead not found."}, status=404)
    act = request.data.get("action")
    if act == "reject":
        enq.status = "rejected"
    elif act == "convert":
        enq.status = "converted"
    enq.save()
    notify_user(enq.email, f"Enquiry Update from {enq.institution_name}", f"Status updated to {enq.status}", "enquiry", "/parent")
    return Response({"ok": True, "lead": {"id": enq.id, "status": enq.status, "schoolStatus": enq.status, "adminStatus": enq.status, "isUnlocked": True, "mobile": enq.mobile, "email": enq.email, "parentName": enq.parent_name, "childName": enq.child_name, "className": enq.class_name, "session": enq.session, "city": enq.user_city}})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_save_profile(request):
    acc = _get_account(request.user)
    if not acc:
        return Response({"error": "Account not found."}, status=404)
    if acc.status != "approved":
        return Response({"error": "Your Owner Profile is pending Admin approval."}, status=403)

    owner_email = (acc.email or (request.user.email if request.user else "") or "").strip().lower()
    otp_ok, otp_err = _verify_school_action_otp(
        owner_email,
        "school_edit",
        otp_code=request.data.get("otpCode") or request.data.get("otp") or "",
        consume=True,
    )
    if not otp_ok:
        return Response({"error": otp_err, "code": "OTP_REQUIRED"}, status=400)

    clean_payload = {k: v for k, v in dict(request.data).items() if k not in ("otp", "otpCode")}
    inst_obj, _kind = resolve_linked_institution(acc)
    diff_html, changed_count, old_snap = _build_pe_diff_html(inst_obj, clean_payload)

    PendingChangeRequest.objects.create(
        owner=acc,
        institution_id=acc.linked_school_id,
        request_type="profile_edit",
        title=f"Profile Update: {acc.institution_name}",
        old_data=old_snap,
        new_data=clean_payload,
        status="pending",
    )
    acc.edit_approval_status = "pending"
    acc.save()
    notify_user("", f"Profile Edit Pending Approval: {acc.institution_name}", f"Submitted by {acc.full_name}", "approval", "/super-admin")
    try:
        send_email(
            "school_edit_submitted",
            "school",
            {"name": acc.full_name, "email": owner_email, "institution": acc.institution_name, "changed_count": changed_count},
        )
        send_email(
            "school_edit_submitted",
            "admin",
            {
                "name": acc.full_name,
                "user_email": owner_email,
                "institution": acc.institution_name,
                "changed_count": changed_count,
                "diff_html": diff_html,
            },
        )
    except Exception as _pe_mail_err:
        print(f"[ProEduServ profile edit mail err] {_pe_mail_err}")
    return Response({"ok": True, "message": "OTP verified! Changes submitted for Super Admin approval before going live."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_coupons_check(request):
    ensure_defaults()
    code = (request.data.get("code") or "").strip().upper()
    amt = float(request.data.get("amount") or 0)
    cp = Coupon.objects.filter(code__iexact=code, is_active=True).first()
    if not cp:
        return Response({"error": "Invalid coupon code."}, status=400)
    disc = min(float(cp.max_discount_inr), round(amt * (cp.discount_percent / 100.0)))
    return Response({"ok": True, "code": cp.code, "discountAmount": disc})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_subscribe(request):
    acc = _get_account(request.user)
    plan = Plan.objects.filter(id=request.data.get("planId")).first()
    if not acc or not plan:
        return Response({"error": "Invalid plan or account."}, status=400)
    owner_email = (acc.email or (request.user.email if request.user else "") or "").strip().lower()
    otp_ok, otp_err = _verify_school_action_otp(
        owner_email,
        "plan_payment",
        otp_code=request.data.get("otpCode") or request.data.get("otp") or "",
        consume=True,
    )
    if not otp_ok:
        return Response({"error": otp_err, "code": "OTP_REQUIRED"}, status=400)

    # Prevent duplicate pending approval request for the same plan
    for existing_req in PendingChangeRequest.objects.filter(owner=acc, request_type="plan_purchase", status="pending"):
        if int((existing_req.new_data or {}).get("planId") or 0) == int(plan.id):
            return Response(
                {
                    "error": f"You already have a pending Super Admin approval request for {plan.name}. Please wait for Admin review.",
                    "code": "PLAN_APPROVAL_PENDING",
                },
                status=400,
            )

    coupon_code = (request.data.get("couponCode") or "").strip().upper()
    discount_amt = 0.0
    applied_coupon = ""
    if coupon_code:
        cp = Coupon.objects.filter(code__iexact=coupon_code, is_active=True).first()
        if cp:
            discount_amt = min(float(cp.max_discount_inr), round(float(plan.price) * (cp.discount_percent / 100.0)))
            applied_coupon = cp.code

    taxable = max(0.0, float(plan.price) - discount_amt)
    gst_amt = round(taxable * (float(plan.gst_percent) / 100.0), 2)
    total_amt = round(taxable + gst_amt, 2)
    payment_mode = (request.data.get("paymentMode") or "TEST_MODE").strip()
    payment_note = (request.data.get("paymentNote") or "Portal Plan Request").strip()[:250]

    # Create pending subscription (0 credits until Super Admin approves)
    sub = Subscription.objects.create(
        owner_name=acc.full_name,
        owner_email=acc.email,
        institution_name=acc.institution_name,
        plan=plan,
        plan_name=plan.name,
        status="pending",
        leads_allocated=0,
        end_date=None,
    )
    inv = PaymentInvoice.objects.create(
        invoice_number=f"INV-PRO-{int(timezone.now().timestamp())}",
        subscription=sub,
        recipient_name=acc.institution_name or acc.full_name,
        recipient_email=acc.email,
        plan_description=f"{plan.name} (+{plan.leads_included} Leads)",
        subtotal=plan.price,
        discount=discount_amt,
        gst_percent=plan.gst_percent,
        gst_amount=gst_amt,
        total_amount=total_amt,
        payment_mode=payment_mode,
        status="pending_approval",
    )
    _linked_obj, linked_kind = resolve_linked_institution(acc)
    plan_req = PendingChangeRequest.objects.create(
        owner=acc,
        institution_id=acc.linked_school_id,
        institution_kind=linked_kind or "college",
        request_type="plan_purchase",
        title=f"Plan Request: {plan.name} (Rs. {int(round(total_amt))})",
        old_data={},
        new_data={
            "planId": plan.id,
            "planName": plan.name,
            "planType": plan.plan_type,
            "leadsIncluded": int(plan.leads_included),
            "validityDays": int(plan.validity_days),
            "subtotal": float(plan.price),
            "discount": float(discount_amt),
            "gstPercent": float(plan.gst_percent),
            "gstAmount": float(gst_amt),
            "totalAmount": float(total_amt),
            "couponCode": applied_coupon,
            "paymentMode": payment_mode,
            "paymentNote": payment_note,
            "subscriptionId": sub.id,
            "invoiceId": inv.id,
            "invoiceNumber": inv.invoice_number,
            "grantsFeatured": bool(plan.grants_featured),
            "grantsRecommended": bool(plan.grants_recommended),
        },
        status="pending",
    )

    notify_user(
        "",
        f"Plan Approval Required: {plan.name}",
        f"{acc.full_name} ({acc.institution_name}) requested {plan.name} (Rs. {int(round(total_amt))}). Approve or reject in Super Admin.",
        "approval",
        "/super-admin",
    )
    notify_user(
        acc.email,
        f"Plan Request Submitted: {plan.name}",
        "Your plan request is awaiting Super Admin approval before activation.",
        "billing",
        "/school",
    )
    try:
        from .services import ensure_workflow_email_templates
        ensure_workflow_email_templates()
        send_email(
            "plan_request_submitted",
            "school",
            {
                "name": acc.full_name or "Institution Partner",
                "email": owner_email,
                "institution": acc.institution_name,
                "plan_name": plan.name,
                "total_amount": int(round(total_amt)),
                "leads_included": plan.leads_included,
            },
        )
        send_email(
            "admin_plan_request",
            "admin",
            {
                "owner_name": acc.full_name or owner_email,
                "owner_email": owner_email,
                "institution": acc.institution_name,
                "plan_name": plan.name,
                "leads_included": plan.leads_included,
                "total_amount": int(round(total_amt)),
                "payment_mode": payment_mode,
                "payment_note": payment_note,
            },
        )
    except Exception as _sub_mail_err:
        print(f"[ProEduServ plan request mail err] {_sub_mail_err}")
    return Response(
        {
            "ok": True,
            "pendingApproval": True,
            "requestId": plan_req.id,
            "message": f"Plan request for {plan.name} submitted! It will activate only after Super Admin approval.",
        }
    )


# ==============================================================================
# PUBLIC BLOGS (WITH AUTO-PUBLISH SCHEDULER), LANDING PAGE SEO & FEATURED SHOWCASE
# ==============================================================================


_DEFAULT_PROEDUSERV_BLOGS = [
    {
        "slug": "how-to-choose-best-boarding-school-in-india-2026-27",
        "title": "How to Choose the Right Boarding School in India (2026-27 Parent Checklist)",
        "category": "Boarding Schools",
        "author_name": "ProEduServ Admissions Desk",
        "days_ago": 2,
        "image_url": "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80",
        "excerpt": "A step-by-step framework for parents comparing CBSE, ICSE, IB, and Cambridge residential campuses, hostel pastoral care, annual fee structures, and admission timelines.",
        "tags": "boarding schools, admissions 2026, CBSE, IB, ICSE, hostel checklist",
        "body": "<h2>1. Curriculum Fit Beyond Brand Name</h2><p>Before shortlisting schools in Dehradun, Mussoorie, Ooty, Panchgani, or Ajmer, align the board with your child's learning style. CBSE is strong for JEE/NEET alignment, ICSE builds deep English and analytical foundations, while IB and Cambridge (IGCSE) suit inquiry-led learners aiming for global universities.</p><h2>2. Pastoral Care, Safety &amp; Housemaster Ratios</h2><p>A great boarding school is defined by what happens after 4 PM. Check dorm sizes, houseparent-to-student ratios (ideally 1:15 or better), 24/7 resident nurse &amp; infirmary access, and structured weekend mentorship.</p><h2>3. Transparent Annual Fee Comparison</h2><p>Compare tuition, boarding, caution deposit, uniform, and international trip extras together so there are zero surprises during admission confirmation.</p>",
    },
    {
        "slug": "engineering-vs-management-colleges-india-roi-cutoffs-guide",
        "title": "Engineering vs Management Colleges in India: Fees, Cutoffs & ROI Compared",
        "category": "Management",
        "author_name": "Career Strategy Team, ProEduServ",
        "days_ago": 9,
        "image_url": "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80",
        "excerpt": "Compare B.Tech vs MBA/PGDM investment, JEE Main & CAT/SNAP cutoffs, median CTC packages, and 5-year career ROI across India's top autonomous institutions.",
        "tags": "engineering, management, MBA, BTech, JEE Main, CAT, ROI",
        "body": "<h2>Understanding Median vs Highest CTC</h2><p>Headline packages often reflect a handful of international offers. Always evaluate the median CTC, batch size, and verified recruiter diversity before locking your college preference.</p><h2>Entrance Exams &amp; Timelines</h2><p>Engineering aspirants should track JEE Main, MHT-CET, COMEDK, and BITSAT counselling rounds, while MBA/PGDM candidates must map CAT, XAT, SNAP, and NMAT cutoffs alongside GD-PI preparation.</p><h2>Evaluating 5-Year ROI</h2><p>Divide total 2-year or 4-year programme fees (including hostel) by realistic first-year median package to benchmark true return on education.</p>",
    },
    {
        "slug": "cbse-vs-icse-vs-ib-vs-cambridge-curriculum-guide-india",
        "title": "CBSE vs ICSE vs IB vs Cambridge: Complete Curriculum Guide for Indian Parents",
        "category": "Engineering",
        "author_name": "Academic Research Desk, ProEduServ",
        "days_ago": 18,
        "image_url": "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1200&q=80",
        "excerpt": "An unbiased comparison of India's four major school boards covering assessment models, competitive exam readiness, global university recognition, and typical fee brackets.",
        "tags": "CBSE, ICSE, IB, Cambridge, IGCSE, curriculum comparison",
        "body": "<h2>Core Differences in Teaching &amp; Assessment</h2><p>CBSE emphasises structured STEM concepts and national entrance alignment; ICSE balances languages, humanities, and sciences; IB and Cambridge focus on research projects, critical thinking, and continuous internal assessment.</p><h2>University Admissions &amp; Mobility</h2><p>All four boards are recognized by Indian and international universities. Families relocating frequently or targeting US/UK/EU undergraduate programmes often prefer IB Diploma or Cambridge A-Levels.</p><h2>Switching Boards After Grade 8 or 10</h2><p>Transitioning from ICSE/CBSE to IB Diploma in Grade 11 is common and smooth when students build strong independent writing habits early.</p>",
    },
]


def _ensure_default_blogs():
    try:
        if ContentItem.objects.filter(content_type="blog").exists():
            return
        now = timezone.now()
        for b in _DEFAULT_PROEDUSERV_BLOGS:
            pub_dt = now - timedelta(days=b["days_ago"])
            obj, created = ContentItem.objects.get_or_create(
                slug=b["slug"],
                defaults={
                    "content_type": "blog",
                    "title": b["title"],
                    "category": b["category"],
                    "author_name": b["author_name"],
                    "image_url": b["image_url"],
                    "excerpt": b["excerpt"],
                    "tags": b["tags"],
                    "body": b["body"],
                    "status": "published",
                    "seo_title": f"{b['title']} | ProEduServ",
                    "seo_description": b["excerpt"][:155],
                },
            )
            if created:
                ContentItem.objects.filter(pk=obj.pk).update(created_at=pub_dt, updated_at=pub_dt)
    except Exception:
        pass


@api_view(["GET"])
@permission_classes([AllowAny])
def public_blogs_list(request):
    _ensure_default_blogs()
    # Auto-publish scheduled posts whose scheduled_at has arrived
    ContentItem.objects.filter(content_type="blog", status="scheduled", scheduled_at__lte=timezone.now()).update(status="published")

    qs = ContentItem.objects.filter(content_type="blog", status="published").order_by("-created_at")
    cat = (request.GET.get("category") or "").strip()
    if cat:
        qs = qs.filter(Q(category__icontains=cat) | Q(tags__icontains=cat))
    return Response(
        {
            "results": [
                {
                    "id": b.id,
                    "title": b.title,
                    "slug": b.slug,
                    "excerpt": b.excerpt,
                    "category": b.category,
                    "tags": b.tags,
                    "image_url": b.image_url,
                    "author_name": b.author_name,
                    "views": getattr(b, "total_views", 0),
                    "view_count": int(getattr(b, "view_count", 0) or 0),
                    "extra_views": int(getattr(b, "extra_views", 0) or 0),
                    "created_at": b.created_at,
                }
                for b in qs[:50]
            ]
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def public_blog_detail(request, slug):
    _ensure_default_blogs()
    ContentItem.objects.filter(content_type="blog", status="scheduled", scheduled_at__lte=timezone.now()).update(status="published")
    b = ContentItem.objects.filter(content_type="blog", slug=slug, status="published").first()
    if not b:
        return Response({"error": "Blog post not found."}, status=404)
    return Response(
        {
            "id": b.id,
            "title": b.title,
            "slug": b.slug,
            "excerpt": b.excerpt,
            "body": b.body,
            "category": b.category,
            "tags": b.tags,
            "image_url": b.image_url,
            "author_name": b.author_name,
            "seo_title": b.seo_title,
            "seo_description": b.seo_description,
            "views": b.total_views,
            "view_count": int(b.view_count or 0),
            "extra_views": int(b.extra_views or 0),
            "created_at": b.created_at,
        }
    )


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def public_blog_track_view(request, slug):
    b = ContentItem.objects.filter(content_type="blog", slug=slug, status="published").first()
    if not b:
        return Response({"error": "Blog post not found."}, status=404)

    def _inc():
        ContentItem.objects.filter(pk=b.pk).update(view_count=F("view_count") + 1)

    counted, reason, vid = record_unique_view(request, "blog", b.pk, _inc)
    b.refresh_from_db(fields=["view_count", "extra_views"])
    resp = Response(
        {
            "counted": counted,
            "reason": reason,
            "views": b.total_views,
            "view_count": int(b.view_count or 0),
            "extra_views": int(b.extra_views or 0),
        }
    )
    return attach_vid_cookie(resp, request, vid)


@api_view(["GET", "POST", "PUT"])
@permission_classes([IsAuthenticated])
def superadmin_view_count_settings(request):
    if not (request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff)):
        return Response({"error": "Admin access required."}, status=403)

    cfg = get_view_settings_obj()
    if request.method == "GET":
        return Response(
            {
                "ip_daily_limit": int(cfg.ip_daily_limit),
                "updated_at": cfg.updated_at.isoformat() if cfg.updated_at else None,
                "updated_by": cfg.updated_by or "",
                "min_limit": MIN_IP_DAILY_LIMIT,
                "max_limit": MAX_IP_DAILY_LIMIT,
            }
        )

    raw = (request.data or {}).get("ip_daily_limit")
    if isinstance(raw, bool) or raw is None or str(raw).strip() == "":
        return Response({"error": f"Please enter a whole number between {MIN_IP_DAILY_LIMIT} and {MAX_IP_DAILY_LIMIT}."}, status=400)
    try:
        if isinstance(raw, float) and not raw.is_integer():
            raise ValueError()
        val = int(str(raw).strip())
    except (TypeError, ValueError):
        return Response({"error": f"Please enter a whole number between {MIN_IP_DAILY_LIMIT} and {MAX_IP_DAILY_LIMIT}."}, status=400)

    if val < MIN_IP_DAILY_LIMIT or val > MAX_IP_DAILY_LIMIT:
        return Response(
            {"error": f"IP daily limit must be between {MIN_IP_DAILY_LIMIT} and {MAX_IP_DAILY_LIMIT}."},
            status=400,
        )

    old_val = int(cfg.ip_daily_limit)
    cfg.ip_daily_limit = val
    cfg.updated_by = (request.user.email or request.user.username or "admin")[:150]
    cfg.save(update_fields=["ip_daily_limit", "updated_by", "updated_at"])
    log_audit(request, "settings", "edit", cfg.pk, "view_count_settings", {"ip_daily_limit": old_val}, {"ip_daily_limit": val})
    return Response(
        {
            "ok": True,
            "ip_daily_limit": int(cfg.ip_daily_limit),
            "updated_at": cfg.updated_at.isoformat() if cfg.updated_at else None,
            "updated_by": cfg.updated_by or "",
            "min_limit": MIN_IP_DAILY_LIMIT,
            "max_limit": MAX_IP_DAILY_LIMIT,
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def public_landing_page_by_path(request):
    path = (request.GET.get("path") or "").strip()
    lp = LandingPageRecord.objects.filter(url_path=path, status="published").first()
    if not lp:
        return Response({"found": False})
    return Response(
        {
            "found": True,
            "urlPath": lp.url_path,
            "h1": lp.h1,
            "metaTitle": lp.meta_title,
            "metaDescription": lp.meta_description,
            "introText": lp.intro_text,
            "overviewText": lp.overview_text,
            "whyPopularText": lp.why_popular_text,
            "admissionProcessText": lp.admission_process_text,
            "howToChooseText": lp.how_to_choose_text,
            "bottomText": lp.bottom_text,
            "customFaqs": lp.custom_faqs,
            "institutionCount": lp.institution_count,
            "avgRating": lp.avg_rating,
        }
    )


def _showcase_image(request, obj, url_attr, file_attr):
    """Return an absolute image URL from either the *_url text field or the uploaded file."""
    val = (getattr(obj, url_attr, "") or "").strip()
    if val:
        return val
    f = getattr(obj, file_attr, None)
    try:
        if f and f.name:
            return request.build_absolute_uri(f.url)
    except Exception:
        pass
    return ""


def _showcase_min_fee(obj, is_school):
    if is_school:
        return obj.annual_fee_min_inr
    try:
        vals = [f.annual_fee_min_inr for f in obj.fees.all() if f.annual_fee_min_inr is not None]
        if vals:
            return min(vals)
        vals = [c.fee_min_inr for c in obj.courses.all() if c.fee_min_inr is not None]
        return min(vals) if vals else None
    except Exception:
        return None


def serialize_showcase_item(request, item):
    """Rich card payload used by the homepage 'Bento Spotlight' featured section."""
    is_school = item.boarding_school_id is not None
    obj = item.boarding_school if is_school else item.college
    if not obj:
        return None
    rating = obj.manual_rating if obj.manual_rating is not None else obj.rating
    desc = (getattr(obj, "description", None) or getattr(obj, "short_description", None) or "").strip()
    if len(desc) > 240:
        desc = desc[:240].rsplit(" ", 1)[0] + "…"
    slug = obj.slug or ""
    return {
        "id": obj.id,
        "name": obj.name,
        "slug": slug,
        "city": obj.city,
        "state": obj.state,
        "rating": round(float(rating or 4.5), 1),
        "reviews": int(obj.extra_reviews or 0),
        "views": int(obj.view_count or 0) + int(obj.extra_views or 0),
        "badge": item.badge,
        "highlight": getattr(item, "highlight_text", "") or "",
        "kind": "boarding_school" if is_school else "college",
        "section": item.section,
        "category": {"boarding_school": "Boarding School", "management": "Management", "engineering": "Engineering"}.get(item.section, "Featured"),
        "image": _showcase_image(request, obj, "cover_image_url", "cover_image"),
        "logo": _showcase_image(request, obj, "logo_url", "logo"),
        "description": desc,
        "established": obj.established_year,
        "boards": list(obj.boards or []) if is_school else ([obj.affiliation] if getattr(obj, "affiliation", None) else []),
        "boarding_type": getattr(obj, "boarding_type", "") if is_school else "",
        "gender_type": getattr(obj, "gender_type", "") if is_school else "",
        "fee_min": _showcase_min_fee(obj, is_school),
        "link": f"/boarding-school/{slug}" if is_school else f"/college/{slug}",
    }


def _safe_serialize_showcase(request, item):
    try:
        return serialize_showcase_item(request, item)
    except Exception as exc:
        print(f'[ProEduServ showcase serialize err] {exc}')
        return None


@api_view(["GET"])
@permission_classes([AllowAny])
def public_featured_showcase(request):
    cat = (request.GET.get("category") or "").lower()
    explicit = (request.GET.get("section") or "").strip().lower()
    # section=all (or nothing at all) -> every featured institution of every category, mixed together
    show_all = explicit in ("all", "") and not cat
    if explicit in ("boarding_school", "management", "engineering"):
        sec = explicit
    elif show_all or explicit == "all":
        sec = "all"
    else:
        sec = "boarding_school" if "boarding" in cat or "school" in cat else "management" if "management" in cat or "mba" in cat else "engineering"

    feat_filter = {"is_active": True} if sec == "all" else {"is_active": True, "section": sec}
    rec_filter = {"is_active": True} if sec == "all" else {"is_active": True, "section": sec}
    feat_qs = (
        FeaturedInstitution.objects.filter(**feat_filter)
        .select_related("college", "boarding_school")
        .order_by("order", "-created_at")[:100]
    )
    rec_qs = list(
        RecommendedInstitution.objects.filter(**rec_filter)
        .select_related("college", "boarding_school")
        .order_by("order", "-created_at")[:12]
    )
    if not rec_qs and sec != "all":
        rec_qs = list(
            RecommendedInstitution.objects.filter(is_active=True)
            .select_related("college", "boarding_school")
            .order_by("order", "-created_at")[:12]
        )

    feat_items = [x for x in (_safe_serialize_showcase(request, i) for i in feat_qs) if x]
    if not feat_items:
        # Auto-fallback from live College & BoardingSchool records when FeaturedInstitution is empty
        if sec in ("all", "engineering"):
            for c in College.objects.filter(sections__contains=["engineering"]).order_by("-rating", "name")[:4]:
                feat_items.append({
                    "id": c.id,
                    "kind": "college",
                    "section": "engineering",
                    "name": c.name,
                    "slug": c.slug,
                    "city": c.city or "",
                    "state": c.state or "",
                    "rating": float(c.rating or 4.5),
                    "reviews": int(getattr(c, "extra_reviews", 0) or 0),
                    "badge": "Engineering (B.Tech)",
                    "image": c.cover_image_url or c.logo_url or "",
                    "description": (c.description or "")[:160],
                    "link": f"/college/{c.slug}",
                })
        if sec in ("all", "management"):
            for c in College.objects.filter(sections__contains=["management"]).order_by("-rating", "name")[:4]:
                feat_items.append({
                    "id": c.id,
                    "kind": "college",
                    "section": "management",
                    "name": c.name,
                    "slug": c.slug,
                    "city": c.city or "",
                    "state": c.state or "",
                    "rating": float(c.rating or 4.5),
                    "reviews": int(getattr(c, "extra_reviews", 0) or 0),
                    "badge": "Management (MBA)",
                    "image": c.cover_image_url or c.logo_url or "",
                    "description": (c.description or "")[:160],
                    "link": f"/college/{c.slug}",
                })
        if sec in ("all", "boarding_school"):
            for b in BoardingSchool.objects.order_by("-rating", "name")[:4]:
                feat_items.append({
                    "id": b.id,
                    "kind": "boarding_school",
                    "section": "boarding_school",
                    "name": b.name,
                    "slug": b.slug,
                    "city": b.city or "",
                    "state": b.state or "",
                    "rating": float(b.rating or 4.5),
                    "reviews": int(getattr(b, "extra_reviews", 0) or 0),
                    "badge": "Boarding School",
                    "image": b.cover_image_url or b.logo_url or "",
                    "description": (b.description or "")[:160],
                    "link": f"/boarding-school/{b.slug}",
                })

    return Response(
        {
            "section": sec,
            "featured": feat_items,
            "recommended": [x for x in (_safe_serialize_showcase(request, i) for i in rec_qs) if x],
        }
    )


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def public_institution_reviews(request):
    if request.method == "GET":
        slug = (request.GET.get("slug") or "").strip()
        sid = request.GET.get("institution_id") or request.GET.get("schoolId")
        qs = ParentReview.objects.filter(is_approved=True, status="approved").select_related("parent")
        if slug:
            qs = qs.filter(institution_slug=slug)
        elif sid:
            qs = qs.filter(institution_id=int(sid))
        else:
            return Response({"results": [], "count": 0, "averageRating": None})
        items = list(qs[:100])
        avg = round(sum(r.rating for r in items) / len(items), 1) if items else None
        return Response(
            {
                "count": len(items),
                "averageRating": avg,
                "results": [
                    {
                        "id": r.id,
                        "author": r.parent.full_name or "Verified Parent",
                        "rating": r.rating,
                        "title": r.title,
                        "comment": r.text,
                        "schoolReply": r.school_reply if r.school_reply_status == "approved" else "",
                        "schoolReplyBy": r.school_reply_by if r.school_reply_status == "approved" else "",
                        "date": r.created_at.strftime("%d %b %Y"),
                        "isoDate": r.created_at.strftime("%Y-%m-%d"),
                    }
                    for r in items
                ],
            }
        )

    if not request.user or not request.user.is_authenticated:
        return Response({"error": "Please login to submit a review."}, status=401)
    acc = _get_account(request.user)
    d = request.data or {}
    text = str(d.get("text") or d.get("comment") or "").strip()
    if not text:
        return Response({"error": "Review text is required."}, status=400)
    try:
        rating = max(1, min(5, int(d.get("rating") or 5)))
    except (TypeError, ValueError):
        rating = 5
    slug = str(d.get("slug") or d.get("institutionSlug") or "").strip()
    sid = int(d.get("schoolId") or d.get("institution_id") or 0) or None
    req_kind = str(d.get("institutionKind") or d.get("kind") or "").strip()
    req_name = str(d.get("institutionName") or "").strip()
    obj, resolved_kind = resolve_institution(sid=sid, slug=slug, name=req_name, kind=req_kind)
    inst_id = obj.id if obj else sid
    inst_name = obj.name if obj else (req_name or slug or "Institution")
    inst_kind = resolved_kind if obj else (req_kind or "college")
    inst_slug = obj.slug if obj else slug

    rev = ParentReview.objects.create(
        parent=acc,
        institution_id=inst_id,
        institution_kind=inst_kind,
        institution_slug=inst_slug,
        institution_name=inst_name,
        rating=rating,
        title=str(d.get("title") or "").strip()[:180],
        text=text,
        status="pending",
        is_approved=False,
    )
    actor = acc.full_name or acc.email
    notify_user(
        "",
        "New Review Pending Approval",
        f"{actor} submitted a {rating}★ review for {inst_name}.",
        "review",
        "/super-admin?tab=reviews-activity",
    )
    _notify_school_owners(
        inst_id,
        inst_name,
        "New Parent Review Received",
        f"{actor} submitted a {rating}★ review for {inst_name} (awaiting Super Admin approval).",
        "review",
        "/school?tab=reviews",
    )
    try:
        rev_ctx = {"name": actor, "email": acc.email, "institution": inst_name, "rating": str(rating), "review_text": text[:500]}
        send_email("review_submitted", "parent", rev_ctx)
        send_email("review_submitted", "admin", rev_ctx)
    except Exception:
        pass
    return Response(
        {
            "ok": True,
            "id": rev.id,
            "status": "pending",
            "message": "Thank you! Your review has been sent to Super Admin for approval and will appear on the website once approved.",
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_review_reply(request, review_id):
    acc = _get_account(request.user)
    rev = ParentReview.objects.filter(id=review_id).select_related("parent").first()
    if not rev:
        return Response({"error": "Review not found."}, status=404)
    if acc and acc.role == "school":
        owns = (acc.linked_school_id and rev.institution_id == acc.linked_school_id) or (
            acc.institution_name and rev.institution_name.strip().lower() == acc.institution_name.strip().lower()
        )
        if not owns:
            return Response({"error": "Not authorized for this institution's review."}, status=403)
    reply_text = str(request.data.get("reply") or "").strip()
    if not reply_text:
        return Response({"error": "Reply text is required."}, status=400)
    rev.school_reply = reply_text
    rev.school_reply_status = "pending"
    rev.school_reply_by = (acc.institution_name or acc.full_name or "Official School") if acc else "Official School"
    rev.school_reply_at = timezone.now()
    rev.save(update_fields=["school_reply", "school_reply_status", "school_reply_by", "school_reply_at"])
    notify_user(
        "",
        "School Review Reply Pending Approval",
        f"{rev.institution_name} replied to {rev.parent.full_name or rev.parent.email}'s review. Approve to publish on website.",
        "review_reply",
        "/super-admin?tab=reviews-activity",
    )
    return Response(
        {
            "ok": True,
            "replyStatus": "pending",
            "message": "Official reply submitted to Super Admin for approval. It will appear on the website once approved.",
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def public_listing_seo(request):
    """Return merged Listing SEO (A2 State/City override -> A1 One-Shot Default) with placeholders replaced."""
    from .models import SiteConfig

    raw_path = (request.GET.get("path") or "").strip()
    norm_path = ("/" + raw_path.strip("/")) if raw_path else "/"
    cat = (request.GET.get("category") or "").strip()
    state = (request.GET.get("state") or "").strip()
    city = (request.GET.get("city") or "").strip()
    count = (request.GET.get("count") or "100").strip()
    location = ", ".join([x for x in (city, state) if x]) or "India"
    year = str(timezone.now().year) + "-" + str((timezone.now().year + 1) % 100).zfill(2)

    one_shot_cfg = SiteConfig.objects.filter(key="one_shot_seo").first()
    one_shot = dict(one_shot_cfg.value) if one_shot_cfg and isinstance(one_shot_cfg.value, dict) else {}

    ov_cfg = SiteConfig.objects.filter(key="listing_seo_overrides").first()
    overrides = dict(ov_cfg.value) if ov_cfg and isinstance(ov_cfg.value, dict) else {}
    ov = overrides.get(norm_path) or overrides.get(norm_path.rstrip("/")) or {}
    if not isinstance(ov, dict):
        ov = {}

    def _sub(text: str) -> str:
        s = str(text or "")
        tokens = {
            "category": cat or "Institutions",
            "type": cat or "Institutions",
            "location": location,
            "state": state or "India",
            "city": city or location,
            "count": str(count),
            "year": year,
        }
        for k, v in tokens.items():
            s = s.replace("{" + k + "}", v).replace("{{" + k + "}}", v)
            s = s.replace("{" + k.upper() + "}", v)
        return s

    vis_default = one_shot.get("visibility") if isinstance(one_shot.get("visibility"), dict) else {}
    vis_ov = ov.get("visibility") if isinstance(ov.get("visibility"), dict) else {}
    visibility = {
        "showTop": True,
        "showAbout": True,
        "showHighlights": True,
        "showFaqs": True,
        "showReviews": True,
        "showFilters": True,
        **vis_default,
    }
    for vk, vv in vis_ov.items():
        if vv in ("show", True):
            visibility[vk] = True
        elif vv in ("hide", False):
            visibility[vk] = False

    raw_highlights = ov.get("highlights") if (isinstance(ov.get("highlights"), list) and len(ov.get("highlights"))) else (one_shot.get("highlights") or [])
    raw_faqs = ov.get("faqs") if (isinstance(ov.get("faqs"), list) and len(ov.get("faqs"))) else (one_shot.get("faqs") or [])

    return Response(
        {
            "ok": True,
            "path": norm_path,
            "hasOverride": bool(ov),
            "h1": _sub(ov.get("h1") or one_shot.get("h1Template") or f"Top {cat or 'Institutions'} in {location}"),
            "seoTitle": _sub(ov.get("metaTitle") or one_shot.get("listingTitleTemplate") or f"Best {cat or 'Institutions'} in {location} {year} | ProEduServ"),
            "seoDescription": _sub(ov.get("metaDescription") or one_shot.get("listingDescTemplate") or f"Compare {count}+ verified {cat or 'institutions'} in {location} by fees, rankings and reviews."),
            "aboutHeading": _sub(ov.get("aboutHeading") or one_shot.get("aboutHeading") or f"About {cat or 'Institutions'} in {location}"),
            "topCount": max(1, min(50, int(ov.get("topCount") or one_shot.get("topCount") or 10))),
            "aboutBody": _sub(
                ov.get("aboutBody")
                or one_shot.get("aboutBody")
                or (
                    f"{location} is one of India's most sought-after destinations for {cat or 'institutions'}, offering {count}+ verified campuses for the {year} academic session. "
                    f"Families and aspirants exploring {cat or 'institutions'} in {location} can compare transparent annual tuition and hostel fee structures, affiliation and accreditation credentials, faculty strength, campus safety, and authentic student-parent reviews side by side.\n\n"
                    f"Whether you are shortlisting campuses in {city or state or 'India'} for academic excellence, co-curricular balance, or strong placement outcomes, use ProEduServ filters to narrow your options and connect directly with verified admissions offices."
                )
            ),
            "highlightsHeading": _sub(ov.get("highlightsHeading") or one_shot.get("highlightsHeading") or f"Key Highlights in {location}"),
            "highlights": [_sub(h) for h in raw_highlights if str(h).strip()],
            "faqHeading": _sub(ov.get("faqHeading") or one_shot.get("faqHeading") or f"FAQs about {cat or 'Institutions'} in {location}"),
            "faqs": [{"q": _sub(f.get("q") or f.get("question") or ""), "a": _sub(f.get("a") or f.get("answer") or "")} for f in raw_faqs if isinstance(f, dict) and (_sub(f.get("q") or f.get("question") or "")).strip()],
            "visibility": visibility,
        }
    )


def _verify_school_action_otp(email: str, purpose: str, otp_code: str = "", consume: bool = True) -> tuple[bool, str]:
    """Verify server-side 6-digit Email OTP for School Details Edit or Plan Payment."""
    from .models import OtpChallenge
    email_norm = (email or "").strip().lower()
    code_norm = "".join(ch for ch in str(otp_code or "") if ch.isdigit())
    if not email_norm:
        return False, "Registered email address not found on your account."
    cutoff = timezone.now() - timedelta(minutes=15)
    qs = OtpChallenge.objects.filter(email__iexact=email_norm, purpose=purpose, created_at__gte=cutoff).order_by("-created_at")
    otp = qs.filter(code=code_norm).first() if code_norm else qs.filter(is_verified=True).first()
    if not otp:
        return False, "Please request and verify the 6-digit Email OTP sent to your official email first."
    if otp.expires_at <= timezone.now():
        return False, "Your OTP has expired. Please request a fresh 6-digit OTP."
    if otp.attempts >= 5:
        return False, "Maximum OTP attempts reached. Please request a fresh OTP."
    if consume:
        otp.is_verified = True
        otp.expires_at = timezone.now() - timedelta(seconds=1)
        otp.save(update_fields=["is_verified", "expires_at"])
    elif not otp.is_verified:
        otp.is_verified = True
        otp.save(update_fields=["is_verified"])
    return True, ""


def _build_pe_diff_html(inst_obj, new_data: dict) -> tuple[str, int, dict]:
    """Compute HTML-escaped Old vs New diff table + old_data dict for Admin review email."""
    import html as _html_mod
    field_map = [
        ("Institution Name", "name", "name"),
        ("City", "city", "city"),
        ("State", "state", "state"),
        ("Address", "address", "address"),
        ("Board / Affiliation", "board", "board"),
        ("Type", "type", "school_type"),
        ("Phone", "phone", "phone"),
        ("Email", "email", "email"),
        ("Website", "website", "website"),
        ("About / Description", "about", "description"),
        ("Fee Min", "feeMin", "min_fee_inr"),
        ("Fee Max", "feeMax", "max_fee_inr"),
        ("Facilities", "facilities", "facilities"),
        ("Cover Image", "image", "image_url"),
        ("Logo URL", "logoUrl", "logo_url"),
    ]
    rows = []
    old_snap = {}
    for label, key, attr in field_map:
        if key not in new_data or new_data.get(key) is None:
            continue
        new_raw = new_data.get(key)
        old_raw = getattr(inst_obj, attr, "") if inst_obj else ""
        old_snap[key] = old_raw
        new_str = (", ".join(str(x) for x in new_raw) if isinstance(new_raw, list) else str(new_raw or "").strip())[:260]
        old_str = (", ".join(str(x) for x in old_raw) if isinstance(old_raw, list) else str(old_raw or "").strip())[:260]
        if new_str == old_str:
            continue
        rows.append(
            "<tr>"
            f'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#430d6e;font-size:12px;">{_html_mod.escape(label)}</td>'
            f'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;text-decoration:line-through;">{_html_mod.escape(old_str or "—")}</td>'
            f'<td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#047857;font-weight:700;font-size:12px;">{_html_mod.escape(new_str or "—")}</td>'
            "</tr>"
        )
    if not rows:
        rows.append('<tr><td colspan="3" style="padding:10px;font-size:12px;color:#475569;">Owner submitted institution profile updates for review.</td></tr>')
    table = (
        '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" '
        'style="margin:14px 0;border:1px solid #e2d5f5;border-radius:10px;border-collapse:separate;overflow:hidden;background:#ffffff;">'
        '<thead><tr style="background:#faf5ff;">'
        '<th align="left" style="padding:8px 10px;font-size:11px;color:#430d6e;text-transform:uppercase;">Field</th>'
        '<th align="left" style="padding:8px 10px;font-size:11px;color:#64748b;text-transform:uppercase;">Before</th>'
        '<th align="left" style="padding:8px 10px;font-size:11px;color:#047857;text-transform:uppercase;">Requested Change</th>'
        '</tr></thead><tbody>'
        + "".join(rows)
        + "</tbody></table>"
    )
    return table, len(rows), old_snap


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_send_action_otp(request):
    """Send 6-digit Email OTP to authenticated School/Institution Owner before editing details or opening plan payment."""
    import random as _rand
    from .models import OtpChallenge
    acc = _get_account(request.user)
    if not acc:
        return Response({"error": "School owner account not found."}, status=403)
    purpose = (request.data.get("purpose") or "school_edit").strip().lower()
    if purpose not in ("school_edit", "plan_payment", "school_delete", "school_add", "school_claim"):
        purpose = "school_edit"

    email = (acc.email or (request.user.email if request.user else "") or "").strip().lower()
    if not email or "@" not in email:
        return Response({"error": "No official email address linked to your account."}, status=400)

    code = f"{_rand.randint(100000, 999999)}"
    OtpChallenge.objects.filter(email__iexact=email, purpose=purpose, is_verified=False).delete()
    OtpChallenge.objects.create(
        email=email,
        code=code,
        purpose=purpose,
        expires_at=timezone.now() + timedelta(minutes=10),
    )

    _action_labels = {
        "school_edit": "Edit Institution Details",
        "school_delete": "Delete Institution Listing",
        "school_add": "Add New Institution",
        "school_claim": "Claim Institution / Branch",
        "plan_payment": "Activate / Pay for Plan",
    }
    action_label = _action_labels.get(purpose, "Verify Institution Action")
    ok, _info = send_email(
        "action_otp",
        "school",
        {
            "name": acc.full_name or "Institution Partner",
            "email": email,
            "institution": acc.institution_name or "Your Institution",
            "action_label": action_label,
            "otp": code,
        },
    )
    masked = email
    if "@" in email:
        u, dom = email.split("@", 1)
        masked = f"{u[:2]}***@{dom}" if len(u) > 2 else f"***@{dom}"
    resp = {
        "ok": True,
        "emailSent": bool(ok),
        "maskedEmail": masked,
        "message": f"6-digit verification OTP sent to {masked} for {action_label}.",
    }
    from django.conf import settings as _dj_settings
    if not ok and getattr(_dj_settings, "DEBUG", False):
        resp["devOtpPreview"] = code
        resp["message"] = f"Verification OTP generated for {masked} (Local Dev Code: {code})."
    return Response(resp)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_verify_action_otp(request):
    """Verify 6-digit OTP before opening Plan Payment modal (or submitting profile edits)."""
    acc = _get_account(request.user)
    if not acc:
        return Response({"error": "School owner account not found."}, status=403)
    purpose = (request.data.get("purpose") or "plan_payment").strip().lower()
    if purpose not in ("school_edit", "plan_payment", "school_delete", "school_add", "school_claim"):
        purpose = "plan_payment"
    otp_code = str(request.data.get("otpCode") or request.data.get("otp") or "").strip()
    if len("".join(ch for ch in otp_code if ch.isdigit())) != 6:
        return Response({"error": "Please enter the 6-digit verification OTP."}, status=400)

    email = (acc.email or (request.user.email if request.user else "") or "").strip().lower()
    ok, err = _verify_school_action_otp(email, purpose, otp_code=otp_code, consume=False)
    if not ok:
        return Response({"error": err}, status=400)
    return Response({"ok": True, "verified": True, "message": "OTP verified successfully."})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_request_delete(request):
    """
    Institution Owner requests deletion of their linked institution.
    Requires 6-digit Email OTP (`purpose="school_delete"`) AND Super Admin approval before deletion.
    """
    acc = _get_account(request.user)
    if not acc or acc.role != "school":
        return Response({"error": "Institution owner account not found."}, status=404)
    if acc.status != "approved":
        return Response({"error": "Your owner profile must be approved first."}, status=403)

    d = request.data
    otp_code = (d.get("otpCode") or d.get("otp") or "").strip()
    reason = (d.get("reason") or "").strip()[:500] or "Requested by Institution Owner"

    if not otp_code:
        return Response({"error": "Email OTP verification is required to request deletion.", "code": "OTP_REQUIRED"}, status=400)
    ok_otp, otp_err = _verify_school_action_otp(acc.email, "school_delete", otp_code, consume=True)
    if not ok_otp:
        return Response({"error": otp_err, "code": "INVALID_OTP"}, status=400)

    inst_obj, inst_kind = resolve_linked_institution(acc)
    inst_id = inst_obj.id if inst_obj else acc.linked_school_id
    inst_name = (inst_obj.name if inst_obj else acc.institution_name) or "Linked Institution"
    if not inst_obj and not inst_id:
        return Response({"error": "No linked institution found to delete."}, status=404)

    PendingChangeRequest.objects.create(
        owner=acc,
        request_type="school_delete",
        institution_id=inst_id,
        institution_kind=inst_kind or "college",
        title=f"Delete Request: {inst_name}",
        old_data={"name": inst_name, "city": getattr(inst_obj, "city", acc.city or "")},
        new_data={
            "reason": reason,
            "institutionName": inst_name,
            "institutionId": inst_id,
            "institutionKind": inst_kind or "college",
        },
        status="pending",
    )
    acc.edit_approval_status = "pending"
    acc.save(update_fields=["edit_approval_status"])

    try:
        from .services import ensure_workflow_email_templates
        ensure_workflow_email_templates()
        send_email(
            "action_verified",
            "school",
            {
                "name": acc.full_name or "Institution Partner",
                "email": acc.email,
                "institution": inst_name,
                "action_label": "Institution Deletion Request",
                "summary_text": f"Your deletion request for <strong>{inst_name}</strong> has been verified and forwarded to Super Admin for final approval.",
            },
        )
        send_email(
            "admin_school_delete_request",
            "admin",
            {
                "owner_name": acc.full_name or acc.email,
                "owner_email": acc.email,
                "institution": inst_name,
                "reason": reason,
            },
        )
    except Exception:
        pass

    return Response({
        "ok": True,
        "message": f"OTP verified! Deletion request for '{inst_name}' has been submitted for Super Admin approval.",
        "deletePending": True,
    })


# ==============================================================================
# PES_WORKFLOW_V4_SCHOOL_ADD_CLAIM: Add New / Claim Institution & Branch with OTP
# ==============================================================================
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_request_school(request):
    """Add New Institution or Claim Existing Institution — requires 6-digit Email OTP + sends Owner & Admin emails."""
    acc = _get_account(request.user)
    if not acc or acc.role != "school":
        return Response({"error": "Institution owner account not found."}, status=403)
    if acc.status != "approved":
        return Response({"error": "Your Owner Profile must be approved by Admin before adding or claiming an institution."}, status=403)

    d = request.data
    mode = str(d.get("mode") or "claim").strip().lower()
    purpose = "school_add" if mode == "new" else "school_claim"
    otp_code = str(d.get("otpCode") or d.get("otp") or "").strip()
    owner_email = (acc.email or (request.user.email if request.user else "") or "").strip().lower()
    if not otp_code:
        return Response({"error": "Email OTP verification is required before submitting.", "code": "OTP_REQUIRED"}, status=400)
    ok_otp, otp_err = _verify_school_action_otp(owner_email, purpose, otp_code, consume=True)
    if not ok_otp:
        return Response({"error": otp_err, "code": "INVALID_OTP"}, status=400)

    if mode == "claim":
        sid = d.get("schoolId") or d.get("institutionId")
        proof = str(d.get("claimProof") or acc.claim_proof or "").strip()[:300]
        target_obj, target_kind = resolve_institution(sid=sid, name=str(d.get("schoolName") or ""))
        if not target_obj:
            return Response({"error": "Please select an existing school or college from the search list to claim."}, status=400)
        inst_name = target_obj.name
        city_state = ", ".join([x for x in (getattr(target_obj, "city", ""), getattr(target_obj, "state", "")) if x]) or "India"
        acc.institution_name = inst_name[:240]
        acc.city = (getattr(target_obj, "city", "") or acc.city or "")[:120]
        acc.state = (getattr(target_obj, "state", "") or acc.state or "")[:120]
        if proof:
            acc.claim_proof = proof
        acc.school_link_status = "pending_claim"
        acc.save()
        PendingChangeRequest.objects.create(
            owner=acc,
            request_type="school_claim",
            institution_id=target_obj.id,
            institution_kind=target_kind or "college",
            title=f"Claim Request: {inst_name}",
            old_data={},
            new_data={"institutionName": inst_name, "institutionId": target_obj.id, "institutionKind": target_kind or "college", "claimProof": proof},
            status="pending",
        )
        action_label = "Institution Claim Request"
        details = proof or "Existing listing claim"
    else:
        inst_name = str(d.get("name") or d.get("institutionName") or "").strip()
        city = str(d.get("city") or acc.city or "").strip()
        state = str(d.get("state") or acc.state or "").strip()
        if len(inst_name) < 3 or not city:
            return Response({"error": "Please enter the institution name and city."}, status=400)
        city_state = ", ".join([x for x in (city, state) if x]) or "India"
        board = str(d.get("board") or "CBSE").strip()
        stype = str(d.get("type") or "Boarding School").strip()
        aff = str(d.get("affiliationNo") or d.get("claimProof") or "").strip()[:300]
        acc.institution_name = inst_name[:240]
        acc.city = city[:120]
        acc.state = state[:120]
        if aff:
            acc.claim_proof = aff
        acc.school_link_status = "pending_new"
        acc.save()
        PendingChangeRequest.objects.create(
            owner=acc,
            request_type="new_school",
            institution_id=None,
            institution_kind="boarding_school" if "school" in stype.lower() else "college",
            title=f"New Institution: {inst_name}",
            old_data={},
            new_data={
                "institutionName": inst_name,
                "name": inst_name,
                "city": city,
                "state": state,
                "area": str(d.get("area") or "").strip(),
                "address": str(d.get("address") or "").strip(),
                "pincode": str(d.get("pincode") or "").strip(),
                "board": board,
                "type": stype,
                "phone": str(d.get("phone") or acc.mobile or "").strip(),
                "email": str(d.get("email") or owner_email).strip(),
                "affiliationNo": aff,
            },
            status="pending",
        )
        action_label = "New Institution Submission"
        details = f"Board/Stream: {board}, Type: {stype}, Affiliation: {aff or 'N/A'}"

    notify_user("", f"{action_label}: {inst_name}", f"Submitted by {acc.full_name} ({owner_email})", "approval", "/super-admin")
    try:
        from .services import ensure_workflow_email_templates
        ensure_workflow_email_templates()
        send_email(
            "action_verified",
            "school",
            {
                "name": acc.full_name or "Institution Partner",
                "email": owner_email,
                "institution": inst_name,
                "action_label": action_label,
                "summary_text": f"Your {action_label.lower()} for <strong>{inst_name}</strong> ({city_state}) has been verified and submitted for Super Admin approval.",
            },
        )
        send_email(
            "admin_school_add_or_claim",
            "admin",
            {
                "action_label": action_label,
                "owner_name": acc.full_name or owner_email,
                "owner_email": owner_email,
                "institution": inst_name,
                "city_state": city_state,
                "details": details,
            },
        )
    except Exception as _req_mail_err:
        print(f"[ProEduServ request-school mail err] {_req_mail_err}")

    return Response({
        "ok": True,
        "message": f"OTP verified! {action_label} for '{inst_name}' has been submitted for Super Admin approval.",
        "schoolLinkStatus": acc.school_link_status,
    })


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_claim_branch(request):
    """Claim an additional branch institution — requires 6-digit Email OTP + sends Owner & Admin emails."""
    acc = _get_account(request.user)
    if not acc or acc.role != "school" or acc.status != "approved":
        return Response({"error": "Approved institution owner account required."}, status=403)
    d = request.data
    otp_code = str(d.get("otpCode") or d.get("otp") or "").strip()
    owner_email = (acc.email or (request.user.email if request.user else "") or "").strip().lower()
    if not otp_code:
        return Response({"error": "Email OTP verification is required to claim a branch.", "code": "OTP_REQUIRED"}, status=400)
    ok_otp, otp_err = _verify_school_action_otp(owner_email, "school_claim", otp_code, consume=True)
    if not ok_otp:
        return Response({"error": otp_err, "code": "INVALID_OTP"}, status=400)
    sid = d.get("schoolId") or d.get("institutionId")
    proof = str(d.get("proof") or "").strip()[:300]
    target_obj, target_kind = resolve_institution(sid=sid, name=str(d.get("schoolName") or ""))
    if not target_obj:
        return Response({"error": "Selected branch institution not found."}, status=404)
    inst_name = target_obj.name
    city_state = ", ".join([x for x in (getattr(target_obj, "city", ""), getattr(target_obj, "state", "")) if x]) or "India"
    PendingChangeRequest.objects.create(
        owner=acc,
        request_type="school_claim",
        institution_id=target_obj.id,
        institution_kind=target_kind or "college",
        title=f"Branch Claim: {inst_name}",
        old_data={},
        new_data={"institutionName": inst_name, "institutionId": target_obj.id, "institutionKind": target_kind or "college", "claimProof": proof},
        status="pending",
    )
    try:
        from .services import ensure_workflow_email_templates
        ensure_workflow_email_templates()
        send_email(
            "action_verified",
            "school",
            {
                "name": acc.full_name or "Institution Partner",
                "email": owner_email,
                "institution": inst_name,
                "action_label": "Branch Claim Request",
                "summary_text": f"Your branch claim for <strong>{inst_name}</strong> has been verified and submitted for Super Admin approval.",
            },
        )
        send_email(
            "admin_school_add_or_claim",
            "admin",
            {
                "action_label": "Branch Claim Request",
                "owner_name": acc.full_name or owner_email,
                "owner_email": owner_email,
                "institution": inst_name,
                "city_state": city_state,
                "details": proof or "Additional branch claim",
            },
        )
    except Exception:
        pass
    return Response({"ok": True, "message": f"OTP verified! Branch claim for '{inst_name}' submitted for Super Admin approval."})


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def public_legacy_vendor(request):
    """Resolve legacy /vendor-details/<slug>/<b64id> to live BoardingSchool or College."""
    import re
    from django.core.cache import cache
    from colleges.serializers import BoardingSchoolDetailSerializer, CollegeDetailSerializer

    raw_slug = (request.GET.get("slug") or "").strip()
    raw_name = (request.GET.get("name") or "").strip()
    cache_key = f"aq_legacy_vendor:{raw_slug[:80]}:{raw_name[:80]}"
    cached = cache.get(cache_key)
    if cached is not None:
        return Response(cached)

    def _norm(val: str) -> str:
        return re.sub(r"[^a-z0-9]+", "", (val or "").lower())

    def _tokens(val: str) -> set[str]:
        stop = {"of", "and", "the", "in", "for", "at", "school", "college", "institute", "public", "vidyalaya", "engineering", "technology", "management"}
        parts = [p for p in re.findall(r"[a-z0-9]+", (val or "").lower()) if len(p) >= 2]
        filtered = [p for p in parts if p not in stop]
        return set(filtered or parts)

    clean_name = re.sub(r"\s+", " ", raw_name).strip().rstrip(",")
    head_name = clean_name.split(",")[0].strip() if clean_name else ""
    slug_base = raw_slug.split(",")[0].strip()
    target_norm = _norm(head_name or slug_base)
    target_full_norm = _norm(clean_name or raw_slug)

    hint_text = f"{raw_slug} {clean_name}".lower()
    college_hint = any(k in hint_text for k in ("engineering", "technology", "mba", "pgdm", "management", "polytechnic", "b-school", "college of", "institute of"))

    def _find_in_model(model_cls):
        if raw_slug:
            obj = model_cls.objects.filter(slug__iexact=raw_slug).first()
            if obj:
                return obj
        if clean_name:
            obj = model_cls.objects.filter(name__iexact=clean_name).first()
            if obj:
                return obj
        if head_name:
            obj = model_cls.objects.filter(name__iexact=head_name).first()
            if obj:
                return obj
        if slug_base and len(slug_base) >= 5:
            obj = model_cls.objects.filter(slug__istartswith=slug_base).first()
            if obj:
                return obj
        if target_norm and len(target_norm) >= 5:
            rows = list(model_cls.objects.values("id", "name", "slug"))
            for r in rows:
                rn = _norm(r["name"])
                if rn == target_norm or rn == target_full_norm:
                    return model_cls.objects.filter(pk=r["id"]).first()
            t_toks = _tokens(head_name or slug_base)
            if len(t_toks) >= 2:
                best_id = None
                best_score = 0.0
                for r in rows:
                    rtoks = _tokens(r["name"])
                    if not rtoks:
                        continue
                    overlap = len(t_toks & rtoks)
                    score = overlap / max(len(t_toks), len(rtoks))
                    if overlap >= 2 and score >= 0.78 and score > best_score:
                        best_score = score
                        best_id = r["id"]
                if best_id:
                    return model_cls.objects.filter(pk=best_id).first()
        return None

    order = (College, BoardingSchool) if college_hint else (BoardingSchool, College)
    matched_obj = None
    matched_kind = "college" if college_hint else "boarding_school"
    for model_cls in order:
        found = _find_in_model(model_cls)
        if found:
            matched_obj = found
            matched_kind = "boarding_school" if model_cls is BoardingSchool else "college"
            break

    approved_reviews = []
    serialized_item = None
    if matched_obj is not None:
        if matched_kind == "boarding_school":
            serialized_item = BoardingSchoolDetailSerializer(matched_obj, context={"request": request}).data
        else:
            serialized_item = CollegeDetailSerializer(matched_obj, context={"request": request}).data
        rev_qs = ParentReview.objects.filter(
            institution_kind=matched_kind,
            institution_slug=matched_obj.slug,
            status="approved",
        ).order_by("-created_at")[:20]
        approved_reviews = [
            {
                "id": rv.id,
                "author": rv.reviewer_name or "Verified Parent",
                "rating": rv.rating,
                "comment": rv.comment,
                "isoDate": rv.created_at.strftime("%Y-%m-%d") if rv.created_at else "",
            }
            for rv in rev_qs
        ]

    related = []
    try:
        if matched_kind == "boarding_school":
            rel_qs = BoardingSchool.objects.order_by("-is_verified", "-rating")[:6]
            related = [
                {
                    "id": x.id,
                    "name": x.name,
                    "slug": x.slug,
                    "city": x.city,
                    "state": x.state,
                    "kind": "boarding_school",
                    "rating": float(x.manual_rating or x.rating or 4.5),
                    "image": x.cover_image_url or x.logo_url or "",
                }
                for x in rel_qs
            ]
        else:
            rel_qs = College.objects.order_by("-is_verified", "-rating")[:6]
            related = [
                {
                    "id": x.id,
                    "name": x.name,
                    "slug": x.slug,
                    "city": x.city,
                    "state": x.state,
                    "kind": "college",
                    "rating": float(x.manual_rating or x.rating or 4.5),
                    "image": x.cover_image_url or x.logo_url or "",
                }
                for x in rel_qs
            ]
    except Exception:
        related = []

    res = {
        "ok": True,
        "matched": bool(serialized_item),
        "kind": matched_kind,
        "item": serialized_item,
        "approved_reviews": approved_reviews,
        "related": related,
    }
    cache.set(cache_key, res, 180)
    return Response(res)
