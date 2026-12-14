from django.conf import settings
from django.db import models


class PortalAccount(models.Model):
    ROLE_CHOICES = [
        ("parent", "Parent / Student"),
        ("school", "School Owner"),
        ("staff", "Staff / Sub-Admin"),
        ("admin", "Super Admin"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("suspended", "Suspended"),
        ("rejected", "Rejected"),
    ]
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="portal_account", null=True, blank=True
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="parent", db_index=True)
    full_name = models.CharField(max_length=150)
    student_name = models.CharField(max_length=150, blank=True, default="")
    designation = models.CharField(max_length=150, blank=True, default="")
    institution_name = models.CharField(max_length=255, blank=True, default="")
    linked_school_id = models.IntegerField(null=True, blank=True)
    email = models.EmailField(db_index=True)
    mobile = models.CharField(max_length=20, db_index=True)
    city = models.CharField(max_length=100, blank=True, default="")
    state = models.CharField(max_length=100, blank=True, default="")
    looking_for_class = models.CharField(max_length=50, blank=True, default="Class 5")
    admission_type = models.CharField(max_length=50, blank=True, default="Boarding School")
    preferred_city = models.CharField(max_length=100, blank=True, default="")
    preferred_board = models.CharField(max_length=50, blank=True, default="CBSE")
    claim_proof = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="approved")
    school_link_status = models.CharField(max_length=30, default="none")
    edit_approval_status = models.CharField(max_length=30, default="none")
    two_factor_enabled = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=True)
    mute_notification_sound = models.BooleanField(default=False)
    profile_completion = models.PositiveIntegerField(default=70)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.full_name} ({self.role})"


class StaffPermission(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="staff_permissions")
    module = models.CharField(max_length=64, db_index=True)
    can_view = models.BooleanField(default=True)
    can_create = models.BooleanField(default=False)
    can_edit = models.BooleanField(default=False)
    can_delete = models.BooleanField(default=False)
    can_approve = models.BooleanField(default=False)
    can_export = models.BooleanField(default=False)
    can_revert = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("user", "module")


class PermissionRequest(models.Model):
    staff_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="perm_requests")
    module = models.CharField(max_length=64)
    requested_actions = models.JSONField(default=list)
    reason = models.TextField(blank=True, default="")
    status = models.CharField(max_length=20, default="pending")  # pending | approved | rejected
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="reviewed_perm_requests"
    )
    review_reason = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class AuditLog(models.Model):
    actor_name = models.CharField(max_length=150, default="System")
    actor_id = models.IntegerField(null=True, blank=True)
    module = models.CharField(max_length=64, db_index=True)
    action = models.CharField(max_length=40, db_index=True)  # create, edit, delete, approve, reject, revert, login
    object_id = models.CharField(max_length=64, blank=True, default="")
    object_label = models.CharField(max_length=255, blank=True, default="")
    old_value = models.JSONField(default=dict, blank=True)
    new_value = models.JSONField(default=dict, blank=True)
    ip_address = models.CharField(max_length=64, blank=True, default="")
    reason = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class VersionSnapshot(models.Model):
    module = models.CharField(max_length=64, db_index=True)
    object_id = models.CharField(max_length=64, db_index=True)
    object_label = models.CharField(max_length=255, blank=True, default="")
    action = models.CharField(max_length=40)
    before_data = models.JSONField(default=dict, blank=True)
    after_data = models.JSONField(default=dict, blank=True)
    actor_name = models.CharField(max_length=150, default="Admin")
    is_reverted = models.BooleanField(default=False)
    reverted_by = models.CharField(max_length=150, blank=True, default="")
    revert_reason = models.TextField(blank=True, default="")
    reverted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class PendingChangeRequest(models.Model):
    owner = models.ForeignKey(PortalAccount, on_delete=models.CASCADE, related_name="change_requests")
    institution_id = models.IntegerField(null=True, blank=True)
    institution_kind = models.CharField(max_length=32, default="school")  # college | boarding_school | school
    request_type = models.CharField(max_length=40, default="profile_edit")  # profile_edit | new_school | claim_school | fees | media
    title = models.CharField(max_length=255)
    old_data = models.JSONField(default=dict, blank=True)
    new_data = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, default="pending", db_index=True)  # pending | approved | rejected
    review_reason = models.TextField(blank=True, default="")
    reviewed_by = models.CharField(max_length=150, blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class EnquiryTicket(models.Model):
    SOURCE_CHOICES = [("student", "Student"), ("owner", "Owner"), ("public", "Public")]
    STATUS_CHOICES = [("open", "Open"), ("in_progress", "In Progress"), ("resolved", "Resolved"), ("closed", "Closed")]
    PRIORITY_CHOICES = [("low", "Low"), ("medium", "Medium"), ("high", "High"), ("urgent", "Urgent")]

    ticket_no = models.CharField(max_length=32, unique=True, db_index=True)
    source = models.CharField(max_length=20, choices=SOURCE_CHOICES, default="public")
    sender_name = models.CharField(max_length=150)
    sender_email = models.EmailField()
    sender_phone = models.CharField(max_length=20, blank=True, default="")
    subject = models.CharField(max_length=255)
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open", db_index=True)
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default="medium")
    assigned_to = models.CharField(max_length=150, blank=True, default="")
    attachments = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class TicketReply(models.Model):
    ticket = models.ForeignKey(EnquiryTicket, on_delete=models.CASCADE, related_name="replies")
    author_name = models.CharField(max_length=150)
    author_role = models.CharField(max_length=30, default="staff")
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)


