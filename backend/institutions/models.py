from django.db import models
from django.utils.text import slugify


# =========================================================
# 1. MASTER TABLES
# =========================================================

class StateMaster(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "State (Master)"
        verbose_name_plural = "States (Master)"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class CityMaster(models.Model):
    state = models.ForeignKey(StateMaster, on_delete=models.CASCADE, related_name="cities")
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, blank=True)

    class Meta:
        ordering = ["name"]
        unique_together = ("state", "name")
        verbose_name = "City (Master)"
        verbose_name_plural = "Cities (Master)"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name}, {self.state.name}"


class UniversityMaster(models.Model):
    name = models.CharField(max_length=220, unique=True)
    slug = models.SlugField(max_length=240, unique=True, blank=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "University / Affiliating Body (Master)"
        verbose_name_plural = "Universities (Master)"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:235]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class InstituteTypeMaster(models.Model):
    name = models.CharField(max_length=120, unique=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Institute Type (Master)"
        verbose_name_plural = "Institute Types (Master)"

    def __str__(self):
        return self.name


class EntranceExamMaster(models.Model):
    name = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Entrance Exam (Master)"
        verbose_name_plural = "Entrance Exams (Master)"

    def __str__(self):
        return self.name


class SpecializationMaster(models.Model):
    name = models.CharField(max_length=180, unique=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Specialization (Master)"
        verbose_name_plural = "Specializations (Master)"

    def __str__(self):
        return self.name


class FacilityMaster(models.Model):
    name = models.CharField(max_length=120, unique=True)
    icon = models.CharField(max_length=60, blank=True, default="check_circle")

    class Meta:
        ordering = ["name"]
        verbose_name = "Facility (Master)"
        verbose_name_plural = "Facilities (Master)"

    def __str__(self):
        return self.name


# =========================================================
# 2. CORE INSTITUTION & NORMALIZED TABLES (NO BLOAT)
# =========================================================

class Institution(models.Model):
    CATEGORY_CHOICES = [
        ("boarding", "Boarding School"),
        ("engineering", "Engineering College"),
        ("management", "Management College"),
    ]
    OWNERSHIP_CHOICES = [
        ("Government", "Government"),
        ("Government-Aided", "Government-Aided"),
        ("Private", "Private"),
        ("Deemed", "Deemed"),
    ]
    ADMISSION_STATUS_CHOICES = [
        ("open", "Admissions Open"),
        ("closing_soon", "Closing Soon"),
        ("closed", "Admissions Closed"),
        ("coming_soon", "Coming Soon"),
    ]

    slug = models.SlugField(max_length=240, unique=True, blank=True)
    name = models.CharField(max_length=280, db_index=True)
    source_url = models.URLField(max_length=1000, blank=True, default="", db_index=True)
    last_scraped_at = models.DateTimeField(null=True, blank=True)

    # Primary category for fast routing; multi-category stored in InstitutionCategory M2M
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, db_index=True)
    ownership = models.CharField(max_length=30, choices=OWNERSHIP_CHOICES, default="Private", db_index=True)
    institute_type = models.CharField(max_length=120, blank=True, default="College", db_index=True)
    is_autonomous = models.BooleanField(default=False)
    est_year = models.PositiveIntegerField(default=2000)

    university = models.ForeignKey(
        UniversityMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name="affiliated_institutions"
    )

    # Location
    country = models.CharField(max_length=80, default="India")
    state_ref = models.ForeignKey(StateMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name="institutions")
    city_ref = models.ForeignKey(CityMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name="institutions")
    state = models.CharField(max_length=120, db_index=True)
    city = models.CharField(max_length=120, db_index=True)
    locality = models.CharField(max_length=180, blank=True, default="")
    address = models.CharField(max_length=500, blank=True, default="")
    pincode = models.CharField(max_length=20, blank=True, default="")

    # Contact (split multi-values stored in JSON lists)
    website = models.URLField(max_length=500, blank=True, default="")
    phone = models.CharField(max_length=80, blank=True, default="")
    phones = models.JSONField(default=list, blank=True)
    email = models.CharField(max_length=240, blank=True, default="")
    emails = models.JSONField(default=list, blank=True)

    # Full about text + lean extracted profile snippets (no raw detail_pages bloat)
    short_about = models.TextField(blank=True, default="")
    profile_highlights = models.JSONField(default=dict, blank=True)

    # Curated primary media
    logo_url = models.URLField(max_length=1000, blank=True, default="")
    cover_image_url = models.URLField(max_length=1000, blank=True, default="")

    # Flags
    is_featured = models.BooleanField(default=False, db_index=True)
    is_recommended = models.BooleanField(default=False)
    top_rated = models.BooleanField(default=False)
    verified = models.BooleanField(default=True)
    admission_status = models.CharField(
        max_length=20, choices=ADMISSION_STATUS_CHOICES, default="open", db_index=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_featured", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(f"{self.name}-{self.city}")[:220] or slugify(self.name)[:220]
            slug = base
            idx = 1
            while Institution.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{idx}"
                idx += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.city}, {self.state})"


