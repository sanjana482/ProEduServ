import csv
import io
import json
import re
import zipfile
from django.db import transaction
from django.utils.dateparse import parse_datetime
from django.utils.text import slugify
from .models import (
    StateMaster,
    CityMaster,
    UniversityMaster,
    InstituteTypeMaster,
    EntranceExamMaster,
    SpecializationMaster,
    FacilityMaster,
    Institution,
    InstitutionCategory,
    InstitutionAccreditation,
    InstitutionFacility,
    Media,
    Course,
    CourseFee,
    CourseExam,
    CutoffRecord,
    PlacementRecord,
    Recruiter,
    RankingRecord,
    Scholarship,
    ReviewSummary,
    SchoolProfile,
)


def _parse_int(val, default=0):
    if val is None or val == "":
        return default
    if isinstance(val, (int, float)):
        return int(val)
    nums = re.findall(r"\d+", str(val).replace(",", ""))
    return int(nums[0]) if nums else default


def _parse_float(val, default=None):
    if val is None or val == "":
        return default
    if isinstance(val, (int, float)):
        return float(val)
    m = re.search(r"\d+(?:\.\d+)?", str(val).replace(",", ""))
    return float(m.group(0)) if m else default


def _parse_rupees_from_text(text):
    if not text:
        return 0
    s = str(text).strip()
    m = re.search(r"(\d+(?:\.\d+)?)\s*(lakh|lakhs|l|cr|crore|k)\b", s, re.I)
    if m:
        num = float(m.group(1))
        unit = m.group(2).lower()
        if unit in ("l", "lakh", "lakhs"):
            return int(num * 100000)
        if unit in ("cr", "crore"):
            return int(num * 10000000)
        if unit == "k":
            return int(num * 1000)
    return _parse_int(s, 0)


def _clean_ownership_and_type(raw_ownership, raw_type):
    own_raw = (raw_ownership or "").strip()
    type_raw = (raw_type or "").strip()
    combined = f"{own_raw} {type_raw}".lower()

    if "deemed" in combined:
        ownership = "Deemed"
    elif "aided" in combined:
        ownership = "Government-Aided"
    elif "govt" in combined or "government" in combined or "public" in combined:
        ownership = "Government"
    else:
        ownership = "Private"

    tlow = type_raw.lower()
    if "national importance" in tlow:
        inst_type = "Institute of National Importance"
    elif "deemed" in tlow:
        inst_type = "Deemed University"
    elif "university" in tlow:
        inst_type = "University"
    elif "institute" in tlow:
        inst_type = "Institute"
    else:
        inst_type = "College"

    return ownership, inst_type


def _normalize_accreditation(raw):
    s = re.sub(r"\s+", " ", (raw or "").strip())
    s = re.sub(r"\bgovt\.?\s+of\b", "Government of", s, flags=re.I)
    return s


def _split_multi(val):
    if not val:
        return []
    if isinstance(val, list):
        items = val
    else:
        items = re.split(r"[;|,]", str(val))
    out = []
    seen = set()
    for item in items:
        s = str(item).strip()
        if s and s not in seen:
            seen.add(s)
            out.append(s)
    return out


def _trim_about(text, limit=2400):
    s = re.sub(r"\s+", " ", (text or "").strip())
    if len(s) <= limit:
        return s
    return s[: limit - 3].rsplit(" ", 1)[0] + "..."


def _clean_address(addr):
    s = (addr or "").strip().strip("'\"")
    s = re.sub(r"\s*rn([A-Z])", r", \1", s)
    return re.sub(r"\s+", " ", s).strip()[:500]


