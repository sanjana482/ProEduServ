from django.db import models
from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.utils.text import slugify


class College(models.Model):
    canonical_key = models.CharField(max_length=500, unique=True)
    name = models.TextField(db_index=True)
    popular_name = models.TextField(blank=True, null=True)
    slug = models.SlugField(max_length=500, unique=True, blank=True, null=True, db_index=True)
    country = models.CharField(max_length=64, default='India', blank=True)
    state = models.CharField(max_length=100, db_index=True)
    city = models.CharField(max_length=100, db_index=True)
    locality = models.TextField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    pincode = models.CharField(max_length=16, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    website = models.TextField(blank=True, null=True)
    phone = models.TextField(blank=True, null=True)
    email = models.TextField(blank=True, null=True)

    # PostgreSQL TEXT[] arrays matching schema.sql
    sections = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    streams = ArrayField(models.CharField(max_length=100), default=list, blank=True, null=True)
    specialties = ArrayField(models.CharField(max_length=120), default=list, blank=True)
    institution_type = models.CharField(max_length=100, blank=True, null=True)
    ownership = models.CharField(max_length=64, blank=True, null=True)
    established_year = models.IntegerField(blank=True, null=True)
    affiliation = models.TextField(blank=True, null=True)
    accreditation = ArrayField(models.CharField(max_length=120), default=list, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    campus_description = models.TextField(blank=True, null=True)

    logo = models.ImageField(upload_to='logos/', blank=True, null=True)
    logo_url = models.TextField(blank=True, null=True)
    cover_image = models.ImageField(upload_to='covers/', blank=True, null=True)
    cover_image_url = models.TextField(blank=True, null=True)

    highest_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    average_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    median_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)

    data_warnings = ArrayField(models.TextField(), default=list, blank=True, null=True)
    scraped_at = models.DateTimeField(blank=True, null=True)

    # Portal operational fields
    rating = models.FloatField(default=4.5)
    manual_rating = models.FloatField(blank=True, null=True)
    extra_reviews = models.PositiveIntegerField(default=0)
    view_count = models.PositiveIntegerField(default=0)
    extra_views = models.PositiveIntegerField(default=0)  # admin 'view manipulation' boost
    is_verified = models.BooleanField(default=False)
    status = models.CharField(max_length=32, default='published')

    # SEO fields
    seo_title = models.TextField(blank=True, null=True)
    seo_description = models.TextField(blank=True, null=True)
    focus_keyword = models.TextField(blank=True, null=True)
    canonical_url = models.TextField(blank=True, null=True)
    meta_robots = models.CharField(max_length=64, default='index, follow', blank=True)
    hreflang_tags = models.JSONField(default=list, blank=True)
    image_alt_text = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'colleges'
        ordering = ['name']
        indexes = [
            GinIndex(fields=['sections'], name='idx_colleges_sections'),
            models.Index(fields=['name']),
            models.Index(fields=['city']),
            models.Index(fields=['state']),
            models.Index(fields=['slug']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or 'college'
            slug_candidate = base
            idx = 1
            while College.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base}-{idx}"
                idx += 1
            self.slug = slug_candidate
        if not self.canonical_key:
            self.canonical_key = slugify(f"{self.name}-{self.city}-{self.state}") or self.slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({', '.join(self.sections or [])})"


class CollegeSource(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='sources')
    source_name = models.CharField(max_length=64, default='collegedekho.com')
    source_url = models.TextField(unique=True)

    class Meta:
        db_table = 'college_sources'

    def __str__(self):
        return f"{self.college.name} - {self.source_name}"


class CollegeCourse(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='courses')
    degree = models.TextField()
    specialization = models.TextField(default='', blank=True)
    display_name = models.TextField(blank=True, null=True)
    level = models.CharField(max_length=128, blank=True, null=True)
    stream = models.CharField(max_length=128, blank=True, null=True)
    duration = models.CharField(max_length=128, blank=True, null=True)
    seats = models.IntegerField(blank=True, null=True)
    eligibility = models.TextField(blank=True, null=True)
    exams_accepted = ArrayField(models.CharField(max_length=100), default=list, blank=True, null=True)
    fee_min_inr = models.IntegerField(blank=True, null=True)
    fee_max_inr = models.IntegerField(blank=True, null=True)
    fee_period = models.CharField(max_length=64, blank=True, null=True)
    fee_raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_courses'

    def __str__(self):
        return f"{self.degree} ({self.specialization}) - {self.college.name}"


class CourseFee(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='fees')
    fee_type = models.CharField(max_length=64)
    label = models.TextField()
    category = models.CharField(max_length=255, default='All', blank=True)
    period = models.CharField(max_length=64, default='', blank=True)
    duration_years = models.DecimalField(max_digits=3, decimal_places=1, blank=True, null=True)
    amount_min_inr = models.IntegerField(blank=True, null=True)
    amount_max_inr = models.IntegerField(blank=True, null=True)
    annual_fee_min_inr = models.IntegerField(blank=True, null=True)
    annual_fee_max_inr = models.IntegerField(blank=True, null=True)
    total_fee_min_inr = models.IntegerField(blank=True, null=True)
    total_fee_max_inr = models.IntegerField(blank=True, null=True)
    raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'course_fees'

    def __str__(self):
        return f"{self.label} ({self.fee_type}) - {self.college.name}"


class CollegePlacement(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='placements')
    year = models.CharField(max_length=32, default='', blank=True)
    course = models.CharField(max_length=100, default='Overall', blank=True)
    highest_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    average_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    median_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    students_placed = models.IntegerField(blank=True, null=True)
    recruiters_count = models.IntegerField(blank=True, null=True)

    class Meta:
        db_table = 'college_placements'

    def __str__(self):
        return f"{self.college.name} ({self.year} - {self.course})"


class CollegeRecruiter(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='recruiters')
    company_name = models.TextField()

    class Meta:
        db_table = 'college_recruiters'

    def __str__(self):
        return f"{self.company_name} @ {self.college.name}"


class CollegeCutoff(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='cutoffs')
    exam = models.CharField(max_length=255)
    year = models.IntegerField(blank=True, null=True)
    round = models.CharField(max_length=255, default='', blank=True)
    course = models.TextField()
    quota = models.CharField(max_length=128, default='', blank=True)
    category = models.CharField(max_length=255, default='General', blank=True)
    gender = models.CharField(max_length=128, default='Gender-Neutral', blank=True)
    opening_rank = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    closing_rank = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    metric_type = models.CharField(max_length=64, default='rank', blank=True)
    metric_label = models.TextField(blank=True, null=True)
    source_table = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_cutoffs'

    def __str__(self):
        return f"{self.exam} {self.year} - {self.course} ({self.college.name})"


class CollegeRanking(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='rankings')
    agency = models.CharField(max_length=100)
    year = models.IntegerField(blank=True, null=True)
    category = models.CharField(max_length=100, default='', blank=True)
    rank = models.IntegerField()

    class Meta:
        db_table = 'college_rankings'

    def __str__(self):
        return f"#{self.rank} {self.agency} ({self.year}) - {self.college.name}"


class CollegeScholarship(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='scholarships')
    name = models.TextField()
    amount_raw = models.TextField(blank=True, null=True)
    eligibility = models.TextField(blank=True, null=True)
    details = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_scholarships'

    def __str__(self):
        return f"{self.name} - {self.college.name}"


class CollegeFacility(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='facilities')
    facility = models.TextField()
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_facilities'

    def __str__(self):
        return f"{self.facility} - {self.college.name}"


class CollegeHighlight(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='highlights')
    label = models.TextField()
    value = models.TextField()

    class Meta:
        db_table = 'college_highlights'

    def __str__(self):
        return f"{self.label}: {self.value[:40]} - {self.college.name}"


class CollegeContact(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='contacts')
    type = models.CharField(max_length=16)  # phone, email, website
    value = models.TextField()
    role = models.CharField(max_length=64, default='general', blank=True, null=True)
    source = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_contacts'

    def __str__(self):
        return f"{self.type}: {self.value} ({self.college.name})"


class CollegeImportantDate(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='important_dates')
    date_type = models.CharField(max_length=32, blank=True, null=True)
    event = models.TextField()
    date_text = models.TextField()
    year = models.IntegerField(blank=True, null=True)
    course = models.TextField(blank=True, null=True)
    exam = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=32, blank=True, null=True)
    heading = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_important_dates'

    def __str__(self):
        return f"{self.event} ({self.date_text}) - {self.college.name}"


class CollegeEntranceExam(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='entrance_exams')
    exam = models.CharField(max_length=100)
    event = models.TextField(blank=True, null=True)
    date_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_entrance_exams'

    def __str__(self):
        return f"{self.exam} - {self.college.name}"


class CollegeFAQ(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='faqs')
    question = models.TextField()
    answer = models.TextField()

    class Meta:
        db_table = 'college_faqs'

    def __str__(self):
        return f"FAQ: {self.question[:50]} - {self.college.name}"


class CollegeSocialLink(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='social_links')
    platform = models.CharField(max_length=32)
    url = models.TextField()

    class Meta:
        db_table = 'college_social_links'

    def __str__(self):
        return f"{self.platform} - {self.college.name}"


class CollegeDocument(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='documents')
    title = models.TextField(blank=True, null=True)
    url = models.TextField(blank=True)
    file = models.FileField(upload_to='documents/', blank=True, null=True)

    class Meta:
        db_table = 'college_documents'

    def __str__(self):
        return f"{self.title or 'Document'} - {self.college.name}"


class CollegeImage(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='images')
    kind = models.CharField(max_length=32, default='gallery')
    url = models.TextField(blank=True)
    image = models.ImageField(upload_to='gallery/', blank=True, null=True)

    class Meta:
        db_table = 'college_images'

    def __str__(self):
        return f"{self.kind} - {self.college.name}"


# ===========================================================================
# SECTION 3: BOARDING SCHOOLS (matching schema.sql)
# ===========================================================================
class BoardingSchool(models.Model):
    canonical_key = models.CharField(max_length=500, unique=True)
    name = models.TextField(db_index=True)
    popular_name = models.TextField(blank=True, null=True)
    slug = models.SlugField(max_length=500, unique=True, blank=True, null=True, db_index=True)
    section = models.CharField(max_length=32, default='boarding_school')
    country = models.CharField(max_length=64, default='India', blank=True)
    state = models.CharField(max_length=100, db_index=True)
    city = models.CharField(max_length=100, db_index=True)
    locality = models.TextField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    pincode = models.CharField(max_length=16, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    website = models.TextField(blank=True, null=True)
    phone = models.TextField(blank=True, null=True)
    email = models.TextField(blank=True, null=True)

    boards = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    boarding_type = models.CharField(max_length=64, blank=True, null=True)
    gender_type = models.CharField(max_length=32, blank=True, null=True)
    grades_offered = models.CharField(max_length=100, blank=True, null=True)
    min_grade = models.CharField(max_length=32, blank=True, null=True)
    max_grade = models.CharField(max_length=32, blank=True, null=True)
    medium_of_instruction = models.CharField(max_length=64, default='English', blank=True)
    ownership = models.CharField(max_length=64, blank=True, null=True)
    established_year = models.IntegerField(blank=True, null=True)
    campus_area_acres = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True)
    student_teacher_ratio = models.CharField(max_length=32, blank=True, null=True)
    total_students = models.IntegerField(blank=True, null=True)
    annual_fee_min_inr = models.IntegerField(blank=True, null=True)
    annual_fee_max_inr = models.IntegerField(blank=True, null=True)
    admission_fee_inr = models.IntegerField(blank=True, null=True)
    description = models.TextField(blank=True, null=True)

    logo = models.ImageField(upload_to='school_logos/', blank=True, null=True)
    logo_url = models.TextField(blank=True, null=True)
    cover_image = models.ImageField(upload_to='school_covers/', blank=True, null=True)
    cover_image_url = models.TextField(blank=True, null=True)

    rating = models.FloatField(default=4.5)
    manual_rating = models.FloatField(blank=True, null=True)
    extra_reviews = models.PositiveIntegerField(default=0)
    view_count = models.PositiveIntegerField(default=0)
    extra_views = models.PositiveIntegerField(default=0)  # admin 'view manipulation' boost
    is_verified = models.BooleanField(default=False)
    status = models.CharField(max_length=32, default='published')

    # SEO fields
    seo_title = models.TextField(blank=True, null=True)
    seo_description = models.TextField(blank=True, null=True)
    focus_keyword = models.TextField(blank=True, null=True)
    canonical_url = models.TextField(blank=True, null=True)
    meta_robots = models.CharField(max_length=64, default='index, follow', blank=True)
    hreflang_tags = models.JSONField(default=list, blank=True)
    image_alt_text = models.TextField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'boarding_schools'
        ordering = ['name']
        indexes = [
            models.Index(fields=['state', 'city']),
            models.Index(fields=['name']),
            models.Index(fields=['slug']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or 'boarding-school'
            slug_candidate = base
            idx = 1
            while BoardingSchool.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base}-{idx}"
                idx += 1
            self.slug = slug_candidate
        if not self.canonical_key:
            self.canonical_key = slugify(f"{self.name}-{self.city}-{self.state}") or self.slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.city}, {self.state})"


