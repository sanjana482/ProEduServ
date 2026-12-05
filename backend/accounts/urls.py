from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomLoginView,
    MeView,
    DashboardStatsView,
    ExportCollegesCSVView,
    UniversalImportView,
    BrokenLinkCheckView,
)

urlpatterns = [
    path('login/', CustomLoginView.as_view(), name='auth_login'),
    path('refresh/', TokenRefreshView.as_view(), name='auth_refresh'),
    path('me/', MeView.as_view(), name='auth_me'),
    path('dashboard-stats/', DashboardStatsView.as_view(), name='dashboard_stats'),
    path('export-csv/', ExportCollegesCSVView.as_view(), name='export_csv'),
    path('bulk-import/', UniversalImportView.as_view(), name='bulk_import'),
    path('universal-import/', UniversalImportView.as_view(), name='universal_import'),
    path('check-broken-links/', BrokenLinkCheckView.as_view(), name='check_broken_links'),
]
