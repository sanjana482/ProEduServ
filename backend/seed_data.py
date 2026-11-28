import os
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.contrib.auth import get_user_model
from institutions.models import (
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
)

User = get_user_model()


def run():
    print("Seeding Super Admin...")
    if not User.objects.filter(username="admin").exists():
        User.objects.create_superuser("admin", "admin@proeduserv.com", "admin123")
        print("Created superuser: admin / admin123")

    print("Seeding Master Tables...")
    for name, label in [
        ("CBSE", "CBSE"),
        ("ICSE/ISC", "ICSE / CISCE"),
        ("IB", "IB Board"),
        ("Cambridge IGCSE", "Cambridge / IGCSE"),
        ("State Board", "State Board"),
        ("NIOS", "NIOS"),
    ]:
        BoardMaster.objects.get_or_create(name=name, defaults={"label": label})

    for own in [
        "Government (Central)",
        "Government (State)",
        "Government-Aided",
        "Private",
        "Public-Private",
    ]:
        OwnershipMaster.objects.get_or_create(name=own)

    for cat, name in [
        ("engineering", "IIT"),
        ("engineering", "NIT"),
        ("engineering", "IIIT"),
        ("engineering", "State Unitary University"),
        ("engineering", "State University"),
        ("engineering", "Deemed University"),
        ("engineering", "Autonomous"),
        ("management", "IIM"),
        ("management", "Central University"),
        ("management", "State University"),
        ("management", "Deemed University"),
        ("management", "Private Autonomous B-School"),
        ("boarding", "Independent Residential School"),
        ("boarding", "Heritage Residential School"),
        ("boarding", "International Residential School"),
        ("boarding", "Contemporary Boarding Academy"),
    ]:
        InstituteTypeMaster.objects.get_or_create(name=name, defaults={"category": cat})

    for cat, name in [
        ("engineering", "JEE Main"),
        ("engineering", "JEE Advanced"),
        ("engineering", "MHT-CET"),
        ("engineering", "BITSAT"),
        ("engineering", "VITEEE"),
        ("engineering", "GATE"),
        ("management", "CAT"),
        ("management", "XAT"),
        ("management", "SNAP"),
        ("management", "CMAT"),
        ("management", "MAT"),
        ("management", "NMAT"),
        ("management", "MAH-MBA CET"),
        ("management", "GMAT"),
    ]:
        EntranceExamMaster.objects.get_or_create(name=name, defaults={"category": cat})

    for cat, name in [
        ("engineering", "Computer Science & Engineering"),
        ("engineering", "AI & Data Science"),
        ("engineering", "Electronics & Communication (ECE)"),
        ("engineering", "Information Technology (IT)"),
        ("engineering", "Mechanical Engineering"),
        ("engineering", "Civil Engineering"),
        ("management", "Finance"),
        ("management", "Marketing"),
        ("management", "Human Resources (HR)"),
        ("management", "Business Analytics"),
        ("management", "Operations"),
    ]:
        SpecializationMaster.objects.get_or_create(name=name, defaults={"category": cat})

    for acc in ["NAAC A++", "NAAC A+", "NBA Accredited", "AACSB Accredited", "AMBA Accredited", "EQUIS Accredited", "IB World School", "CISCE Affiliated"]:
        AccreditationMaster.objects.get_or_create(name=acc)

    for fac in [
        "Hostel & Mess",
        "Olympic Swimming Pool",
        "Horse Riding",
        "24/7 Infirmary",
        "Robotics Lab",
        "CCTV Security",
        "Sports Grounds",
        "Smart Classes",
        "Auditorium",
        "Library",
        "Wi-Fi Campus",
    ]:
        FacilityMaster.objects.get_or_create(name=fac)

    states_cities = {
        "Uttarakhand": ["Dehradun", "Mussoorie", "Nainital"],
        "Rajasthan": ["Ajmer", "Pilani", "Jaipur"],
        "Himachal Pradesh": ["Kasauli", "Shimla"],
        "Maharashtra": ["Pune", "Mumbai", "Panchgani"],
        "Karnataka": ["Bangalore", "Mangalore"],
        "Tamil Nadu": ["Ooty", "Chennai"],
        "Madhya Pradesh": ["Gwalior", "Indore"],
    }
    for st_name, cities in states_cities.items():
        st_obj, _ = StateMaster.objects.get_or_create(name=st_name)
        for c_name in cities:
            CityMaster.objects.get_or_create(state=st_obj, name=c_name)

    print("Seeding Institutions & Courses...")

    institutions_seed = [
        # --- ENGINEERING COLLEGES ---
        {
            "slug": "coep-technological-university-pune",
            "name": "COEP Technological University",
            "category": "engineering",
            "short_description": "Established in 1854, COEP is Asia's third oldest technical institute offering cutting-edge engineering disciplines and stellar corporate placements.",
            "state": "Maharashtra",
            "city": "Pune",
            "area": "Shivajinagar",
            "established_year": 1854,
            "rating": 4.9,
            "reviews_count": 1420,
            "is_featured": True,
            "top_rated": True,
            "nirf_rank": 52,
            "image_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuCuNwq1L0KGNCP6iFErrW3nESIrlCdpctljHYuTOI-sAhoZjDEEANStmzIObp64N2ga6eHfMQQ8T2jLzznz11Q0Gr07EO8SKKmh2AUUymBxa0uf7yYjWPvAyougndyE6ofb316VIrICoqLiQUoaMsNf0q3fZZTvoZQ1nLorChuDumd1IAxRbLv2OnnHhxNKzYpS0GmybaDOk-KBDKHGChsU3Bv9VOCAQlYmeBKfbq_P",
            "ownership": "Government (State)",
            "institute_type": "State Unitary University",
            "is_autonomous": True,
            "accreditations": ["NAAC A++", "NBA Accredited", "NIRF Rank #52"],
            "facilities": ["Hostel & Mess", "Robotics Lab", "Sports Grounds", "Wi-Fi Campus"],
            "courses": [
                {
                    "degree": "B.Tech",
                    "branch_or_specialization": "Computer Science & Engineering",
                    "duration": "4 Years",
                    "annual_fee": 165000,
                    "exams_accepted": ["MHT-CET", "JEE Main"],
                    "avg_package": 17.5,
                    "highest_package": 50.5,
                    "seats": 120,
                },
                {
                    "degree": "B.Tech",
                    "branch_or_specialization": "AI & Data Science",
                    "duration": "4 Years",
                    "annual_fee": 165000,
                    "exams_accepted": ["MHT-CET", "JEE Main"],
                    "avg_package": 16.8,
                    "highest_package": 45.0,
                    "seats": 60,
                },
            ],
        },
        {
            "slug": "nit-surathkal",
            "name": "National Institute of Technology Karnataka (NITK Surathkal)",
            "category": "engineering",
            "short_description": "Premier Institute of National Importance on the Arabian Sea coast, celebrated for world-class technical education, patents, and campus beach.",
            "state": "Karnataka",
            "city": "Mangalore",
            "area": "Surathkal",
            "established_year": 1960,
            "rating": 4.9,
            "reviews_count": 1650,
            "is_featured": True,
            "top_rated": True,
            "nirf_rank": 12,
            "image_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuCuNwq1L0KGNCP6iFErrW3nESIrlCdpctljHYuTOI-sAhoZjDEEANStmzIObp64N2ga6eHfMQQ8T2jLzznz11Q0Gr07EO8SKKmh2AUUymBxa0uf7yYjWPvAyougndyE6ofb316VIrICoqLiQUoaMsNf0q3fZZTvoZQ1nLorChuDumd1IAxRbLv2OnnHhxNKzYpS0GmybaDOk-KBDKHGChsU3Bv9VOCAQlYmeBKfbq_P",
            "ownership": "Government (Central)",
            "institute_type": "NIT",
            "is_autonomous": True,
            "accreditations": ["NIRF Rank #12", "NBA Accredited"],
            "facilities": ["Hostel & Mess", "Olympic Swimming Pool", "Library", "Wi-Fi Campus"],
            "courses": [
                {
                    "degree": "B.Tech",
                    "branch_or_specialization": "Computer Science & Engineering",
                    "duration": "4 Years",
                    "annual_fee": 175000,
                    "exams_accepted": ["JEE Main"],
                    "avg_package": 23.5,
                    "highest_package": 54.5,
                    "seats": 140,
                },
            ],
        },

        # --- MANAGEMENT COLLEGES ---
        {
            "slug": "sibm-pune",
            "name": "Symbiosis Institute of Business Management (SIBM)",
            "category": "management",
            "short_description": "Symbiosis flagship business school in Lavale Hills, renowned for student-driven culture, corporate partnerships, and stellar marketing & finance placements.",
            "state": "Maharashtra",
            "city": "Pune",
            "area": "Lavale",
            "established_year": 1978,
            "rating": 4.9,
            "reviews_count": 980,
            "is_featured": True,
            "top_rated": True,
            "nirf_rank": 17,
            "image_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuAtQ2zwHD9efiWiP0iLRBa7F-plLFyUgwzofg2Slf3L8cAI9gLgc3N3no88UHTuXQ7r3bEhRy7MkcmeBX0cD_IHjFVBrpZMPCTtYvKo1zfPK3ddOCMxKwfAT20uKpCxyBRSm-odXoxugqInNVd6SH2Tpy0uwcS4dPp3pBgizhcGzjVLWLDsNFvb_ctL01G58L4BplbfqA7xE2oNkq4i8pevctPuguHTZXsZQKUq0rP3",
            "ownership": "Private",
            "institute_type": "Deemed University",
            "is_autonomous": True,
            "accreditations": ["NAAC A++", "NIRF Rank #17"],
            "facilities": ["Hostel & Mess", "Auditorium", "Olympic Swimming Pool", "Wi-Fi Campus"],
            "courses": [
                {
                    "degree": "MBA",
                    "branch_or_specialization": "Marketing",
                    "duration": "2 Years",
                    "annual_fee": 1210000,
                    "total_fee": 2420000,
                    "exams_accepted": ["SNAP"],
                    "avg_package": 26.77,
                    "highest_package": 49.0,
                    "seats": 180,
                },
                {
                    "degree": "MBA",
                    "branch_or_specialization": "Finance",
                    "duration": "2 Years",
                    "annual_fee": 1210000,
                    "total_fee": 2420000,
                    "exams_accepted": ["SNAP"],
                    "avg_package": 25.4,
                    "highest_package": 45.0,
                    "seats": 90,
                },
            ],
        },
        {
            "slug": "spjimr-mumbai",
            "name": "S.P. Jain Institute of Management & Research (SPJIMR)",
            "category": "management",
            "short_description": "India's top autonomous B-School with prestigious AACSB & AMBA global accreditations and revolutionary Autumn Internships.",
            "state": "Maharashtra",
            "city": "Mumbai",
            "area": "Andheri West",
            "established_year": 1981,
            "rating": 4.8,
            "reviews_count": 710,
            "is_featured": True,
            "top_rated": True,
            "nirf_rank": 20,
            "image_url": "https://lh3.googleusercontent.com/aida-public/AB6AXuBfaCeq8bT6p9aqLoH8BiRhCpFiS54y2wv3h1K008yRSMvg_ebCg5Zpn8xmFwWr_T_GaeL_1dzNQU4NWHjV5U8PtvZz57v_ZE0gElBUfz3wiyd0mpRbueCuDFT5A3svb5p-gReH8Xfzzh8Xtr2oDx_9DOyZNqb8aTJyWStLw4oxhAHTKQ-O47M_qD6wnJBy9vbeyfEcOtFrwH-1Sl3ey4QRewCSpWfAd_gFYedXnwiC",
            "ownership": "Private",
            "institute_type": "Private Autonomous B-School",
            "is_autonomous": True,
            "accreditations": ["AACSB Accredited", "AMBA Accredited", "NIRF Rank #20"],
            "facilities": ["Hostel & Mess", "Library", "Auditorium", "Wi-Fi Campus"],
            "courses": [
                {
                    "degree": "PGDM",
                    "branch_or_specialization": "Finance",
                    "duration": "2 Years",
                    "annual_fee": 1125000,
                    "total_fee": 2250000,
                    "exams_accepted": ["CAT", "GMAT"],
                    "avg_package": 33.02,
                    "highest_package": 77.8,
                    "seats": 120,
                },
            ],
        },
    ]

    for item in institutions_seed:
        courses_data = item.pop("courses")
        inst, created = Institution.objects.update_or_create(
            slug=item["slug"],
            defaults=item,
        )
        if created or inst.courses.count() == 0:
            inst.courses.all().delete()
            for c in courses_data:
                Course.objects.create(institution=inst, **c)

    print(f"Seeded {Institution.objects.count()} institutions and {Course.objects.count()} courses!")


if __name__ == "__main__":
    run()
