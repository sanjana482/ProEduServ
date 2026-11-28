from rest_framework import serializers
from .models import Institution, Course, Enquiry, Review


class CourseSerializer(serializers.ModelSerializer):
    branchOrSpecialization = serializers.CharField(source="branch_or_specialization")
    annualFee = serializers.IntegerField(source="annual_fee")
    totalFee = serializers.IntegerField(source="total_fee", allow_null=True)
    examsAccepted = serializers.JSONField(source="exams_accepted")
    avgPackage = serializers.FloatField(source="avg_package", allow_null=True)
    highestPackage = serializers.FloatField(source="highest_package", allow_null=True)

    class Meta:
        model = Course
        fields = [
            "degree",
            "branchOrSpecialization",
            "duration",
            "annualFee",
            "totalFee",
            "examsAccepted",
            "avgPackage",
            "highestPackage",
            "seats",
        ]


class InstitutionSerializer(serializers.ModelSerializer):
    shortDescription = serializers.CharField(source="short_description")
    establishedYear = serializers.IntegerField(source="established_year")
    reviewsCount = serializers.IntegerField(source="reviews_count")
    featured = serializers.BooleanField(source="is_featured")
    image = serializers.CharField(source="image_url")
    instituteType = serializers.CharField(source="institute_type")
    isAutonomous = serializers.BooleanField(source="is_autonomous")
    nirfRank = serializers.IntegerField(source="nirf_rank", allow_null=True)
    admissionStatus = serializers.CharField(source="admission_status")
    topRated = serializers.BooleanField(source="top_rated")
    courses = CourseSerializer(many=True, read_only=True)
    boardingDetails = serializers.SerializerMethodField()

    class Meta:
        model = Institution
        fields = [
            "id",
            "slug",
            "name",
            "category",
            "shortDescription",
            "state",
            "city",
            "area",
            "establishedYear",
            "rating",
            "reviewsCount",
            "featured",
            "topRated",
            "verified",
            "admissionStatus",
            "image",
            "ownership",
            "instituteType",
            "isAutonomous",
            "accreditations",
            "nirfRank",
            "facilities",
            "courses",
            "boardingDetails",
        ]

    def get_boardingDetails(self, obj):
        if obj.category != "boarding":
            return None
        return {
            "board": obj.board or "CBSE",
            "gender": obj.gender or "Co-ed",
            "boardingType": obj.boarding_type or "Full Residential",
            "classRange": obj.class_range or "Class 5 - 12",
            "campusAcreage": obj.campus_acreage,
            "studentTeacherRatio": obj.student_teacher_ratio or "1:10",
        }


class EnquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = Enquiry
        fields = ["id", "institution", "student_or_parent_name", "phone", "email", "interested_course", "message", "created_at"]


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "institution", "reviewer_name", "role", "rating", "comment", "created_at"]
