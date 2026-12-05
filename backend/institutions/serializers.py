from rest_framework import serializers
from .models import (
    Institution,
    InstitutionAccreditation,
    Course,
    CourseFee,
    CutoffRecord,
    PlacementRecord,
    Recruiter,
    RankingRecord,
    Scholarship,
    ReviewSummary,
    AdmissionEvent,
    Enquiry,
    Review,
)


class CourseFeeSerializer(serializers.ModelSerializer):
    academicYear = serializers.CharField(source="academic_year")
    amountText = serializers.CharField(source="amount_text")
    feeType = serializers.CharField(source="fee_type")
    feePeriodUnreliable = serializers.BooleanField(source="fee_period_unreliable")
    categoryQuota = serializers.CharField(source="category_quota")

    class Meta:
        model = CourseFee
        fields = ["academicYear", "amount", "amountText", "feeType", "period", "feePeriodUnreliable", "categoryQuota"]


class CourseSerializer(serializers.ModelSerializer):
    branchOrSpecialization = serializers.CharField(source="specialization")
    annualFee = serializers.IntegerField(source="annual_fee")
    totalFee = serializers.IntegerField(source="total_fee", allow_null=True)
    feePeriodUnreliable = serializers.BooleanField(source="fee_period_unreliable")
    examsAccepted = serializers.SerializerMethodField()
    feeItems = CourseFeeSerializer(source="fee_items", many=True, read_only=True)

    class Meta:
        model = Course
        fields = [
            "name",
            "degree",
            "branchOrSpecialization",
            "level",
            "stream",
            "duration",
            "seats",
            "eligibility",
            "annualFee",
            "totalFee",
            "feePeriodUnreliable",
            "examsAccepted",
            "feeItems",
        ]

    def get_examsAccepted(self, obj):
        return [ce.exam.name for ce in obj.course_exams.all()]


class PlacementRecordSerializer(serializers.ModelSerializer):
    courseName = serializers.CharField(source="course_name")
    placementPercent = serializers.FloatField(source="placement_percent", allow_null=True)
    highestPackageLpa = serializers.FloatField(source="highest_package_lpa", allow_null=True)
    averagePackageLpa = serializers.FloatField(source="average_package_lpa", allow_null=True)
    medianPackageLpa = serializers.FloatField(source="median_package_lpa", allow_null=True)
    studentsPlaced = serializers.IntegerField(source="students_placed", allow_null=True)
    recruitersCount = serializers.IntegerField(source="recruiters_count", allow_null=True)
    sourceUrl = serializers.CharField(source="source_url")
    isVerified = serializers.BooleanField(source="is_verified")

    class Meta:
        model = PlacementRecord
        fields = [
            "year",
            "courseName",
            "placementPercent",
            "highestPackageLpa",
            "averagePackageLpa",
            "medianPackageLpa",
            "studentsPlaced",
            "recruitersCount",
            "sourceUrl",
            "isVerified",
        ]


class CutoffRecordSerializer(serializers.ModelSerializer):
    examName = serializers.CharField(source="exam_name")
    courseName = serializers.CharField(source="course_name")
    categoryOrRound = serializers.CharField(source="quota_or_category")
    closingRank = serializers.CharField(source="closing_rank")

    class Meta:
        model = CutoffRecord
        fields = ["examName", "courseName", "round", "categoryOrRound", "closingRank", "year"]


class ScholarshipSerializer(serializers.ModelSerializer):
    amountText = serializers.CharField(source="amount")

    class Meta:
        model = Scholarship
        fields = ["name", "amountText", "eligibility"]


class RankingRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = RankingRecord
        fields = ["agency", "year", "category", "rank"]


class AccreditationSerializer(serializers.ModelSerializer):
    class Meta:
        model = InstitutionAccreditation
        fields = ["body", "grade", "year"]


class AdmissionEventSerializer(serializers.ModelSerializer):
    dateText = serializers.CharField(source="date_text")
    eventType = serializers.CharField(source="event_type")
    examName = serializers.SerializerMethodField()

    class Meta:
        model = AdmissionEvent
        fields = ["event", "event_date", "dateText", "eventType", "examName", "status"]

    def get_examName(self, obj):
        return obj.exam.name if obj.exam else ""


