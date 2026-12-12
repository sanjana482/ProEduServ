from rest_framework import serializers
from .models import (
    College, CollegeSource, CollegeCourse, CourseFee, CollegePlacement,
    CollegeRecruiter, CollegeCutoff, CollegeRanking, CollegeScholarship,
    CollegeFacility, CollegeHighlight, CollegeContact, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeSocialLink, CollegeDocument, CollegeImage,
    BoardingSchool, BoardingSchoolFee, BoardingSchoolFacility,
    BoardingSchoolContact, BoardingSchoolSocialLink, BoardingSchoolFAQ,
    BoardingSchoolImage, CounsellingLead,
)


class CollegeSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeSource
        fields = '__all__'


class CollegeCourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeCourse
        fields = '__all__'


class CourseFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseFee
        fields = '__all__'


class CollegePlacementSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegePlacement
        fields = '__all__'


class CollegeRecruiterSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeRecruiter
        fields = '__all__'


class CollegeCutoffSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeCutoff
        fields = '__all__'


class CollegeRankingSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeRanking
        fields = '__all__'


class CollegeScholarshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeScholarship
        fields = '__all__'


class CollegeFacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeFacility
        fields = '__all__'


class CollegeHighlightSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeHighlight
        fields = '__all__'


class CollegeContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeContact
        fields = '__all__'


class CollegeImportantDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeImportantDate
        fields = '__all__'


class CollegeEntranceExamSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeEntranceExam
        fields = '__all__'


class CollegeFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeFAQ
        fields = '__all__'


class CollegeSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeSocialLink
        fields = '__all__'


class CollegeDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeDocument
        fields = '__all__'


class CollegeImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeImage
        fields = '__all__'



def _get_approved_parent_review_count(serializer, obj) -> int:
    """Counts real approved ParentReview rows for an institution with 1 cached query per serializer context."""
    ctx = getattr(serializer, 'context', None)
    if not isinstance(ctx, dict):
        ctx = {}
    cache = ctx.get('_approved_review_counts_cache')
    if cache is None:
        by_slug = {}
        by_id = {}
        by_name = {}
        try:
            from django.db.models import Q
            from portal_ops.models import ParentReview
            rows = ParentReview.objects.filter(
                Q(is_approved=True) | Q(status__iexact='approved')
            ).values('institution_id', 'institution_slug', 'institution_name')
            for r in rows:
                sl = (r.get('institution_slug') or '').strip().lower()
                if sl:
                    by_slug[sl] = by_slug.get(sl, 0) + 1
                iid = r.get('institution_id')
                if iid:
                    by_id[int(iid)] = by_id.get(int(iid), 0) + 1
                nm = (r.get('institution_name') or '').strip().lower()
                if nm:
                    by_name[nm] = by_name.get(nm, 0) + 1
        except Exception:
            pass
        cache = {'by_slug': by_slug, 'by_id': by_id, 'by_name': by_name}
        ctx['_approved_review_counts_cache'] = cache

    slug_key = (getattr(obj, 'slug', '') or '').strip().lower()
    if slug_key and slug_key in cache['by_slug']:
        return cache['by_slug'][slug_key]
    obj_id = getattr(obj, 'id', None)
    if obj_id and int(obj_id) in cache['by_id']:
        return cache['by_id'][int(obj_id)]
    name_key = (getattr(obj, 'name', '') or '').strip().lower()
    if name_key and name_key in cache['by_name']:
        return cache['by_name'][name_key]
    return 0


