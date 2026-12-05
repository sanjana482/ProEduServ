import json
import re
import zipfile
from decimal import Decimal, InvalidOperation
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils.dateparse import parse_datetime
from django.utils.text import slugify
from colleges.models import (
    College, CollegeSource, CollegeCourse, CourseFee, CollegePlacement,
    CollegeRecruiter, CollegeCutoff, CollegeRanking, CollegeScholarship,
    CollegeFacility, CollegeHighlight, CollegeContact, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeSocialLink, CollegeDocument, CollegeImage,
)


def _clean_str(val):
    if val is None:
        return None
    s = str(val).strip()
    if not s or s.lower() in ('null', 'none', 'nan', 'n/a'):
        return None
    return s


def _to_int(val):
    if val is None or val == '' or str(val).strip().lower() in ('null', 'none', 'nan'):
        return None
    if isinstance(val, bool):
        return None
    if isinstance(val, (int, float)):
        return int(val)
    try:
        return int(float(str(val).replace(',', '').strip()))
    except (ValueError, TypeError):
        return None


def _to_decimal(val, max_digits=10, decimal_places=2):
    if val is None or val == '' or str(val).strip().lower() in ('null', 'none', 'nan'):
        return None
    try:
        d = Decimal(str(val).replace(',', '').strip())
        # Guard overflow for DecimalField
        limit = Decimal(10) ** (max_digits - decimal_places)
        if abs(d) >= limit:
            return None
        return round(d, decimal_places)
    except (InvalidOperation, ValueError, TypeError):
        return None


def _clean_accreditation(raw_list):
    if not raw_list:
        return []
    items = [str(x).strip() for x in raw_list if _clean_str(x)]
    merged = []
    buf = ''
    for item in items:
        if buf:
            buf = f"{buf}, {item}".strip()
            if buf.count('(') <= buf.count(')'):
                merged.append(buf)
                buf = ''
        elif item.count('(') > item.count(')'):
            buf = item
        else:
            merged.append(item)
    if buf:
        merged.append(buf)
    # Dedupe preserving order
    out, seen = [], set()
    for m in merged:
        k = m.lower()
        if k not in seen:
            seen.add(k)
            out.append(m[:120])
    return out


def _split_contacts(val):
    s = _clean_str(val)
    if not s:
        return []
    out, seen = [], set()
    for part in re.split(r'[;\n]+', s):
        p = part.strip()
        if p and p.lower() not in ('null', 'none') and p not in seen:
            seen.add(p)
            out.append(p)
    return out