class Plan(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    plan_type = models.CharField(max_length=20, default="yearly")  # yearly | topup | free
    price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    gst_percent = models.DecimalField(max_digits=5, decimal_places=2, default=18)
    validity_days = models.PositiveIntegerField(default=365)
    listing_limit = models.PositiveIntegerField(default=1)
    team_member_limit = models.PositiveIntegerField(default=3)
    leads_included = models.PositiveIntegerField(default=100)
    featured_slots = models.PositiveIntegerField(default=0)
    grants_featured = models.BooleanField(default=False)
    grants_recommended = models.BooleanField(default=False)
    description = models.TextField(blank=True, default="")
    features = models.JSONField(default=list, blank=True)
    is_popular = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["price"]


class Coupon(models.Model):
    code = models.CharField(max_length=40, unique=True)
    discount_percent = models.PositiveIntegerField(default=10)
    max_discount_inr = models.PositiveIntegerField(default=5000)
    is_active = models.BooleanField(default=True)
    expires_at = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Subscription(models.Model):
    owner_name = models.CharField(max_length=150)
    owner_email = models.EmailField(db_index=True)
    institution_name = models.CharField(max_length=255)
    plan = models.ForeignKey(Plan, on_delete=models.SET_NULL, null=True, blank=True)
    plan_name = models.CharField(max_length=120)
    status = models.CharField(max_length=20, default="active")  # active | paused | cancelled | expired
    proration_mode = models.CharField(max_length=20, default="replace")  # proration | replace
    leads_allocated = models.PositiveIntegerField(default=100)
    leads_used = models.PositiveIntegerField(default=0)
    start_date = models.DateField(auto_now_add=True)
    end_date = models.DateField(null=True, blank=True)
    is_test_mode = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]


class PaymentInvoice(models.Model):
    invoice_number = models.CharField(max_length=40, unique=True)
    subscription = models.ForeignKey(Subscription, on_delete=models.SET_NULL, null=True, blank=True)
    recipient_name = models.CharField(max_length=255)
    recipient_email = models.EmailField(blank=True, default="")
    plan_description = models.CharField(max_length=255)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    gst_percent = models.DecimalField(max_digits=5, decimal_places=2, default=18)
    gst_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_mode = models.CharField(max_length=40, default="TEST_MODE")
    status = models.CharField(max_length=20, default="paid")
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-issued_at"]