class CollegeListSerializer(serializers.ModelSerializer):
    courses_count = serializers.SerializerMethodField()
    scholarships_count = serializers.SerializerMethodField()
    top_courses = serializers.SerializerMethodField()
    best_rank = serializers.SerializerMethodField()
    min_fee_inr = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()
    effective_rating = serializers.SerializerMethodField()
    effective_reviews_count = serializers.SerializerMethodField()
    effective_views = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = [
            'id', 'canonical_key', 'name', 'popular_name', 'slug', 'country',
            'state', 'city', 'locality', 'ownership', 'institution_type',
            'sections', 'streams', 'established_year', 'affiliation',
            'accreditation', 'logo', 'logo_url', 'cover_image', 'cover_image_url',
            'highest_package_lpa', 'average_package_lpa', 'median_package_lpa',
            'placement_percent', 'rating', 'manual_rating', 'extra_reviews', 'effective_rating', 'effective_reviews_count', 'view_count', 'extra_views', 'effective_views', 'is_verified', 'status', 'image_alt_text',
            'courses_count', 'scholarships_count', 'top_courses', 'best_rank',
            'min_fee_inr', 'exams', 'short_description', 'created_at', 'updated_at',
        ]

    def get_effective_rating(self, obj):
        return obj.manual_rating if obj.manual_rating is not None else obj.rating

    def get_effective_reviews_count(self, obj):
        return int(getattr(obj, 'extra_reviews', 0) or 0) + _get_approved_parent_review_count(self, obj)

    def get_effective_views(self, obj):
        return int(getattr(obj, 'view_count', 0) or 0) + int(getattr(obj, 'extra_views', 0) or 0)

    def get_courses_count(self, obj):
        return len(obj.courses.all())

    def get_scholarships_count(self, obj):
        return len(obj.scholarships.all())

    def get_top_courses(self, obj):
        return list(dict.fromkeys(c.degree for c in obj.courses.all() if c.degree))[:4]

    def get_exams(self, obj):
        return list(dict.fromkeys(e.exam for e in obj.entrance_exams.all() if e.exam))[:3]

    def get_short_description(self, obj):
        desc = (obj.description or '').strip()
        if not desc:
            return ''
        return desc[:180].rsplit(' ', 1)[0] + ('…' if len(desc) > 180 else '')

    def get_best_rank(self, obj):
        ranks = [r for r in obj.rankings.all() if r.rank is not None]
        if not ranks:
            return None
        r = min(ranks, key=lambda x: x.rank)
        return {'agency': r.agency, 'year': r.year, 'rank': r.rank, 'category': r.category}

    def get_min_fee_inr(self, obj):
        fee_vals = [f.annual_fee_min_inr for f in obj.fees.all() if f.annual_fee_min_inr is not None]
        if fee_vals:
            return min(fee_vals)
        course_vals = [c.fee_min_inr for c in obj.courses.all() if c.fee_min_inr is not None]
        return min(course_vals) if course_vals else None


class CollegeDetailSerializer(serializers.ModelSerializer):
    sources = CollegeSourceSerializer(many=True, read_only=True)
    courses = CollegeCourseSerializer(many=True, read_only=True)
    fees = CourseFeeSerializer(many=True, read_only=True)
    placements = CollegePlacementSerializer(many=True, read_only=True)
    recruiters = CollegeRecruiterSerializer(many=True, read_only=True)
    cutoffs = CollegeCutoffSerializer(many=True, read_only=True)
    rankings = CollegeRankingSerializer(many=True, read_only=True)
    scholarships = CollegeScholarshipSerializer(many=True, read_only=True)
    important_dates = CollegeImportantDateSerializer(many=True, read_only=True)
    entrance_exams = CollegeEntranceExamSerializer(many=True, read_only=True)
    faqs = CollegeFAQSerializer(many=True, read_only=True)
    facilities = CollegeFacilitySerializer(many=True, read_only=True)
    highlights = CollegeHighlightSerializer(many=True, read_only=True)
    contacts = CollegeContactSerializer(many=True, read_only=True)
    social_links = CollegeSocialLinkSerializer(many=True, read_only=True)
    documents = CollegeDocumentSerializer(many=True, read_only=True)
    images = CollegeImageSerializer(many=True, read_only=True)

    effective_rating = serializers.SerializerMethodField()
    effective_reviews_count = serializers.SerializerMethodField()
    effective_views = serializers.SerializerMethodField()

    def get_effective_rating(self, obj):
        return obj.manual_rating if obj.manual_rating is not None else obj.rating

    def get_effective_reviews_count(self, obj):
        return int(getattr(obj, 'extra_reviews', 0) or 0) + _get_approved_parent_review_count(self, obj)

    def get_effective_views(self, obj):
        return int(getattr(obj, 'view_count', 0) or 0) + int(getattr(obj, 'extra_views', 0) or 0)

    class Meta:
        model = College
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