class InstitutionCategory(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="categories")
    category = models.CharField(max_length=30, choices=Institution.CATEGORY_CHOICES, db_index=True)

    class Meta:
        unique_together = ("institution", "category")
        verbose_name = "Institution Category"
        verbose_name_plural = "Institution Categories"

    def __str__(self):
        return f"{self.institution.name} -> {self.category}"


class InstitutionAccreditation(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="accreditation_records")
    body = models.CharField(max_length=120)
    grade = models.CharField(max_length=40, blank=True, default="")
    year = models.CharField(max_length=20, blank=True, default="")

    class Meta:
        unique_together = ("institution", "body", "grade")

    def __str__(self):
        return f"{self.institution.name} - {self.body}"


class InstitutionFacility(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="institution_facilities")
    facility = models.ForeignKey(FacilityMaster, on_delete=models.CASCADE, related_name="institutions")

    class Meta:
        unique_together = ("institution", "facility")
        verbose_name_plural = "Institution Facilities"

    def __str__(self):
        return f"{self.institution.name} - {self.facility.name}"


class Media(models.Model):
    MEDIA_TYPE_CHOICES = [
        ("logo", "Logo"),
        ("cover", "Cover"),
        ("gallery", "Gallery"),
    ]
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="media_items")
    media_type = models.CharField(max_length=20, choices=MEDIA_TYPE_CHOICES, default="gallery")
    url = models.URLField(max_length=1000)

    class Meta:
        verbose_name_plural = "Media"

    def __str__(self):
        return f"{self.institution.name} ({self.media_type})"


# =========================================================
# 3. COURSES, FEES, EXAMS & CUTOFFS
# =========================================================

class Course(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="courses")
    name = models.CharField(max_length=240, blank=True, default="")
    degree = models.CharField(max_length=100)
    level = models.CharField(max_length=40, blank=True, default="UG")
    stream = models.CharField(max_length=60, blank=True, default="Engineering")
    specialization = models.CharField(max_length=200)
    duration = models.CharField(max_length=60, default="4 Years")
    seats = models.PositiveIntegerField(null=True, blank=True)
    eligibility = models.TextField(blank=True, default="")

    # Summary fee fields for fast listing filter/sort
    annual_fee = models.PositiveIntegerField(default=0)
    total_fee = models.PositiveIntegerField(null=True, blank=True)
    fee_period_unreliable = models.BooleanField(default=False)

    class Meta:
        ordering = ["annual_fee", "degree"]

    def __str__(self):
        return f"{self.institution.name} - {self.degree} ({self.specialization})"


class CourseFee(models.Model):
    FEE_TYPE_CHOICES = [
        ("tuition", "Tuition"),
        ("total", "Total"),
        ("hostel", "Hostel"),
    ]
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="fee_items")
    academic_year = models.CharField(max_length=30, blank=True, default="2026-27")
    amount = models.PositiveIntegerField(default=0)
    amount_text = models.CharField(max_length=120, blank=True, default="")
    fee_type = models.CharField(max_length=20, choices=FEE_TYPE_CHOICES, default="total")
    period = models.CharField(max_length=40, blank=True, default="annual")
    fee_period_unreliable = models.BooleanField(default=False)
    category_quota = models.CharField(max_length=80, blank=True, default="General")

    def __str__(self):
        return f"{self.course} - {self.amount}"


class CourseExam(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="course_exams")
    exam = models.ForeignKey(EntranceExamMaster, on_delete=models.CASCADE, related_name="courses")

    class Meta:
        unique_together = ("course", "exam")

    def __str__(self):
        return f"{self.course.degree} - {self.exam.name}"


class CutoffRecord(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="cutoff_records")
    course = models.ForeignKey(Course, on_delete=models.SET_NULL, null=True, blank=True, related_name="cutoffs")
    exam = models.ForeignKey(EntranceExamMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name="cutoffs")
    course_name = models.CharField(max_length=200)
    exam_name = models.CharField(max_length=100, blank=True, default="")
    year = models.CharField(max_length=20, blank=True, default="2025")
    round = models.CharField(max_length=80, blank=True, default="Final")
    quota_or_category = models.CharField(max_length=100, blank=True, default="General")
    closing_rank = models.CharField(max_length=40, blank=True, default="")

    def __str__(self):
        return f"{self.institution.name} - {self.course_name} ({self.closing_rank})"


# =========================================================
# 4. PLACEMENTS, RECRUITERS, RANKINGS & SCHOLARSHIPS
# =========================================================

