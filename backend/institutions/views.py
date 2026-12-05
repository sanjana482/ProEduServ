from django.db.models import Q
from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import (
    Institution,
    Enquiry,
    Review,
    UniversityMaster,
    InstituteTypeMaster,
    EntranceExamMaster,
    SpecializationMaster,
    FacilityMaster,
    StateMaster,
)
from .serializers import InstitutionSerializer, EnquirySerializer, ReviewSerializer


class InstitutionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = InstitutionSerializer
    lookup_field = "slug"

    def paginate_queryset(self, queryset):
        if self.request.query_params.get("all") == "true":
            return None
        return super().paginate_queryset(queryset)

    def get_queryset(self):
        qs = (
            Institution.objects.select_related("university", "review_summary", "school_profile")
            .prefetch_related(
                "categories",
                "accreditation_records",
                "institution_facilities__facility",
                "media_items",
                "courses__course_exams__exam",
                "courses__fee_items",
                "placement_records",
                "recruiters",
                "cutoff_records",
                "scholarships",
                "ranking_records",
                "admission_events__exam",
            )
            .all()
        )
        p = self.request.query_params

        category = p.get("category")
        if category:
            cat_lower = category.lower()
            qs = qs.filter(Q(category=cat_lower) | Q(categories__category=cat_lower)).distinct()

        state = p.get("state")
        if state:
            qs = qs.filter(state__iexact=state)

        city = p.get("city")
        if city:
            qs = qs.filter(city__iexact=city)

        board = p.get("board")
        if board:
            qs = qs.filter(school_profile__board__iexact=board)

        gender = p.get("gender")
        if gender:
            qs = qs.filter(school_profile__gender__iexact=gender)

        boarding_type = p.get("boarding_type")
        if boarding_type:
            qs = qs.filter(school_profile__boarding_type__iexact=boarding_type)

        ownership = p.get("ownership")
        if ownership:
            qs = qs.filter(ownership__iexact=ownership)

        institute_type = p.get("institute_type")
        if institute_type:
            qs = qs.filter(institute_type__iexact=institute_type)

        q = p.get("q")
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(city__icontains=q)
                | Q(state__icontains=q)
                | Q(school_profile__board__icontains=q)
                | Q(courses__specialization__icontains=q)
            ).distinct()

        return qs


class EnquiryViewSet(viewsets.ModelViewSet):
    queryset = Enquiry.objects.all()
    serializer_class = EnquirySerializer
    http_method_names = ["post", "get"]


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    http_method_names = ["post", "get"]


@api_view(["GET"])
def master_meta(request):
    """Returns all Master Tables dynamically (no hardcoded dropdowns)."""
    return Response(
        {
            "ownerships": [c[0] for c in Institution.OWNERSHIP_CHOICES],
            "instituteTypes": list(InstituteTypeMaster.objects.values_list("name", flat=True)),
            "entranceExams": list(EntranceExamMaster.objects.values_list("name", flat=True)),
            "specializations": list(SpecializationMaster.objects.values_list("name", flat=True)),
            "universities": list(UniversityMaster.objects.values_list("name", flat=True)),
            "facilities": list(FacilityMaster.objects.values("name", "icon")),
            "states": list(StateMaster.objects.values("name", "slug")),
        }
    )
