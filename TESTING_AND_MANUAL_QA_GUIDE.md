# ProEduServ — Testing & Manual QA Guide

## 1. Automated Verification Results
- **Django System Check (`python manage.py check`):** Passed (`0 issues`).
- **Django Migrations (`makemigrations portal_ops` + `migrate`):** Applied `portal_ops.0001_initial` (29 models) cleanly.
- **Backend API & Integration Test Suite (`python manage.py test portal_ops -v 2`):**
  - `test_auth_captcha_otp_register_and_login`: **PASSED** (Captures SVG captcha, sends OTP via SMTP/console & verifies `EmailLog`, verifies OTP, registers Parent, logs in with JWT + Captcha).
  - `test_superadmin_approvals_revert_team_plans_seo_and_search`: **PASSED** (Registers School Owner -> creates `PendingChangeRequest`, checks `/api/superadmin/overview/`, approves with mandatory reason -> generates `VersionSnapshot`, reverts snapshot -> verifies `AuditLog`, creates RBAC staff, creates Plan, creates `LandingPageRecord` & runs Recalculate from DB, tests Hindi + City smart search & zero-result `"No results found"` + `SearchLog` + `Notification`).
- **`#` Link Scan (`Select-String -Pattern 'href=["'\'']#'`):** Passed (`0` `#` links found across `frontend/src`).

## 2. Manual QA Checklist
1. **Login & Register (`/login`, `/register`):**
   - Test sliding overlay flip animation, `Parent / Student` vs `School Owner` tabs, Back arrow button, ProEduServ logo, and distorted 6-char CAPTCHA refresh.
   - In Create Account: verify Password field only unlocks *after* 6-digit Email OTP verification succeeds.
2. **Parent & School Dashboards (`/parent`, `/school`):**
   - Test collapsible sidebar, top search/notifications, 4-stage application tracker, 10-step school profile wizard, lead unlock, GST invoice print.
3. **Super Admin Panel (`/super-admin`):**
   - Verify no Super Admin link exists in public Header or Footer.
   - Open `Owner Approvals`, inspect side-by-side diff, approve/reject with mandatory reason, then test `Revert` in `Logs & Revert` -> `snapshots`.
   - Test `Site, SMTP & Popup` -> Send Test Email & Popup toggle.
   - Test `NotificationBell` mute/unmute and `/notifications`.
