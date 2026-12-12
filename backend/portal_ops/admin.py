from django.contrib import admin
from .models import ContentItem, EmailConfig, EmailLog


@admin.register(ContentItem)
class ContentItemAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "content_type",
        "category",
        "real_views",
        "extra_views",
        "total_views_display",
        "status",
        "created_at",
    )
    list_editable = ("extra_views", "status")
    list_filter = ("content_type", "status", "category")
    search_fields = ("title", "slug", "excerpt", "body")
    readonly_fields = ("view_count", "total_views_display")

    @admin.display(description="Real Views", ordering="view_count")
    def real_views(self, obj):
        return int(obj.view_count or 0)

    @admin.display(description="Total Views (Real + Extra)")
    def total_views_display(self, obj):
        return obj.total_views


@admin.register(EmailConfig)
class EmailConfigAdmin(admin.ModelAdmin):
    list_display = ("host", "port", "username", "use_tls", "use_ssl", "from_email", "updated_at")


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = ("recipient", "subject", "template_slug", "status", "error_message", "created_at")
    list_filter = ("status", "template_slug")
    search_fields = ("recipient", "subject", "error_message")
    readonly_fields = ("recipient", "subject", "template_slug", "status", "error_message", "created_at")
