import json
import os
from django.core.management.base import BaseCommand, CommandError
from django.utils.text import slugify
from colleges.models import (
    College, Contact, Location, Course, Fee, Placement, Cutoff,
    Faculty, Scholarship, GalleryImage, SocialLink, PDFDocument, FAQ, Review
)


class Command(BaseCommand):
    help = 'Loads college JSON data into PostgreSQL idempotently using update_or_create'

    def add_arguments(self, parser):
        parser.add_argument('json_file', type=str, help='Path to the JSON file to import')

    def handle(self, *args, **options):
        file_path = options['json_file']
        if not os.path.isabs(file_path):
            file_path = os.path.abspath(file_path)

        if not os.path.exists(file_path):
            raise CommandError(f"File not found: {file_path}")

        with open(file_path, 'r', encoding='utf-8') as f:
            try:
                data = json.load(f)
            except Exception as e:
                raise CommandError(f"Invalid JSON in {file_path}: {e}")

        count = self.import_data(data)
        self.stdout.write(self.style.SUCCESS(f"Successfully processed {count} college(s) from {file_path}"))

    def import_data(self, data):
        items = data if isinstance(data, list) else [data]
        imported_count = 0

        for item in items:
            if not isinstance(item, dict) or not item.get('name'):
                continue
            self.import_single_college(item)
            imported_count += 1

        return imported_count

    def import_single_college(self, data):
        name = data.get('name', '').strip()
        short_name = data.get('short_name', '').strip()
        slug = data.get('slug') or slugify(name)
        stream = data.get('stream_view') or data.get('stream') or ('Management' if 'management' in str(data.get('category', '')).lower() or 'mba' in str(data.get('category', '')).lower() else 'Engineering')
        institution_type = data.get('institute_type') or data.get('institution_type') or ('school' if 'school' in str(data.get('category', '')).lower() else 'college')
        city = data.get('city', '').strip()
        state = data.get('state', '').strip()
        ownership = data.get('ownership', '').strip() or 'Public/Govt'
        established = str(data.get('established') or data.get('establishedYear') or '').strip()
        campus_size = str(data.get('campus_size', '')).strip()
        student_count = str(data.get('student_count', '')).strip()
        faculty_count = str(data.get('faculty_count', '')).strip()
        gender = data.get('gender', 'Co-ed')

        try:
            rating = float(data.get('rating', 4.5))
        except (ValueError, TypeError):
            rating = 4.5

        try:
            reviews_count = int(data.get('reviews') or data.get('reviewCount') or 0)
        except (ValueError, TypeError):
            reviews_count = 0

        nirf_listing = str(data.get('nirf_listing') or (f"NIRF #{data['nirfRank']}" if data.get('nirfRank') else '')).strip()
        careers360_rating = str(data.get('careers360_rating', '')).strip()
        naac_grade = str(data.get('naac_grade_mentioned') or data.get('naacGrade') or '').strip()
        about = data.get('about', '')

        # Hostels & facilities
        hostel = bool(data.get('hostel', False))
        boys_hostel = bool(data.get('boys_hostel', False))
        girls_hostel = bool(data.get('girls_hostel', False))
        hostel_details = data.get('hostel_details', [])
        highlights = data.get('highlights', [])
        approvals_mentioned = data.get('approvals_mentioned', [])
        streams_offered = data.get('streams_offered', [])
        levels_offered = data.get('levels_offered', [])
        facilities = data.get('facilities', [])

        # Media candidates
        images_found = data.get('images_found', [])
        logo_url = data.get('logo') or ''
        cover_url = data.get('coverImage') or data.get('cover_url') or ''
        for img in images_found:
            url = img.get('url', '') if isinstance(img, dict) else str(img)
            if 'logo' in url.lower() and not logo_url:
                logo_url = url
            elif ('cover' in url.lower() or 'banner' in url.lower() or 'campus' in url.lower()) and not cover_url:
                cover_url = url

        # 1. Update or create College
        college, created = College.objects.update_or_create(
            slug=slug,
            defaults={
                'name': name,
                'short_name': short_name,
                'stream': stream,
                'institution_type': institution_type,
                'city': city,
                'state': state,
                'ownership': ownership,
                'established': established,
                'campus_size': campus_size,
                'student_count': student_count,
                'faculty_count': faculty_count,
                'gender': gender,
                'rating': rating,
                'reviews_count': reviews_count,
                'nirf_listing': nirf_listing,
                'careers360_rating': careers360_rating,
                'naac_grade': naac_grade,
                'about': about,
                'hostel': hostel,
                'boys_hostel': boys_hostel,
                'girls_hostel': girls_hostel,
                'hostel_details': hostel_details,
                'highlights': highlights,
                'approvals_mentioned': approvals_mentioned,
                'streams_offered': streams_offered,
                'levels_offered': levels_offered,
                'facilities': facilities,
                'logo_url': logo_url,
                'cover_url': cover_url,
            }
        )

        # 2. Contact & Location
        contact_summary = data.get('contact_summary', {}) or {}
        raw_contact = data.get('contact', {}) or {}
        address = contact_summary.get('address') or raw_contact.get('address') or data.get('address', '')
        pincode = contact_summary.get('pincode') or data.get('pincode', '')
        phones = contact_summary.get('phones') or raw_contact.get('phones') or ([data['phone']] if data.get('phone') else [])
        emails = contact_summary.get('emails') or raw_contact.get('emails') or ([data['email']] if data.get('email') else [])
        website = data.get('website') or contact_summary.get('website') or raw_contact.get('website')

        Contact.objects.update_or_create(
            college=college,
            defaults={
                'address': address,
                'pincode': pincode,
                'phones': phones,
                'emails': emails,
                'website': website if website and str(website).startswith('http') else None
            }
        )

        # Location
        map_info = contact_summary.get('map') or data.get('map', {}) or {}
        lat = None
        lng = None
        map_url = ''
        if isinstance(map_info, dict):
            lat = map_info.get('latitude') or map_info.get('lat')
            lng = map_info.get('longitude') or map_info.get('lng')
            map_url = map_info.get('url') or map_info.get('embed_url') or ''

        Location.objects.update_or_create(
            college=college,
            defaults={
                'latitude': float(lat) if lat else None,
                'longitude': float(lng) if lng else None,
                'map_url': map_url,
            }
        )

        # 3. Courses
        courses_all = data.get('courses_all') or data.get('courses', [])
        for c in courses_all:
            c_name = c.get('course') or c.get('name')
            if not c_name:
                continue
            Course.objects.update_or_create(
                college=college,
                name=c_name,
                level=c.get('level') or 'UG',
                defaults={
                    'stream': c.get('stream') or stream,
                    'duration': c.get('duration') or '',
                    'study_mode': c.get('study_mode') or 'Full-time',
                    'seats': str(c.get('seats') or ''),
                    'fees': str(c.get('fees') or c.get('totalFees') or ''),
                    'fee_min_value': c.get('fee_min_value'),
                    'fee_max_value': c.get('fee_max_value'),
                    'eligibility': c.get('eligibility') or '',
                    'exams': c.get('exams') or [],
                }
            )

        # 4. Fees
        fees_data = data.get('fees', {})
        fee_items = []
        if isinstance(fees_data, dict):
            fee_items = fees_data.get('items', [])
        elif isinstance(fees_data, list):
            fee_items = fees_data

        for f in fee_items:
            Fee.objects.update_or_create(
                college=college,
                course_name=f.get('course', ''),
                fee_label=f.get('fee_label', ''),
                amount_text=f.get('amount_text', ''),
                defaults={
                    'level': f.get('level', ''),
                    'stream': f.get('stream', stream),
                    'fee_type': f.get('fee_type', ''),
                    'amount_rupees': f.get('amount_rupees'),
                    'period': f.get('period', ''),
                    'source': f.get('source', ''),
                }
            )

        # 5. Placements
        placements_data = data.get('placements', {})
        if isinstance(placements_data, dict) and placements_data:
            for year, p_val in placements_data.items():
                if isinstance(p_val, dict):
                    Placement.objects.update_or_create(
                        college=college,
                        year=str(year),
                        defaults={
                            'average_package': str(p_val.get('average_package') or p_val.get('avg_salary') or ''),
                            'highest_package': str(p_val.get('highest_package') or p_val.get('max_salary') or ''),
                            'median_package': str(p_val.get('median_package') or ''),
                            'total_offers': p_val.get('total_offers'),
                            'companies_count': p_val.get('companies_visited') or p_val.get('companies_count'),
                            'top_recruiters': p_val.get('top_recruiters', []),
                            'raw_data': p_val,
                        }
                    )
        elif isinstance(placements_data, list) and placements_data:
            for p_val in placements_data:
                if isinstance(p_val, dict):
                    Placement.objects.update_or_create(
                        college=college,
                        year=str(p_val.get('year', 'Latest')),
                        defaults={
                            'average_package': str(p_val.get('average_package') or ''),
                            'highest_package': str(p_val.get('highest_package') or ''),
                            'median_package': str(p_val.get('median_package') or ''),
                            'total_offers': p_val.get('total_offers'),
                            'companies_count': p_val.get('companies_count'),
                            'top_recruiters': p_val.get('top_recruiters', []),
                            'raw_data': p_val,
                        }
                    )
        # Check single placement object fallback
        placement_single = data.get('placement')
        if isinstance(placement_single, dict) and (placement_single.get('highestPackage') or placement_single.get('averagePackage')):
            Placement.objects.update_or_create(
                college=college,
                year='Latest',
                defaults={
                    'average_package': str(placement_single.get('averagePackage') or ''),
                    'highest_package': str(placement_single.get('highestPackage') or ''),
                    'total_offers': placement_single.get('totalOffers'),
                    'companies_count': placement_single.get('companiesVisited') or len(placement_single.get('topRecruiters', [])),
                    'top_recruiters': placement_single.get('topRecruiters', []),
                    'raw_data': placement_single,
                }
            )

        # 6. Cutoffs
        cutoffs_tables = data.get('cutoffs_tables', [])
        if isinstance(cutoffs_tables, list):
            for ct in cutoffs_tables:
                exam = ct.get('exam', 'National Exam') if isinstance(ct, dict) else 'Exam'
                rows = ct.get('rows', []) if isinstance(ct, dict) else []
                for row in rows:
                    if isinstance(row, list) and len(row) >= 2:
                        course_col = row[0]
                        rank_col = row[-1]
                        Cutoff.objects.update_or_create(
                            college=college,
                            course_name=str(course_col),
                            exam_name=exam,
                            round='Final Round',
                            defaults={
                                'category': 'General',
                                'closing_rank': str(rank_col),
                                'year': '2026',
                            }
                        )

        # 7. Faculty
        faculty_list = data.get('faculty_list', []) or data.get('management_people', [])
        for fac in faculty_list:
            if isinstance(fac, dict) and fac.get('name'):
                Faculty.objects.update_or_create(
                    college=college,
                    name=fac.get('name'),
                    defaults={
                        'role': fac.get('role') or fac.get('designation') or 'Professor',
                        'department': fac.get('department') or stream,
                        'qualification': fac.get('qualification') or 'Ph.D / M.Tech',
                        'experience': fac.get('experience') or '',
                        'photo_url': fac.get('photo') or '',
                    }
                )

        # 8. Scholarships
        scholarships = data.get('scholarships_structured', []) or data.get('scholarships', [])
        for s in scholarships:
            if isinstance(s, dict) and s.get('name'):
                Scholarship.objects.update_or_create(
                    college=college,
                    name=s.get('name'),
                    defaults={
                        'amount_text': s.get('amount_text') or '',
                        'eligibility': s.get('eligibility') or '',
                        'selection_procedure': s.get('selection_procedure') or '',
                        'source': s.get('source') or '',
                    }
                )

        # 9. Gallery
        for img in images_found:
            url = img.get('url', '') if isinstance(img, dict) else str(img)
            caption = img.get('caption', '') if isinstance(img, dict) else ''
            kind = img.get('kind', 'photo') if isinstance(img, dict) else 'photo'
            if url:
                GalleryImage.objects.update_or_create(
                    college=college,
                    url=url,
                    defaults={
                        'caption': caption,
                        'kind': kind,
                    }
                )
        for g in data.get('gallery', []):
            g_url = g if isinstance(g, str) else (g.get('url', '') if isinstance(g, dict) else '')
            if g_url:
                GalleryImage.objects.update_or_create(
                    college=college,
                    url=g_url,
                    defaults={
                        'caption': 'Campus Photo',
                        'kind': 'photo',
                    }
                )

        # 10. Social Links
        social_links = data.get('social_links', [])
        for s in social_links:
            if isinstance(s, dict) and s.get('url'):
                SocialLink.objects.update_or_create(
                    college=college,
                    platform=s.get('platform', 'website'),
                    defaults={
                        'url': s.get('url'),
                    }
                )

        # 11. PDF Documents
        pdf_documents = data.get('pdf_documents', [])
        for pdf in pdf_documents:
            if isinstance(pdf, dict) and (pdf.get('url') or pdf.get('title')):
                PDFDocument.objects.update_or_create(
                    college=college,
                    title=pdf.get('title') or 'College Brochure',
                    defaults={
                        'url': pdf.get('url') or '',
                        'category': pdf.get('category') or 'brochure',
                    }
                )

        # 12. FAQs
        faqs = data.get('faqs', [])
        for q in faqs:
            if isinstance(q, dict) and q.get('question') and q.get('answer'):
                FAQ.objects.update_or_create(
                    college=college,
                    question=q.get('question'),
                    defaults={
                        'answer': q.get('answer'),
                    }
                )
