from django.core.management.base import BaseCommand
from colleges.models import College, Contact, Location, Course, Placement, Cutoff, FAQ, Review


class Command(BaseCommand):
    help = 'Seeds diverse demo colleges across Engineering and Management for filters and pagination'

    def handle(self, *args, **options):
        colleges_data = [
            {
                'name': 'Indian Institute of Technology Delhi',
                'short_name': 'IIT Delhi',
                'slug': 'indian-institute-of-technology-delhi',
                'stream': 'Engineering',
                'institution_type': 'college',
                'city': 'New Delhi',
                'state': 'Delhi',
                'ownership': 'Public/Govt',
                'established': '1961',
                'campus_size': '320 Acres',
                'student_count': '9200',
                'faculty_count': '600',
                'rating': 4.8,
                'reviews_count': 210,
                'nirf_listing': 'NIRF #2 Engineering',
                'careers360_rating': 'AAAAA',
                'naac_grade': 'A++',
                'about': 'IIT Delhi is one of the 23 IITs created to be Centres of Excellence in training, research and development in science, engineering and technology in India.',
                'hostel': True,
                'boys_hostel': True,
                'girls_hostel': True,
                'logo_url': 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=200&q=80',
                'cover_url': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
                'contact': {
                    'address': 'Hauz Khas, New Delhi, Delhi 110016',
                    'pincode': '110016',
                    'phones': ['+91-11-2659-1999', '+91-11-2659-7135'],
                    'emails': ['registrar@admin.iitd.ac.in', 'admissions@iitd.ac.in'],
                    'website': 'https://home.iitd.ac.in',
                },
                'avg_package': '25.8 LPA',
                'highest_package': '2.4 CPA',
                'courses': [
                    {'name': 'B.Tech Computer Science and Engineering', 'level': 'UG', 'fees': '₹ 8.50 L', 'duration': '4 Years'},
                    {'name': 'B.Tech Electrical Engineering', 'level': 'UG', 'fees': '₹ 8.50 L', 'duration': '4 Years'},
                    {'name': 'M.Tech Artificial Intelligence', 'level': 'PG', 'fees': '₹ 1.50 L', 'duration': '2 Years'},
                ]
            },
            {
                'name': 'Indian Institute of Technology Madras',
                'short_name': 'IIT Madras',
                'slug': 'indian-institute-of-technology-madras',
                'stream': 'Engineering',
                'institution_type': 'college',
                'city': 'Chennai',
                'state': 'Tamil Nadu',
                'ownership': 'Public/Govt',
                'established': '1959',
                'campus_size': '630 Acres',
                'student_count': '10000',
                'faculty_count': '620',
                'rating': 4.9,
                'reviews_count': 320,
                'nirf_listing': 'NIRF #1 Engineering & Overall',
                'careers360_rating': 'AAAAA',
                'naac_grade': 'A++',
                'about': 'IIT Madras is an Institute of National Importance established in 1959, globally renowned for cutting-edge research and innovation.',
                'hostel': True,
                'boys_hostel': True,
                'girls_hostel': True,
                'logo_url': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=200&q=80',
                'cover_url': 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80',
                'contact': {
                    'address': 'Sardar Patel Road, Chennai, Tamil Nadu 600036',
                    'pincode': '600036',
                    'phones': ['+91-44-2257-8100'],
                    'emails': ['deanac@iitm.ac.in'],
                    'website': 'https://www.iitm.ac.in',
                },
                'avg_package': '22.5 LPA',
                'highest_package': '1.9 CPA',
                'courses': [
                    {'name': 'B.Tech Aerospace Engineering', 'level': 'UG', 'fees': '₹ 8.20 L', 'duration': '4 Years'},
                    {'name': 'B.Tech Data Science & AI', 'level': 'UG', 'fees': '₹ 8.20 L', 'duration': '4 Years'},
                    {'name': 'Dual Degree MS & B.Tech', 'level': 'Integrated', 'fees': '₹ 10.20 L', 'duration': '5 Years'},
                ]
            },
            {
                'name': 'BITS Pilani (Birla Institute of Technology and Science)',
                'short_name': 'BITS Pilani',
                'slug': 'bits-pilani',
                'stream': 'Engineering',
                'institution_type': 'college',
                'city': 'Pilani',
                'state': 'Rajasthan',
                'ownership': 'Private',
                'established': '1964',
                'campus_size': '330 Acres',
                'student_count': '15000',
                'faculty_count': '750',
                'rating': 4.7,
                'reviews_count': 195,
                'nirf_listing': 'NIRF #25 Engineering',
                'careers360_rating': 'AAAAA',
                'naac_grade': 'A',
                'about': 'BITS Pilani is a premier private deemed university known for its flexible academic structure, Practice School program, and no-reservation merit admissions.',
                'hostel': True,
                'boys_hostel': True,
                'girls_hostel': True,
                'logo_url': 'https://images.unsplash.com/photo-1592280771190-3e2e4d571952?auto=format&fit=crop&w=200&q=80',
                'cover_url': 'https://images.unsplash.com/photo-1498243691581-b145c3f54a5a?auto=format&fit=crop&w=1200&q=80',
                'contact': {
                    'address': 'Vidya Vihar, Pilani, Rajasthan 333031',
                    'pincode': '333031',
                    'phones': ['+91-1596-245073'],
                    'emails': ['admissions@pilani.bits-pilani.ac.in'],
                    'website': 'https://www.bits-pilani.ac.in',
                },
                'avg_package': '19.8 LPA',
                'highest_package': '1.33 CPA',
                'courses': [
                    {'name': 'B.E. Computer Science', 'level': 'UG', 'fees': '₹ 19.50 L', 'duration': '4 Years'},
                    {'name': 'B.E. Electronics & Instrumentation', 'level': 'UG', 'fees': '₹ 19.50 L', 'duration': '4 Years'},
                ]
            },
            {
                'name': 'Indian Institute of Management Ahmedabad',
                'short_name': 'IIM Ahmedabad',
                'slug': 'indian-institute-of-management-ahmedabad',
                'stream': 'Management',
                'institution_type': 'college',
                'city': 'Ahmedabad',
                'state': 'Gujarat',
                'ownership': 'Autonomous',
                'established': '1961',
                'campus_size': '102 Acres',
                'student_count': '1200',
                'faculty_count': '110',
                'rating': 4.9,
                'reviews_count': 140,
                'nirf_listing': 'NIRF #1 Management',
                'careers360_rating': 'AAAAA',
                'naac_grade': 'EQUIS',
                'about': 'IIM Ahmedabad is the premier business school in India, recognized globally for its flagship Two-Year Post Graduate Programme in Management (MBA).',
                'hostel': True,
                'boys_hostel': True,
                'girls_hostel': True,
                'logo_url': 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&w=200&q=80',
                'cover_url': 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
                'contact': {
                    'address': 'Vastrapur, Ahmedabad, Gujarat 380015',
                    'pincode': '380015',
                    'phones': ['+91-79-6632-3456'],
                    'emails': ['admission@iima.ac.in'],
                    'website': 'https://www.iima.ac.in',
                },
                'avg_package': '34.5 LPA',
                'highest_package': '1.15 CPA',
                'courses': [
                    {'name': 'Post Graduate Programme in Management (PGP / MBA)', 'level': 'PG', 'fees': '₹ 25.00 L', 'duration': '2 Years'},
                    {'name': 'PGP in Food and Agri-Business Management (PGP-FABM)', 'level': 'PG', 'fees': '₹ 25.00 L', 'duration': '2 Years'},
                    {'name': 'ePGP (Online MBA)', 'level': 'PG', 'fees': '₹ 20.00 L', 'duration': '2 Years'},
                ]
            },
            {
                'name': 'Indian Institute of Management Bangalore',
                'short_name': 'IIM Bangalore',
                'slug': 'indian-institute-of-management-bangalore',
                'stream': 'Management',
                'institution_type': 'college',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'ownership': 'Autonomous',
                'established': '1973',
                'campus_size': '100 Acres',
                'student_count': '1300',
                'faculty_count': '115',
                'rating': 4.9,
                'reviews_count': 165,
                'nirf_listing': 'NIRF #2 Management',
                'careers360_rating': 'AAAAA',
                'naac_grade': 'EQUIS',
                'about': 'IIM Bangalore is a leading graduate school of management in Asia with a green stone-clad campus located in Indias Silicon Valley.',
                'hostel': True,
                'boys_hostel': True,
                'girls_hostel': True,
                'logo_url': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=200&q=80',
                'cover_url': 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
                'contact': {
                    'address': 'Bannerghatta Road, Bengaluru, Karnataka 560076',
                    'pincode': '560076',
                    'phones': ['+91-80-2699-3000'],
                    'emails': ['pgpadm@iimb.ac.in'],
                    'website': 'https://www.iimb.ac.in',
                },
                'avg_package': '35.3 LPA',
                'highest_package': '1.20 CPA',
                'courses': [
                    {'name': 'Master of Business Administration (MBA)', 'level': 'PG', 'fees': '₹ 24.50 L', 'duration': '2 Years'},
                    {'name': 'Executive MBA (EPGP)', 'level': 'PG', 'fees': '₹ 31.00 L', 'duration': '1 Year'},
                ]
            },
            {
                'name': 'Symbiosis Institute of Business Management',
                'short_name': 'SIBM Pune',
                'slug': 'sibm-pune',
                'stream': 'Management',
                'institution_type': 'college',
                'city': 'Pune',
                'state': 'Maharashtra',
                'ownership': 'Private',
                'established': '1978',
                'campus_size': '300 Acres',
                'student_count': '850',
                'faculty_count': '60',
                'rating': 4.6,
                'reviews_count': 180,
                'nirf_listing': 'NIRF #17 Management',
                'careers360_rating': 'AAAA+',
                'naac_grade': 'A++',
                'about': 'SIBM Pune is a premier B-School established in 1978, known for its scenic hilltop campus at Lavale, Pune and strong industry placement record.',
                'hostel': True,
                'boys_hostel': True,
                'girls_hostel': True,
                'logo_url': 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&w=200&q=80',
                'cover_url': 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80',
                'contact': {
                    'address': 'Gram Lavale, Tal Mulshi, Pune, Maharashtra 412115',
                    'pincode': '412115',
                    'phones': ['+91-20-2811-6000'],
                    'emails': ['admissionsteam@sibm.edu'],
                    'website': 'https://www.sibm.edu',
                },
                'avg_package': '26.7 LPA',
                'highest_package': '35.1 LPA',
                'courses': [
                    {'name': 'MBA (Marketing, HR, Finance, Operations)', 'level': 'PG', 'fees': '₹ 24.20 L', 'duration': '2 Years'},
                    {'name': 'MBA in Innovation and Entrepreneurship', 'level': 'PG', 'fees': '₹ 18.50 L', 'duration': '2 Years'},
                ]
            }
        ]

        for c in colleges_data:
            col, _ = College.objects.update_or_create(
                slug=c['slug'],
                defaults={
                    'name': c['name'],
                    'short_name': c['short_name'],
                    'stream': c['stream'],
                    'institution_type': c['institution_type'],
                    'city': c['city'],
                    'state': c['state'],
                    'ownership': c['ownership'],
                    'established': c['established'],
                    'campus_size': c['campus_size'],
                    'student_count': c['student_count'],
                    'faculty_count': c['faculty_count'],
                    'rating': c['rating'],
                    'reviews_count': c['reviews_count'],
                    'nirf_listing': c['nirf_listing'],
                    'careers360_rating': c['careers360_rating'],
                    'naac_grade': c['naac_grade'],
                    'about': c['about'],
                    'hostel': c['hostel'],
                    'boys_hostel': c['boys_hostel'],
                    'girls_hostel': c['girls_hostel'],
                    'logo_url': c['logo_url'],
                    'cover_url': c['cover_url'],
                }
            )

            Contact.objects.update_or_create(
                college=col,
                defaults=c['contact']
            )

            Location.objects.update_or_create(
                college=col,
                defaults={
                    'latitude': 19.0760 if 'Mumbai' in c['city'] else (28.6139 if 'Delhi' in c['city'] else 12.9716),
                    'longitude': 72.8777 if 'Mumbai' in c['city'] else (77.2090 if 'Delhi' in c['city'] else 77.5946),
                }
            )

            Placement.objects.update_or_create(
                college=col,
                year='2026',
                defaults={
                    'average_package': c['avg_package'],
                    'highest_package': c['highest_package'],
                    'median_package': c['avg_package'],
                    'total_offers': 1450,
                    'companies_count': 320,
                    'top_recruiters': ['Google', 'Microsoft', 'Goldman Sachs', 'McKinsey', 'Amazon'],
                }
            )

            for cr in c['courses']:
                Course.objects.update_or_create(
                    college=col,
                    name=cr['name'],
                    defaults={
                        'level': cr['level'],
                        'stream': c['stream'],
                        'duration': cr['duration'],
                        'fees': cr['fees'],
                    }
                )

            Cutoff.objects.update_or_create(
                college=col,
                course_name=c['courses'][0]['name'],
                exam_name='JEE Advanced' if c['stream'] == 'Engineering' else 'CAT',
                round='Round 1',
                defaults={
                    'category': 'General',
                    'opening_rank': '1',
                    'closing_rank': '99.5 percentile' if c['stream'] == 'Management' else '65',
                    'year': '2026',
                }
            )

            FAQ.objects.update_or_create(
                college=col,
                question=f"What is the admission procedure for {col.short_name}?",
                defaults={
                    'answer': f"Admissions to {col.name} are strictly merit-based through national competitive entrance examinations followed by counseling.",
                }
            )

            Review.objects.update_or_create(
                college=col,
                author='Alumni Verified',
                defaults={
                    'rating': col.rating,
                    'comment': f"Outstanding peer group, stellar faculty, and top-tier placement support at {col.short_name}.",
                    'date': 'October 2026',
                }
            )

        self.stdout.write(self.style.SUCCESS("Successfully seeded demo colleges!"))
