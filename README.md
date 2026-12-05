# ProEduServ — Education Discovery & Admissions Marketplace

**ProEduServ** is a full-stack, database-driven education discovery and lead-generation platform for **Engineering Colleges**, **Management Colleges (MBA / PGDM)**, and **Boarding Schools** across India.

Built with **Next.js (App Router, TypeScript, Tailwind CSS)** on the frontend and **Django REST Framework + PostgreSQL** on the backend, the platform connects **Parents / Students**, **Institution Owners**, and **Super Admins** through real-time approvals, masked lead management, dynamic SEO, and a built-in Blog CMS.

---

## Key Features

### 1. Public Discovery & Personalization
- **Dynamic Category Personalization:** Switching between **Engineering (B.Tech / M.Tech)**, **Management (MBA / PGDM)**, and **Boarding Schools** updates the homepage **Featured**, **Recommended**, **Blogs**, **Branch / Board Explorer**, **Fee Budget Planner**, and **Entrance Exam / Heritage Hub** sections.
- **State & City Listing Pages:** Responsive listing pages (`/engineering-colleges`, `/management-colleges`, `/boarding-schools`, and state/city routes) with multi-faceted filters, sorting, mobile slide-over filter drawer, and Super Admin SEO/About/FAQ overrides.
- **3-Step Institution Enquiry & Counselling:** Context-aware enquiry modal (showing only actual courses for colleges and offered grades for boarding schools), separate **Counselling Leads** flow, and **Compare** tool (`/compare`).
- **Blogs & SEO:** Public blog listing (`/blog`) and article pages (`/blog/[slug]`) with `Article` JSON-LD structured data and dynamic `sitemap.xml`.

### 2. Parent / Student Portal (`/login`, `/parent`)
- Dedicated **Parent / Student** authentication with SVG CAPTCHA, Email OTP verification, password strength meter, and persistent JWT sessions.
- Shortlist institutions, submit & track enquiries, write reviews, raise support tickets, and receive real-time notifications.

### 3. Institution Owner Portal (`/institution-login`, `/school`)
- Dedicated **Institution Owner** registration & login with immediate duplicate-email detection, Email OTP, and Super Admin approval workflow.
- **Masked Leads & Plan Credits:** Incoming parent enquiries arrive masked; owners purchase plans (with optional **Featured** / **Recommended** auto-placement) and unlock leads using credits.
- **Approval-Gated Profile Edits:** Profile updates and new institution requests are queued as `PendingChangeRequest` items and published only after Super Admin review.

### 4. Super Admin Panel (`/super-admin`)
- **Operations & Approvals:** Unified **Owners & Approvals** table + modal (formatted field diffs, linked institutions, approve/reject with mandatory reason, password management), **Registered Parents** directory, **Duplicates Detector**, **Enquiries**, **Counselling Leads**, **Tickets Inbox**, and **Team & RBAC**.
- **CMS, Blogs & SEO:** **Homepage Control (CMS)**, **Blogs & Articles** (Draft / Scheduled / Published), **Listing SEO & About**, **Redirects**, **Rankings Control**, **Plans & Billing**, **Provider-Agnostic SMTP Settings**, and **Audit Logs with Snapshot Revert**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js `14.2.35` (App Router), React `18`, TypeScript `5`, Tailwind CSS `3.4`, Lucide Icons |
| **Backend** | Django `5.0.14`, Django REST Framework `3.15.2`, `django-cors-headers`, Gunicorn, WhiteNoise |
| **Database** | PostgreSQL (`psycopg[binary]`, `dj-database-url`) |
| **Auth & Email** | JWT Sessions, Image/SVG CAPTCHA, Django SMTP (`django.core.mail`) |

---

## Project Structure

```text
proeduserv/
├── backend/
│   ├── config/          # Django settings, URLs, WSGI/ASGI
│   ├── colleges/        # Colleges, Boarding Schools, Courses, Fees, Placements
│   ├── institutions/    # Institution directory & search models
│   ├── portal_ops/      # Auth, OTP, Parent/Owner portals, Super Admin APIs, SMTP service
│   ├── sections/        # Homepage CMS, Featured/Recommended, Listing SEO
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── src/app/
    │   ├── page.tsx                 # Dynamic personalized homepage
    │   ├── login/                   # Parent / Student login & registration
    │   ├── institution-login/       # Institution Owner login & registration
    │   ├── parent/                  # Parent Dashboard
    │   ├── school/                  # Institution Owner Dashboard
    │   ├── super-admin/             # Super Admin Panel
    │   ├── blog/                    # Public Blog listing & detail pages
    │   ├── engineering-colleges/    # Engineering listings
    │   ├── management-colleges/     # Management listings
    │   ├── boarding-schools/        # Boarding school listings
    │   └── components/              # Shared UI, modals, Header, NotificationBell
    └── package.json
```

---

## Local Development Setup

### 1. Backend (Django)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### 2. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
By default, the frontend connects to `http://127.0.0.1:8000/api` unless `NEXT_PUBLIC_API_URL` is configured.

---

## Verification Commands

```bash
# Backend system check & end-to-end tests
cd backend
python manage.py check
python manage.py test portal_ops -v 2

# Frontend TypeScript & production build check
cd frontend
npx tsc --noEmit
npm run build
```

---

## Deployment Environment Variables

### Render (Django Backend)
- `DJANGO_SECRET_KEY`: Strong random production secret key
- `DJANGO_DEBUG`: `False`
- `DJANGO_ALLOWED_HOSTS`: Your Render service domain (e.g. `proeduserv-api.onrender.com`)
- `DATABASE_URL`: PostgreSQL connection string
- `CORS_ALLOWED_ORIGINS`: Comma-separated Vercel frontend URL(s) (e.g. `https://proeduserv.vercel.app`)
- `EMAIL_HOST`: SMTP server host (e.g. `smtp.gmail.com`)
- `EMAIL_PORT`: `587`
- `EMAIL_USE_TLS`: `True`
- `EMAIL_HOST_USER`: SMTP username / sender email
- `EMAIL_HOST_PASSWORD`: SMTP password / App Password
- `DEFAULT_FROM_EMAIL`: Sender display address (e.g. `ProEduServ <noreply@yourdomain.com>`)

### Vercel (Next.js Frontend)
- `NEXT_PUBLIC_API_URL`: Live Render backend API URL ending with `/api` (e.g. `https://proeduserv-api.onrender.com/api`)