def _extract_profile_highlights(data: dict):
    about_text = ""
    placements_about = ""
    campus_about = ""
    scholarships_about = ""
    hostel_fees_text = ""
    faculty_list = []
    exam_eligibility_rows = []

    pages = data.get("detail_pages") or []
    if isinstance(pages, list):
        for pg in pages:
            if not isinstance(pg, dict):
                continue
            kind = str(pg.get("kind") or "").lower()
            for sec in pg.get("sections") or []:
                if not isinstance(sec, dict):
                    continue
                h = str(sec.get("heading") or "").strip()
                t = re.sub(r"\s+", " ", str(sec.get("text") or "")).strip()
                if not t:
                    continue
                h_low = h.lower()
                if kind == "overview" and h_low.startswith("about ") and not about_text and "mba" not in h_low and "bba" not in h_low:
                    about_text = t
                elif (h_low.endswith("placements") or "placement record" in h_low) and not placements_about:
                    placements_about = t
                elif ("campus facilities and infrastructure" in h_low or h_low.endswith("campus")) and not campus_about:
                    campus_about = t
                elif h_low.endswith("scholarships") and not scholarships_about:
                    scholarships_about = t
                elif "hostel fees" in h_low and not hostel_fees_text:
                    hostel_fees_text = t
                elif h_low.endswith("faculty") and not faculty_list:
                    raw_fac = [re.sub(r"\s+", " ", f).strip() for f in re.split(r"[;|\n]", t) if f.strip()]
                    faculty_list = [f for f in raw_fac if 2 < len(f) < 80][:20]

            if kind in ("admission", "overview"):
                for tbl in pg.get("tables") or []:
                    if not isinstance(tbl, dict):
                        continue
                    headers = [str(x).lower() for x in (tbl.get("headers") or [])]
                    if any("degree" in x for x in headers) and any("exam" in x for x in headers):
                        for row in tbl.get("rows") or []:
                            if isinstance(row, list) and len(row) >= 3:
                                exam_eligibility_rows.append({
                                    "degree": str(row[0]).strip(),
                                    "eligibility": str(row[1]).strip(),
                                    "exams": str(row[2]).strip(),
                                })
                        if exam_eligibility_rows:
                            break

    if not about_text:
        about_text = data.get("description") or ""

    highlights = {}
    if placements_about:
        highlights["placements_about"] = _trim_about(placements_about, 1600)
    if campus_about:
        highlights["campus_about"] = _trim_about(campus_about, 1400)
    if scholarships_about:
        highlights["scholarships_about"] = _trim_about(scholarships_about, 1400)
    if hostel_fees_text:
        highlights["hostel_fees_text"] = _trim_about(hostel_fees_text, 800)
    if faculty_list:
        highlights["faculty_list"] = faculty_list
    if exam_eligibility_rows:
        # Dedupe by degree
        seen_deg = set()
        deduped = []
        for r in exam_eligibility_rows:
            k = r["degree"].lower()
            if k not in seen_deg:
                seen_deg.add(k)
                deduped.append(r)
        highlights["exam_eligibility_rows"] = deduped[:20]

    return _trim_about(about_text, 2400), highlights


def _ensure_state_city(state_name, city_name):
    state_obj = None
    city_obj = None
    if state_name:
        sname = re.sub(r"\s+", " ", state_name.strip())[:100]
        state_obj, _ = StateMaster.objects.get_or_create(
            slug=slugify(sname)[:115], defaults={"name": sname}
        )
        if city_name:
            cname = re.sub(r"\s+", " ", city_name.strip())[:100]
            city_obj, _ = CityMaster.objects.get_or_create(
                state=state_obj, slug=slugify(cname)[:115], defaults={"name": cname}
            )
    return state_obj, city_obj


def _is_colleges_zip_schema(obj: dict) -> bool:
    return (
        "institution_category" in obj
        or "cover_image_url" in obj
        or ("extra" in obj and isinstance(obj.get("extra"), dict) and "courses" in obj)
    )


