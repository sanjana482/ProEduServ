from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CollegeViewSet, CollegeSourceViewSet, CollegeCourseViewSet, CourseFeeViewSet,
    CollegePlacementViewSet, CollegeRecruiterViewSet, CollegeCutoffViewSet,
    CollegeRankingViewSet, CollegeScholarshipViewSet, CollegeFacilityViewSet,
    CollegeHighlightViewSet, CollegeContactViewSet, CollegeImportantDateViewSet,
    CollegeEntranceExamViewSet,
    CollegeFAQViewSet, CollegeSocialLinkViewSet, CollegeDocumentViewSet,
    CollegeImageViewSet,
    BoardingSchoolViewSet, BoardingSchoolFeeViewSet, BoardingSchoolFacilityViewSet,
    BoardingSchoolContactViewSet, BoardingSchoolSocialLinkViewSet,
    BoardingSchoolFAQViewSet, BoardingSchoolImageViewSet,
    CounsellingLeadViewSet,
)

router = DefaultRouter()
router.register(r'colleges', CollegeViewSet, basename='college')
router.register(r'college-sources', CollegeSourceViewSet, basename='college-source')
router.register(r'courses', CollegeCourseViewSet, basename='course')
router.register(r'fees', CourseFeeViewSet, basename='fee')
router.register(r'placements', CollegePlacementViewSet, basename='placement')
router.register(r'recruiters', CollegeRecruiterViewSet, basename='recruiter')
router.register(r'cutoffs', CollegeCutoffViewSet, basename='cutoff')
router.register(r'rankings', CollegeRankingViewSet, basename='college-ranking')
router.register(r'scholarships', CollegeScholarshipViewSet, basename='scholarship')
router.register(r'facilities', CollegeFacilityViewSet, basename='facility')
router.register(r'highlights', CollegeHighlightViewSet, basename='highlight')
router.register(r'contacts', CollegeContactViewSet, basename='contact')
router.register(r'important-dates', CollegeImportantDateViewSet, basename='important-date')
router.register(r'entrance-exams', CollegeEntranceExamViewSet, basename='entrance-exam')
router.register(r'faqs', CollegeFAQViewSet, basename='faq')
router.register(r'social-links', CollegeSocialLinkViewSet, basename='social-link')
router.register(r'documents', CollegeDocumentViewSet, basename='document')
router.register(r'images', CollegeImageViewSet, basename='college-image')

router.register(r'boarding-schools', BoardingSchoolViewSet, basename='boarding-school')
router.register(r'boarding-school-fees', BoardingSchoolFeeViewSet, basename='boarding-school-fee')
router.register(r'boarding-school-facilities', BoardingSchoolFacilityViewSet, basename='boarding-school-facility')
router.register(r'boarding-school-contacts', BoardingSchoolContactViewSet, basename='boarding-school-contact')
router.register(r'boarding-school-social-links', BoardingSchoolSocialLinkViewSet, basename='boarding-school-social-link')
router.register(r'boarding-school-faqs', BoardingSchoolFAQViewSet, basename='boarding-school-faq')
router.register(r'boarding-school-images', BoardingSchoolImageViewSet, basename='boarding-school-image')

router.register(r'leads', CounsellingLeadViewSet, basename='lead')

urlpatterns = [
    path('', include(router.urls)),
]
