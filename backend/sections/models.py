from django.db import models


class HomepageContent(models.Model):
    """
    Database-driven CMS content for the homepage so Super Admin can edit
    hero copy, path panels, about copy, and counselling CTA without touching code.
    """
    key = models.CharField(max_length=100, unique=True, default='default')
    hero_tag = models.CharField(max_length=150, default='Admissions open 2027–28')
    hero_title = models.CharField(max_length=255, default='Choose the campus that shapes your')
    hero_title_em = models.CharField(max_length=100, default='future.')
    hero_subtitle = models.TextField(
        default='Compare verified fees, admission dates and rankings across 6,000+ management and engineering colleges in 620 cities — then talk to a free counsellor.'
    )
    paths_eyebrow = models.CharField(max_length=100, default='Choose your path')
    paths_heading = models.CharField(max_length=255, default='Three routes. One clear way to compare.')

    mgmt_eyebrow = models.CharField(max_length=100, default='Management Colleges')
    mgmt_title = models.CharField(max_length=255, default='Programmes built around your career plan.')
    mgmt_desc = models.TextField(
        default='BBA, MBA and PGDM programmes — compare accreditation, specialisations, fees and the entrance exams each college accepts.'
    )
    mgmt_bullets = models.JSONField(
        default=list,
        blank=True,
        help_text='List of 3 checklist strings for Management path panel',
    )

    eng_eyebrow = models.CharField(max_length=100, default='Engineering Colleges')
    eng_title = models.CharField(max_length=255, default='From entrance exam to the right branch.')
    eng_desc = models.TextField(
        default='B.Tech, B.E. and diploma programmes with entrance-exam requirements, branch options and approvals in one place.'
    )
    eng_bullets = models.JSONField(default=list, blank=True)

    bs_eyebrow = models.CharField(max_length=100, default='Boarding Schools')
    bs_title = models.CharField(max_length=255, default='Residential campuses built for holistic growth.')
    bs_desc = models.TextField(
        default='CBSE, ICSE and IB residential schools — compare boarding types, grades offered, annual fees and campus facilities.'
    )
    bs_bullets = models.JSONField(default=list, blank=True)

    about_eyebrow = models.CharField(max_length=100, default='About')
    about_title = models.CharField(max_length=255, default='Simplifying admissions in India')
    about_desc = models.TextField(
        default='AdmissionQuest brings school and college discovery, comparison and admissions guidance together. Explore by category, state and city, compare options side by side and send enquiries from one place.'
    )
    counselling_eyebrow = models.CharField(max_length=100, default='Free counselling')
    counselling_title = models.CharField(max_length=255, default='Your next campus is one conversation away.')
    counselling_desc = models.TextField(
        default='Share a few details and a counsellor will reach out to guide your shortlist.'
    )
    footer_tagline = models.CharField(max_length=255, default='Better choices. Brighter futures.')
    city_images = models.JSONField(default=dict, blank=True)
    course_images = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'homepage_content'

    def __str__(self):
        return f"HomepageContent ({self.key})"


class FeaturedInstitution(models.Model):
    college = models.ForeignKey(
        'colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='featured_entries'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='featured_entries'
    )
    section = models.CharField(max_length=64, default='management')  # management | engineering | boarding_school
    badge = models.CharField(max_length=100, default='Featured')
    highlight_text = models.CharField(max_length=255, blank=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_featured'
        ordering = ['order', '-created_at']


class RecommendedInstitution(models.Model):
    college = models.ForeignKey(
        'colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='recommended_entries'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='recommended_entries'
    )
    section = models.CharField(max_length=64, default='management')
    badge = models.CharField(max_length=100, default='Recommended')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_recommended'
        ordering = ['order', '-created_at']


class TransparentRanking(models.Model):
    college = models.ForeignKey(
        'colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='ranking_entries'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='ranking_entries'
    )
    section = models.CharField(max_length=64, default='management')
    rank_display = models.CharField(max_length=50, default='#1')
    metric_label = models.CharField(max_length=100, default='Overall Score')
    metric_value = models.CharField(max_length=50, default='98.5 / 100')
    badge = models.CharField(max_length=100, blank=True, default='Verified Metric')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_rankings'
        ordering = ['order', '-created_at']


class EntranceExamItem(models.Model):
    stream = models.CharField(max_length=64, default='Engineering')
    title = models.CharField(max_length=120)
    description = models.TextField()
    footer_note = models.CharField(max_length=255, default='Confirm on the official exam site')
    is_highlight = models.BooleanField(default=False)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_entrance_exams'
        ordering = ['order', 'id']


class NewsBlog(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    category = models.CharField(max_length=100, default='Engineering')
    snippet = models.TextField(blank=True)
    content = models.TextField(blank=True)
    image = models.ImageField(upload_to='blogs/', blank=True, null=True)
    image_url = models.CharField(max_length=1000, blank=True)
    author = models.CharField(max_length=100, default='AdmissionQuest Editorial Team')
    read_time = models.CharField(max_length=50, default='4 min read')
    published_at = models.DateTimeField(auto_now_add=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_blogs'
        ordering = ['order', '-published_at']


class HomepageQnA(models.Model):
    section = models.CharField(max_length=64, default='management')
    question = models.TextField()
    answer = models.TextField()
    asked_by = models.CharField(max_length=120, default='Parent / Student')
    is_published = models.BooleanField(default=True)
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sections_qna'
        ordering = ['order', '-created_at']


class HomepageFAQ(models.Model):
    question = models.CharField(max_length=500)
    answer = models.TextField()
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'sections_faq'
        ordering = ['order', 'id']


class Testimonial(models.Model):
    student_name = models.CharField(max_length=255)
    college = models.ForeignKey(
        'colleges.College', on_delete=models.SET_NULL, null=True, blank=True, related_name='testimonials'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.SET_NULL, null=True, blank=True, related_name='testimonials'
    )
    course_or_role = models.CharField(max_length=255, default='B.Tech CSE Graduate')
    stream = models.CharField(max_length=100, default='Engineering')
    quote = models.TextField()
    rating = models.FloatField(default=5.0)
    avatar = models.CharField(max_length=1000, blank=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_testimonials'
        ordering = ['order', '-created_at']


class ListingPageSEO(models.Model):
    """
    Per-page SEO overrides for homepage and every listing page,
    editable from the Super Admin panel.
    """
    PAGE_CHOICES = [
        ('home', 'Homepage (/)'),
        ('colleges', 'All Colleges (/colleges)'),
        ('management', 'Management Colleges (/colleges?section=management)'),
        ('engineering', 'Engineering Colleges (/colleges?section=engineering)'),
        ('boarding_school', 'Boarding Schools (/boarding-schools)'),
    ]
    page_key = models.CharField(max_length=64, unique=True, choices=PAGE_CHOICES)
    seo_title = models.CharField(max_length=255)
    seo_description = models.TextField()
    focus_keyword = models.CharField(max_length=150, blank=True, default='')
    canonical_url = models.CharField(max_length=500, blank=True, default='')
    meta_robots = models.CharField(max_length=64, default='index, follow')
    hreflang_tags = models.JSONField(default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_listing_seo'

    def __str__(self):
        return f"SEO: {self.page_key}"
