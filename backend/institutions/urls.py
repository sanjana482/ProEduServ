from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import InstitutionViewSet, EnquiryViewSet, ReviewViewSet, master_meta

router = DefaultRouter()
router.register("institutions", InstitutionViewSet, basename="institution")
router.register("enquiries", EnquiryViewSet, basename="enquiry")
router.register("reviews", ReviewViewSet, basename="review")

urlpatterns = [
    path("meta/", master_meta, name="master_meta"),
    path("", include(router.urls)),
]