def import_colleges_zip_object(data: dict, category_override="auto"):
    name = (data.get("name") or "").strip()
    if not name:
        raise ValueError("Missing 'name' in JSON object.")

    raw_cats = [c.lower() for c in _split_multi(data.get("institution_category"))]
    cats = []
    for c in raw_cats:
        if "engineering" in c and "engineering" not in cats:
            cats.append("engineering")
        elif ("management" in c or "mba" in c) and "management" not in cats:
            cats.append("management")
        elif ("boarding" in c or "school" in c) and "boarding" not in cats:
            cats.append("boarding")
    if category_override and category_override != "auto":
        if category_override not in cats:
            cats.insert(0, category_override)
        primary_cat = category_override
    else:
        if not cats:
            cats = ["engineering"]
        primary_cat = cats[0]

    state_name = (data.get("state") or "India").strip()
    city_name = (data.get("city") or "").strip()
    state_obj, city_obj = _ensure_state_city(state_name, city_name)

    ownership, inst_type = _clean_ownership_and_type(data.get("ownership"), data.get("institution_type"))
    InstituteTypeMaster.objects.get_or_create(name=inst_type)

    aff_list = _split_multi(data.get("affiliation"))
    university_obj = None
    if aff_list:
        uname = re.sub(r"\s+", " ", aff_list[0])[:220]
        uslug = slugify(uname)[:235]
        if uslug:
            university_obj, _ = UniversityMaster.objects.get_or_create(
                slug=uslug, defaults={"name": uname}
            )

    extra = data.get("extra") or {}
    facts = extra.get("facts") or {}

    est_year = _parse_int(data.get("established_year") or facts.get("Established"), 2000)
    if est_year < 1800 or est_year > 2030:
        est_year = 2000

    phones = _split_multi(data.get("phone"))
    emails = _split_multi(data.get("email"))

    gallery_urls = [str(u).strip() for u in (data.get("image_urls") or []) if str(u).strip()][:8]
    cover_url = (data.get("cover_image_url") or (gallery_urls[0] if gallery_urls else "")).strip()
    logo_url = (data.get("logo_url") or "").strip()

    source_url = (data.get("source_url") or "")[:1000]
    base_slug = slugify(f"{name}-{city_name}")[:220] or slugify(name)[:220]

    # Dedupe by source_url first if present, else slug
    existing = Institution.objects.filter(source_url=source_url).first() if source_url else None
    if existing:
        base_slug = existing.slug

    scraped_dt = parse_datetime(str(data.get("scraped_at") or "")) if data.get("scraped_at") else None

    about_full, prof_highlights = _extract_profile_highlights(data)

    defaults = {
        "name": name[:280],
        "source_url": source_url,
        "last_scraped_at": scraped_dt,
        "category": primary_cat,
        "ownership": ownership,
        "institute_type": inst_type,
        "is_autonomous": "autonomous" in str(data.get("institution_type") or "").lower(),
        "est_year": est_year,
        "university": university_obj,
        "country": (data.get("country") or "India")[:80],
        "state_ref": state_obj,
        "city_ref": city_obj,
        "state": state_name[:120],
        "city": city_name[:120],
        "locality": (data.get("locality") or "")[:180],
        "address": _clean_address(data.get("address")),
        "pincode": str(data.get("pincode") or "")[:20],
        "website": (data.get("website") or "")[:500],
        "phone": (phones[0] if phones else "")[:80],
        "phones": phones,
        "email": (emails[0] if emails else "")[:240],
        "emails": emails,
        "short_about": about_full,
        "profile_highlights": prof_highlights,
        "logo_url": logo_url[:1000],
        "cover_image_url": cover_url[:1000],
        "verified": True,
        "admission_status": "open",
    }

    inst, created = Institution.objects.update_or_create(slug=base_slug, defaults=defaults)

    # 1. Categories M2M
    InstitutionCategory.objects.filter(institution=inst).delete()
    for cat in cats:
        InstitutionCategory.objects.get_or_create(institution=inst, category=cat)

    # 2. Accreditations (split on ; and normalize)
    acc_list = _split_multi(data.get("accreditation"))
    if acc_list:
        InstitutionAccreditation.objects.filter(institution=inst).delete()
        for raw_acc in acc_list:
            norm = _normalize_accreditation(raw_acc)
            if not norm:
                continue
            parts = norm.split(" ", 1)
            body = parts[0][:120]
            grade = parts[1][:40] if len(parts) > 1 and len(parts[1]) <= 12 else ""
            if not grade:
                body = norm[:120]
            InstitutionAccreditation.objects.get_or_create(institution=inst, body=body, grade=grade)

    # 3. Facilities M2M
    fac_list = _split_multi(data.get("facilities"))
    if fac_list:
        InstitutionFacility.objects.filter(institution=inst).delete()
        for fname in fac_list[:40]:
            f_clean = re.sub(r"\s+", " ", fname).strip()[:120]
            fobj = FacilityMaster.objects.filter(name__iexact=f_clean).first()
            if not fobj:
                fobj = FacilityMaster.objects.create(name=f_clean)
            InstitutionFacility.objects.get_or_create(institution=inst, facility=fobj)

    # 4. Media (max 8 curated gallery URLs)
    Media.objects.filter(institution=inst).delete()
    if logo_url:
        Media.objects.create(institution=inst, media_type="logo", url=logo_url[:1000])
    if cover_url:
        Media.objects.create(institution=inst, media_type="cover", url=cover_url[:1000])
    for img in gallery_urls[:8]:
        Media.objects.create(institution=inst, media_type="gallery", url=img[:1000])

    # 5. Courses, CourseFees, CourseExams (merge duplicates like "M.B.A." & "Master of Business Administration ( MBA )")
    courses_added = 0
    courses_list = data.get("courses") or []
    if courses_list:
        Course.objects.filter(institution=inst).delete()
        merged_courses = {}
        for c in courses_list:
            if not isinstance(c, dict):
                continue
            cname = (c.get("name") or "").strip()
            degree = (c.get("degree") or cname or "Program").strip()[:100]
            raw_spec = (c.get("specialization") or "").strip()
            spec = (raw_spec or cname or "General").strip()[:200]
            norm_deg = re.sub(r"[^a-z0-9]", "", degree.lower())
            norm_spec = re.sub(r"\s+", " ", (raw_spec or "general").lower())
            key = (norm_deg, norm_spec)
            if key not in merged_courses:
                merged_courses[key] = dict(c)
                merged_courses[key]["_spec"] = spec
                merged_courses[key]["_degree"] = degree
                merged_courses[key]["_cname"] = cname
            else:
                prev = merged_courses[key]
                if not prev.get("eligibility") and c.get("eligibility"):
                    prev["eligibility"] = c["eligibility"]
                if not prev.get("fees") and c.get("fees"):
                    prev["fees"] = c["fees"]
                if not prev.get("exams") and c.get("exams"):
                    prev["exams"] = c["exams"]
                if not prev.get("seats") and c.get("seats"):
                    prev["seats"] = c["seats"]

        for item in merged_courses.values():
            cname = item["_cname"]
            degree = item["_degree"]
            spec = item["_spec"]
            if not SpecializationMaster.objects.filter(name__iexact=spec[:180]).exists():
                SpecializationMaster.objects.create(name=spec[:180])

            fees_text = str(item.get("fees") or "").strip()
            fee_val = _parse_rupees_from_text(fees_text)
            period_status = str(item.get("fee_period_status") or "").lower()
            unreliable = "not stated reliably" in period_status or not item.get("fee_period")

            course_obj = Course.objects.create(
                institution=inst,
                name=cname[:240],
                degree=degree,
                level=(item.get("level") or "UG")[:40],
                stream=(item.get("stream") or primary_cat.title())[:60],
                specialization=spec,
                duration=(item.get("duration") or "4 Years")[:60],
                seats=_parse_int(item.get("seats"), None) if item.get("seats") else None,
                eligibility=str(item.get("eligibility") or "")[:800],
                annual_fee=fee_val,
                fee_period_unreliable=unreliable,
            )
            if fee_val > 0 or fees_text:
                CourseFee.objects.create(
                    course=course_obj,
                    amount=fee_val,
                    amount_text=fees_text[:120],
                    fee_type="total",
                    period=(item.get("fee_period") or "annual")[:40],
                    fee_period_unreliable=unreliable,
                )

            for ex in (item.get("exams") if isinstance(item.get("exams"), list) else [])[:10]:
                ex_name = re.sub(r"\s+", " ", str(ex)).strip()[:100]
                if ex_name:
                    ex_obj = EntranceExamMaster.objects.filter(name__iexact=ex_name).first()
                    if not ex_obj:
                        ex_obj = EntranceExamMaster.objects.create(name=ex_name)
                    CourseExam.objects.get_or_create(course=course_obj, exam=ex_obj)

            courses_added += 1

    # 6. Placements & Recruiters (with source_url for conflict tracking)
    p_raw = data.get("placements") or []
    p_list = p_raw if isinstance(p_raw, list) else ([p_raw] if isinstance(p_raw, dict) else [])
    if p_list:
        PlacementRecord.objects.filter(institution=inst).delete()
        Recruiter.objects.filter(institution=inst).delete()
        seen_rec = set()
        for p in p_list:
            if not isinstance(p, dict):
                continue
            PlacementRecord.objects.create(
                institution=inst,
                year=str(p.get("year") or "2024")[:20],
                course_name=str(p.get("course") or p.get("course_name") or "")[:120],
                placement_percent=_parse_float(p.get("placement_percent")),
                students_placed=_parse_int(p.get("students_placed"), None) if p.get("students_placed") is not None else None,
                highest_package_lpa=_parse_float(p.get("highest_package_lpa") or p.get("highest_package")),
                average_package_lpa=_parse_float(p.get("average_package_lpa") or p.get("average_package")),
                median_package_lpa=_parse_float(p.get("median_package_lpa") or p.get("median_package")),
                recruiters_count=_parse_int(p.get("recruiters_count"), None) if p.get("recruiters_count") is not None else None,
                source_url=(p.get("source_url") or source_url)[:1000],
            )
            for rec in (p.get("recruiters") or p.get("top_recruiters") or [])[:40]:
                rname = str(rec).strip()[:140]
                if rname and rname not in seen_rec:
                    seen_rec.add(rname)
                    Recruiter.objects.get_or_create(institution=inst, company=rname)

    # 7. Cutoffs (from extra.cutoffs)
    cutoffs_list = extra.get("cutoffs") or []
    if isinstance(cutoffs_list, list) and cutoffs_list:
        CutoffRecord.objects.filter(institution=inst).delete()
        for cblk in cutoffs_list[:10]:
            if not isinstance(cblk, dict):
                continue
            title = str(cblk.get("title") or "")
            exam_name = "JEE Main" if "jee" in title.lower() else ("KCET" if "kcet" in title.lower() else ("COMEDK" if "comedk" in title.lower() else ("CAT" if "cat" in title.lower() else title[:80])))
            ex_obj = None
            if exam_name:
                ex_obj = EntranceExamMaster.objects.filter(name__iexact=exam_name).first()
                if not ex_obj:
                    ex_obj = EntranceExamMaster.objects.create(name=exam_name)
            for row in (cblk.get("rows") or [])[:40]:
                if not isinstance(row, dict):
                    continue
                vals = list(row.values())
                course_n = str(row.get("Courses") or row.get("Course") or (vals[0] if vals else "Program"))[:200]
                closing = str(vals[-1] if vals else "")[:40]
                CutoffRecord.objects.create(
                    institution=inst,
                    exam=ex_obj,
                    exam_name=exam_name[:100],
                    course_name=course_n,
                    round=title[:80] or "Final",
                    quota_or_category="General",
                    closing_rank=closing,
                    year="2025",
                )

    # 8. Rankings
    rankings_list = extra.get("rankings") or []
    if isinstance(rankings_list, list) and rankings_list:
        RankingRecord.objects.filter(institution=inst).delete()
        for r in rankings_list[:20]:
            if not isinstance(r, dict):
                continue
            RankingRecord.objects.create(
                institution=inst,
                agency=str(r.get("agency") or "Ranking").strip()[:100],
                category=str(r.get("category") or "Overall")[:120],
                rank=_parse_int(r.get("rank"), None) if r.get("rank") is not None else None,
                year=str(r.get("year") or "2025")[:20],
            )

    # 9. Scholarships
    sch_list = extra.get("scholarships") or []
    if isinstance(sch_list, list) and sch_list:
        Scholarship.objects.filter(institution=inst).delete()
        for s in sch_list[:20]:
            if isinstance(s, dict):
                sname = (s.get("name") or s.get("title") or "Scholarship").strip()[:280]
                Scholarship.objects.create(
                    institution=inst,
                    name=sname,
                    amount=str(s.get("amount") or s.get("benefit") or "")[:160],
                    eligibility=str(s.get("eligibility") or "")[:1000],
                )
            elif isinstance(s, str) and s.strip():
                Scholarship.objects.create(institution=inst, name=s.strip()[:280])

    # 10. Reviews Summary
    overall_rating = _parse_float(facts.get("Rating") or data.get("rating"), 4.3)
    if overall_rating > 5:
        overall_rating = 4.3
    ReviewSummary.objects.update_or_create(
        institution=inst,
        defaults={
            "overall": round(overall_rating, 1),
            "count": _parse_int(facts.get("Reviews") or data.get("reviews"), 0),
        },
    )

    return created, courses_added