# Boarding School Serializers
class BoardingSchoolFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolFee
        fields = '__all__'


class BoardingSchoolFacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolFacility
        fields = '__all__'


class BoardingSchoolContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolContact
        fields = '__all__'


class BoardingSchoolSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolSocialLink
        fields = '__all__'


class BoardingSchoolFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolFAQ
        fields = '__all__'


class BoardingSchoolImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolImage
        fields = '__all__'


def _abs_media(url, request):
    if not url:
        return ''
    s = str(url).strip()
    if not s or s.lower() in ('null', 'undefined', 'none'):
        return ''
    if s.startswith(('http://', 'https://', 'data:', 'blob:')):
        return s
    if s.startswith('//'):
        return 'https:' + s
    if request:
        return request.build_absolute_uri(s if s.startswith('/') else '/' + s)
    return s


def _resolve_bs_media_and_fees(obj, rep, request):
    imgs = list(obj.images.all()) if hasattr(obj, 'images') else []

    # Resolve logo_url from logo_url -> logo file -> images[kind=logo]
    logo_val = (rep.get('logo_url') or '').strip()
    if not logo_val and rep.get('logo'):
        logo_val = str(rep.get('logo')).strip()
    if not logo_val:
        for im in imgs:
            if (getattr(im, 'kind', '') or '').lower() == 'logo':
                cand = (getattr(im, 'url', '') or '').strip() or (im.image.url if getattr(im, 'image', None) else '')
                if cand:
                    logo_val = cand
                    break
    rep['logo_url'] = _abs_media(logo_val, request)

    # Resolve cover_image_url from cover_image_url -> cover_image file -> first non-logo image
    cover_val = (rep.get('cover_image_url') or '').strip()
    if not cover_val and rep.get('cover_image'):
        cover_val = str(rep.get('cover_image')).strip()
    if not cover_val:
        for im in imgs:
            if (getattr(im, 'kind', '') or '').lower() != 'logo':
                cand = (getattr(im, 'url', '') or '').strip() or (im.image.url if getattr(im, 'image', None) else '')
                if cand:
                    cover_val = cand
                    break
    rep['cover_image_url'] = _abs_media(cover_val, request)

    # Resolve min/max annual fees from BoardingSchoolFee rows if school columns are empty/0
    fee_min = rep.get('annual_fee_min_inr')
    fee_max = rep.get('annual_fee_max_inr')
    if not fee_min or not fee_max:
        fee_rows = list(obj.fees.all()) if hasattr(obj, 'fees') else []
        amounts = []
        for f in fee_rows:
            if getattr(f, 'amount_min_inr', None) and f.amount_min_inr > 0:
                amounts.append(int(f.amount_min_inr))
            if getattr(f, 'amount_max_inr', None) and f.amount_max_inr > 0:
                amounts.append(int(f.amount_max_inr))
        if amounts:
            if not fee_min:
                rep['annual_fee_min_inr'] = min(amounts)
            if not fee_max:
                rep['annual_fee_max_inr'] = max(amounts)
    if rep.get('annual_fee_min_inr') and not rep.get('annual_fee_max_inr'):
        rep['annual_fee_max_inr'] = rep['annual_fee_min_inr']
    elif rep.get('annual_fee_max_inr') and not rep.get('annual_fee_min_inr'):
        rep['annual_fee_min_inr'] = rep['annual_fee_max_inr']
    return rep