class ContentItem(models.Model):
    CONTENT_TYPES = [
        ("blog", "Blog"),
        ("news", "News Desk"),
        ("guide", "Admissions Guide"),
        ("video", "Video"),
        ("story", "Story"),
        ("faq", "FAQ"),
        ("why_us", "Why Us"),
        ("our_story", "Our Story"),
        ("career", "Career"),
        ("top_list", "Top Institutions"),
        ("custom_page", "Custom Page"),
        ("static_page", "Static Page"),
    ]
    content_type = models.CharField(max_length=32, choices=CONTENT_TYPES, db_index=True)
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, db_index=True)
    excerpt = models.TextField(blank=True, default="")
    body = models.TextField(blank=True, default="")
    category = models.CharField(max_length=100, blank=True, default="")
    tags = models.JSONField(default=list, blank=True)
    image_url = models.TextField(blank=True, default="")
    video_url = models.TextField(blank=True, default="")
    seo_title = models.CharField(max_length=255, blank=True, default="")
    seo_description = models.TextField(blank=True, default="")
    author_name = models.CharField(max_length=120, blank=True, default="ProEduServ Editorial")
    status = models.CharField(max_length=20, default="published")  # draft | scheduled | published
    scheduled_at = models.DateTimeField(null=True, blank=True)
    view_count = models.PositiveIntegerField(default=0)
    extra_views = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def total_views(self) -> int:
        return int(self.view_count or 0) + int(self.extra_views or 0)

    class Meta:
        ordering = ["-created_at"]


class LandingPageRecord(models.Model):
    url_path = models.CharField(max_length=255, unique=True, db_index=True)
    status = models.CharField(max_length=20, default="published")
    city = models.CharField(max_length=100, blank=True, default="")
    state = models.CharField(max_length=100, blank=True, default="")
    inst_type = models.CharField(max_length=64, blank=True, default="")
    board = models.CharField(max_length=64, blank=True, default="")
    gender = models.CharField(max_length=32, blank=True, default="")
    fee_to = models.IntegerField(null=True, blank=True)
    low_fees = models.BooleanField(default=False)
    default_sort = models.CharField(max_length=40, default="weighted")
    selected_institution_ids = models.JSONField(default=list, blank=True)
    selected_blog_ids = models.JSONField(default=list, blank=True)
    meta_title = models.CharField(max_length=255, blank=True, default="")
    meta_description = models.TextField(blank=True, default="")
    canonical_url = models.CharField(max_length=255, blank=True, default="")
    no_index = models.BooleanField(default=False)
    breadcrumb_label = models.CharField(max_length=120, blank=True, default="")
    h1 = models.CharField(max_length=255, blank=True, default="")
    intro_text = models.TextField(blank=True, default="")
    overview_text = models.TextField(blank=True, default="")
    why_popular_text = models.TextField(blank=True, default="")
    admission_process_text = models.TextField(blank=True, default="")
    how_to_choose_text = models.TextField(blank=True, default="")
    methodology_text = models.TextField(blank=True, default="")
    bottom_text = models.TextField(blank=True, default="")
    author_name = models.CharField(max_length=120, blank=True, default="")
    author_role = models.CharField(max_length=120, blank=True, default="")
    author_bio = models.TextField(blank=True, default="")
    faq_ids = models.JSONField(default=list, blank=True)
    custom_faqs = models.JSONField(default=list, blank=True)
    # Stats & Ranking Formula
    institution_count = models.PositiveIntegerField(default=0)
    fee_min = models.IntegerField(default=0)
    fee_max = models.IntegerField(default=0)
    avg_fee = models.IntegerField(default=0)
    avg_rating = models.FloatField(default=4.5)
    review_count = models.PositiveIntegerField(default=0)
    ranking_mode = models.CharField(max_length=32, default="weighted")  # weighted | rating_desc | fee_asc | manual_rank
    rating_weight = models.FloatField(default=0.7)
    fee_weight = models.FloatField(default=0.3)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class LandingVersionSnapshot(models.Model):
    landing_page = models.ForeignKey(LandingPageRecord, on_delete=models.CASCADE, related_name="snapshots")
    snapshot_data = models.JSONField(default=dict)
    created_by = models.CharField(max_length=150, default="Admin")
    note = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class RedirectRule(models.Model):
    source_path = models.CharField(max_length=255, unique=True)
    target_url = models.CharField(max_length=255, blank=True, default="")
    status_code = models.PositiveIntegerField(default=301)  # 301 | 410
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)


class SiteConfig(models.Model):
    key = models.CharField(max_length=64, unique=True)
    value = models.JSONField(default=dict)
    updated_at = models.DateTimeField(auto_now=True)


