from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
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
from .services import ensure_defaults, log_audit, notify_user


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
    return PortalAccount.objects.filter(Q(user=user) | Q(email__iexact=user.email)).first()


@api_view(["GET"])
@permission_classes([AllowAny])
def portal_schools_search(request):
    q = (request.GET.get("q") or "").strip()
    if len(q) < 2:
        return Response({"data": []})
    cols = list(
        College.objects.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))[:10]
        .values("id", "name", "slug", "city", "state", "institution_type")
    )
    bss = list(
        BoardingSchool.objects.filter(Q(name__icontains=q) | Q(city__icontains=q) | Q(state__icontains=q))[:10]
        .values("id", "name", "slug", "city", "state", "boards")
    )
    out = [
        {"schoolId": c["id"], "id": c["id"], "name": c["name"], "slug": c["slug"], "city": c["city"], "state": c["state"], "board": c["institution_type"] or "College"}
        for c in cols
    ] + [
        {"schoolId": b["id"], "id": b["id"], "name": b["name"], "slug": b["slug"], "city": b["city"], "state": b["state"], "board": ", ".join(b["boards"] or ["CBSE"])}
        for b in bss
    ]
    return Response({"data": out[:15]})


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
                    "text": r.text,
                    "isApproved": r.is_approved,
                    "schoolReply": r.school_reply,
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
    if not acc or not sid:
        return Response({"error": "Invalid schoolId."}, status=400)
    existing = ParentShortlist.objects.filter(parent=acc, institution_id=sid).first()
    if existing:
        existing.delete()
        return Response({"ok": True, "shortlisted": False, "message": "Removed from Shortlisted Schools."})
    col = College.objects.filter(id=sid).first()
    bs = BoardingSchool.objects.filter(id=sid).first() if not col else None
    obj = col or bs
    ParentShortlist.objects.create(
        parent=acc,
        institution_id=sid,
        institution_name=obj.name if obj else f"Institution #{sid}",
        city=obj.city if obj else "",
        state=obj.state if obj else "",
        board_or_stream=(col.institution_type if col else ", ".join(bs.boards or [])) if obj else "",
        slug=obj.slug if obj else "",
    )
    return Response({"ok": True, "shortlisted": True, "message": "Added to Shortlisted Schools."})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def portal_school_dashboard(request):
    ensure_defaults()
    acc = _get_account(request.user)
    if not acc:
        return Response({"error": "School account not found."}, status=404)

    linked_col = College.objects.filter(id=acc.linked_school_id).first() if acc.linked_school_id else None
    linked_bs = BoardingSchool.objects.filter(id=acc.linked_school_id).first() if (acc.linked_school_id and not linked_col) else None
    linked_obj = linked_col or linked_bs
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
                "reviews": [],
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
                "shortlists": ParentShortlist.objects.filter(institution_id=acc.linked_school_id or 0).count(),
                "reviews": 0,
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
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def portal_school_unlock_lead(request, lead_id):
    acc = _get_account(request.user)
    sub = Subscription.objects.filter(owner_email__iexact=acc.email, status="active").order_by("-created_at").first() if acc else None
    if not sub or sub.leads_used >= sub.leads_allocated:
        return Response({"error": "Not enough lead credits remaining.", "code": "NO_CREDITS"}, status=402)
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
    PendingChangeRequest.objects.create(
        owner=acc,
        institution_id=acc.linked_school_id,
        request_type="profile_edit",
        title=f"Profile Update: {acc.institution_name}",
        old_data={},
        new_data=dict(request.data),
        status="pending",
    )
    acc.edit_approval_status = "pending"
    acc.save()
    notify_user("", f"Profile Edit Pending Approval: {acc.institution_name}", f"Submitted by {acc.full_name}", "approval", "/super-admin")
    return Response({"ok": True, "message": "Changes saved and submitted for Super Admin approval before going live."})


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
    sub = Subscription.objects.create(
        owner_name=acc.full_name,
        owner_email=acc.email,
        institution_name=acc.institution_name,
        plan=plan,
        plan_name=plan.name,
        leads_allocated=plan.leads_included,
        end_date=timezone.now().date() + timedelta(days=plan.validity_days),
    )
    gst_amt = round(float(plan.price) * (float(plan.gst_percent) / 100.0), 2)
    PaymentInvoice.objects.create(
        invoice_number=f"INV-PRO-{int(timezone.now().timestamp())}",
        subscription=sub,
        recipient_name=acc.institution_name,
        recipient_email=acc.email,
        plan_description=f"{plan.name} (+{plan.leads_included} Leads)",
        subtotal=plan.price,
        gst_percent=plan.gst_percent,
        gst_amount=gst_amt,
        total_amount=float(plan.price) + gst_amt,
        payment_mode=request.data.get("paymentMode") or "TEST_MODE",
    )
    # Automatically sync Featured / Recommended if plan includes it & school is linked/approved
    if acc.status == "approved" and acc.linked_school_id:
        col = College.objects.filter(id=acc.linked_school_id).first()
        if col:
            sec = "engineering" if "engineering" in [s.lower() for s in (col.sections or [])] else "management"
            if plan.grants_featured:
                FeaturedInstitution.objects.get_or_create(college=col, defaults={"section": sec, "badge": "Featured"})
            if plan.grants_recommended:
                RecommendedInstitution.objects.get_or_create(college=col, defaults={"section": sec, "badge": "Recommended"})

    notify_user(acc.email, f"Plan Activated: {plan.name}", f"+{plan.leads_included} leads added to your account.", "billing", "/school")
    return Response({"ok": True, "message": f"{plan.name} activated! +{plan.leads_included} leads added."})


# ==============================================================================
# PUBLIC BLOGS (WITH AUTO-PUBLISH SCHEDULER), LANDING PAGE SEO & FEATURED SHOWCASE
# ==============================================================================


@api_view(["GET"])
@permission_classes([AllowAny])
def public_blogs_list(request):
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
                    "created_at": b.created_at,
                }
                for b in qs[:50]
            ]
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def public_blog_detail(request, slug):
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
            "created_at": b.created_at,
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


@api_view(["GET"])
@permission_classes([AllowAny])
def public_featured_showcase(request):
    cat = (request.GET.get("category") or "").lower()
    sec = "boarding_school" if "boarding" in cat or "school" in cat else "management" if "management" in cat or "mba" in cat else "engineering"

    feat_qs = FeaturedInstitution.objects.filter(is_active=True, section=sec).select_related("college", "boarding_school").order_by("order")[:8]
    rec_qs = RecommendedInstitution.objects.filter(is_active=True, section=sec).select_related("college", "boarding_school").order_by("order")[:8]

    def _ser(item):
        obj = item.college or item.boarding_school
        if not obj:
            return None
        return {
            "id": obj.id,
            "name": obj.name,
            "slug": obj.slug,
            "city": obj.city,
            "state": obj.state,
            "rating": obj.rating,
            "badge": item.badge,
            "kind": "college" if item.college else "boarding_school",
        }

    return Response(
        {
            "section": sec,
            "featured": [x for x in (_ser(i) for i in feat_qs) if x],
            "recommended": [x for x in (_ser(i) for i in rec_qs) if x],
        }
    )
