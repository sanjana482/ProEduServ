from django.core.cache import cache
from django.db.models import Exists, F, OuterRef, Q
from django.db.models.functions import Coalesce
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from accounts.permissions import IsSuperAdminOrReadOnly, IsSuperUserOnly
from .models import (
    College, CollegeSource, CollegeCourse, CourseFee, CollegePlacement,
    CollegeRecruiter, CollegeCutoff, CollegeRanking, CollegeScholarship,
    CollegeFacility, CollegeHighlight, CollegeContact, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeSocialLink, CollegeDocument, CollegeImage,
    BoardingSchool, BoardingSchoolFee, BoardingSchoolFacility,
    BoardingSchoolContact, BoardingSchoolSocialLink, BoardingSchoolFAQ,
    BoardingSchoolImage, CounsellingLead,
)
from .serializers import (
    CollegeListSerializer, CollegeDetailSerializer,
    CollegeSourceSerializer, CollegeCourseSerializer, CourseFeeSerializer,
    CollegePlacementSerializer, CollegeRecruiterSerializer, CollegeCutoffSerializer,
    CollegeRankingSerializer, CollegeScholarshipSerializer, CollegeFacilitySerializer,
    CollegeHighlightSerializer, CollegeContactSerializer, CollegeImportantDateSerializer,
    CollegeEntranceExamSerializer,
    CollegeFAQSerializer, CollegeSocialLinkSerializer, CollegeDocumentSerializer,
    CollegeImageSerializer,
    BoardingSchoolListSerializer, BoardingSchoolDetailSerializer,
    BoardingSchoolFeeSerializer, BoardingSchoolFacilitySerializer,
    BoardingSchoolContactSerializer, BoardingSchoolSocialLinkSerializer,
    BoardingSchoolFAQSerializer, BoardingSchoolImageSerializer,
    CounsellingLeadSerializer,
)


class StandardPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 1000


class BaseAdminOrReadViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSuperAdminOrReadOnly]
    pagination_class = StandardPagination

    def perform_create(self, serializer):
        super().perform_create(serializer)
        cache.delete('aq_homepage_aggregate')

    def perform_update(self, serializer):
        super().perform_update(serializer)
        cache.delete('aq_homepage_aggregate')

    def perform_destroy(self, instance):
        super().perform_destroy(instance)
        cache.delete('aq_homepage_aggregate')


def _is_all_india_state(val) -> bool:
    return (str(val or '').strip().lower() in ('', 'india', 'all', 'all-india', 'all india'))


def _split_csv_filter(val) -> list:
    if not val:
        return []
    return [x.strip() for x in str(val).split(',') if x.strip()]