def import_boarding_json_object(data: dict):
    name = (data.get("name") or "").strip()
    if not name:
        raise ValueError("Missing 'name'")
    slug = (data.get("slug") or slugify(f"{name}-{data.get('city', '')}"))[:240]
    state_name = (data.get("state") or "India").strip()
    city_name = (data.get("city") or "").strip()
    state_obj, city_obj = _ensure_state_city(state_name, city_name)

    est_raw = str(data.get("established") or "")
    m_est = re.search(r"(18|19|20)\d{2}", est_raw)
    est_year = int(m_est.group(0)) if m_est else 2000

    inst, created = Institution.objects.update_or_create(
        slug=slug,
        defaults={
            "name": name[:280],
            "category": "boarding",
            "ownership": "Private",
            "institute_type": "Residential School",
            "est_year": est_year,
            "country": "India",
            "state_ref": state_obj,
            "city_ref": city_obj,
            "state": state_name[:120],
            "city": city_name[:120],
            "locality": (data.get("area") or "")[:180],
            "address": (data.get("address") or "")[:500],
            "phone": (data.get("phone") or "")[:80],
            "website": (data.get("website") or "")[:500],
            "short_about": _trim_about(data.get("about") or "", 300),
            "cover_image_url": (data.get("image_url") or "")[:1000],
            "is_featured": bool(data.get("isFeatured", False)),
            "is_recommended": bool(data.get("isRecommended", False)),
            "top_rated": bool(data.get("topRated", False)),
            "admission_status": (data.get("admission_status") or "open")[:20]
            if (data.get("admission_status") or "open") in ("open", "closing_soon", "closed", "coming_soon")
            else "open",
        },
    )
    InstitutionCategory.objects.get_or_create(institution=inst, category="boarding")

    gender_raw = data.get("gender") or "Co-ed"
    if gender_raw not in ("Co-ed", "Boys", "Girls"):
        gender_raw = "Co-ed"
    fee_val = int(data.get("fee") or 0)
    SchoolProfile.objects.update_or_create(
        institution=inst,
        defaults={
            "board": (data.get("board") or "CBSE")[:60],
            "class_range": (data.get("grades") or "Class 1 - 12")[:80],
            "boarding_type": "Full Residential",
            "gender": gender_raw,
            "fee_per_year": fee_val,
            "fee_min": int(data.get("feeMin") or fee_val or 0),
            "fee_max": int(data.get("feeMax") or fee_val or 0),
            "student_teacher_ratio": (str(data.get("ratio") or ""))[:20],
        },
    )
    ReviewSummary.objects.update_or_create(
        institution=inst,
        defaults={
            "overall": round(float(data.get("rating") or 4.5), 1),
            "count": int(data.get("reviews") or 0),
        },
    )
    for fname in (data.get("facilities") or [])[:30]:
        if fname:
            f_clean = re.sub(r"\s+", " ", str(fname)).strip()[:120]
            fobj = FacilityMaster.objects.filter(name__iexact=f_clean).first()
            if not fobj:
                fobj = FacilityMaster.objects.create(name=f_clean)
            InstitutionFacility.objects.get_or_create(institution=inst, facility=fobj)

    return created, 0


