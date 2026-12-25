from django.core.cache import cache
from django.db.models import Exists, F, OuterRef, Q
from django.db.models.functions import Coalesce
from django.utils.text import slugify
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

# PES_FACETS_REAL_COUNTS_V13B
from collections import Counter as _FacetsCounter

_BOARDING_BOARD_SYNONYMS = {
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

def _build_state_q(state_val: str) -> Q:
    s = (state_val or '').strip()
    sl = s.lower()
    if sl in ('delhi', 'new delhi', 'delhi ncr', 'delhi-ncr'):
        return Q(state__iexact='Delhi') | Q(state__iexact='New Delhi') | Q(state__iexact='Delhi NCR')
    return Q(state__iexact=s)

def _build_boarding_board_q(board_csv: str) -> Q:
    q_board = Q()
    for bv in _split_csv_filter(board_csv):
        variants = _BOARDING_BOARD_SYNONYMS.get(bv.strip().lower(), [bv.strip()])
        for variant in variants:
            q_board |= Q(boards__contains=[variant])
    return q_board


def _slugify_part(val: str) -> str:
    return slugify(str(val or '').replace('&', ' and '))


def _build_full_detail_slug(obj) -> str:
    base_slug = _slugify_part(getattr(obj, 'slug', '') or getattr(obj, 'name', '') or 'institution') or 'institution'
    city_slug = _slugify_part(getattr(obj, 'city', '') or '')
    state_slug = _slugify_part(getattr(obj, 'state', '') or '')
    final_slug = base_slug
    if (
        city_slug
        and final_slug != city_slug
        and not final_slug.endswith(f'-{city_slug}')
        and not (state_slug and final_slug.endswith(f'-{city_slug}-{state_slug}'))
    ):
        final_slug = f'{final_slug}-{city_slug}'
    if state_slug and final_slug != state_slug and not final_slug.endswith(f'-{state_slug}'):
        final_slug = f'{final_slug}-{state_slug}'
    return final_slug


def _resolve_by_slug_or_full_slug(qs, lookup):
    if not lookup:
        return None
    obj = qs.filter(slug=lookup).first()
    if obj is not None:
        return obj
    if hasattr(qs.model, 'canonical_key'):
        obj = qs.filter(canonical_key=lookup).first()
        if obj is not None:
            return obj
    norm_lookup = _slugify_part(lookup)
    parts = [p for p in norm_lookup.split('-') if p]
    for take in (3, 2, 1):
        if len(parts) >= take:
            prefix = '-'.join(parts[:take])
            candidates = list(qs.filter(slug__istartswith=prefix)[:40])
            for cand in candidates:
                if _build_full_detail_slug(cand) == norm_lookup:
                    return cand
                cand_slug = _slugify_part(cand.slug or '')
                if cand_slug and norm_lookup.startswith(f'{cand_slug}-'):
                    state_slug = _slugify_part(cand.state or '')
                    if state_slug and norm_lookup.endswith(f'-{state_slug}'):
                        return cand
    return None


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
        obj = _resolve_by_slug_or_full_slug(qs, lookup)
        if obj is None:
            from rest_framework.exceptions import NotFound
            raise NotFound('College not found.')
        self.check_object_permissions(self.request, obj)
        return obj

    @action(detail=False, methods=['get'], url_path='sitemap-items', permission_classes=[AllowAny])
    def sitemap_items(self, request):
        rows = list(College.objects.values('slug', 'name', 'city', 'state', 'sections'))
        return Response(rows)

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
        city_qs = qs.filter(_build_state_q(state)) if (state and not _is_all_india_state(state)) else qs

        state_ctr = _FacetsCounter()
        city_ctr = _FacetsCounter()
        own_ctr = _FacetsCounter()
        itype_ctr = _FacetsCounter()
        sections_set = set()
        acc_set = set()

        for st_val, arr in qs.values_list('state', 'sections'):
            if st_val and st_val.strip():
                state_ctr[st_val.strip()] += 1
            if arr:
                sections_set.update(str(x).strip() for x in arr if str(x).strip())

        for ct_val, own_val, itype_val, acc_arr in city_qs.values_list('city', 'ownership', 'institution_type', 'accreditation'):
            if ct_val and ct_val.strip():
                city_ctr[ct_val.strip()] += 1
            if own_val and own_val.strip():
                own_ctr[own_val.strip()] += 1
            if itype_val and itype_val.strip():
                itype_ctr[itype_val.strip()] += 1
            if acc_arr:
                acc_set.update(str(x).strip() for x in acc_arr if str(x).strip())

        states = sorted(state_ctr.keys())
        cities = sorted(city_ctr.keys())
        ownerships = sorted(own_ctr.keys())

        degrees = list(
            CollegeCourse.objects.filter(college__in=city_qs)
            .exclude(degree__isnull=True)
            .exclude(degree='')
            .values_list('degree', flat=True)
            .distinct()[:40]
        )
        exam_ctr = _FacetsCounter(
            e.strip()
            for e in CollegeEntranceExam.objects.filter(college__in=city_qs)
            .exclude(exam__isnull=True)
            .exclude(exam='')
            .values_list('exam', flat=True)
            if e and e.strip()
        )
        sorted_cities = sorted(city_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_own = sorted(own_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_itype = sorted(itype_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_exams = sorted(exam_ctr.items(), key=lambda x: (-x[1], x[0]))[:30]
        return Response({
            'sections': sorted(sections_set),
            'states': states,
            'state_counts': [{'name': k, 'count': v} for k, v in sorted(state_ctr.items(), key=lambda x: x[0])],
            'cities': cities,
            'city_counts': [{'name': k, 'count': v} for k, v in sorted_cities],
            'ownerships': ownerships,
            'ownership_counts': [{'label': k, 'count': v} for k, v in sorted_own],
            'institution_types': sorted(itype_ctr.keys()),
            'institution_type_counts': [{'label': k, 'count': v} for k, v in sorted_itype],
            'accreditations': sorted(acc_set),
            'degrees': sorted({d.strip() for d in degrees if d and d.strip()}),
            'exams': sorted(e for e, _ in sorted_exams),
            'exam_counts': [{'label': k, 'count': v} for k, v in sorted_exams],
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
        obj = _resolve_by_slug_or_full_slug(qs, lookup)
        if obj is None:
            from rest_framework.exceptions import NotFound
            raise NotFound('Boarding school not found.')
        self.check_object_permissions(self.request, obj)
        return obj

    @action(detail=False, methods=['get'], url_path='sitemap-items', permission_classes=[AllowAny])
    def sitemap_items(self, request):
        rows = list(BoardingSchool.objects.values('slug', 'name', 'city', 'state', 'boards'))
        return Response(rows)

    def get_serializer_class(self):
        if self.action == 'list':
            return BoardingSchoolListSerializer
        return BoardingSchoolDetailSerializer

    def get_queryset(self):
        qs = super().get_queryset().annotate(effective_rating=Coalesce('manual_rating', 'rating'))
        params = self.request.query_params
        state = params.get('state')
        if state and not _is_all_india_state(state):
            qs = qs.filter(_build_state_q(state))

        city_vals = _split_csv_filter(params.get('city'))
        if city_vals:
            q_city = Q()
            for cv in city_vals:
                cv_clean = cv.strip()
                q_city |= Q(city__iexact=cv_clean) | Q(city__istartswith=f"{cv_clean} (")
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

        # PES_BOARDING_LABEL_V16
        btype_vals = _split_csv_filter(params.get('boarding_type'))
        if btype_vals:
            q_bt = Q()
            for btv in btype_vals:
                if btv.strip().lower() in ('boarding school', 'full residential', 'full boarding', 'residential'):
                    q_bt |= (
                        Q(boarding_type__iexact='Full Residential')
                        | Q(boarding_type__iexact='Boarding School')
                        | Q(boarding_type__iexact='Full Boarding')
                        | Q(boarding_type__iexact='Residential')
                        | Q(boarding_type__isnull=True)
                        | Q(boarding_type='')
                    )
                else:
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
        board_param = request.query_params.get('board')

        scope_qs = qs.filter(_build_state_q(state)) if (state and not _is_all_india_state(state)) else qs
        filtered_qs = scope_qs.filter(_build_boarding_board_q(board_param)) if (board_param and board_param.strip()) else scope_qs

        board_ctr = _FacetsCounter()
        for arr in scope_qs.values_list('boards', flat=True):
            if arr:
                for b_item in {str(x).strip() for x in arr if str(x).strip()}:
                    board_ctr[b_item] += 1

        state_ctr = _FacetsCounter()
        city_ctr = _FacetsCounter()
        own_ctr = _FacetsCounter()
        gender_ctr = _FacetsCounter()
        btype_ctr = _FacetsCounter()
        classes_set = set()
        state_city_ctrs = {}
        city_state_map = {}

        for st_v, ct_v, own_v, gen_v, bt_v, gr_v in filtered_qs.values_list(
            'state', 'city', 'ownership', 'gender_type', 'boarding_type', 'grades_offered'
        ):
            st_c = (st_v or '').strip()
            ct_c = (ct_v or '').strip()
            if st_c:
                norm_st = 'Delhi NCR' if st_c.lower() in ('delhi', 'new delhi', 'delhi ncr') else st_c
                state_ctr[norm_st] += 1
                if ct_c:
                    state_city_ctrs.setdefault(norm_st, _FacetsCounter())[ct_c] += 1
                    city_state_map.setdefault(ct_c, norm_st)
            if ct_c:
                city_ctr[ct_c] += 1
            if own_v and own_v.strip():
                own_ctr[own_v.strip()] += 1
            if gen_v and gen_v.strip():
                gender_ctr[gen_v.strip()] += 1
            if bt_v and bt_v.strip():
                bt_norm = (
                    'Boarding School'
                    if bt_v.strip().lower() in ('full residential', 'full boarding', 'residential')
                    else bt_v.strip()
                )
                btype_ctr[bt_norm] += 1
            if gr_v and gr_v.strip():
                classes_set.add(gr_v.strip())

        all_states = sorted({s.strip() for s in qs.values_list('state', flat=True) if s and s.strip()})
        sorted_states = sorted(state_ctr.items(), key=lambda x: x[0])
        sorted_cities = sorted(city_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_boards = sorted(board_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_own = sorted(own_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_gender = sorted(gender_ctr.items(), key=lambda x: (-x[1], x[0]))
        sorted_btype = sorted(btype_ctr.items(), key=lambda x: (-x[1], x[0]))

        state_city_map = {
            st: [c for c, _ in sorted(ctr.items(), key=lambda x: (-x[1], x[0]))[:4]]
            for st, ctr in state_city_ctrs.items()
        }

        return Response({
            'states': all_states,
            'state_counts': [{'name': k, 'count': v} for k, v in sorted_states],
            'state_city_map': state_city_map,
            'cities': sorted(city_ctr.keys()),
            'city_counts': [{'name': k, 'count': v} for k, v in sorted_cities],
            'city_state_map': city_state_map,
            'ownerships': sorted(own_ctr.keys()),
            'ownership_counts': [{'label': k, 'count': v} for k, v in sorted_own],
            'gender_types': sorted(gender_ctr.keys()),
            'gender_counts': [{'label': k, 'count': v} for k, v in sorted_gender],
            'boarding_types': sorted(btype_ctr.keys()),
            'boarding_type_counts': [{'label': k, 'count': v} for k, v in sorted_btype],
            'classes': sorted(classes_set),
            'boards': sorted(board_ctr.keys()),
            'board_counts': [{'label': k, 'count': v} for k, v in sorted_boards],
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
