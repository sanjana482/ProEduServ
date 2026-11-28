# ProEduServ.com — Frontend & Design Prototype

**Project:** ProEduServ.com — India's Trusted Academic Search Platform  
**Target Categories:**
- Boarding Schools
- Management Colleges (MBA / PGDM / BBA)
- Engineering Colleges (B.Tech / M.Tech)

---

## 1. Localhost Pe Kaise Run Karein (Quick Start)

Open PowerShell terminal:

```powershell
cd d:\proeduserv\frontend
npm run dev
```

Browser me open karein:
👉 **http://localhost:3000**

---

## 2. Completed & Ready Pages (Full Design & Responsive UI)

1. **Home Page (`/`)**:
   - Header with helpline banner & verified academic admissions 2025–26.
   - Hero Section with architectural collegiate arches, badges, search bar, stat counters (14,500+ Institutes, 28 States, 350+ Cities).
   - 3 Numbered Sectors (01 Boarding Schools, 02 Management Colleges, 03 Engineering Colleges).
   - Pan-India Academic Geography (Browse by State - Imperial Purple `#5B2A86`).
   - Featured This Week (Institutional cards: SIBM Pune, COEP Tech, Doon Valley, Lawrence Heritage).
   - Institutional Listing Partnership CTA Banner.

2. **State Page (`/states/maharashtra`)**:
   - Breadcrumbs & Geographic Hub badge.
   - Quick statistics (Boarding, MBA, B.Tech, Annual fee range).
   - Category filter pills (`All Institutes`, `Boarding Schools`, `Management`, `Engineering`).
   - Campus city clusters (Pune, Mumbai, Nagpur, Nashik, etc.).
   - Left Sidebar Filters (Annual fees, Affiliations, Ratings, Campus facilities).
   - Institute listing cards with view details & enquiry triggers.

3. **City Page (`/city/pune`)**:
   - Oxford of the East header with verified listing counters.
   - Interactive filter bar (Budget, User ratings, Sort by, Live locality search).
   - 3-column institutional grid cards with NIRF rank, CS Median placement CTC, fees.
   - Editorial section: "Why Pune is India's Foremost Knowledge Capital".

4. **Institution / College Detail Page (`/institution/sibm-pune`)**:
   - Header with NIRF #17, NAAC A++, AACSB badges & review stars.
   - Campus Image Mosaic Gallery (+18 Photos view gallery).
   - Quick Facts strip (Established, Flagship fees, Campus size, Highest/Avg CTC).
   - Sticky in-page navigation tabs (Overview, Facilities, Fees, Admissions, Reviews, Similar).
   - Placement Bento Callout Grid (₹35.05 LPA Highest CTC, ₹26.77 LPA Average CTC, 110+ Recruiters).
   - Facilities Grid (300-acre Wi-Fi, Amphitheaters, Bloomberg Lab, Olympic Pool, etc.).
   - Fee breakdown table & Admission criteria with SNAP cutoff timeline.
   - Sticky Official Enquiry Card ("ProEduServ Desk").

5. **Category Directories & Utility Pages**:
   - `/boarding-schools`
   - `/management-colleges`
   - `/engineering-colleges`
   - `/states`
   - `/contact`
   - `/login`

---

## 3. Database & Backend (Next Phase)

Jab aap pgAdmin se local database setup karenge:
- Backend Django models me `Institution` model ko connect karenge.
- Super Admin, School Dashboard, aur Parent Dashboard ko is frontend ke sath connect karenge.