def _import_json_payload(payload, category_override="auto"):
    items = payload if isinstance(payload, list) else [payload]
    created_total = 0
    updated_total = 0
    courses_total = 0
    with transaction.atomic():
        for obj in items:
            if not isinstance(obj, dict):
                continue
            if _is_colleges_zip_schema(obj):
                created, c_added = import_colleges_zip_object(obj, category_override=category_override)
            elif obj.get("board") or category_override == "boarding":
                created, c_added = import_boarding_json_object(obj)
            else:
                created, c_added = import_colleges_zip_object(obj, category_override=category_override)
            if created:
                created_total += 1
            else:
                updated_total += 1
            courses_total += c_added
    return created_total, updated_total, courses_total


def import_json_file(file_obj, category_override="auto"):
    raw_text = file_obj.read().decode("utf-8-sig", errors="replace").strip()
    try:
        payload = json.loads(raw_text)
    except json.JSONDecodeError:
        payload = [json.loads(line) for line in raw_text.splitlines() if line.strip()]
    return _import_json_payload(payload, category_override=category_override)


def import_zip_file(file_obj, category_override="auto"):
    created_total = 0
    updated_total = 0
    courses_total = 0
    with zipfile.ZipFile(file_obj) as zf:
        for name in zf.namelist():
            if not name.lower().endswith(".json") or name.startswith("__MACOSX"):
                continue
            raw_text = zf.read(name).decode("utf-8-sig", errors="replace")
            payload = json.loads(raw_text)
            c, u, crs = _import_json_payload(payload, category_override=category_override)
            created_total += c
            updated_total += u
            courses_total += crs
    return created_total, updated_total, courses_total