class MasterDataItem(models.Model):
    kind = models.CharField(max_length=40, db_index=True)  # state, city, locality, type, stream, course, board, gender, facility, fee_range, exam, badge, synonym
    name = models.CharField(max_length=150)
    slug = models.CharField(max_length=150, blank=True, default="")
    parent_name = models.CharField(max_length=150, blank=True, default="")
    aliases = models.JSONField(default=list, blank=True)  # for synonyms & multilingual search
    sort_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["kind", "sort_order", "name"]


class EmailConfig(models.Model):
    host = models.CharField(max_length=255, blank=True, default="")
    port = models.PositiveIntegerField(default=587)
    username = models.CharField(max_length=255, blank=True, default="")
    password_encrypted = models.TextField(blank=True, default="")
    use_tls = models.BooleanField(default=True)
    use_ssl = models.BooleanField(default=False)
    from_name = models.CharField(max_length=150, default="ProEduServ")
    from_email = models.EmailField(default="noreply@proeduserv.com")
    updated_at = models.DateTimeField(auto_now=True)


class EmailTemplate(models.Model):
    slug = models.CharField(max_length=64, unique=True)  # otp, popup_verify, approval, rejection, ticket_reply, welcome, password_reset
    event = models.CharField(max_length=64, blank=True, default="", db_index=True)  # user_registration | admin_approval | admin_rejection | plan_purchase | otp
    receiver_type = models.CharField(max_length=32, blank=True, default="", db_index=True)  # parent | lead | school | admin
    name = models.CharField(max_length=150)
    subject = models.CharField(max_length=255)
    body_html = models.TextField()
    variables = models.JSONField(default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class EmailLog(models.Model):
    recipient = models.EmailField()
    subject = models.CharField(max_length=255)
    template_slug = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(max_length=20, default="sent")  # sent | failed | console
    error_message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class OtpChallenge(models.Model):
    email = models.EmailField(db_index=True)
    purpose = models.CharField(max_length=40, default="register")
    code = models.CharField(max_length=10)
    attempts = models.PositiveIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)


class CaptchaChallenge(models.Model):
    token = models.CharField(max_length=64, unique=True, db_index=True)
    answer = models.CharField(max_length=16)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)


class InstitutionRank(models.Model):
    institution_id = models.IntegerField(db_index=True)
    institution_kind = models.CharField(max_length=32, default="college")  # college | boarding_school
    institution_name = models.CharField(max_length=255)
    scope = models.CharField(max_length=40, default="global")  # global | category | city | state
    scope_value = models.CharField(max_length=100, blank=True, default="")
    rank_position = models.PositiveIntegerField(default=1)
    is_pinned = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["rank_position", "id"]