class BoardingSchoolListSerializer(serializers.ModelSerializer):
    short_description = serializers.SerializerMethodField()
    effective_rating = serializers.SerializerMethodField()
    effective_reviews_count = serializers.SerializerMethodField()
    effective_views = serializers.SerializerMethodField()
    facilities_list = serializers.SerializerMethodField()

    class Meta:
        model = BoardingSchool
        fields = [
            'id', 'canonical_key', 'name', 'popular_name', 'slug', 'section',
            'country', 'state', 'city', 'locality', 'address', 'pincode',
            'latitude', 'longitude', 'boards', 'boarding_type',
            'gender_type', 'grades_offered', 'medium_of_instruction', 'ownership',
            'established_year', 'campus_area_acres', 'student_teacher_ratio', 'total_students',
            'annual_fee_min_inr', 'annual_fee_max_inr', 'admission_fee_inr',
            'website', 'phone', 'email',
            'logo', 'logo_url', 'cover_image', 'cover_image_url', 'image_alt_text',
            'rating', 'manual_rating', 'extra_reviews', 'effective_rating', 'effective_reviews_count',
            'view_count', 'extra_views', 'effective_views', 'is_verified', 'status',
            'short_description', 'facilities_list', 'created_at', 'updated_at',
        ]

    def get_effective_rating(self, obj):
        return obj.manual_rating if obj.manual_rating is not None else obj.rating

    def get_effective_reviews_count(self, obj):
        return int(getattr(obj, 'extra_reviews', 0) or 0) + _get_approved_parent_review_count(self, obj)

    def get_effective_views(self, obj):
        return int(getattr(obj, 'view_count', 0) or 0) + int(getattr(obj, 'extra_views', 0) or 0)

    def get_short_description(self, obj):
        desc = (obj.description or '').strip()
        if not desc:
            return ''
        return desc[:180].rsplit(' ', 1)[0] + ('…' if len(desc) > 180 else '')

    def get_facilities_list(self, obj):
        return [f.facility for f in obj.facilities.all() if getattr(f, 'facility', None)][:12]

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        return _resolve_bs_media_and_fees(instance, rep, self.context.get('request'))


class BoardingSchoolDetailSerializer(serializers.ModelSerializer):
    fees = BoardingSchoolFeeSerializer(many=True, read_only=True)
    facilities = BoardingSchoolFacilitySerializer(many=True, read_only=True)
    contacts = BoardingSchoolContactSerializer(many=True, read_only=True)
    social_links = BoardingSchoolSocialLinkSerializer(many=True, read_only=True)
    faqs = BoardingSchoolFAQSerializer(many=True, read_only=True)
    images = BoardingSchoolImageSerializer(many=True, read_only=True)

    effective_rating = serializers.SerializerMethodField()
    effective_reviews_count = serializers.SerializerMethodField()
    effective_views = serializers.SerializerMethodField()

    def get_effective_rating(self, obj):
        return obj.manual_rating if obj.manual_rating is not None else obj.rating

    def get_effective_reviews_count(self, obj):
        return int(getattr(obj, 'extra_reviews', 0) or 0) + _get_approved_parent_review_count(self, obj)

    def get_effective_views(self, obj):
        return int(getattr(obj, 'view_count', 0) or 0) + int(getattr(obj, 'extra_views', 0) or 0)

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        request = self.context.get('request')
        _resolve_bs_media_and_fees(instance, rep, request)
        if isinstance(rep.get('images'), list):
            for im in rep['images']:
                if im.get('url'):
                    im['url'] = _abs_media(im['url'], request)
                if im.get('image'):
                    im['image'] = _abs_media(im['image'], request)
        return rep

    class Meta:
        model = BoardingSchool
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class CounsellingLeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = CounsellingLead
        fields = '__all__'
        read_only_fields = ['created_at']