class CollegeViewSet(BaseAdminOrReadViewSet):
    queryset = College.objects.all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'popular_name', 'city', 'state', 'locality', 'affiliation']
    ordering_fields = ['name', 'rating', 'effective_rating', 'extra_reviews', 'established_year', 'highest_package_lpa', 'average_package_lpa', 'created_at']
    ordering = ['name']

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        qs = self.filter_queryset(self.get_queryset())
        if lookup and str(lookup).isdigit():
            obj = qs.filter(pk=int(lookup)).first()
            if obj:
                self.check_object_permissions(self.request, obj)
                return obj
        obj = qs.filter(slug=lookup).first()
        if obj is None:
            from rest_framework.exceptions import NotFound
            raise NotFound('College not found.')
        self.check_object_permissions(self.request, obj)
        return obj

    def get_serializer_class(self):
        if self.action == 'list':
            return CollegeListSerializer
        return CollegeDetailSerializer

    def get_queryset(self):
        qs = super().get_queryset().annotate(effective_rating=Coalesce('manual_rating', 'rating'))
        if self.action == 'list':
            qs = qs.prefetch_related('courses', 'fees', 'scholarships', 'entrance_exams', 'rankings')
        else:
            qs = qs.prefetch_related(
                'courses', 'fees', 'placements', 'recruiters', 'cutoffs',
                'rankings', 'scholarships', 'important_dates', 'entrance_exams',
                'faqs', 'highlights', 'facilities', 'contacts', 'social_links',
                'documents', 'images',
            )
        params = self.request.query_params
        section = params.get('section')
        if section:
            sec_norm = section.lower().strip()
            if sec_norm in ('m', 'management', 'mgmt'):
                sec_norm = 'management'
            elif sec_norm in ('e', 'engineering', 'eng'):
                sec_norm = 'engineering'
            qs = qs.filter(sections__contains=[sec_norm])

        stream = params.get('stream')
        if stream:
            qs = qs.filter(Q(streams__contains=[stream]) | Q(courses__stream__iexact=stream)).distinct()

        state = params.get('state')
        if state and not _is_all_india_state(state):
            qs = qs.filter(state__iexact=state.strip())

        city_vals = _split_csv_filter(params.get('city'))
        if city_vals:
            q_city = Q()
            for cv in city_vals:
                cv_clean = cv.strip()
                q_city |= Q(city__iexact=cv_clean) | Q(city__istartswith=f"{cv_clean} (")
            qs = qs.filter(q_city)

        ownership_vals = _split_csv_filter(params.get('ownership'))
        if ownership_vals:
            q_own = Q()
            for ov in ownership_vals:
                ov_l = ov.lower()
                if 'central' in ov_l:
                    q_own |= Q(ownership__icontains='central')
                elif 'aided' in ov_l:
                    q_own |= Q(ownership__icontains='aided')
                elif 'public-private' in ov_l or 'ppp' in ov_l:
                    q_own |= Q(ownership__icontains='public-private') | Q(ownership__icontains='ppp')
                elif 'gov' in ov_l or 'public' in ov_l:
                    q_own |= Q(ownership__icontains='gov') | Q(ownership__icontains='public')
                else:
                    q_own |= Q(ownership__iexact=ov) | Q(ownership__icontains=ov)
            qs = qs.filter(q_own)

        inst_type_vals = _split_csv_filter(params.get('institution_type'))
        if inst_type_vals:
            q_it = Q()
            for itv in inst_type_vals:
                q_it |= Q(institution_type__iexact=itv)
            qs = qs.filter(q_it)

        course_vals = _split_csv_filter(params.get('course'))
        if course_vals:
            q_course = Q()
            for crv in course_vals:
                q_course |= Q(courses__degree__icontains=crv) | Q(courses__specialization__icontains=crv)
            qs = qs.filter(q_course).distinct()

        exam_vals = _split_csv_filter(params.get('exam'))
        if exam_vals:
            q_exam = Q()
            for exv in exam_vals:
                q_exam |= Q(entrance_exams__exam__icontains=exv) | Q(courses__exams_accepted__contains=[exv])
            qs = qs.filter(q_exam).distinct()

        budget = params.get('budget')
        if budget == 'under_1l':
            qs = qs.filter(fees__annual_fee_min_inr__lt=100000).distinct()
        elif budget == '1_3l':
            qs = qs.filter(fees__annual_fee_min_inr__gte=100000, fees__annual_fee_min_inr__lte=300000).distinct()
        elif budget == '3l_plus':
            qs = qs.filter(fees__annual_fee_min_inr__gt=300000).distinct()

        min_fee = params.get('min_fee')
        if min_fee and str(min_fee).isdigit():
            qs = qs.filter(fees__annual_fee_min_inr__gte=int(min_fee)).distinct()

        max_fee = params.get('max_fee')
        if max_fee and str(max_fee).isdigit():
            qs = qs.filter(fees__annual_fee_min_inr__lte=int(max_fee)).distinct()

        min_rating = params.get('min_rating')
        if min_rating:
            try:
                mr = float(min_rating)
                if mr > 0:
                    qs = qs.filter(effective_rating__gte=mr)
            except (TypeError, ValueError):
                pass

        accreditation = params.get('accreditation')
        if accreditation:
            qs = qs.filter(accreditation__contains=[accreditation])

        specialty = params.get('specialty')
        if specialty:
            qs = qs.filter(Q(specialties__contains=[specialty]) | Q(courses__specialization__icontains=specialty)).distinct()

        status_val = params.get('status')
        if status_val:
            qs = qs.filter(status__iexact=status_val)

        if params.get('is_verified') in ('true', '1'):
            qs = qs.filter(is_verified=True)

        if params.get('has_warnings') in ('true', '1'):
            qs = qs.exclude(data_warnings=[]).exclude(data_warnings__isnull=True)

        if self.action == 'list' and not params.get('ordering'):
            qs = qs.annotate(
                _has_courses=Exists(CollegeCourse.objects.filter(college=OuterRef('pk'))),
                _has_fees=Exists(CourseFee.objects.filter(college=OuterRef('pk'))),
            ).order_by('-_has_courses', '-_has_fees', '-effective_rating', 'name')

        return qs

    @action(detail=False, methods=['get'], url_path='facets', permission_classes=[AllowAny])
    def facets(self, request):
        qs = College.objects.all()
        section = request.query_params.get('section')
        if section:
            sec_norm = section.strip().lower()
            if sec_norm in ('eng', 'engineering'):
                sec_norm = 'engineering'
            elif sec_norm in ('mgmt', 'management'):
                sec_norm = 'management'
            qs = qs.filter(sections__contains=[sec_norm])

        state = request.query_params.get('state')
        city_qs = qs.filter(state__iexact=state.strip()) if (state and not _is_all_india_state(state)) else qs

        states = sorted({s.strip() for s in qs.values_list('state', flat=True) if s and s.strip()})
        cities = sorted({c.strip() for c in city_qs.values_list('city', flat=True) if c and c.strip()})
        ownerships = sorted({o.strip() for o in qs.values_list('ownership', flat=True) if o and o.strip()})

        sections_set = set()
        for arr in qs.values_list('sections', flat=True):
            if arr:
                sections_set.update(str(x).strip() for x in arr if str(x).strip())

        acc_set = set()
        for arr in qs.values_list('accreditation', flat=True):
            if arr:
                acc_set.update(str(x).strip() for x in arr if str(x).strip())

        degrees = list(
            CollegeCourse.objects.filter(college__in=qs)
            .exclude(degree__isnull=True)
            .exclude(degree='')
            .values_list('degree', flat=True)
            .distinct()[:40]
        )
        exams = list(
            CollegeEntranceExam.objects.filter(college__in=qs)
            .exclude(exam__isnull=True)
            .exclude(exam='')
            .values_list('exam', flat=True)
            .distinct()[:30]
        )
        return Response({
            'sections': sorted(sections_set),
            'states': states,
            'cities': cities,
            'ownerships': ownerships,
            'accreditations': sorted(acc_set),
            'degrees': sorted({d.strip() for d in degrees if d and d.strip()}),
            'exams': sorted({e.strip() for e in exams if e and e.strip()}),
        })

    @action(detail=True, methods=['post'], url_path='view', authentication_classes=[], permission_classes=[AllowAny])
    def record_view(self, request, *args, **kwargs):
        from portal_ops.view_counter import attach_vid_cookie, record_unique_view
        obj = self.get_object()
        counted, reason, vid = record_unique_view(
            request,
            'college',
            obj.pk,
            lambda: College.objects.filter(pk=obj.pk).update(view_count=F('view_count') + 1),
        )
        obj.refresh_from_db(fields=['view_count', 'extra_views'])
        total = int(obj.view_count or 0) + int(obj.extra_views or 0)
        resp = Response({
            'counted': counted,
            'reason': reason,
            'view_count': total,
            'real_view_count': obj.view_count,
            'effective_views': total,
        })
        return attach_vid_cookie(resp, request, vid)

    @action(detail=False, methods=['post'], url_path='bulk-delete', permission_classes=[IsSuperUserOnly])
    def bulk_delete(self, request):
        ids = request.data.get('ids') or []
        delete_all = bool(request.data.get('delete_all'))
        section = (request.data.get('section') or '').lower().strip()
        qs = College.objects.all()
        if delete_all:
            if section in ('engineering', 'management'):
                qs = qs.filter(sections__contains=[section])
            deleted_count, _ = qs.delete()
        elif ids:
            deleted_count, _ = qs.filter(id__in=ids).delete()
        else:
            deleted_count = 0
        cache.delete('aq_homepage_aggregate')
        return Response({'deleted': deleted_count})


class CollegeSourceViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeSource.objects.all()
    serializer_class = CollegeSourceSerializer


class CollegeCourseViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeCourse.objects.select_related('college').all()
    serializer_class = CollegeCourseSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['degree', 'specialization', 'display_name', 'college__name']

    def get_queryset(self):
        qs = super().get_queryset().annotate(effective_rating=Coalesce('manual_rating', 'rating'))
        cid = self.request.query_params.get('college')
        return qs.filter(college_id=cid) if cid else qs


class CourseFeeViewSet(BaseAdminOrReadViewSet):
    queryset = CourseFee.objects.select_related('college').all()
    serializer_class = CourseFeeSerializer

    def get_queryset(self):
        qs = super().get_queryset().annotate(effective_rating=Coalesce('manual_rating', 'rating'))
        cid = self.request.query_params.get('college')
        return qs.filter(college_id=cid) if cid else qs


class CollegePlacementViewSet(BaseAdminOrReadViewSet):
    queryset = CollegePlacement.objects.select_related('college').all()
    serializer_class = CollegePlacementSerializer


class CollegeRecruiterViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeRecruiter.objects.select_related('college').all()
    serializer_class = CollegeRecruiterSerializer


class CollegeCutoffViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeCutoff.objects.select_related('college').all()
    serializer_class = CollegeCutoffSerializer


class CollegeRankingViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeRanking.objects.select_related('college').all()
    serializer_class = CollegeRankingSerializer


class CollegeScholarshipViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeScholarship.objects.select_related('college').all()
    serializer_class = CollegeScholarshipSerializer


class CollegeFacilityViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeFacility.objects.select_related('college').all()
    serializer_class = CollegeFacilitySerializer


class CollegeHighlightViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeHighlight.objects.select_related('college').all()
    serializer_class = CollegeHighlightSerializer


class CollegeContactViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeContact.objects.select_related('college').all()
    serializer_class = CollegeContactSerializer


class CollegeImportantDateViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeImportantDate.objects.select_related('college').all()
    serializer_class = CollegeImportantDateSerializer


class CollegeEntranceExamViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeEntranceExam.objects.select_related('college').all()
    serializer_class = CollegeEntranceExamSerializer


class CollegeFAQViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeFAQ.objects.select_related('college').all()
    serializer_class = CollegeFAQSerializer


class CollegeSocialLinkViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeSocialLink.objects.select_related('college').all()
    serializer_class = CollegeSocialLinkSerializer


class CollegeDocumentViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeDocument.objects.select_related('college').all()
    serializer_class = CollegeDocumentSerializer


class CollegeImageViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeImage.objects.select_related('college').all()
    serializer_class = CollegeImageSerializer


class BoardingSchoolViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchool.objects.all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'popular_name', 'city', 'state', 'locality', 'boarding_type']
    ordering_fields = ['name', 'rating', 'effective_rating', 'extra_reviews', 'view_count', 'annual_fee_min_inr', 'established_year', 'created_at']
    ordering = ['name']

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        qs = self.filter_queryset(self.get_queryset())
        if lookup and str(lookup).isdigit():
            obj = qs.filter(pk=int(lookup)).first()
            if obj:
                self.check_object_permissions(self.request, obj)
                return obj
        obj = qs.filter(slug=lookup).first()
        if obj is None:
            from rest_framework.exceptions import NotFound
            raise NotFound('Boarding school not found.')
        self.check_object_permissions(self.request, obj)
        return obj

    def get_serializer_class(self):
        if self.action == 'list':
            return BoardingSchoolListSerializer
        return BoardingSchoolDetailSerializer

    def get_queryset(self):
        qs = super().get_queryset().annotate(effective_rating=Coalesce('manual_rating', 'rating'))
        params = self.request.query_params
        state = params.get('state')
        if state and not _is_all_india_state(state):
            qs = qs.filter(state__iexact=state.strip())

        city_vals = _split_csv_filter(params.get('city'))
        if city_vals:
            q_city = Q()
            for cv in city_vals:
                q_city |= Q(city__iexact=cv)
            qs = qs.filter(q_city)

        # PES_BOARDING_BOARD_SYNONYMS_V13
        BOARD_SYNONYMS = {
            'cbse': ['CBSE', 'cbse'],
            'icse': ['ICSE', 'CISCE', 'ISC', 'ICSE/ISC', 'icse'],
            'cisce': ['ICSE', 'CISCE', 'ISC', 'ICSE/ISC'],
            'isc': ['ICSE', 'CISCE', 'ISC', 'ICSE/ISC'],
            'ib': ['IB', 'IB DP', 'IB MYP', 'IB PYP', 'ib'],
            'igcse': ['IGCSE', 'Cambridge', 'Cambridge (IGCSE)', 'CAIE', 'igcse'],
            'cambridge': ['IGCSE', 'Cambridge', 'Cambridge (IGCSE)', 'CAIE'],
            'caie': ['IGCSE', 'Cambridge', 'Cambridge (IGCSE)', 'CAIE'],
            'state board': ['State Board', 'State', 'STATE BOARD', 'State-Board', 'state board'],
            'state-board': ['State Board', 'State', 'STATE BOARD', 'State-Board', 'state-board'],
            'nios': ['NIOS', 'nios'],
        }
        board_vals = _split_csv_filter(params.get('board'))
        if board_vals:
            q_board = Q()
            for bv in board_vals:
                bv_clean = bv.strip()
                variants = BOARD_SYNONYMS.get(bv_clean.lower(), [bv_clean])
                for variant in variants:
                    q_board |= Q(boards__contains=[variant])
            qs = qs.filter(q_board)

        gender_vals = _split_csv_filter(params.get('gender_type'))
        if gender_vals:
            q_gen = Q()
            for gv in gender_vals:
                q_gen |= Q(gender_type__iexact=gv)
            qs = qs.filter(q_gen)

        btype_vals = _split_csv_filter(params.get('boarding_type'))
        if btype_vals:
            q_bt = Q()
            for btv in btype_vals:
                q_bt |= Q(boarding_type__iexact=btv)
            qs = qs.filter(q_bt)

        grades = params.get('grades')
        if grades:
            qs = qs.filter(grades_offered__iexact=grades)

        ownership_vals = _split_csv_filter(params.get('ownership'))
        if ownership_vals:
            q_own = Q()
            for ov in ownership_vals:
                ov_l = ov.lower()
                if 'central' in ov_l:
                    q_own |= Q(ownership__icontains='central')
                elif 'aided' in ov_l:
                    q_own |= Q(ownership__icontains='aided')
                elif 'public-private' in ov_l or 'ppp' in ov_l:
                    q_own |= Q(ownership__icontains='public-private') | Q(ownership__icontains='ppp')
                elif 'gov' in ov_l or 'public' in ov_l:
                    q_own |= Q(ownership__icontains='gov') | Q(ownership__icontains='public')
                else:
                    q_own |= Q(ownership__iexact=ov) | Q(ownership__icontains=ov)
            qs = qs.filter(q_own)

        budget = params.get('budget')
        if budget == 'under_1l':
            qs = qs.filter(annual_fee_min_inr__lt=100000)
        elif budget == '1_3l':
            qs = qs.filter(annual_fee_min_inr__gte=100000, annual_fee_min_inr__lte=300000)
        elif budget == '3l_plus':
            qs = qs.filter(annual_fee_min_inr__gt=300000)

        min_fee = params.get('min_fee')
        if min_fee and str(min_fee).isdigit():
            qs = qs.filter(annual_fee_min_inr__gte=int(min_fee))

        max_fee = params.get('max_fee')
        if max_fee and str(max_fee).isdigit():
            qs = qs.filter(annual_fee_min_inr__lte=int(max_fee))

        min_rating = params.get('min_rating')
        if min_rating:
            try:
                mr = float(min_rating)
                if mr > 0:
                    qs = qs.filter(effective_rating__gte=mr)
            except (TypeError, ValueError):
                pass

        if self.action == 'list' and not params.get('ordering'):
            qs = qs.order_by('-effective_rating', 'name')

        return qs

    @action(detail=False, methods=['get'], url_path='facets', permission_classes=[AllowAny])
    def facets(self, request):
        qs = BoardingSchool.objects.all()
        state = request.query_params.get('state')
        city_qs = qs.filter(state__iexact=state.strip()) if (state and not _is_all_india_state(state)) else qs

        states = sorted({s.strip() for s in qs.values_list('state', flat=True) if s and s.strip()})
        cities = sorted({c.strip() for c in city_qs.values_list('city', flat=True) if c and c.strip()})
        ownerships = sorted({o.strip() for o in qs.values_list('ownership', flat=True) if o and o.strip()})
        gender_types = sorted({g.strip() for g in qs.values_list('gender_type', flat=True) if g and g.strip()})
        boarding_types = sorted({b.strip() for b in qs.values_list('boarding_type', flat=True) if b and b.strip()})
        classes = sorted({g.strip() for g in qs.values_list('grades_offered', flat=True) if g and g.strip()})

        boards_set = set()
        for arr in qs.values_list('boards', flat=True):
            if arr:
                boards_set.update(str(x).strip() for x in arr if str(x).strip())

        return Response({
            'states': states,
            'cities': cities,
            'ownerships': ownerships,
            'gender_types': gender_types,
            'boarding_types': boarding_types,
            'classes': classes,
            'boards': sorted(boards_set),
        })

    @action(detail=True, methods=['post'], url_path='view', authentication_classes=[], permission_classes=[AllowAny])
    def record_view(self, request, *args, **kwargs):
        from portal_ops.view_counter import attach_vid_cookie, record_unique_view
        obj = self.get_object()
        counted, reason, vid = record_unique_view(
            request,
            'boarding_school',
            obj.pk,
            lambda: BoardingSchool.objects.filter(pk=obj.pk).update(view_count=F('view_count') + 1),
        )
        obj.refresh_from_db(fields=['view_count', 'extra_views'])
        total = int(obj.view_count or 0) + int(obj.extra_views or 0)
        resp = Response({
            'counted': counted,
            'reason': reason,
            'view_count': total,
            'real_view_count': obj.view_count,
            'effective_views': total,
        })
        return attach_vid_cookie(resp, request, vid)

    @action(detail=False, methods=['post'], url_path='bulk-delete', permission_classes=[IsSuperUserOnly])
    def bulk_delete(self, request):
        ids = request.data.get('ids') or []
        delete_all = bool(request.data.get('delete_all'))
        qs = BoardingSchool.objects.all()
        if delete_all:
            deleted_count, _ = qs.delete()
        elif ids:
            deleted_count, _ = qs.filter(id__in=ids).delete()
        else:
            deleted_count = 0
        cache.delete('aq_homepage_aggregate')
        return Response({'deleted': deleted_count})


class BoardingSchoolFeeViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchoolFee.objects.select_related('school').all()
    serializer_class = BoardingSchoolFeeSerializer


class BoardingSchoolFacilityViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchoolFacility.objects.select_related('school').all()
    serializer_class = BoardingSchoolFacilitySerializer


class BoardingSchoolContactViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchoolContact.objects.select_related('school').all()
    serializer_class = BoardingSchoolContactSerializer


class BoardingSchoolSocialLinkViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchoolSocialLink.objects.select_related('school').all()
    serializer_class = BoardingSchoolSocialLinkSerializer


class BoardingSchoolFAQViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchoolFAQ.objects.select_related('school').all()
    serializer_class = BoardingSchoolFAQSerializer


class BoardingSchoolImageViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchoolImage.objects.select_related('school').all()
    serializer_class = BoardingSchoolImageSerializer


class CounsellingLeadViewSet(viewsets.ModelViewSet):
    queryset = CounsellingLead.objects.all()
    serializer_class = CounsellingLeadSerializer
    pagination_class = StandardPagination

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsSuperUserOnly()]

    def perform_create(self, serializer):
        lead = serializer.save()
        try:
            from portal_ops.services import send_email
            ctx = {
                'name': lead.name or 'Student/Parent',
                'email': lead.email or '',
                'phone': lead.phone or '',
                'interest': lead.stream_interest or 'Admissions',
                'city': lead.city_preference or 'India',
                'message': lead.message or 'Counselling Request',
            }
            if lead.email:
                send_email('counsellor_request', 'parent', ctx)
            send_email('counsellor_request', 'admin', ctx)
        except Exception:
            pass
