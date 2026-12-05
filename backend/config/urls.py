from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("institutions.urls")),
    path("api/", include("colleges.urls")),
    path("api/auth/", include("accounts.urls")),
    path("api/sections/", include("sections.urls")),
    path("api/", include("portal_ops.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