class InstitutionSerializer(serializers.ModelSerializer):
    shortDescription = serializers.CharField(source="short_about")
    area = serializers.CharField(source="locality")
    establishedYear = serializers.IntegerField(source="est_year")
    featured = serializers.BooleanField(source="is_featured")
    image = serializers.CharField(source="cover_image_url")
    logoUrl = serializers.CharField(source="logo_url")
    instituteType = serializers.CharField(source="institute_type")
    isAutonomous = serializers.BooleanField(source="is_autonomous")
    admissionStatus = serializers.CharField(source="admission_status")
    topRated = serializers.BooleanField(source="top_rated")
    profileHighlights = serializers.JSONField(source="profile_highlights")

    streams = serializers.SerializerMethodField()
    affiliation = serializers.SerializerMethodField()
    accreditations = serializers.SerializerMethodField()
    accreditationRecords = AccreditationSerializer(source="accreditation_records", many=True, read_only=True)
    facilities = serializers.SerializerMethodField()
    imageUrls = serializers.SerializerMethodField()
    nirfRank = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    reviewsCount = serializers.SerializerMethodField()
    reviewSummary = serializers.SerializerMethodField()
    recruiters = serializers.SerializerMethodField()

    courses = CourseSerializer(many=True, read_only=True)
    placementRecords = PlacementRecordSerializer(source="placement_records", many=True, read_only=True)
    cutoffRecords = CutoffRecordSerializer(source="cutoff_records", many=True, read_only=True)
    scholarshipRecords = ScholarshipSerializer(source="scholarships", many=True, read_only=True)
    rankingRecords = RankingRecordSerializer(source="ranking_records", many=True, read_only=True)
    admissionDates = AdmissionEventSerializer(source="admission_events", many=True, read_only=True)
    boardingDetails = serializers.SerializerMethodField()

    class Meta:
        model = Institution
        fields = [
            "id",
            "slug",
            "name",
            "category",
            "streams",
            "shortDescription",
            "profileHighlights",
            "state",
            "city",
            "area",
            "address",
            "pincode",
            "website",
            "phone",
            "phones",
            "email",
            "emails",
            "establishedYear",
            "rating",
            "reviewsCount",
            "reviewSummary",
            "featured",
            "topRated",
            "verified",
            "admissionStatus",
            "image",
            "logoUrl",
            "imageUrls",
            "ownership",
            "instituteType",
            "isAutonomous",
            "affiliation",
            "accreditations",
            "accreditationRecords",
            "nirfRank",
            "facilities",
            "courses",
            "placementRecords",
            "recruiters",
            "cutoffRecords",
            "scholarshipRecords",
            "rankingRecords",
            "admissionDates",
            "boardingDetails",
        ]

    def get_streams(self, obj):
        cats = [c.category.title() for c in obj.categories.all()]
        return cats or [obj.category.title()]

    def get_affiliation(self, obj):
        return [obj.university.name] if obj.university else []

    def get_accreditations(self, obj):
        return [f"{a.body} {a.grade}".strip() for a in obj.accreditation_records.all()]

    def get_facilities(self, obj):
        return [f.facility.name for f in obj.institution_facilities.all()]

    def get_imageUrls(self, obj):
        return [m.url for m in obj.media_items.all() if m.media_type == "gallery"]

    def get_nirfRank(self, obj):
        for r in obj.ranking_records.all():
            if r.agency.upper() == "NIRF" and r.rank:
                return r.rank
        return None

    def get_rating(self, obj):
        try:
            return float(obj.review_summary.overall)
        except ReviewSummary.DoesNotExist:
            return 4.3

    def get_reviewsCount(self, obj):
        try:
            return obj.review_summary.count
        except ReviewSummary.DoesNotExist:
            return 0

    def get_reviewSummary(self, obj):
        try:
            rs = obj.review_summary
            return {
                "overall": float(rs.overall),
                "infrastructure": float(rs.infrastructure) if rs.infrastructure is not None else None,
                "placement": float(rs.placement) if rs.placement is not None else None,
                "hostel": float(rs.hostel) if rs.hostel is not None else None,
                "faculty": float(rs.faculty) if rs.faculty is not None else None,
                "count": rs.count,
            }
        except ReviewSummary.DoesNotExist:
            return None

    def get_recruiters(self, obj):
        return [r.company for r in obj.recruiters.all()]

    def get_boardingDetails(self, obj):
        if obj.category != "boarding":
            return None
        try:
            sp = obj.school_profile
            return {
                "board": sp.board,
                "gender": sp.gender,
                "boardingType": sp.boarding_type,
                "classRange": sp.class_range or f"{sp.class_from} - {sp.class_to}",
                "campusAcreage": sp.campus_acreage,
                "studentTeacherRatio": sp.student_teacher_ratio,
                "feeMin": sp.fee_min,
                "feeMax": sp.fee_max,
            }
        except Exception:
            return {
                "board": "CBSE",
                "gender": "Co-ed",
                "boardingType": "Full Residential",
                "classRange": "Class 1 - 12",
            }


class EnquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = Enquiry
        fields = ["id", "institution", "student_or_parent_name", "phone", "email", "interested_course", "message", "created_at"]


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ["id", "institution", "reviewer_name", "role", "rating", "comment", "created_at"]