class PlacementRecord(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="placement_records")
    year = models.CharField(max_length=20, blank=True, default="2024")
    course_name = models.CharField(max_length=120, blank=True, default="")
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    students_placed = models.PositiveIntegerField(null=True, blank=True)
    highest_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    average_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    median_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    recruiters_count = models.PositiveIntegerField(null=True, blank=True)
    source_url = models.URLField(max_length=1000, blank=True, default="")
    is_verified = models.BooleanField(default=False)

    class Meta:
        ordering = ["-year", "course_name"]

    def __str__(self):
        return f"{self.institution.name} ({self.year})"


class Recruiter(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="recruiters")
    company = models.CharField(max_length=140)

    class Meta:
        unique_together = ("institution", "company")
        ordering = ["company"]

    def __str__(self):
        return f"{self.company} ({self.institution.name})"


class RankingRecord(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="ranking_records")
    agency = models.CharField(max_length=100)
    category = models.CharField(max_length=120, blank=True, default="Overall")
    rank = models.PositiveIntegerField(null=True, blank=True)
    year = models.CharField(max_length=20, blank=True, default="2025")

    class Meta:
        ordering = ["-year", "rank"]

    def __str__(self):
        return f"{self.institution.name} - {self.agency} #{self.rank or '-'} ({self.year})"


class Scholarship(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="scholarships")
    name = models.CharField(max_length=280)
    amount = models.CharField(max_length=160, blank=True, default="")
    eligibility = models.TextField(blank=True, default="")

    def __str__(self):
        return f"{self.name} ({self.institution.name})"


# =========================================================
# 5. REVIEWS SUMMARY, ADMIN EVENTS & BOARDING PROFILE
# =========================================================

class ReviewSummary(models.Model):
    institution = models.OneToOneField(Institution, on_delete=models.CASCADE, related_name="review_summary")
    overall = models.DecimalField(max_digits=3, decimal_places=1, default=4.2)
    infrastructure = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    placement = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    hostel = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    faculty = models.DecimalField(max_digits=3, decimal_places=1, null=True, blank=True)
    count = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name_plural = "Review Summaries"

    def __str__(self):
        return f"{self.institution.name} ({self.overall}/5, {self.count} reviews)"


class AdmissionEvent(models.Model):
    """Admin-managed admission & exam events (not stale scraped dates)."""
    institution = models.ForeignKey(
        Institution, on_delete=models.CASCADE, null=True, blank=True, related_name="admission_events"
    )
    event = models.CharField(max_length=280)
    event_date = models.DateField(null=True, blank=True)
    date_text = models.CharField(max_length=120, blank=True, default="")
    event_type = models.CharField(max_length=40, blank=True, default="admission")
    exam = models.ForeignKey(EntranceExamMaster, on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=30, default="upcoming")

    class Meta:
        ordering = ["event_date", "id"]

    def __str__(self):
        return self.event


class SchoolProfile(models.Model):
    """Boarding-school specific attributes."""
    BOARDING_TYPE_CHOICES = [
        ("Full Residential", "Full Residential"),
        ("Day-cum-Boarding", "Day-cum-Boarding"),
        ("Weekly Boarding", "Weekly Boarding"),
    ]
    GENDER_CHOICES = [
        ("Co-ed", "Co-ed"),
        ("Boys", "Boys"),
        ("Girls", "Girls"),
    ]
    institution = models.OneToOneField(Institution, on_delete=models.CASCADE, related_name="school_profile")
    board = models.CharField(max_length=60, default="CBSE", db_index=True)
    class_from = models.CharField(max_length=30, blank=True, default="Class 1")
    class_to = models.CharField(max_length=30, blank=True, default="Class 12")
    class_range = models.CharField(max_length=80, blank=True, default="Class 1 - 12")
    boarding_type = models.CharField(max_length=40, choices=BOARDING_TYPE_CHOICES, default="Full Residential")
    gender = models.CharField(max_length=20, choices=GENDER_CHOICES, default="Co-ed")
    fee_per_year = models.PositiveIntegerField(default=0)
    fee_min = models.PositiveIntegerField(default=0)
    fee_max = models.PositiveIntegerField(default=0)
    campus_acreage = models.PositiveIntegerField(null=True, blank=True)
    student_teacher_ratio = models.CharField(max_length=20, blank=True, default="")

    def __str__(self):
        return f"{self.institution.name} ({self.board})"


class Enquiry(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="enquiries", null=True, blank=True)
    student_or_parent_name = models.CharField(max_length=160)
    phone = models.CharField(max_length=20)
    email = models.EmailField(blank=True, default="")
    interested_course = models.CharField(max_length=160, blank=True, default="")
    message = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "Enquiries"

    def __str__(self):
        return f"{self.student_or_parent_name} ({self.phone})"


class Review(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="reviews")
    reviewer_name = models.CharField(max_length=120)
    role = models.CharField(max_length=60, default="Parent / Student")
    rating = models.PositiveSmallIntegerField(default=5)
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.reviewer_name} - {self.institution.name} ({self.rating}★)"
