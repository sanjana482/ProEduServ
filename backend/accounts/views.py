import csv
import io
import json
import openpyxl
from django.http import HttpResponse
from django.utils.text import slugify
from rest_framework import status, views
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer, UserProfileSerializer
from .permissions import IsSuperUserOnly
from colleges.models import (
    College, CollegeCourse, CourseFee, CollegePlacement, CollegeRecruiter,
    CollegeCutoff, CollegeRanking, CollegeScholarship, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeHighlight, CollegeFacility,
    CollegeContact, CollegeSocialLink, CollegeDocument, CollegeImage,
    BoardingSchool, BoardingSchoolFee, BoardingSchoolFacility, BoardingSchoolContact,
    CounsellingLead,
)
from sections.models import (
    FeaturedInstitution, RecommendedInstitution, TransparentRanking,
    EntranceExamItem, NewsBlog, HomepageQnA, HomepageFAQ, Testimonial,
)


def _split_list(val):
    if not val:
        return []
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    return [x.strip() for x in str(val).replace(';', ',').split(',') if x.strip()]


def _to_int(val):
    if val in (None, '', 'None', 'null'):
        return None
    try:
        return int(float(str(val).replace(',', '').strip()))
    except (ValueError, TypeError):
        return None


def _to_float(val):
    if val in (None, '', 'None', 'null'):
        return None
    try:
        return float(str(val).replace(',', '').strip())
    except (ValueError, TypeError):
        return None


def _parse_json_list(val):
    if not val:
        return []
    if isinstance(val, list):
        return val
    if isinstance(val, str):
        s = val.strip()
        if s.startswith('['):
            try:
                parsed = json.loads(s)
                return parsed if isinstance(parsed, list) else []
            except Exception:
                return []
    return []


def _parse_json_dict(val):
    if not val:
        return {}
    if isinstance(val, dict):
        return val
    if isinstance(val, str):
        s = val.strip()
        if s.startswith('{'):
            try:
                parsed = json.loads(s)
                return parsed if isinstance(parsed, dict) else {}
            except Exception:
                return {}
    return {}


def _safe_get_or_create(model, defaults=None, **lookup):
    """Like get_or_create, but safely returns the first match if duplicates already exist."""
    obj = model.objects.filter(**lookup).first()
    if obj is not None:
        return obj, False
    params = {**lookup, **(defaults or {})}
    return model.objects.create(**params), True


