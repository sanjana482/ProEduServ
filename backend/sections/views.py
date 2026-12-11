from django.core.cache import cache
from django.db.models import Count
from rest_framework import viewsets, views
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from accounts.permissions import IsSuperAdminOrReadOnly
from colleges.models import College, BoardingSchool, CollegeCourse, CollegeScholarship
from .models import (
    HomepageContent,
    FeaturedInstitution,
    RecommendedInstitution,
    TransparentRanking,
    EntranceExamItem,
    NewsBlog,
    HomepageQnA,
    HomepageFAQ,
    Testimonial,
    ListingPageSEO,
)
from .serializers import (
    HomepageContentSerializer,
    FeaturedInstitutionSerializer,
    RecommendedInstitutionSerializer,
    TransparentRankingSerializer,
    EntranceExamItemSerializer,
    NewsBlogSerializer,
    HomepageQnASerializer,
    HomepageFAQSerializer,
    TestimonialSerializer,
    ListingPageSEOSerializer,
)


class HomepageCacheBustMixin:
    """The homepage aggregate is cached for 60s. Without this, an admin adds a
    featured school and the dashboard list (which reads the aggregate) still
    shows the old data, so it looks like 'select did not work'."""

    def perform_create(self, serializer):
        super().perform_create(serializer)
        cache.delete('aq_homepage_aggregate')

    def perform_update(self, serializer):
        super().perform_update(serializer)
        cache.delete('aq_homepage_aggregate')

    def perform_destroy(self, instance):
        super().perform_destroy(instance)
        cache.delete('aq_homepage_aggregate')


def _ensure_default_homepage_content():
    obj, created = HomepageContent.objects.get_or_create(
        key='default',
        defaults={
            'mgmt_bullets': [
                'Course and specialisation filters',
                'Entrance exams accepted: CAT, CMAT, XAT, MAT',
                'Placement information, where shared by the institute',
            ],
            'eng_bullets': [
                'JEE Main and state CET requirements',
                'Branch-wise course information',
                'Fees, location and campus facilities side by side',
            ],
            'bs_bullets': [
                'CBSE, ICSE, IB & IGCSE board filters',
                'Full, weekly and day boarding options',
                'Annual fees, campus area and student-teacher ratio',
            ],
        },
    )
    return obj


class HomepageContentViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = HomepageContent.objects.all()
    serializer_class = HomepageContentSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        _ensure_default_homepage_content()
        return super().get_queryset()


class FeaturedInstitutionViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = FeaturedInstitution.objects.select_related('college', 'boarding_school').all()
    serializer_class = FeaturedInstitutionSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        section = self.request.query_params.get('section')
        if section:
            qs = qs.filter(section=section)
        return qs


class RecommendedInstitutionViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = RecommendedInstitution.objects.select_related('college', 'boarding_school').all()
    serializer_class = RecommendedInstitutionSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class TransparentRankingViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = TransparentRanking.objects.select_related('college', 'boarding_school').all()
    serializer_class = TransparentRankingSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class EntranceExamItemViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = EntranceExamItem.objects.all()
    serializer_class = EntranceExamItemSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class NewsBlogViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = NewsBlog.objects.all()
    serializer_class = NewsBlogSerializer
    permission_classes = [IsSuperAdminOrReadOnly]
    lookup_field = 'slug'


class HomepageQnAViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = HomepageQnA.objects.all()
    serializer_class = HomepageQnASerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class HomepageFAQViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = HomepageFAQ.objects.all()
    serializer_class = HomepageFAQSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class TestimonialViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = Testimonial.objects.select_related('college', 'boarding_school').all()
    serializer_class = TestimonialSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


DEFAULT_LISTING_SEO = [
    ('home', 'AdmissionQuest – Find the right school or college', 'Compare verified fees, admission dates and rankings across management, engineering colleges and boarding schools in India.', 'college admissions india'),
    ('colleges', 'All Colleges in India – Fees, Cutoffs & Placements | AdmissionQuest', 'Browse and filter verified engineering and management colleges in India by state, city, fees, and ownership.', 'colleges in india'),
    ('management', 'Top Management Colleges (MBA, PGDM, BBA) | AdmissionQuest', 'Compare MBA, PGDM and BBA colleges in India by CAT/XAT/MAT cutoffs, placements, fees and rankings.', 'management colleges india'),
    ('engineering', 'Top Engineering Colleges (B.Tech, B.E.) | AdmissionQuest', 'Explore B.Tech and B.E. engineering colleges in India by JEE Main, state CETs, branches, fees and placements.', 'engineering colleges india'),
    ('boarding_school', 'Best Boarding Schools in India (CBSE, ICSE, IB) | AdmissionQuest', 'Compare residential boarding schools in India by board, boarding type, gender, annual fees and campus facilities.', 'boarding schools in india'),
]


