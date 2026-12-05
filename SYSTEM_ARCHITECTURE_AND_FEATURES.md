# ProEduServ — System Architecture & Features

## 1. Architecture Overview
- **Frontend:** Next.js 14 (App Router, TypeScript, Tailwind CSS) with ProEduServ's purple/lavender design system (`#430d6e`, `#5b2a86`, `#fef7ff`, `#fc7129`).
- **Backend:** Django 5.0 + Django REST Framework + SimpleJWT + PostgreSQL (`dj_database_url` / SQLite fallback).
- **New Core Operations App:** `backend/portal_ops/` (29 database models covering Auth/OTP/Captcha, Granular RBAC Team & Permission Requests, Audit Logs, Version Snapshots & Revert System, Pending Owner Approvals, Tickets Inbox, Plans/Subscriptions/Coupons/GST Invoices, Content CRUD, Full SEO Landing Pages & Redirects, SiteConfig, Master Data & Synonyms, SMTP Email Config/Templates/Logs, Institution Rankings, Notifications, Search Logs, Recommendations, Entry Popup, and Soft-Delete Trash).

## 2. Key Modules & Routes
- **Public & Portal Auth:** `/login`, `/register`, `/parent`, `/school`, `/notifications`
- **Super Admin Panel (`/super-admin` only — zero public navbar/footer links):**
  - Overview Dashboard, Homepage Control (CMS), All Institutions, Add New / Bulk Import, Review Queue, SEO & URLs Manager, Leads
  - **Enterprise Tabs (`SuperAdminEnterpriseTabs.tsx`):**
    - `Owner Approvals`: Side-by-side `old_data` vs `new_data` diff, mandatory written reason, email + notification alert, Revert support
    - `Duplicates Detector`: Detects duplicate name + city records
    - `Tickets Inbox`: Multi-source tickets (student/owner/public), priority/status, reply thread + email alert
    - `Team & RBAC`: Staff accounts with `module x action` matrix (`view`, `create`, `edit`, `delete`, `approve`, `export`, `revert`) + Permission Request workflow
    - `Plans & Billing`: Plans CRUD, Subscriptions, Invoices, Coupons
    - `Content CRUD`: Blogs, News, Guides, Videos, Stories, FAQs, Static/Custom Pages
    - `Landing SEO & Redirects`: `LandingPageRecord` CRUD, Recalculate from DB, `301/410` Redirects
    - `Site, SMTP & Popup`: Provider-agnostic `django.core.mail` SMTP settings, Send Test Email, Popup toggle & heading, Broadcasts
    - `Master Data & Synonyms`: States, Cities, Boards, Streams, Multilingual Search Synonyms
    - `Rankings Control`: Global / Category / City / State rank overrides & pinning
    - `Logs & Revert`: Audit Logs, Version Snapshots + Revert button, Email Logs, Search Logs, Trash/Restore, CSV & JSON exports
- **Smart Multilingual & Intent Search (`/api/search/`):** Supports Devanagari Hindi (`इंजीनियरिंग`, `पुणे`, etc.), transliteration (`ingineering`, `skool`), DB synonyms (`btech`, `mba`), `"top N"` intent parsing, and logs every query to `SearchLog`.
- **Notification Bell + Sound (`NotificationBell.tsx`):** Live polling (paused on hidden tab, catches up on focus), Web Audio chime on new unread items, persistent mute/unmute toggle.
- **Entry Counselling Popup (`EntryCounsellingPopup.tsx`):** Delay & frequency controlled, distorted Image Captcha + Email OTP verification before lead submission.

## 3. Environment Variables Setup (Localhost, Render, Vercel)

### Backend (`backend/.env` on Localhost & Render Environment Variables)
```env
DJANGO_SECRET_KEY=your-strong-secret-key
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=your-render-backend.onrender.com,localhost,127.0.0.1
DATABASE_URL=postgres://user:password@host:5432/dbname
CORS_ALLOWED_ORIGINS=https://your-site.vercel.app,http://localhost:3000
CSRF_TRUSTED_ORIGINS=https://your-site.vercel.app
FRONTEND_URL=https://your-site.vercel.app
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=ProEduServ <your-email@gmail.com>
```
*(Note: When `EMAIL_HOST_USER` is blank on localhost, OTPs are printed to the Django backend console and logged in `EmailLog` with status `console`.)*

### Frontend (`frontend/.env.local` & Vercel Project Settings)
```env
NEXT_PUBLIC_API_URL=https://your-render-backend.onrender.com/api
NEXT_PUBLIC_SITE_URL=https://your-site.vercel.app
```
