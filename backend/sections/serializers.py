from rest_framework import serializers
from colleges.serializers import CollegeListSerializer, BoardingSchoolListSerializer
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


class _ShowcaseValidationMixin:
    """
    Shared validation for Featured / Recommended / Ranking entries.
    - exactly ONE of college / boarding_school must be chosen
    - a boarding school always lives in the 'boarding_school' section
      (previously the form sent section='management' by default, so the
      school was saved but never showed on the boarding homepage)
    - the same institution cannot be added twice to the same section
    """

    def validate(self, attrs):
        attrs = super().validate(attrs)
        inst = self.instance
        college = attrs['college'] if 'college' in attrs else getattr(inst, 'college', None)
        school = attrs['boarding_school'] if 'boarding_school' in attrs else getattr(inst, 'boarding_school', None)

        if bool(college) == bool(school):
            raise serializers.ValidationError('Please select exactly one institution (a college OR a boarding school).')

        section = attrs.get('section') or getattr(inst, 'section', None) or 'management'
        if school:
            section = 'boarding_school'
        elif section == 'boarding_school':
            section = 'management'
        attrs['section'] = section

        qs = self.Meta.model.objects.filter(section=section, college=college, boarding_school=school)
        if inst is not None:
            qs = qs.exclude(pk=inst.pk)
        if qs.exists():
            raise serializers.ValidationError('This institution is already added to this showcase.')
        return attrs


class HomepageContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageContent
        fields = '__all__'


class FeaturedInstitutionSerializer(_ShowcaseValidationMixin, serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = FeaturedInstitution
        fields = '__all__'


class RecommendedInstitutionSerializer(_ShowcaseValidationMixin, serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = RecommendedInstitution
        fields = '__all__'


class TransparentRankingSerializer(_ShowcaseValidationMixin, serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = TransparentRanking
        fields = '__all__'


class EntranceExamItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = EntranceExamItem
        fields = '__all__'


class NewsBlogSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsBlog
        fields = '__all__'


class HomepageQnASerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageQnA
        fields = '__all__'


class HomepageFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageFAQ
        fields = '__all__'


class TestimonialSerializer(serializers.ModelSerializer):
    college_name = serializers.CharField(source='college.name', read_only=True)
    boarding_school_name = serializers.CharField(source='boarding_school.name', read_only=True)

    class Meta:
        model = Testimonial
        fields = '__all__'


class ListingPageSEOSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingPageSEO
        fields = '__all__'
