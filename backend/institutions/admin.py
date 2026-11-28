from django.contrib import admin
from .models import (
    BoardMaster,
    OwnershipMaster,
    InstituteTypeMaster,
    EntranceExamMaster,
    SpecializationMaster,
    AccreditationMaster,
    FacilityMaster,
    StateMaster,
    CityMaster,
    Institution,
    Course,
    Enquiry,
    Review,
)


class CourseInline(admin.TabularInline):
    model = Course
    extra = 1


@admin.register(Institution)
class InstitutionAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "category",
        "city",
        "state",
        "ownership",
        "institute_type",
        "board",
        "rating",
        "is_featured",
        "admission_status",
    )
    list_filter = ("category", "ownership", "state", "board", "gender", "is_featured", "admission_status")
    search_fields = ("name", "city", "state", "area", "institute_type")
    prepopulated_fields = {"slug": ("name", "city")}
    inlines = [CourseInline]


@admin.register(Enquiry)
class EnquiryAdmin(admin.ModelAdmin):
    list_display = ("student_or_parent_name", "phone", "email", "institution", "interested_course", "created_at")
    list_filter = ("created_at",)
    search_fields = ("student_or_parent_name", "phone", "email")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("reviewer_name", "institution", "rating", "role", "created_at")
    list_filter = ("rating",)


admin.site.register(BoardMaster)
admin.site.register(OwnershipMaster)
admin.site.register(InstituteTypeMaster)
admin.site.register(EntranceExamMaster)
admin.site.register(SpecializationMaster)
admin.site.register(AccreditationMaster)
admin.site.register(FacilityMaster)
admin.site.register(StateMaster)
admin.site.register(CityMaster)
admin.site.register(Course)
