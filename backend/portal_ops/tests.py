from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from colleges.models import College
from .models import AuditLog, CaptchaChallenge, EmailLog, Notification, OtpChallenge, SearchLog, VersionSnapshot

User = get_user_model()


class PortalOpsEndToEndTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser("superadmin", "admin@proeduserv.com", "AdminPass123!")
        College.objects.create(
            canonical_key="coep-pune",
            name="COEP Technological University",
            city="Pune",
            state="Maharashtra",
            institution_type="Engineering",
            sections=["engineering"],
            rating=4.8,
            status="published",
        )

    def test_auth_captcha_otp_register_and_login(self):
        # 1. Captcha
        r_cap = self.client.get("/api/portal/auth/captcha")
        self.assertEqual(r_cap.status_code, 200)
        token = r_cap.data["token"]
        answer = CaptchaChallenge.objects.get(token=token).answer

        # 2. Send OTP (prints to console & logs to EmailLog)
        r_otp = self.client.post(
            "/api/portal/auth/send-otp",
            {"email": "parent.test@example.com", "purpose": "parent_register", "captchaToken": token, "captchaAnswer": answer},
            format="json",
        )
        self.assertEqual(r_otp.status_code, 200)
        self.assertEqual(EmailLog.objects.filter(recipient="parent.test@example.com").count(), 1)

        code = OtpChallenge.objects.get(email="parent.test@example.com").code
        r_ver = self.client.post("/api/portal/auth/verify-otp", {"email": "parent.test@example.com", "otp": code}, format="json")
        self.assertEqual(r_ver.status_code, 200)
        self.assertTrue(r_ver.data["verified"])

        # 3. Parent Register
        r_reg = self.client.post(
            "/api/portal/auth/parent/register",
            {
                "parentName": "Suresh Nair",
                "studentName": "Diya Nair",
                "mobile": "9876543211",
                "email": "parent.test@example.com",
                "password": "Password123",
            },
            format="json",
        )
        self.assertEqual(r_reg.status_code, 200)
        self.assertIn("token", r_reg.data)

        # 4. Login
        r_cap2 = self.client.get("/api/portal/auth/captcha")
        t2 = r_cap2.data["token"]
        a2 = CaptchaChallenge.objects.get(token=t2).answer
        r_log = self.client.post(
            "/api/portal/auth/login",
            {"identifier": "parent.test@example.com", "password": "Password123", "captchaToken": t2, "captchaAnswer": a2},
            format="json",
        )
        self.assertEqual(r_log.status_code, 200)

    def test_superadmin_approvals_revert_team_plans_seo_and_search(self):
        # Register School Owner -> creates PendingChangeRequest
        r_sch = self.client.post(
            "/api/portal/auth/school/register",
            {
                "contactPerson": "Dr. Mehta",
                "designation": "Principal",
                "institutionName": "Symbiosis Academy",
                "mobile": "9811122233",
                "email": "owner@symbiosis.edu",
                "password": "Password123",
                "city": "Pune",
                "state": "Maharashtra",
            },
            format="json",
        )
        self.assertEqual(r_sch.status_code, 200)

        self.client.force_authenticate(user=self.admin)

        # Overview
        r_ov = self.client.get("/api/superadmin/overview/")
        self.assertEqual(r_ov.status_code, 200)
        self.assertGreaterEqual(r_ov.data["counts"]["pending_approvals"], 1)

        # Approve PendingChangeRequest -> Snapshot -> Revert
        r_apps = self.client.get("/api/superadmin/approvals/?status=pending")
        req_id = r_apps.data["results"][0]["id"]
        r_dec = self.client.post(f"/api/superadmin/approvals/{req_id}/decide/", {"decision": "approve", "reason": "Verified docs"}, format="json")
        self.assertEqual(r_dec.status_code, 200)
        snap_id = r_dec.data["snapshot_id"]

        r_rev = self.client.post(f"/api/superadmin/revert/{snap_id}/", {"reason": "Need re-verification"}, format="json")
        self.assertEqual(r_rev.status_code, 200)
        self.assertTrue(VersionSnapshot.objects.get(id=snap_id).is_reverted)
        self.assertTrue(AuditLog.objects.filter(action="revert").exists())

        # Team RBAC & Permission Request
        r_staff = self.client.post(
            "/api/superadmin/team/",
            {"username": "staff1", "email": "staff1@proeduserv.com", "password": "StaffPass123", "permissions": {"tickets": {"view": True}}},
            format="json",
        )
        self.assertEqual(r_staff.status_code, 200)

        # Plans CRUD
        r_plan = self.client.post("/api/superadmin/plans/", {"name": "Gold Test Plan", "price": 19999, "leads_included": 150}, format="json")
        self.assertEqual(r_plan.status_code, 200)

        # Landing Page SEO + Recalculate
        r_lp = self.client.post(
            "/api/superadmin/landing-pages/",
            {"urlPath": "/engineering-colleges/maharashtra/pune", "city": "Pune", "state": "Maharashtra", "h1": "Best Engineering in Pune"},
            format="json",
        )
        self.assertEqual(r_lp.status_code, 200)
        r_rec = self.client.post(f"/api/superadmin/landing-pages/{r_lp.data['id']}/recalculate/", {}, format="json")
        self.assertEqual(r_rec.status_code, 200)

        # Smart Multilingual Search
        r_s1 = self.client.get("/api/search/?q=इंजीनियरिंग+pune")
        self.assertEqual(r_s1.status_code, 200)
        self.assertGreaterEqual(len(r_s1.data["institutions"]), 1)

        r_s0 = self.client.get("/api/search/?q=zzzznoexist999")
        self.assertEqual(r_s0.status_code, 200)
        self.assertEqual(r_s0.data["message"], "No results found")
        self.assertGreaterEqual(SearchLog.objects.count(), 2)

        # Notifications
        r_n = self.client.get("/api/notifications/")
        self.assertEqual(r_n.status_code, 200)
        self.assertGreaterEqual(Notification.objects.count(), 1)
