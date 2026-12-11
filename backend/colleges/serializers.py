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
        return int(getattr(obj, 'extra_reviews', 0) or 0)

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

    def get_effective_rating(self, obj):
        return obj.manual_rating if obj.manual_rating is not None else obj.rating

    def get_effective_reviews_count(self, obj):
        return int(getattr(obj, 'extra_reviews', 0) or 0)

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

    effective_views = serializers.SerializerMethodField()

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


class BoardingSchoolListSerializer(serializers.ModelSerializer):
    short_description = serializers.SerializerMethodField()
    effective_rating = serializers.SerializerMethodField()
    effective_reviews_count = serializers.SerializerMethodField()
    effective_views = serializers.SerializerMethodField()

    class Meta:
        model = BoardingSchool
        fields = [
            'id', 'canonical_key', 'name', 'popular_name', 'slug', 'section',
            'country', 'state', 'city', 'locality', 'boards', 'boarding_type',
            'gender_type', 'grades_offered', 'medium_of_instruction', 'ownership',
            'established_year', 'annual_fee_min_inr', 'annual_fee_max_inr',
            'logo', 'logo_url', 'cover_image', 'cover_image_url', 'image_alt_text',
            'rating', 'manual_rating', 'extra_reviews', 'effective_rating', 'effective_reviews_count', 'view_count', 'extra_views', 'effective_views', 'is_verified', 'status', 'short_description', 'created_at', 'updated_at',
        ]

    def get_effective_rating(self, obj):
        return obj.manual_rating if obj.manual_rating is not None else obj.rating

    def get_effective_reviews_count(self, obj):
        return int(getattr(obj, 'extra_reviews', 0) or 0)

    def get_effective_views(self, obj):
        return int(getattr(obj, 'view_count', 0) or 0) + int(getattr(obj, 'extra_views', 0) or 0)

    def get_short_description(self, obj):
        desc = (obj.description or '').strip()
        if not desc:
            return ''
        return desc[:180].rsplit(' ', 1)[0] + ('…' if len(desc) > 180 else '')


class BoardingSchoolDetailSerializer(serializers.ModelSerializer):
    fees = BoardingSchoolFeeSerializer(many=True, read_only=True)
    facilities = BoardingSchoolFacilitySerializer(many=True, read_only=True)
    contacts = BoardingSchoolContactSerializer(many=True, read_only=True)
    social_links = BoardingSchoolSocialLinkSerializer(many=True, read_only=True)
    faqs = BoardingSchoolFAQSerializer(many=True, read_only=True)
    images = BoardingSchoolImageSerializer(many=True, read_only=True)

    effective_views = serializers.SerializerMethodField()

    def get_effective_views(self, obj):
        return int(getattr(obj, 'view_count', 0) or 0) + int(getattr(obj, 'extra_views', 0) or 0)

    class Meta:
        model = BoardingSchool
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']


class CounsellingLeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = CounsellingLead
        fields = '__all__'
        read_only_fields = ['created_at']