class BoardingSchoolFee(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='fees')
    fee_type = models.CharField(max_length=32)
    grade_group = models.CharField(max_length=100, default='All', blank=True)
    boarding_type = models.CharField(max_length=64, default='Full Boarding', blank=True)
    period = models.CharField(max_length=32, default='per_year', blank=True)
    amount_min_inr = models.IntegerField(blank=True, null=True)
    amount_max_inr = models.IntegerField(blank=True, null=True)
    raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'boarding_school_fees'


class BoardingSchoolFacility(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='facilities')
    category = models.CharField(max_length=64, default='general', blank=True)
    facility = models.TextField()

    class Meta:
        db_table = 'boarding_school_facilities'


class BoardingSchoolContact(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='contacts')
    type = models.CharField(max_length=16)
    value = models.TextField()
    role = models.CharField(max_length=64, default='admissions', blank=True, null=True)

    class Meta:
        db_table = 'boarding_school_contacts'


class BoardingSchoolSocialLink(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='social_links')
    platform = models.CharField(max_length=32)
    url = models.TextField()

    class Meta:
        db_table = 'boarding_school_social_links'


class BoardingSchoolFAQ(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='faqs')
    question = models.TextField()
    answer = models.TextField()

    class Meta:
        db_table = 'boarding_school_faqs'


class BoardingSchoolImage(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='images')
    kind = models.CharField(max_length=32, default='gallery')
    url = models.TextField(blank=True)
    image = models.ImageField(upload_to='school_gallery/', blank=True, null=True)

    class Meta:
        db_table = 'boarding_school_images'


class CounsellingLead(models.Model):
    name = models.TextField()
    phone = models.CharField(max_length=50)
    email = models.EmailField(blank=True)
    stream_interest = models.CharField(max_length=100, default='Management Colleges')
    city_preference = models.CharField(max_length=100, blank=True)
    budget_range = models.CharField(max_length=100, blank=True)
    message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'counselling_leads'
        ordering = ['-created_at']

    def __str__(self):
        return f"Lead: {self.name} ({self.phone})"
