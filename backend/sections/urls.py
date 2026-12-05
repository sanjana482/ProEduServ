from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    HomepageContentViewSet,
    FeaturedInstitutionViewSet,
    RecommendedInstitutionViewSet,
    TransparentRankingViewSet,
    EntranceExamItemViewSet,
    NewsBlogViewSet,
    HomepageQnAViewSet,
    HomepageFAQViewSet,
    TestimonialViewSet,
    ListingPageSEOViewSet,
    HomepageAggregateView,
    SitemapURLsView,
)

router = DefaultRouter()
router.register(r'content', HomepageContentViewSet, basename='homepage-content')
router.register(r'featured', FeaturedInstitutionViewSet, basename='featured')
router.register(r'recommended', RecommendedInstitutionViewSet, basename='recommended')
router.register(r'rankings', TransparentRankingViewSet, basename='transparent-ranking')
router.register(r'exams', EntranceExamItemViewSet, basename='entrance-exams-cms')
router.register(r'blogs', NewsBlogViewSet, basename='news-blog')
router.register(r'qna', HomepageQnAViewSet, basename='homepage-qna')
router.register(r'faqs', HomepageFAQViewSet, basename='homepage-faq')
router.register(r'testimonials', TestimonialViewSet, basename='testimonial')
router.register(r'seo-pages', ListingPageSEOViewSet, basename='listing-seo')

urlpatterns = [
    path('homepage/', HomepageAggregateView.as_view(), name='sections_homepage'),
    path('sitemap-urls/', SitemapURLsView.as_view(), name='sections_sitemap_urls'),
    path('', include(router.urls)),
]
