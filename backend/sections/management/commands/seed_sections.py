from django.core.management.base import BaseCommand
from colleges.models import College
from sections.models import (
    FeaturedCollege, TransparentRanking, TopColleges, Trending, Testimonial, NewsBlog
)


class Command(BaseCommand):
    help = 'Seeds homepage sections using available colleges in the database'

    def handle(self, *args, **options):
        colleges = list(College.objects.all())
        if not colleges:
            self.stdout.write(self.style.WARNING("No colleges found in database. Run import_colleges first."))
            return

        # 1. Featured Colleges
        for idx, col in enumerate(colleges[:4]):
            FeaturedCollege.objects.update_or_create(
                college=col,
                defaults={
                    'badge': 'Tier 1 Premier' if idx == 0 else 'Featured Campus',
                    'highlight_text': f'Ranked among top institutions in {col.city}',
                    'order': idx,
                    'is_active': True,
                }
            )

        # 2. Transparent Rankings
        for idx, col in enumerate(colleges[:5]):
            TransparentRanking.objects.update_or_create(
                college=col,
                defaults={
                    'rank_display': f'#{idx + 1}',
                    'metric_label': 'NIRF Score' if col.nirf_listing else 'Overall Rating',
                    'metric_value': f'{col.rating * 20:.1f} / 100',
                    'badge': 'Verified Metric',
                    'order': idx,
                    'is_active': True,
                }
            )

        # 3. Top Colleges by Stream
        for idx, col in enumerate(colleges):
            TopColleges.objects.update_or_create(
                college=col,
                stream=col.stream,
                defaults={
                    'badge': 'Top Rated',
                    'order': idx,
                    'is_active': True,
                }
            )

        # 4. Trending
        for idx, col in enumerate(colleges[:3]):
            Trending.objects.update_or_create(
                college=col,
                defaults={
                    'badge': 'High Placement Record',
                    'views_or_applicants': f'{12 + idx * 3}.5k students viewed this month',
                    'order': idx,
                    'is_active': True,
                }
            )

        # 5. Testimonials
        testimonials_data = [
            {
                'student_name': 'Rohan Sharma',
                'course_or_role': 'B.Tech Computer Science (Batch of 2026)',
                'stream': 'Engineering',
                'quote': 'AdmissionQuest helped me discover detailed cutoffs, authentic fee structures, and placement stats without any hidden marketing fluff.',
                'rating': 5.0,
                'avatar': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
            },
            {
                'student_name': 'Pooja Iyer',
                'course_or_role': 'MBA in Operations & Strategy',
                'stream': 'Management',
                'quote': 'The transparent fee breakdown and campus photos gave me the exact clarity my family needed during admission counselling.',
                'rating': 4.9,
                'avatar': 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
            },
            {
                'student_name': 'Aman Verma',
                'course_or_role': 'B.Tech Electrical & Electronics',
                'stream': 'Engineering',
                'quote': 'Having direct access to placement packages, average salary data, and recruiter lists in one place saved me weeks of manual search.',
                'rating': 4.8,
                'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
            }
        ]

        for idx, t in enumerate(testimonials_data):
            col_target = colleges[idx % len(colleges)]
            Testimonial.objects.update_or_create(
                student_name=t['student_name'],
                defaults={
                    'college': col_target,
                    'course_or_role': t['course_or_role'],
                    'stream': t['stream'],
                    'quote': t['quote'],
                    'rating': t['rating'],
                    'avatar': t['avatar'],
                    'order': idx,
                    'is_active': True,
                }
            )

        # 6. News & Blogs
        blogs_data = [
            {
                'title': 'JEE Advanced 2027: New Seat Allocation & Cutoff Analysis',
                'slug': 'jee-advanced-2027-seat-allocation-analysis',
                'category': 'Admissions',
                'snippet': 'Explore the revised seat matrices, branch-wise cutoffs, and counseling guidelines for top engineering institutions across India.',
                'content': 'Comprehensive analysis of engineering admissions, seat matrix changes, and strategy for counseling rounds...',
                'image_url': 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80',
                'read_time': '5 min read',
            },
            {
                'title': 'CAT 2026 Strategy: Shortlisting Top Management Institutes',
                'slug': 'cat-2026-strategy-management-institutes',
                'category': 'Management',
                'snippet': 'A complete walkthrough of percentile requirements, GD-PI preparation, and return on investment across top business schools.',
                'content': 'Detailed guide for aspiring MBA candidates evaluating programs, curriculum, and placement ROI...',
                'image_url': 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80',
                'read_time': '4 min read',
            },
            {
                'title': 'Campus Placements 2026: Highest Packages & Industry Hiring Trends',
                'slug': 'campus-placements-2026-industry-hiring-trends',
                'category': 'Placements',
                'snippet': 'Key hiring insights from tech giants, analytics firms, and core engineering sectors offering record compensation packages.',
                'content': 'Placement review across top technical and managerial campuses in India...',
                'image_url': 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
                'read_time': '6 min read',
            }
        ]

        for idx, b in enumerate(blogs_data):
            NewsBlog.objects.update_or_create(
                slug=b['slug'],
                defaults={
                    'title': b['title'],
                    'category': b['category'],
                    'snippet': b['snippet'],
                    'content': b['content'],
                    'image_url': b['image_url'],
                    'read_time': b['read_time'],
                    'order': idx,
                    'is_active': True,
                }
            )

        self.stdout.write(self.style.SUCCESS("Successfully seeded homepage sections from database colleges."))