def _ensure_default_listing_seo():
    for key, title, desc, kw in DEFAULT_LISTING_SEO:
        ListingPageSEO.objects.get_or_create(
            page_key=key,
            defaults={'seo_title': title, 'seo_description': desc, 'focus_keyword': kw, 'meta_robots': 'index, follow'},
        )


class ListingPageSEOViewSet(HomepageCacheBustMixin, viewsets.ModelViewSet):
    queryset = ListingPageSEO.objects.all().order_by('id')
    serializer_class = ListingPageSEOSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        _ensure_default_listing_seo()
        qs = super().get_queryset()
        pk_key = self.request.query_params.get('page_key')
        return qs.filter(page_key=pk_key) if pk_key else qs


class SitemapURLsView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        colleges = list(
            College.objects.filter(status='published').values('slug', 'updated_at')
        )
        schools = list(
            BoardingSchool.objects.filter(status='published').values('slug', 'updated_at')
        )
        blogs = list(
            NewsBlog.objects.filter(is_active=True).values('slug', 'updated_at')
        )
        return Response({
            'colleges': colleges,
            'boarding_schools': schools,
            'blogs': blogs,
        })


class HomepageAggregateView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        cached = cache.get('aq_homepage_aggregate')
        if cached is not None:
            return Response(cached)

        content_obj = _ensure_default_homepage_content()

        def _top_per_section(model_cls, limit=6):
            items = []
            for sec in ('management', 'engineering', 'boarding_school'):
                qs = (
                    model_cls.objects.filter(is_active=True, section=sec)
                    .select_related('college', 'boarding_school')
                    .prefetch_related('college__courses', 'college__fees')[:limit]
                )
                items.extend(list(qs))
            return items

        featured_qs = _top_per_section(FeaturedInstitution, 6)
        recommended_qs = _top_per_section(RecommendedInstitution, 6)
        rankings_qs = _top_per_section(TransparentRanking, 6)
        exams_qs = EntranceExamItem.objects.filter(is_active=True)
        blogs_qs = NewsBlog.objects.filter(is_active=True)
        qna_qs = HomepageQnA.objects.filter(is_published=True)
        faqs_qs = HomepageFAQ.objects.filter(is_active=True)
        testimonials_qs = Testimonial.objects.filter(is_active=True)

        # Live stats from PostgreSQL (SQL-level counts)
        cities_count = College.objects.values('city').distinct().count() + BoardingSchool.objects.values('city').distinct().count()
        states_count = College.objects.values('state').distinct().count()

        mgmt_count = College.objects.filter(sections__contains=['management']).count()
        eng_count = College.objects.filter(sections__contains=['engineering']).count()
        bs_count = BoardingSchool.objects.count()
        total_colleges = College.objects.count()

        # Places breakdown
        cities_agg = (
            College.objects.values('city', 'state')
            .annotate(total=Count('id'))
            .order_by('-total')[:16]
        )
        states_agg = (
            College.objects.values('state')
            .annotate(total=Count('id'))
            .order_by('-total')[:16]
        )

        # Popular courses
        courses_agg = (
            CollegeCourse.objects.values('degree', 'stream')
            .annotate(total=Count('college_id', distinct=True))
            .order_by('-total')[:12]
        )

        # Packages
        top_packages = list(
            College.objects.exclude(highest_package_lpa__isnull=True)
            .order_by('-highest_package_lpa')[:9]
            .values('id', 'name', 'slug', 'city', 'state', 'sections', 'highest_package_lpa', 'average_package_lpa')
        )

        # Scholarships
        scholarships_list = list(
            CollegeScholarship.objects.select_related('college')[:9]
            .values('id', 'name', 'amount_raw', 'eligibility', 'college__id', 'college__name', 'college__slug', 'college__city', 'college__sections')
        )

        payload = {
            'content': HomepageContentSerializer(content_obj).data,
            'featured': FeaturedInstitutionSerializer(featured_qs, many=True).data,
            'recommended': RecommendedInstitutionSerializer(recommended_qs, many=True).data,
            'rankings': TransparentRankingSerializer(rankings_qs, many=True).data,
            'exams': EntranceExamItemSerializer(exams_qs, many=True).data,
            'blogs': NewsBlogSerializer(blogs_qs, many=True).data,
            'qna': HomepageQnASerializer(qna_qs, many=True).data,
            'faqs': HomepageFAQSerializer(faqs_qs, many=True).data,
            'testimonials': TestimonialSerializer(testimonials_qs, many=True).data,
            'stats': {
                'total_listed': total_colleges + bs_count,
                'colleges_count': total_colleges,
                'management_count': mgmt_count,
                'engineering_count': eng_count,
                'boarding_school_count': bs_count,
                'cities_count': cities_count,
                'states_count': states_count,
                'categories_count': 3,
            },
            'places': {
                'cities': list(cities_agg),
                'states': list(states_agg),
            },
            'popular_courses': list(courses_agg),
            'top_packages': top_packages,
            'scholarships': scholarships_list,
        }
        cache.set('aq_homepage_aggregate', payload, 60)
        return Response(payload)