def _upsert_institution_row(row, target_section='management', add_to_featured=False, featured_badge='Featured'):
    norm_row = {str(k).strip().lower().replace(' ', '_'): v for k, v in row.items() if k is not None}
    name = str(norm_row.get('name') or norm_row.get('college_name') or norm_row.get('school_name') or '').strip()
    if not name:
        return None, None

    sec_raw = norm_row.get('section')
    if not sec_raw and isinstance(norm_row.get('sections'), list) and norm_row.get('sections'):
        sec_raw = norm_row.get('sections')[0]
    sec = str(sec_raw or target_section or 'management').strip().lower()
    if sec in ('boarding', 'boarding school', 'boarding_school', 'school'):
        sec = 'boarding_school'
    elif sec in ('eng', 'engineering'):
        sec = 'engineering'
    elif sec in ('mgmt', 'management'):
        sec = 'management'

    city = str(norm_row.get('city') or 'Unknown').strip()
    state = str(norm_row.get('state') or 'India').strip()
    canonical_key = str(norm_row.get('canonical_key') or slugify(f"{name}-{city}-{state}")).strip()

    if sec == 'boarding_school':
        defaults = {
            'name': name,
            'popular_name': norm_row.get('popular_name') or '',
            'country': norm_row.get('country') or 'India',
            'state': state,
            'city': city,
            'locality': norm_row.get('locality') or '',
            'address': norm_row.get('address') or '',
            'pincode': str(norm_row.get('pincode') or '')[:16],
            'website': norm_row.get('website') or '',
            'phone': norm_row.get('phone') or '',
            'email': norm_row.get('email') or '',
            'boards': _split_list(norm_row.get('boards') or norm_row.get('board')),
            'boarding_type': norm_row.get('boarding_type') or 'Full Boarding',
            'gender_type': norm_row.get('gender_type') or norm_row.get('gender') or 'Co-ed',
            'grades_offered': norm_row.get('grades_offered') or '',
            'medium_of_instruction': norm_row.get('medium_of_instruction') or 'English',
            'ownership': norm_row.get('ownership') or 'Private',
            'established_year': _to_int(norm_row.get('established_year') or norm_row.get('established')),
            'annual_fee_min_inr': _to_int(norm_row.get('annual_fee_min_inr') or norm_row.get('fee_min')),
            'annual_fee_max_inr': _to_int(norm_row.get('annual_fee_max_inr') or norm_row.get('fee_max')),
            'description': norm_row.get('description') or '',
            'logo_url': norm_row.get('logo_url') or '',
            'cover_image_url': norm_row.get('cover_image_url') or '',
            'rating': _to_float(norm_row.get('rating')) or 4.5,
        }
        obj, _ = BoardingSchool.objects.update_or_create(canonical_key=canonical_key, defaults=defaults)

        for f in _parse_json_list(norm_row.get('fees')):
            if isinstance(f, dict):
                _safe_get_or_create(
                    BoardingSchoolFee,
                    school=obj,
                    fee_type=str(f.get('fee_type') or 'tuition')[:100],
                    grade_group=str(f.get('grade_group') or f.get('label') or 'All')[:200],
                    defaults={
                        'amount_min_inr': _to_int(f.get('amount_min_inr') or f.get('annual_fee_min_inr')),
                        'amount_max_inr': _to_int(f.get('amount_max_inr') or f.get('annual_fee_max_inr')),
                        'raw_text': str(f.get('raw_text') or ''),
                    },
                )
        for fac in _parse_json_list(norm_row.get('facilities')):
            if isinstance(fac, dict) and fac.get('facility'):
                _safe_get_or_create(
                    BoardingSchoolFacility,
                    school=obj,
                    facility=str(fac.get('facility')).strip(),
                    defaults={'description': str(fac.get('description') or '')},
                )
            elif isinstance(fac, str) and fac.strip():
                _safe_get_or_create(BoardingSchoolFacility, school=obj, facility=fac.strip())
        for c in _parse_json_list(norm_row.get('contacts')):
            if isinstance(c, dict) and c.get('value'):
                _safe_get_or_create(
                    BoardingSchoolContact,
                    school=obj,
                    type=str(c.get('type') or 'phone')[:60],
                    value=str(c.get('value')).strip(),
                    defaults={'role': str(c.get('role') or 'general')[:80]},
                )

        if add_to_featured or str(norm_row.get('featured') or '').lower() in ('true', '1', 'yes'):
            _safe_get_or_create(
                FeaturedInstitution,
                boarding_school=obj,
                section='boarding_school',
                defaults={'badge': featured_badge or 'Featured', 'is_active': True},
            )
        return 'boarding_school', obj

    sections_list = _split_list(norm_row.get('sections')) or [sec]
    streams_list = _split_list(norm_row.get('streams')) or ([sec.capitalize()] if sec in ('management', 'engineering') else [])
    defaults = {
        'name': name,
        'popular_name': norm_row.get('popular_name') or '',
        'country': norm_row.get('country') or 'India',
        'state': state,
        'city': city,
        'locality': norm_row.get('locality') or '',
        'address': norm_row.get('address') or '',
        'pincode': str(norm_row.get('pincode') or '')[:16],
        'latitude': _to_float(norm_row.get('latitude')),
        'longitude': _to_float(norm_row.get('longitude')),
        'website': norm_row.get('website') or '',
        'phone': norm_row.get('phone') or '',
        'email': norm_row.get('email') or '',
        'sections': sections_list,
        'streams': streams_list,
        'specialties': _split_list(norm_row.get('specialties')),
        'institution_type': norm_row.get('institution_type') or 'college',
        'ownership': norm_row.get('ownership') or 'Private',
        'established_year': _to_int(norm_row.get('established_year') or norm_row.get('established')),
        'affiliation': norm_row.get('affiliation') or '',
        'accreditation': _split_list(norm_row.get('accreditation')),
        'description': norm_row.get('description') or '',
        'campus_description': norm_row.get('campus_description') or '',
        'logo_url': norm_row.get('logo_url') or '',
        'cover_image_url': norm_row.get('cover_image_url') or '',
        'highest_package_lpa': _to_float(norm_row.get('highest_package_lpa')),
        'average_package_lpa': _to_float(norm_row.get('average_package_lpa')),
        'median_package_lpa': _to_float(norm_row.get('median_package_lpa')),
        'placement_percent': _to_float(norm_row.get('placement_percent')),
        'data_warnings': _parse_json_list(norm_row.get('data_warnings')),
        'rating': _to_float(norm_row.get('rating')) or 4.5,
    }
    obj, _ = College.objects.update_or_create(canonical_key=canonical_key, defaults=defaults)

    # 1. Courses (flat CSV column OR full nested list)
    courses_list = _parse_json_list(norm_row.get('courses'))
    if courses_list:
        for c in courses_list:
            if not isinstance(c, dict):
                continue
            deg = str(c.get('degree') or c.get('display_name') or 'Course').strip()
            spec = str(c.get('specialization') or '').strip()
            _safe_get_or_create(
                CollegeCourse,
                college=obj,
                degree=deg,
                specialization=spec,
                defaults={
                    'display_name': str(c.get('display_name') or deg),
                    'level': str(c.get('level') or ''),
                    'stream': str(c.get('stream') or (streams_list[0] if streams_list else sec.capitalize())),
                    'duration': str(c.get('duration') or ''),
                    'seats': _to_int(c.get('seats')),
                    'eligibility': str(c.get('eligibility') or ''),
                    'exams_accepted': _split_list(c.get('exams_accepted')),
                    'fee_min_inr': _to_int(c.get('fee_min_inr')),
                    'fee_max_inr': _to_int(c.get('fee_max_inr')),
                    'fee_period': str(c.get('fee_period') or ''),
                    'fee_raw_text': str(c.get('fee_raw_text') or ''),
                },
            )
    elif norm_row.get('course') or norm_row.get('degree'):
        _safe_get_or_create(
            CollegeCourse,
            college=obj,
            degree=str(norm_row.get('degree') or norm_row.get('course')).strip(),
            specialization=str(norm_row.get('specialization') or '').strip(),
            defaults={'stream': sec.capitalize()},
        )

    # 2. Fees
    for f in _parse_json_list(norm_row.get('fees')):
        if not isinstance(f, dict):
            continue
        _safe_get_or_create(
            CourseFee,
            college=obj,
            fee_type=str(f.get('fee_type') or 'tuition'),
            label=str(f.get('label') or 'Tuition Fee'),
            category=str(f.get('category') or 'All'),
            defaults={
                'period': str(f.get('period') or ''),
                'duration_years': _to_float(f.get('duration_years')),
                'amount_min_inr': _to_int(f.get('amount_min_inr')),
                'amount_max_inr': _to_int(f.get('amount_max_inr')),
                'annual_fee_min_inr': _to_int(f.get('annual_fee_min_inr')),
                'annual_fee_max_inr': _to_int(f.get('annual_fee_max_inr')),
                'total_fee_min_inr': _to_int(f.get('total_fee_min_inr')),
                'total_fee_max_inr': _to_int(f.get('total_fee_max_inr')),
                'raw_text': str(f.get('raw_text') or ''),
            },
        )

    # 3. Placements
    for p in _parse_json_list(norm_row.get('placements')):
        if not isinstance(p, dict):
            continue
        _safe_get_or_create(
            CollegePlacement,
            college=obj,
            year=str(p.get('year') or ''),
            course=str(p.get('course') or 'Overall'),
            defaults={
                'highest_package_lpa': _to_float(p.get('highest_package_lpa')),
                'average_package_lpa': _to_float(p.get('average_package_lpa')),
                'median_package_lpa': _to_float(p.get('median_package_lpa')),
                'placement_percent': _to_float(p.get('placement_percent')),
                'students_placed': _to_int(p.get('students_placed')),
                'recruiters_count': _to_int(p.get('recruiters_count')),
            },
        )

    # 4. Recruiters
    for r in _parse_json_list(norm_row.get('recruiters')):
        cname = r.get('company_name') if isinstance(r, dict) else str(r)
        if cname and str(cname).strip():
            _safe_get_or_create(CollegeRecruiter, college=obj, company_name=str(cname).strip())

    # 5. Cutoffs
    for ct in _parse_json_list(norm_row.get('cutoffs')):
        if not isinstance(ct, dict):
            continue
        _safe_get_or_create(
            CollegeCutoff,
            college=obj,
            exam=str(ct.get('exam') or ''),
            year=_to_int(ct.get('year')),
            round=str(ct.get('round') or ''),
            course=str(ct.get('course') or ''),
            quota=str(ct.get('quota') or ''),
            category=str(ct.get('category') or 'General'),
            gender=str(ct.get('gender') or ''),
            defaults={
                'opening_rank': _to_float(ct.get('opening_rank')),
                'closing_rank': _to_float(ct.get('closing_rank')),
                'metric_type': str(ct.get('metric_type') or 'rank'),
                'metric_label': str(ct.get('metric_label') or ''),
                'source_table': str(ct.get('source_table') or ''),
            },
        )

    # 6. Rankings
    for rk in _parse_json_list(norm_row.get('rankings')):
        if not isinstance(rk, dict):
            continue
        _safe_get_or_create(
            CollegeRanking,
            college=obj,
            agency=str(rk.get('agency') or ''),
            year=_to_int(rk.get('year')),
            category=str(rk.get('category') or 'Overall'),
            defaults={'rank': _to_int(rk.get('rank'))},
        )

    # 7. Scholarships
    for sc in _parse_json_list(norm_row.get('scholarships')):
        if not isinstance(sc, dict) or not sc.get('name'):
            continue
        _safe_get_or_create(
            CollegeScholarship,
            college=obj,
            name=str(sc.get('name')).strip(),
            defaults={
                'amount_raw': str(sc.get('amount_raw') or ''),
                'eligibility': str(sc.get('eligibility') or ''),
                'details': str(sc.get('details') or ''),
            },
        )

    # 8. Important Dates
    for dt in _parse_json_list(norm_row.get('important_dates')):
        if not isinstance(dt, dict) or not dt.get('event'):
            continue
        _safe_get_or_create(
            CollegeImportantDate,
            college=obj,
            event=str(dt.get('event')).strip(),
            date_text=str(dt.get('date_text') or ''),
            defaults={
                'date_type': str(dt.get('date_type') or 'admission'),
                'year': _to_int(dt.get('year')),
                'course': str(dt.get('course') or ''),
                'exam': str(dt.get('exam') or ''),
                'status': str(dt.get('status') or ''),
                'heading': str(dt.get('heading') or ''),
            },
        )

    # 9. Entrance Exams (handles nested `dates` list from colleges_clean.json)
    for ex in _parse_json_list(norm_row.get('entrance_exams')):
        if not isinstance(ex, dict) or not ex.get('exam'):
            continue
        dates = ex.get('dates') if isinstance(ex.get('dates'), list) else []
        if dates:
            for d in dates:
                if isinstance(d, dict):
                    _safe_get_or_create(
                        CollegeEntranceExam,
                        college=obj,
                        exam=str(ex.get('exam')).strip(),
                        event=str(d.get('event') or ''),
                        defaults={'date_text': str(d.get('date_text') or '')},
                    )
        else:
            _safe_get_or_create(
                CollegeEntranceExam,
                college=obj,
                exam=str(ex.get('exam')).strip(),
                event=str(ex.get('event') or ''),
                defaults={'date_text': str(ex.get('date_text') or '')},
            )

    # 10. FAQs
    for fq in _parse_json_list(norm_row.get('faqs')):
        if isinstance(fq, dict) and fq.get('question'):
            _safe_get_or_create(
                CollegeFAQ,
                college=obj,
                question=str(fq.get('question')).strip(),
                defaults={'answer': str(fq.get('answer') or '')},
            )

    # 11. Highlights
    for hl in _parse_json_list(norm_row.get('highlights')):
        if isinstance(hl, dict) and hl.get('label'):
            _safe_get_or_create(
                CollegeHighlight,
                college=obj,
                label=str(hl.get('label')).strip(),
                defaults={'value': str(hl.get('value') or '')},
            )

    # 12. Facilities
    for fac in _parse_json_list(norm_row.get('facilities')):
        if isinstance(fac, dict) and fac.get('facility'):
            _safe_get_or_create(
                CollegeFacility,
                college=obj,
                facility=str(fac.get('facility')).strip(),
                defaults={'description': str(fac.get('description') or '')},
            )
        elif isinstance(fac, str) and fac.strip():
            _safe_get_or_create(CollegeFacility, college=obj, facility=fac.strip())

    # 13. Contacts
    for ct in _parse_json_list(norm_row.get('contacts')):
        if isinstance(ct, dict) and ct.get('value'):
            _safe_get_or_create(
                CollegeContact,
                college=obj,
                type=str(ct.get('type') or 'phone'),
                value=str(ct.get('value')).strip(),
                defaults={'role': str(ct.get('role') or 'general'), 'source': str(ct.get('source') or '')},
            )

    # 14. Social Links (dict in colleges_clean.json OR list of {platform, url})
    sl_raw = norm_row.get('social_links')
    sl_dict = _parse_json_dict(sl_raw)
    if sl_dict:
        for plat, url in sl_dict.items():
            if url:
                _safe_get_or_create(CollegeSocialLink, college=obj, platform=str(plat).strip(), defaults={'url': str(url).strip()})
    else:
        for sl in _parse_json_list(sl_raw):
            if isinstance(sl, dict) and sl.get('platform') and sl.get('url'):
                _safe_get_or_create(
                    CollegeSocialLink, college=obj, platform=str(sl['platform']).strip(), defaults={'url': str(sl['url']).strip()}
                )

    # 15. Documents
    for doc in _parse_json_list(norm_row.get('documents')):
        if isinstance(doc, dict) and doc.get('url'):
            _safe_get_or_create(
                CollegeDocument,
                college=obj,
                url=str(doc.get('url')).strip(),
                defaults={'title': str(doc.get('title') or 'Brochure / Document')},
            )

    # 16. Images
    for img in _parse_json_list(norm_row.get('images')):
        if isinstance(img, dict) and img.get('url'):
            _safe_get_or_create(
                CollegeImage,
                college=obj,
                url=str(img.get('url')).strip(),
                defaults={'kind': str(img.get('kind') or 'gallery')},
            )

    if add_to_featured or str(norm_row.get('featured') or '').lower() in ('true', '1', 'yes'):
        _safe_get_or_create(
            FeaturedInstitution,
            college=obj,
            section=sections_list[0] if sections_list else 'management',
            defaults={'badge': featured_badge or 'Featured', 'is_active': True},
        )
    return 'college', obj


