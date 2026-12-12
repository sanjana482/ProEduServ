"""
Seed 3 high-quality published ProEduServ blogs with 3 different publish dates.

Usage:
    python manage.py seed_proeduserv_blogs
"""

from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone

from portal_ops.models import ContentItem


BLOGS = [
    {
        "days_ago": 2,
        "slug": "how-to-choose-right-boarding-school-in-india-2027-checklist",
        "title": "How to Choose the Right Boarding School in India (2027–28 Parent Checklist)",
        "category": "Boarding Schools",
        "author": "ProEduServ Admissions Desk",
        "tags": ["Boarding Schools", "CBSE", "IB", "Admissions 2027-28"],
        "cover_image": "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80",
        "excerpt": "A practical step-by-step guide covering curriculum boards, hostel safety, annual fee transparency, pastoral care, and campus visit questions for Indian families.",
        "extra_views": 420,
        "body_html": """
<h2>Why Choosing the Right Residential Campus Matters</h2>
<p>Selecting a boarding school is one of the most meaningful educational decisions a family makes. Beyond classroom grades, residential campuses shape a child's independence, daily routine, peer circle, sports discipline, and emotional resilience.</p>
<h3>1. Match the Board to Your Child's Long-Term Goal</h3>
<ul>
  <li><strong>CBSE:</strong> Ideal for students targeting JEE, NEET, and national competitive exams with strong NCERT alignment.</li>
  <li><strong>ICSE / ISC:</strong> Strong English communication, analytical depth, and balanced humanities + STEM foundation.</li>
  <li><strong>IB &amp; Cambridge (IGCSE):</strong> Inquiry-led learning tailored for global university admissions.</li>
</ul>
<h3>2. Inspect Hostel Safety, Nutrition &amp; Pastoral Ratios</h3>
<p>During your campus visit or video tour, verify dormitory supervision ratios, 24x7 medical infirmary staffing, CCTV coverage in common zones, balanced vegetarian/non-vegetarian meal plans, and parent communication schedules.</p>
<h3>3. Compare Complete All-Inclusive Annual Fees</h3>
<p>Always compare total annual outlay—tuition, boarding &amp; lodging, caution deposit, uniform, and outbound excursion charges—so there are zero surprises mid-term. Use ProEduServ's verified fee breakdown to shortlist 3–5 campuses before applying.</p>
""".strip(),
    },
    {
        "days_ago": 9,
        "slug": "engineering-vs-management-fees-roi-placement-guide-india",
        "title": "Engineering vs Management Colleges in India: Fees, ROI & Placement Guide",
        "category": "Higher Education",
        "author": "ProEduServ Career Advisory",
        "tags": ["Engineering", "MBA", "ROI", "Placements"],
        "cover_image": "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80",
        "excerpt": "How to evaluate B.Tech and MBA/PGDM colleges beyond glossy brochures—comparing tuition-to-median-CTC ROI, NAAC/NBA accreditation, and verified recruiter depth.",
        "extra_views": 685,
        "body_html": """
<h2>Looking Past Headline Packages to Real ROI</h2>
<p>When comparing engineering and management colleges across India, the highest package on a banner rarely tells the whole story. Smart applicants evaluate <strong>median CTC</strong>, placement percentage, and total 2-year or 4-year tuition + hostel cost.</p>
<h3>Key Benchmarks for Engineering (B.E. / B.Tech)</h3>
<ul>
  <li>Check <strong>NBA accreditation</strong> for your specific branch (CSE, AI &amp; Data Science, ECE, Mechanical).</li>
  <li>Look at active industry labs, hackathons, internship pipelines, and alumni presence in product &amp; core engineering firms.</li>
  <li>Compare JEE Main, state CET, and institute entrance cutoffs alongside fee waivers and scholarships.</li>
</ul>
<h3>Key Benchmarks for Management (MBA / PGDM)</h3>
<ul>
  <li>Verify <strong>AICTE / UGC / AACSB / AMBA</strong> approvals and whether placement reports are audited.</li>
  <li>Compare total fee against median CTC to estimate payback period (1.5–2.5 years is a healthy benchmark).</li>
  <li>Speak with current students or verified alumni reviews on ProEduServ before paying seat-blocking fees.</li>
</ul>
""".strip(),
    },
    {
        "days_ago": 18,
        "slug": "complete-guide-cbse-icse-ib-cambridge-boards-indian-parents",
        "title": "CBSE vs ICSE vs IB vs Cambridge: Complete Curriculum Guide for Parents",
        "category": "Parent Guides",
        "author": "ProEduServ Editorial Team",
        "tags": ["CBSE", "ICSE", "IB", "Cambridge", "Curriculum"],
        "cover_image": "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80",
        "excerpt": "Confused between CBSE, CISCE, IB, and IGCSE? Here is a clear comparison of teaching style, assessment pattern, transferability, and fee range across India.",
        "extra_views": 540,
        "body_html": """
<h2>Understanding India's Four Leading School Boards</h2>
<p>Every child learns differently. While some thrive in structured concept-and-exam environments, others flourish through research projects, essays, and interdisciplinary portfolios.</p>
<h3>Quick Comparison Snapshot</h3>
<ul>
  <li><strong>CBSE:</strong> Structured syllabus, widely available across every Indian state, ideal for transferable families and national entrance exams.</li>
  <li><strong>ICSE / ISC:</strong> Comprehensive syllabus with strong emphasis on English language, laboratory work, and internal project assessments.</li>
  <li><strong>IB (PYP / MYP / DP):</strong> Concept-driven international framework focused on critical thinking, extended essays, and global university readiness.</li>
  <li><strong>Cambridge (IGCSE / A-Levels):</strong> Flexible subject combinations with internationally recognized external assessments.</li>
</ul>
<h3>How to Decide</h3>
<p>Shortlist 2 boards that fit your child's learning temperament and family budget, then visit campuses in your preferred state or city through ProEduServ to compare faculty quality and parent reviews firsthand.</p>
""".strip(),
    },
]


class Command(BaseCommand):
    help = "Seed 3 published ProEduServ blogs with 3 distinct publish dates."

    def handle(self, *args, **options):
        now = timezone.now()
        for b in BLOGS:
            pub_dt = now - timedelta(days=b["days_ago"])
            obj, created = ContentItem.objects.update_or_create(
                slug=b["slug"],
                defaults={
                    "content_type": "blog",
                    "title": b["title"],
                    "category": b["category"],
                    "author": b["author"],
                    "tags": b["tags"],
                    "cover_image": b["cover_image"],
                    "excerpt": b["excerpt"],
                    "body_html": b["body_html"],
                    "status": "published",
                    "published_at": pub_dt,
                    "seo_title": f"{b['title']} | ProEduServ",
                    "seo_description": b["excerpt"][:158],
                    "extra_views": b["extra_views"],
                },
            )
            ContentItem.objects.filter(pk=obj.pk).update(created_at=pub_dt, published_at=pub_dt)
            tag = "CREATED" if created else "UPDATED"
            self.stdout.write(f"  [{tag}] {obj.title} ({pub_dt.strftime('%d %b %Y')})")
        self.stdout.write(self.style.SUCCESS("Seeded 3 published blogs with distinct dates successfully!"))