class Notification(models.Model):
    user_email = models.EmailField(db_index=True, blank=True, default="")
    notif_type = models.CharField(max_length=40, default="info")
    title = models.CharField(max_length=255)
    body = models.TextField(blank=True, default="")
    link = models.CharField(max_length=255, default="/")
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class SearchLog(models.Model):
    query = models.CharField(max_length=255, db_index=True)
    results_count = models.PositiveIntegerField(default=0)
    language = models.CharField(max_length=32, default="en")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class UserActivity(models.Model):
    session_key = models.CharField(max_length=100, db_index=True)
    user_email = models.EmailField(blank=True, default="", db_index=True)
    activity_type = models.CharField(max_length=32)  # view | shortlist | compare | enquiry
    institution_id = models.IntegerField()
    institution_kind = models.CharField(max_length=32, default="college")
    city = models.CharField(max_length=100, blank=True, default="")
    state = models.CharField(max_length=100, blank=True, default="")
    category = models.CharField(max_length=64, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class PopupSubmission(models.Model):
    name = models.CharField(max_length=150)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    interest = models.CharField(max_length=100, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    is_verified = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class TrashItem(models.Model):
    module = models.CharField(max_length=64)
    object_id = models.CharField(max_length=64)
    object_label = models.CharField(max_length=255)
    payload = models.JSONField(default=dict)
    deleted_by = models.CharField(max_length=150, default="Admin")
    deleted_at = models.DateTimeField(auto_now_add=True)
    restored_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-deleted_at"]


class InstitutionEnquiry(models.Model):
    STATUS_CHOICES = [
        ("new", "New"),
        ("contacted", "Contacted"),
        ("unlocked", "Shared with School"),
        ("converted", "Admitted / Converted"),
        ("rejected", "Closed / Rejected"),
    ]
    institution_id = models.IntegerField(null=True, blank=True, db_index=True)
    institution_name = models.CharField(max_length=255)
    institution_city = models.CharField(max_length=120, blank=True, default="")
    child_name = models.CharField(max_length=150)
    class_name = models.CharField(max_length=100)
    session = models.CharField(max_length=32, default="2027-28")
    parent_name = models.CharField(max_length=150)
    relation = models.CharField(max_length=50, default="Mother")
    mobile = models.CharField(max_length=20, db_index=True)
    email = models.EmailField(blank=True, default="")
    user_city = models.CharField(max_length=120, blank=True, default="")
    note = models.TextField(blank=True, default="")
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="new", db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.parent_name} -> {self.institution_name} ({self.class_name})"


class ParentShortlist(models.Model):
    parent = models.ForeignKey(PortalAccount, on_delete=models.CASCADE, related_name="shortlists")
    institution_id = models.IntegerField(db_index=True)
    institution_name = models.CharField(max_length=255, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="")
    state = models.CharField(max_length=100, blank=True, default="")
    board_or_stream = models.CharField(max_length=100, blank=True, default="")
    slug = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("parent", "institution_id")


class ParentReview(models.Model):
    parent = models.ForeignKey(PortalAccount, on_delete=models.CASCADE, related_name="reviews")
    institution_id = models.IntegerField(null=True, blank=True)
    institution_kind = models.CharField(max_length=40, blank=True, default="")
    institution_slug = models.CharField(max_length=255, blank=True, default="")
    institution_name = models.CharField(max_length=255)
    rating = models.PositiveIntegerField(default=5)
    title = models.CharField(max_length=180, blank=True, default="")
    text = models.TextField()
    status = models.CharField(max_length=20, default="pending")
    is_approved = models.BooleanField(default=False)
    school_reply = models.TextField(blank=True, default="")
    school_reply_status = models.CharField(max_length=20, blank=True, default="")
    school_reply_by = models.CharField(max_length=180, blank=True, default="")
    school_reply_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class CookieConsentRecord(models.Model):
    user_email = models.EmailField(blank=True, default="", db_index=True)
    essential = models.BooleanField(default=True)
    preferences = models.BooleanField(default=False)
    analytics = models.BooleanField(default=False)
    marketing = models.BooleanField(default=False)
    user_agent = models.CharField(max_length=300, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class ViewCountSettings(models.Model):
    ip_daily_limit = models.PositiveIntegerField(default=20)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=150, blank=True, default="")

    class Meta:
        db_table = "portal_ops_view_count_settings"

    def __str__(self):
        return f"View Count Settings (IP daily limit: {self.ip_daily_limit})"


class ViewVisitorLog(models.Model):
    content_type = models.CharField(max_length=32, db_index=True)
    object_id = models.PositiveBigIntegerField(db_index=True)
    view_date = models.DateField(db_index=True)
    vid_hash = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "portal_ops_view_visitor_log"
        constraints = [
            models.UniqueConstraint(
                fields=["content_type", "object_id", "view_date", "vid_hash"],
                name="pe_uniq_view_visitor_day",
            )
        ]
        indexes = [
            models.Index(fields=["content_type", "object_id", "view_date"], name="pe_vvl_target_day_idx"),
        ]


class ViewIpDailyCount(models.Model):
    content_type = models.CharField(max_length=32, db_index=True)
    object_id = models.PositiveBigIntegerField(db_index=True)
    view_date = models.DateField(db_index=True)
    ip_hash = models.CharField(max_length=64)
    count = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "portal_ops_view_ip_daily_count"
        constraints = [
            models.UniqueConstraint(
                fields=["content_type", "object_id", "view_date", "ip_hash"],
                name="pe_uniq_view_ip_day",
            )
        ]
        indexes = [
            models.Index(fields=["content_type", "object_id", "view_date"], name="pe_vidc_target_day_idx"),
        ]
