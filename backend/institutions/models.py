from django.db import models
from django.utils.text import slugify


# =========================================================
# 1. SUPER ADMIN MASTER TABLES (No Hardcoding!)
# =========================================================

class BoardMaster(models.Model):
    name = models.CharField(max_length=80, unique=True)  # CBSE, ICSE/ISC, IB, Cambridge IGCSE, State Board
    label = models.CharField(max_length=120, blank=True, default="")

    class Meta:
        ordering = ["name"]
        verbose_name = "Board (Master)"
        verbose_name_plural = "Boards (Master)"

    def __str__(self):
        return self.label or self.name


class OwnershipMaster(models.Model):
    name = models.CharField(max_length=80, unique=True)  # Government (Central), Government (State), Private, etc.

    class Meta:
        ordering = ["name"]
        verbose_name = "Ownership Type (Master)"
        verbose_name_plural = "Ownership Types (Master)"

    def __str__(self):
        return self.name


class InstituteTypeMaster(models.Model):
    category = models.CharField(
        max_length=30,
        choices=[
            ("boarding", "Boarding School"),
            ("engineering", "Engineering College"),
            ("management", "Management College"),
        ],
    )
    name = models.CharField(max_length=100, unique=True)  # IIT, NIT, IIM, Autonomous, Deemed University, etc.

    class Meta:
        ordering = ["category", "name"]
        verbose_name = "Institute Type (Master)"
        verbose_name_plural = "Institute Types (Master)"

    def __str__(self):
        return f"{self.name} ({self.category})"


class EntranceExamMaster(models.Model):
    category = models.CharField(
        max_length=30,
        choices=[
            ("boarding", "Boarding School"),
            ("engineering", "Engineering College"),
            ("management", "Management College"),
        ],
    )
    name = models.CharField(max_length=80, unique=True)  # JEE Main, MHT-CET, CAT, XAT, SNAP, etc.

    class Meta:
        ordering = ["category", "name"]
        verbose_name = "Entrance Exam (Master)"
        verbose_name_plural = "Entrance Exams (Master)"

    def __str__(self):
        return f"{self.name} ({self.category})"


class SpecializationMaster(models.Model):
    category = models.CharField(
        max_length=30,
        choices=[
            ("boarding", "Boarding School"),
            ("engineering", "Engineering College"),
            ("management", "Management College"),
        ],
    )
    name = models.CharField(max_length=120, unique=True)  # CSE, AI & Data Science, Finance, Marketing, etc.

    class Meta:
        ordering = ["category", "name"]
        verbose_name = "Specialization / Branch (Master)"
        verbose_name_plural = "Specializations / Branches (Master)"

    def __str__(self):
        return f"{self.name} ({self.category})"


class AccreditationMaster(models.Model):
    name = models.CharField(max_length=80, unique=True)  # NAAC A++, NBA, AACSB, AMBA, EQUIS, IB World School

    class Meta:
        ordering = ["name"]
        verbose_name = "Accreditation (Master)"
        verbose_name_plural = "Accreditations (Master)"

    def __str__(self):
        return self.name


class FacilityMaster(models.Model):
    name = models.CharField(max_length=80, unique=True)  # Hostel & Mess, Olympic Swimming Pool, etc.

    class Meta:
        ordering = ["name"]
        verbose_name = "Facility (Master)"
        verbose_name_plural = "Facilities (Master)"

    def __str__(self):
        return self.name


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


# =========================================================
# 2. CORE INSTITUTION & COURSE MODELS
# =========================================================

class Institution(models.Model):
    CATEGORY_CHOICES = [
        ("boarding", "Boarding School"),
        ("engineering", "Engineering College"),
        ("management", "Management College"),
    ]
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
    ADMISSION_STATUS_CHOICES = [
        ("open", "Admissions Open"),
        ("closing_soon", "Closing Soon"),
        ("closed", "Admissions Closed"),
        ("coming_soon", "Coming Soon"),
    ]

    slug = models.SlugField(max_length=240, unique=True, blank=True)
    name = models.CharField(max_length=240, db_index=True)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, db_index=True)
    short_description = models.TextField(blank=True, default="")

    # Location
    state = models.CharField(max_length=120, db_index=True)
    city = models.CharField(max_length=120, db_index=True)
    area = models.CharField(max_length=180, blank=True, default="")
    address = models.CharField(max_length=400, blank=True, default="")

    # Ownership vs Institute Type separation
    ownership = models.CharField(max_length=80, default="Private", db_index=True)
    institute_type = models.CharField(max_length=120, blank=True, default="", db_index=True)
    is_autonomous = models.BooleanField(default=False)

    established_year = models.PositiveIntegerField(default=2000)
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.5)
    reviews_count = models.PositiveIntegerField(default=0)
    nirf_rank = models.PositiveIntegerField(null=True, blank=True)

    # Flags (VidyaVista parity)
    is_featured = models.BooleanField(default=False, db_index=True)
    is_recommended = models.BooleanField(default=False)
    top_rated = models.BooleanField(default=False)
    verified = models.BooleanField(default=True)
    admission_status = models.CharField(
        max_length=20, choices=ADMISSION_STATUS_CHOICES, default="open", db_index=True
    )

    # Media
    image_url = models.URLField(max_length=1000, blank=True, default="")
    phone = models.CharField(max_length=30, blank=True, default="")
    website = models.URLField(max_length=500, blank=True, default="")

    # JSON lists for fast filtering (matching VidyaVista)
    accreditations = models.JSONField(default=list, blank=True)
    facilities = models.JSONField(default=list, blank=True)

    # Boarding School specific fields (VidyaVista parity)
    board = models.CharField(max_length=60, blank=True, default="", db_index=True)
    gender = models.CharField(max_length=20, choices=GENDER_CHOICES, blank=True, default="Co-ed", db_index=True)
    boarding_type = models.CharField(
        max_length=40, choices=BOARDING_TYPE_CHOICES, blank=True, default="Full Residential", db_index=True
    )
    class_range = models.CharField(max_length=80, blank=True, default="")
    fee_min = models.PositiveIntegerField(default=0)
    fee_max = models.PositiveIntegerField(default=0)
    campus_acreage = models.PositiveIntegerField(null=True, blank=True)
    student_teacher_ratio = models.CharField(max_length=20, blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_featured", "-rating", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(f"{self.name}-{self.city}")[:220]
            slug = base
            idx = 1
            while Institution.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{idx}"
                idx += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.city}, {self.category})"


class Course(models.Model):
    institution = models.ForeignKey(Institution, on_delete=models.CASCADE, related_name="courses")
    degree = models.CharField(max_length=80)  # B.Tech, M.Tech, MBA, PGDM, All Classes
    branch_or_specialization = models.CharField(max_length=160)
    duration = models.CharField(max_length=40, default="4 Years")
    annual_fee = models.PositiveIntegerField(default=0)
    total_fee = models.PositiveIntegerField(null=True, blank=True)
    exams_accepted = models.JSONField(default=list, blank=True)
    avg_package = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    highest_package = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    seats = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ["annual_fee", "degree"]

    def __str__(self):
        return f"{self.institution.name} - {self.degree} ({self.branch_or_specialization})"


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
