import csv
from django.contrib import admin, messages
from django.http import HttpResponse
from django.shortcuts import render
from django.urls import path
from .importer import import_csv_file, import_json_file, import_zip_file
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
    AdmissionEvent,
    SchoolProfile,
    Enquiry,
    Review,
)


class CategoryInline(admin.TabularInline):
    model = InstitutionCategory
    extra = 0


class AccreditationInline(admin.TabularInline):
    model = InstitutionAccreditation
    extra = 0


class CourseInline(admin.TabularInline):
    model = Course
    extra = 0


class PlacementInline(admin.TabularInline):
    model = PlacementRecord
    extra = 0


class RecruiterInline(admin.TabularInline):
    model = Recruiter
    extra = 0


class CutoffInline(admin.TabularInline):
    model = CutoffRecord
    extra = 0


class RankingInline(admin.TabularInline):
    model = RankingRecord
    extra = 0


class ScholarshipInline(admin.TabularInline):
    model = Scholarship
    extra = 0


class MediaInline(admin.TabularInline):
    model = Media
    extra = 0


class AdmissionEventInline(admin.TabularInline):
    model = AdmissionEvent
    extra = 0


class SchoolProfileInline(admin.StackedInline):
    model = SchoolProfile
    extra = 0


class ReviewSummaryInline(admin.StackedInline):
    model = ReviewSummary
    extra = 0


@admin.register(Institution)
class InstitutionAdmin(admin.ModelAdmin):
    change_list_template = "admin/institutions/institution/change_list.html"

    list_display = (
        "name",
        "category",
        "city",
        "state",
        "ownership",
        "institute_type",
        "is_featured",
        "admission_status",
    )
    list_filter = ("category", "ownership", "state", "is_featured", "admission_status")
    search_fields = ("name", "city", "state", "locality", "institute_type")
    prepopulated_fields = {"slug": ("name", "city")}
    inlines = [
        CategoryInline,
        AccreditationInline,
        CourseInline,
        PlacementInline,
        RecruiterInline,
        CutoffInline,
        RankingInline,
        ScholarshipInline,
        MediaInline,
        AdmissionEventInline,
        ReviewSummaryInline,
        SchoolProfileInline,
    ]

    def get_urls(self):
        urls = super().get_urls()
        custom_urls = [
            path(
                "bulk-import/",
                self.admin_site.admin_view(self.bulk_import_view),
                name="institutions_institution_bulk_import",
            ),
            path(
                "sample-csv/",
                self.admin_site.admin_view(self.sample_csv_view),
                name="institutions_institution_sample_csv",
            ),
        ]
        return custom_urls + urls

    def sample_csv_view(self, request):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="proeduserv_sample_import.csv"'
        writer = csv.writer(response)
        writer.writerow([
            "name", "category", "state", "city", "area", "address",
            "ownership", "institute_type", "established_year", "rating",
            "reviews_count", "board", "gender", "boarding_type", "class_range",
            "degree", "branch", "annual_fee", "exams", "facilities", "accreditations",
            "image_url", "short_description"
        ])
        writer.writerow([
            "Sample Engineering Institute", "engineering", "Karnataka", "Bengaluru", "Yelahanka",
            "Yelahanka, Bengaluru 560064", "Private", "College", "1999", "4.2",
            "45", "", "Co-ed", "", "", "B.Tech", "Computer Science & Engineering", "180000",
            "KCET;COMEDK", "Library;Labs;Wi-Fi;Sports", "NAAC A+;AICTE", "",
            "Premier engineering institute in Bengaluru."
        ])
        return response

    def bulk_import_view(self, request):
        results = []
        totals = {"files": 0, "created": 0, "updated": 0, "courses": 0, "errors": 0}

        if request.method == "POST":
            uploaded_files = request.FILES.getlist("files")
            category_override = request.POST.get("category", "auto")

            if not uploaded_files:
                messages.error(request, "Please select at least one .json, .jsonl, .zip, or .csv file.")
            else:
                for f in uploaded_files:
                    totals["files"] += 1
                    fname = f.name.lower()
                    try:
                        if fname.endswith(".json") or fname.endswith(".jsonl"):
                            c, u, crs = import_json_file(f, category_override=category_override)
                        elif fname.endswith(".zip"):
                            c, u, crs = import_zip_file(f, category_override=category_override)
                        elif fname.endswith(".csv"):
                            c, u, crs = import_csv_file(f, category_override=category_override)
                        else:
                            raise ValueError("Unsupported format. Only .json, .jsonl, .zip, and .csv are allowed.")

                        totals["created"] += c
                        totals["updated"] += u
                        totals["courses"] += crs
                        results.append({
                            "filename": f.name,
                            "status": "Success",
                            "created": c,
                            "updated": u,
                            "courses": crs,
                            "error": "",
                        })
                    except Exception as exc:
                        totals["errors"] += 1
                        results.append({
                            "filename": f.name,
                            "status": "Error",
                            "created": 0,
                            "updated": 0,
                            "courses": 0,
                            "error": str(exc),
                        })

                if totals["created"] or totals["updated"]:
                    messages.success(
                        request,
                        f"Imported {totals['created']} new and updated {totals['updated']} institutions "
                        f"({totals['courses']} courses) across {totals['files']} file(s)."
                    )

        context = {
            **self.admin_site.each_context(request),
            "title": "Bulk Import Institutions (JSON / JSONL / ZIP / CSV)",
            "opts": self.model._meta,
            "results": results,
            "totals": totals,
        }
        return render(request, "admin/institutions/institution/bulk_import.html", context)


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ("student_or_parent_name", "phone", "email", "institution", "interested_course", "created_at")
    list_filter = ("created_at",)
    search_fields = ("student_or_parent_name", "phone", "email")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("reviewer_name", "institution", "rating", "role", "created_at")
    list_filter = ("rating",)


admin.site.register(StateMaster)
admin.site.register(CityMaster)
admin.site.register(UniversityMaster)
admin.site.register(InstituteTypeMaster)
admin.site.register(EntranceExamMaster)
admin.site.register(SpecializationMaster)
admin.site.register(FacilityMaster)
admin.site.register(Course)
admin.site.register(CourseFee)
admin.site.register(CourseExam)
admin.site.register(CutoffRecord)
admin.site.register(PlacementRecord)
admin.site.register(Recruiter)
admin.site.register(RankingRecord)
admin.site.register(Scholarship)
admin.site.register(ReviewSummary)
admin.site.register(AdmissionEvent)
admin.site.register(SchoolProfile)
admin.site.register(Media)
admin.site.register(InstitutionCategory)
admin.site.register(InstitutionAccreditation)
admin.site.register(InstitutionFacility)