class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class MeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)


class DashboardStatsView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        stats = {
            'colleges_count': College.objects.count(),
            'management_colleges': College.objects.filter(sections__contains=['management']).count(),
            'engineering_colleges': College.objects.filter(sections__contains=['engineering']).count(),
            'boarding_schools_count': BoardingSchool.objects.count(),
            'courses_count': CollegeCourse.objects.count(),
            'fees_count': CourseFee.objects.count() + BoardingSchoolFee.objects.count(),
            'placements_count': CollegePlacement.objects.count(),
            'cutoffs_count': CollegeCutoff.objects.count(),
            'scholarships_count': CollegeScholarship.objects.count(),
            'facilities_count': CollegeFacility.objects.count() + BoardingSchoolFacility.objects.count(),
            'contacts_count': CollegeContact.objects.count() + BoardingSchoolContact.objects.count(),
            'gallery_count': CollegeImage.objects.count(),
            'leads_count': CounsellingLead.objects.count(),
            'featured_count': FeaturedInstitution.objects.count(),
            'recommended_count': RecommendedInstitution.objects.count(),
            'rankings_count': TransparentRanking.objects.count(),
            'exams_count': EntranceExamItem.objects.count(),
            'blogs_count': NewsBlog.objects.count(),
            'qna_count': HomepageQnA.objects.count(),
            'faqs_count': HomepageFAQ.objects.count(),
            'testimonials_count': Testimonial.objects.count(),
        }
        return Response(stats)