def import_csv_file(file_obj, category_override="auto"):
    text = file_obj.read().decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    created_total = 0
    updated_total = 0
    courses_total = 0
    with transaction.atomic():
        for row in reader:
            name = (row.get("name") or row.get("Name") or "").strip()
            if not name:
                continue
            cat = category_override if category_override != "auto" else (row.get("category") or "engineering").strip().lower()
            obj = {
                "name": name,
                "institution_category": [cat],
                "state": row.get("state") or "India",
                "city": row.get("city") or "",
                "locality": row.get("area") or "",
                "address": row.get("address") or "",
                "ownership": row.get("ownership") or "Private",
                "institution_type": row.get("institute_type") or "College",
                "established_year": row.get("established_year") or 2000,
                "description": row.get("short_description") or "",
                "cover_image_url": row.get("image_url") or "",
                "facilities": _split_multi(row.get("facilities")),
                "accreditation": row.get("accreditations") or "",
                "courses": [
                    {
                        "degree": row.get("degree") or "B.Tech",
                        "specialization": row.get("branch") or "General",
                        "fees": row.get("annual_fee") or "",
                        "exams": _split_multi(row.get("exams")),
                    }
                ]
                if (row.get("annual_fee") or row.get("branch"))
                else [],
            }
            created, c_added = import_colleges_zip_object(obj, category_override=cat)
            if created:
                created_total += 1
            else:
                updated_total += 1
            courses_total += c_added
    return created_total, updated_total, courses_total
