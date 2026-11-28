from django.db.models import Q
from rest_framework import viewsets, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import (
    Institution,
    Enquiry,
    Review,
    BoardMaster,
    OwnershipMaster,
    InstituteTypeMaster,
    EntranceExamMaster,
    SpecializationMaster,
    AccreditationMaster,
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
        qs = Institution.objects.prefetch_related("courses").all()
        p = self.request.query_params

        category = p.get("category")
        if category:
            qs = qs.filter(category=category)

        state = p.get("state")
        if state:
            qs = qs.filter(state__iexact=state)

        city = p.get("city")
        if city:
            qs = qs.filter(city__iexact=city)

        board = p.get("board")
        if board:
            qs = qs.filter(board__iexact=board)

        gender = p.get("gender")
        if gender:
            qs = qs.filter(gender__iexact=gender)

        boarding_type = p.get("boarding_type")
        if boarding_type:
            qs = qs.filter(boarding_type__iexact=boarding_type)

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
                | Q(board__icontains=q)
                | Q(courses__branch_or_specialization__icontains=q)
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
    """Returns all Super Admin Master Tables dynamically (no hardcoded dropdowns)."""
    return Response(
        {
            "boards": list(BoardMaster.objects.values("name", "label")),
            "ownerships": list(OwnershipMaster.objects.values_list("name", flat=True)),
            "instituteTypes": list(InstituteTypeMaster.objects.values("category", "name")),
            "entranceExams": list(EntranceExamMaster.objects.values("category", "name")),
            "specializations": list(SpecializationMaster.objects.values("category", "name")),
            "accreditations": list(AccreditationMaster.objects.values_list("name", flat=True)),
            "facilities": list(FacilityMaster.objects.values_list("name", flat=True)),
            "states": list(StateMaster.objects.values("name", "slug")),
        },
        status=status.HTTP_200_OK,
    )