class Command(BaseCommand):
    help = 'Idempotently import colleges_clean.json (or .zip containing it) in batches of 250.'

    def add_arguments(self, parser):
        parser.add_argument('file_path', type=str, help='Path to colleges_clean.json or .zip')
        parser.add_argument('--batch-size', type=int, default=250)

    def handle(self, *args, **options):
        path = options['file_path']
        batch_size = options['batch_size']

        if path.lower().endswith('.zip'):
            with zipfile.ZipFile(path) as zf:
                json_name = next(n for n in zf.namelist() if n.lower().endswith('.json'))
                raw = zf.read(json_name).decode('utf-8')
        else:
            with open(path, 'r', encoding='utf-8') as f:
                raw = f.read()

        items = json.loads(raw)
        del raw  # free string buffer immediately
        total = len(items)
        self.stdout.write(f"Loaded {total} records. Starting batched import (batch_size={batch_size})...")

        imported = 0
        skipped = 0
        errors = []

        for start in range(0, total, batch_size):
            batch = items[start:start + batch_size]
            with transaction.atomic():
                for idx, obj in enumerate(batch):
                    try:
                        ok = self._import_one(obj)
                        if ok:
                            imported += 1
                        else:
                            skipped += 1
                    except Exception as exc:
                        skipped += 1
                        if len(errors) < 25:
                            errors.append(f"idx={start + idx} ({obj.get('name')}): {exc}")
            self.stdout.write(f"  Batch {min(start + batch_size, total)} / {total} (imported={imported}, skipped={skipped})")

        self.stdout.write(self.style.SUCCESS(
            f"DONE! Total={total}, Imported/Updated={imported}, Skipped/Failed={skipped}"
        ))
        for e in errors:
            self.stdout.write(self.style.WARNING(f"  WARN: {e}"))

    def _import_one(self, data):
        if not isinstance(data, dict):
            return False
        name = _clean_str(data.get('name'))
        if not name:
            return False

        state = _clean_str(data.get('state')) or 'India'
        city = _clean_str(data.get('city')) or 'Unknown'
        raw_slug = _clean_str(data.get('slug'))
        base_slug = (raw_slug or slugify(f"{name}-{city}"))[:480] or 'college'
        canonical_key = (_clean_str(data.get('canonical_key')) or slugify(f"{name}-{city}-{state}") or base_slug)[:490]

        # Ensure unique slug if collision with a different canonical_key
        existing_by_key = College.objects.filter(canonical_key=canonical_key).first()
        if existing_by_key:
            slug = existing_by_key.slug or base_slug
        else:
            slug = base_slug
            suffix = 1
            while College.objects.filter(slug=slug).exists():
                slug = f"{base_slug[:470]}-{suffix}"
                suffix += 1

        phones_split = _split_contacts(data.get('phone'))
        emails_split = _split_contacts(data.get('email'))

        sections = [str(s).strip().lower() for s in (data.get('sections') or []) if _clean_str(s)]
        streams = [str(s).strip()[:100] for s in (data.get('streams') or []) if _clean_str(s)]
        specialties = [str(s).strip()[:120] for s in (data.get('specialties') or []) if _clean_str(s)]
        accreditation = _clean_accreditation(data.get('accreditation'))
        warnings = [str(w).strip() for w in (data.get('data_warnings') or []) if _clean_str(w)]

        scraped_dt = parse_datetime(str(data.get('scraped_at'))) if _clean_str(data.get('scraped_at')) else None

        defaults = {
            'name': name,
            'popular_name': _clean_str(data.get('popular_name')),
            'slug': slug,
            'country': (_clean_str(data.get('country')) or 'India')[:64],
            'state': state[:100],
            'city': city[:100],
            'locality': _clean_str(data.get('locality')),
            'address': _clean_str(data.get('address')),
            'pincode': (_clean_str(data.get('pincode')) or '')[:16] or None,
            'latitude': _to_decimal(data.get('latitude'), 9, 6),
            'longitude': _to_decimal(data.get('longitude'), 9, 6),
            'website': _clean_str(data.get('website')),
            'phone': '; '.join(phones_split) if phones_split else None,
            'email': '; '.join(emails_split) if emails_split else None,
            'sections': sections,
            'streams': streams,
            'specialties': specialties,
            'institution_type': (_clean_str(data.get('institution_type')) or '')[:100] or None,
            'ownership': (_clean_str(data.get('ownership')) or '')[:64] or None,
            'established_year': _to_int(data.get('established_year')),
            'affiliation': _clean_str(data.get('affiliation')),
            'accreditation': accreditation,
            'description': _clean_str(data.get('description')),
            'campus_description': _clean_str(data.get('campus_description')),
            'logo_url': _clean_str(data.get('logo_url')),
            'cover_image_url': _clean_str(data.get('cover_image_url')),
            'highest_package_lpa': _to_decimal(data.get('highest_package_lpa'), 6, 2),
            'average_package_lpa': _to_decimal(data.get('average_package_lpa'), 6, 2),
            'median_package_lpa': _to_decimal(data.get('median_package_lpa'), 6, 2),
            'placement_percent': _to_decimal(data.get('placement_percent'), 5, 2),
            'data_warnings': warnings,
            'scraped_at': scraped_dt,
            'status': 'published',
        }

        college, _ = College.objects.update_or_create(canonical_key=canonical_key, defaults=defaults)

        # Clear child tables on re-import for idempotency
        college.sources.all().delete()
        college.courses.all().delete()
        college.fees.all().delete()
        college.placements.all().delete()
        college.recruiters.all().delete()
        college.cutoffs.all().delete()
        college.rankings.all().delete()
        college.scholarships.all().delete()
        college.important_dates.all().delete()
        college.entrance_exams.all().delete()
        college.faqs.all().delete()
        college.highlights.all().delete()
        college.facilities.all().delete()
        college.contacts.all().delete()
        college.social_links.all().delete()
        college.documents.all().delete()
        college.images.all().delete()

        # Sources (source_url is unique globally)
        for u in (data.get('source_urls') or []):
            su = _clean_str(u)
            if su and not CollegeSource.objects.filter(source_url=su).exists():
                CollegeSource.objects.create(college=college, source_name='collegedekho.com', source_url=su)

        # Courses (deduplicated)
        course_objs, seen_courses = [], set()
        for c in (data.get('courses') or []):
            if not isinstance(c, dict):
                continue
            deg = _clean_str(c.get('degree')) or _clean_str(c.get('display_name'))
            if not deg:
                continue
            spec_val = _clean_str(c.get('specialization')) or ''
            disp_val = _clean_str(c.get('display_name'))
            fee_min_val = _to_int(c.get('fee_min_inr'))
            ckey = (
                re.sub(r'[^a-z0-9]', '', deg.lower()),
                re.sub(r'[^a-z0-9]', '', (spec_val or disp_val or '').lower()),
                fee_min_val,
            )
            if ckey in seen_courses:
                continue
            seen_courses.add(ckey)
            course_objs.append(CollegeCourse(
                college=college,
                degree=deg,
                specialization=spec_val,
                display_name=disp_val,
                level=(_clean_str(c.get('level')) or '')[:128] or None,
                stream=(_clean_str(c.get('stream')) or '')[:128] or None,
                duration=(_clean_str(c.get('duration')) or '')[:128] or None,
                seats=_to_int(c.get('seats')),
                eligibility=_clean_str(c.get('eligibility')),
                exams_accepted=[str(e).strip()[:100] for e in (c.get('exams_accepted') or []) if _clean_str(e)],
                fee_min_inr=_to_int(c.get('fee_min_inr')),
                fee_max_inr=_to_int(c.get('fee_max_inr')),
                fee_period=(_clean_str(c.get('fee_period')) or '')[:64] or None,
                fee_raw_text=_clean_str(c.get('fee_raw_text')),
            ))
        if course_objs:
            CollegeCourse.objects.bulk_create(course_objs)

        # Fees
        fee_objs = []
        for f in (data.get('fees') or []):
            if not isinstance(f, dict):
                continue
            lbl = _clean_str(f.get('label')) or _clean_str(f.get('fee_type'))
            if not lbl:
                continue
            fee_objs.append(CourseFee(
                college=college,
                fee_type=(_clean_str(f.get('fee_type')) or 'other')[:64],
                label=lbl,
                category=(_clean_str(f.get('category')) or 'All')[:255],
                period=(_clean_str(f.get('period')) or '')[:64],
                duration_years=_to_decimal(f.get('duration_years'), 3, 1),
                amount_min_inr=_to_int(f.get('amount_min_inr')),
                amount_max_inr=_to_int(f.get('amount_max_inr')),
                annual_fee_min_inr=_to_int(f.get('annual_fee_min_inr')),
                annual_fee_max_inr=_to_int(f.get('annual_fee_max_inr')),
                total_fee_min_inr=_to_int(f.get('total_fee_min_inr')),
                total_fee_max_inr=_to_int(f.get('total_fee_max_inr')),
                raw_text=_clean_str(f.get('raw_text')),
            ))
        if fee_objs:
            CourseFee.objects.bulk_create(fee_objs)

        # Placements
        pl_objs = []
        for p in (data.get('placements') or []):
            if not isinstance(p, dict):
                continue
            pl_objs.append(CollegePlacement(
                college=college,
                year=(_clean_str(p.get('year')) or '')[:32],
                course=(_clean_str(p.get('course')) or 'Overall')[:100],
                highest_package_lpa=_to_decimal(p.get('highest_package_lpa'), 6, 2),
                average_package_lpa=_to_decimal(p.get('average_package_lpa'), 6, 2),
                median_package_lpa=_to_decimal(p.get('median_package_lpa'), 6, 2),
                placement_percent=_to_decimal(p.get('placement_percent'), 5, 2),
                students_placed=_to_int(p.get('students_placed')),
                recruiters_count=_to_int(p.get('recruiters_count')),
            ))
        if pl_objs:
            CollegePlacement.objects.bulk_create(pl_objs)

        # Recruiters
        rec_objs, seen_rec = [], set()
        for r in (data.get('recruiters') or []):
            rn = _clean_str(r if not isinstance(r, dict) else r.get('company_name') or r.get('name'))
            if rn and rn.lower() not in seen_rec:
                seen_rec.add(rn.lower())
                rec_objs.append(CollegeRecruiter(college=college, company_name=rn))
        if rec_objs:
            CollegeRecruiter.objects.bulk_create(rec_objs)

        # Cutoffs
        ct_objs = []
        for ct in (data.get('cutoffs') or []):
            if not isinstance(ct, dict):
                continue
            cname = _clean_str(ct.get('course'))
            if not cname:
                continue
            ct_objs.append(CollegeCutoff(
                college=college,
                exam=(_clean_str(ct.get('exam')) or 'General')[:255],
                year=_to_int(ct.get('year')),
                round=(_clean_str(ct.get('round')) or '')[:255],
                course=cname,
                quota=(_clean_str(ct.get('quota')) or '')[:128],
                category=(_clean_str(ct.get('category')) or 'General')[:255],
                gender=(_clean_str(ct.get('gender')) or 'Gender-Neutral')[:128],
                opening_rank=_to_decimal(ct.get('opening_rank'), 10, 2),
                closing_rank=_to_decimal(ct.get('closing_rank'), 10, 2),
                metric_type=(_clean_str(ct.get('metric_type')) or 'rank')[:64],
                metric_label=_clean_str(ct.get('metric_label')),
            ))
        if ct_objs:
            CollegeCutoff.objects.bulk_create(ct_objs)

        # Rankings
        rk_objs = []
        for rk in (data.get('rankings') or []):
            if not isinstance(rk, dict):
                continue
            rnum = _to_int(rk.get('rank'))
            ag = _clean_str(rk.get('agency'))
            if ag and rnum is not None:
                rk_objs.append(CollegeRanking(
                    college=college,
                    agency=ag[:100],
                    year=_to_int(rk.get('year')),
                    category=(_clean_str(rk.get('category')) or '')[:100],
                    rank=rnum,
                ))
        if rk_objs:
            CollegeRanking.objects.bulk_create(rk_objs)

        # Scholarships
        sc_objs = []
        for sc in (data.get('scholarships') or []):
            if not isinstance(sc, dict):
                continue
            sname = _clean_str(sc.get('name'))
            if sname:
                sc_objs.append(CollegeScholarship(
                    college=college,
                    name=sname,
                    amount_raw=_clean_str(sc.get('amount_raw')),
                    eligibility=_clean_str(sc.get('eligibility')),
                    details=_clean_str(sc.get('details')),
                ))
        if sc_objs:
            CollegeScholarship.objects.bulk_create(sc_objs)

        # Important Dates (deduplicated)
        dt_objs, seen_dt = [], set()
        for dt in (data.get('important_dates') or []):
            if not isinstance(dt, dict):
                continue
            ev = _clean_str(dt.get('event'))
            dtxt = _clean_str(dt.get('date_text')) or ''
            if not ev:
                continue
            ex_v = (_clean_str(dt.get('exam')) or '')[:100] or None
            key = (ev.lower(), dtxt.lower(), (ex_v or '').lower())
            if key in seen_dt:
                continue
            seen_dt.add(key)
            dt_objs.append(CollegeImportantDate(
                college=college,
                date_type=(_clean_str(dt.get('date_type')) or '')[:32] or None,
                event=ev,
                date_text=dtxt,
                year=_to_int(dt.get('year')),
                course=_clean_str(dt.get('course')),
                exam=ex_v,
                status=(_clean_str(dt.get('status')) or '')[:32] or None,
                heading=_clean_str(dt.get('heading')),
            ))
        if dt_objs:
            CollegeImportantDate.objects.bulk_create(dt_objs)

        # Entrance Exams (deduplicated)
        ex_objs, seen_ex = [], set()
        for ex in (data.get('entrance_exams') or []):
            if isinstance(ex, dict):
                ename = (_clean_str(ex.get('exam')) or '')[:100]
                if not ename:
                    continue
                dates = ex.get('dates') or []
                if dates and isinstance(dates, list):
                    for d in dates:
                        ev = _clean_str(d.get('event')) if isinstance(d, dict) else None
                        dt = _clean_str(d.get('date_text')) if isinstance(d, dict) else None
                        key = (ename.lower(), (ev or '').lower(), (dt or '').lower())
                        if key not in seen_ex:
                            seen_ex.add(key)
                            ex_objs.append(CollegeEntranceExam(college=college, exam=ename, event=ev, date_text=dt))
                else:
                    key = (ename.lower(), '', '')
                    if key not in seen_ex:
                        seen_ex.add(key)
                        ex_objs.append(CollegeEntranceExam(college=college, exam=ename))
            elif _clean_str(ex):
                ename = _clean_str(ex)[:100]
                key = (ename.lower(), '', '')
                if key not in seen_ex:
                    seen_ex.add(key)
                    ex_objs.append(CollegeEntranceExam(college=college, exam=ename))
        if ex_objs:
            CollegeEntranceExam.objects.bulk_create(ex_objs)

        # FAQs
        fq_objs = []
        for fq in (data.get('faqs') or []):
            if not isinstance(fq, dict):
                continue
            q, a = _clean_str(fq.get('question')), _clean_str(fq.get('answer'))
            if q and a:
                fq_objs.append(CollegeFAQ(college=college, question=q, answer=a))
        if fq_objs:
            CollegeFAQ.objects.bulk_create(fq_objs)

        # Highlights
        hl_objs = []
        for hl in (data.get('highlights') or []):
            if not isinstance(hl, dict):
                continue
            lbl, val = _clean_str(hl.get('label')), _clean_str(hl.get('value'))
            if lbl and val:
                hl_objs.append(CollegeHighlight(college=college, label=lbl, value=val))
        if hl_objs:
            CollegeHighlight.objects.bulk_create(hl_objs)

        # Facilities
        fac_objs = []
        for fac in (data.get('facilities') or []):
            if isinstance(fac, dict):
                fn = _clean_str(fac.get('facility'))
                if fn:
                    fac_objs.append(CollegeFacility(college=college, facility=fn, description=_clean_str(fac.get('description'))))
            elif _clean_str(fac):
                fac_objs.append(CollegeFacility(college=college, facility=_clean_str(fac)))
        if fac_objs:
            CollegeFacility.objects.bulk_create(fac_objs)

        # Contacts (split ; values + contacts[])
        con_objs, seen_con = [], set()
        for p in phones_split:
            if ('phone', p) not in seen_con:
                seen_con.add(('phone', p))
                con_objs.append(CollegeContact(college=college, type='phone', value=p, role='general'))
        for em in emails_split:
            if ('email', em) not in seen_con:
                seen_con.add(('email', em))
                con_objs.append(CollegeContact(college=college, type='email', value=em, role='general'))
        for ct in (data.get('contacts') or []):
            if not isinstance(ct, dict):
                continue
            ctype = (_clean_str(ct.get('type')) or 'phone')[:16]
            for val in _split_contacts(ct.get('value')):
                if (ctype, val) not in seen_con:
                    seen_con.add((ctype, val))
                    con_objs.append(CollegeContact(
                        college=college,
                        type=ctype,
                        value=val,
                        role=(_clean_str(ct.get('role')) or 'general')[:64],
                        source=_clean_str(ct.get('source')),
                    ))
        if con_objs:
            CollegeContact.objects.bulk_create(con_objs)

        # Social links (dict or list)
        sl_objs = []
        raw_sl = data.get('social_links')
        if isinstance(raw_sl, dict):
            for plat, url in raw_sl.items():
                u = _clean_str(url)
                if u:
                    sl_objs.append(CollegeSocialLink(college=college, platform=str(plat)[:32], url=u))
        elif isinstance(raw_sl, list):
            for sl in raw_sl:
                if isinstance(sl, dict) and _clean_str(sl.get('url')):
                    sl_objs.append(CollegeSocialLink(
                        college=college,
                        platform=(_clean_str(sl.get('platform')) or 'website')[:32],
                        url=_clean_str(sl.get('url')),
                    ))
        if sl_objs:
            CollegeSocialLink.objects.bulk_create(sl_objs)

        # Documents
        doc_objs = []
        for doc in (data.get('documents') or []):
            if not isinstance(doc, dict):
                continue
            u = _clean_str(doc.get('url'))
            if u:
                doc_objs.append(CollegeDocument(college=college, title=_clean_str(doc.get('title')), url=u))
        if doc_objs:
            CollegeDocument.objects.bulk_create(doc_objs)

        # Images
        img_objs = []
        for img in (data.get('images') or []):
            if isinstance(img, dict):
                u = _clean_str(img.get('url'))
                if u:
                    img_objs.append(CollegeImage(college=college, kind=(_clean_str(img.get('kind')) or 'gallery')[:32], url=u))
        if img_objs:
            CollegeImage.objects.bulk_create(img_objs)

        return True