class ExportCollegesCSVView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="institutions_export.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'Type', 'ID', 'Canonical Key', 'Name', 'Slug', 'Sections/Boards',
            'City', 'State', 'Ownership', 'Established Year', 'Phone', 'Email', 'Website', 'Created At'
        ])

        for c in College.objects.all().order_by('name'):
            writer.writerow([
                'College', c.id, c.canonical_key, c.name, c.slug, ','.join(c.sections or []),
                c.city, c.state, c.ownership, c.established_year, c.phone, c.email, c.website, c.created_at
            ])
        for b in BoardingSchool.objects.all().order_by('name'):
            writer.writerow([
                'Boarding School', b.id, b.canonical_key, b.name, b.slug, ','.join(b.boards or []),
                b.city, b.state, b.ownership, b.established_year, b.phone, b.email, b.website, b.created_at
            ])
        return response


class UniversalImportView(views.APIView):
    """
    Accepts Excel (.xlsx / .xls), CSV (.csv), JSON (.json or JSON body), or Form Data
    for ALL sections: management, engineering, boarding_school, and featured.
    """
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        target_section = request.data.get('section', 'management')
        add_to_featured = str(request.data.get('add_to_featured', '')).lower() in ('true', '1', 'yes', 'on')
        featured_badge = request.data.get('featured_badge', 'Featured')

        rows = []
        uploaded_file = request.FILES.get('file')

        try:
            if uploaded_file:
                fname = uploaded_file.name.lower()
                if fname.endswith('.json'):
                    payload = json.loads(uploaded_file.read().decode('utf-8'))
                    rows = payload if isinstance(payload, list) else payload.get('colleges', payload.get('rows', [payload]))
                elif fname.endswith('.csv'):
                    text = uploaded_file.read().decode('utf-8-sig')
                    rows = list(csv.DictReader(io.StringIO(text)))
                elif fname.endswith(('.xlsx', '.xlsm', '.xls')):
                    wb = openpyxl.load_workbook(uploaded_file, read_only=True, data_only=True)
                    ws = wb.active
                    raw_rows = list(ws.iter_rows(values_only=True))
                    if len(raw_rows) >= 2:
                        headers = [str(h).strip() if h is not None else f'col_{i}' for i, h in enumerate(raw_rows[0])]
                        for r in raw_rows[1:]:
                            if any(cell is not None and str(cell).strip() != '' for cell in r):
                                rows.append(dict(zip(headers, r)))
                else:
                    return Response(
                        {'error': 'Unsupported file type. Upload .xlsx, .csv, or .json.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            elif 'data' in request.data:
                payload = request.data.get('data')
                if isinstance(payload, str):
                    payload = json.loads(payload)
                rows = payload if isinstance(payload, list) else [payload]
            elif request.data.get('name'):
                # Form Data single entry
                rows = [dict(request.data.items())]
            else:
                return Response(
                    {'error': 'Provide a file (.xlsx, .csv, .json), JSON data, or form fields with name.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            imported_colleges = 0
            imported_schools = 0
            for row in rows:
                kind, obj = _upsert_institution_row(
                    row,
                    target_section=target_section,
                    add_to_featured=add_to_featured,
                    featured_badge=featured_badge,
                )
                if kind == 'college':
                    imported_colleges += 1
                elif kind == 'boarding_school':
                    imported_schools += 1

            return Response({
                'message': f'Imported {imported_colleges} college(s) and {imported_schools} boarding school(s).',
                'colleges_count': imported_colleges,
                'boarding_schools_count': imported_schools,
                'total': imported_colleges + imported_schools,
            })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class BrokenLinkCheckView(views.APIView):
    """
    Scans internal & external URLs across Colleges and Boarding Schools
    and reports HTTP status or invalid link errors.
    """
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        import urllib.request
        import urllib.error

        candidates = []
        for c in College.objects.all()[:50]:
            if c.website:
                candidates.append(('College Website', c.name, c.website))
            if c.cover_image_url and c.cover_image_url.startswith('http'):
                candidates.append(('College Cover Image', c.name, c.cover_image_url))
        for b in BoardingSchool.objects.all()[:50]:
            if b.website:
                candidates.append(('Boarding School Website', b.name, b.website))
            if b.cover_image_url and b.cover_image_url.startswith('http'):
                candidates.append(('Boarding School Cover Image', b.name, b.cover_image_url))

        results = []
        broken_count = 0
        for kind, owner, url in candidates:
            target = url if url.startswith(('http://', 'https://')) else f'https://{url}'
            try:
                req = urllib.request.Request(target, method='HEAD', headers={'User-Agent': 'AdmissionQuestLinkChecker/1.0'})
                with urllib.request.urlopen(req, timeout=4) as resp:
                    code = resp.status
                    is_broken = code >= 400
            except urllib.error.HTTPError as he:
                code = he.code
                is_broken = code >= 400
            except Exception as exc:
                code = 0
                is_broken = True
                target = f"{target} ({str(exc)[:60]})"
            if is_broken:
                broken_count += 1
            results.append({'kind': kind, 'owner': owner, 'url': target, 'status': code, 'broken': is_broken})

        return Response({'checked': len(results), 'broken_count': broken_count, 'results': results})
