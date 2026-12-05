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


class HomepageContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageContent
        fields = '__all__'


class FeaturedInstitutionSerializer(serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = FeaturedInstitution
        fields = '__all__'


class RecommendedInstitutionSerializer(serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = RecommendedInstitution
        fields = '__all__'


class TransparentRankingSerializer(serializers.ModelSerializer):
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
