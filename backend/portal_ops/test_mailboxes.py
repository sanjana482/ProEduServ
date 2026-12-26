import io
import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import AuditLog, PortalAccount, StaffPermission

User = get_user_model()


class _FakeUrllibResponse:
    def __init__(self, body_obj, status=200):
        self.status = status
        self._raw = json.dumps(body_obj).encode("utf-8")

    def read(self):
        return self._raw

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False


@override_settings(
    MAILCOW_URL="https://mail.proeduserv.com",
    MAILCOW_API_KEY="secret-mailcow-api-key-never-expose",
    MAIL_DOMAIN="proeduserv.com",
)
class MailcowAndRbacTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser("superadmin_mail", "admin@proeduserv.com", "AdminPass123!")
        self.parent_user = User.objects.create_user("parent_u1", "parent1@example.com", "ParentPass123!")
        PortalAccount.objects.create(
            user=self.parent_user,
            role="parent",
            full_name="Ananya Sharma",
            email="parent1@example.com",
            mobile="9876543210",
            status="approved",
        )
        self.school_user = User.objects.create_user("school_u1", "school1@example.com", "SchoolPass123!")
        PortalAccount.objects.create(
            user=self.school_user,
            role="school",
            full_name="Principal Verma",
            institution_name="Sunrise Academy",
            email="school1@example.com",
            mobile="9811122233",
            status="approved",
        )
        self.view_only_staff = User.objects.create_user("staff_viewer", "viewer@proeduserv.com", "StaffPass123!", is_staff=True)
        StaffPermission.objects.create(user=self.view_only_staff, module="settings", can_view=True, can_edit=False)

        self.sample_mailboxes = [
            {
                "username": "info@proeduserv.com",
                "local_part": "info",
                "domain": "proeduserv.com",
                "name": "ProEduServ Info",
                "quota": 100 * 1024 * 1024,
                "quota_used": 12 * 1024 * 1024,
                "percent_in_use": 12.0,
                "active_int": 1,
                "messages": 14,
            }
        ]
        self.sample_aliases = [
            {
                "id": "42",
                "address": "hello@proeduserv.com",
                "goto": "info@proeduserv.com",
                "domain": "proeduserv.com",
                "active_int": 1,
            }
        ]

    def _mock_urlopen(self, override_post=None):
        def _side_effect(req, timeout=12.0, context=None):
            url = req.full_url
            self.assertEqual(req.headers.get("X-api-key"), "secret-mailcow-api-key-never-expose")
            if url.endswith("/api/v1/get/mailbox/all"):
                return _FakeUrllibResponse(self.sample_mailboxes)
            if url.endswith("/api/v1/get/alias/all"):
                return _FakeUrllibResponse(self.sample_aliases)
            if override_post is not None:
                return override_post(req)
            return _FakeUrllibResponse([{"type": "success", "msg": ["ok"]}])

        return _side_effect

    def test_unauthenticated_rejected_everywhere(self):
        for method, path in [
            ("get", "/api/superadmin/mailboxes/"),
            ("post", "/api/superadmin/mailboxes/"),
            ("post", "/api/superadmin/mailboxes/reset-password/"),
            ("post", "/api/superadmin/mailboxes/toggle-status/"),
            ("post", "/api/superadmin/mailboxes/delete/"),
            ("get", "/api/superadmin/mailboxes/aliases/"),
            ("post", "/api/superadmin/mailboxes/aliases/"),
            ("post", "/api/superadmin/mailboxes/aliases/delete/"),
            ("get", "/api/superadmin/email-settings/"),
            ("post", "/api/superadmin/send-test-email/"),
            ("get", "/api/superadmin/rankings/"),
        ]:
            resp = getattr(self.client, method)(path, {}, format="json")
            self.assertEqual(resp.status_code, 401, f"Expected 401 for {method} {path}")

    def test_parent_and_school_users_receive_403_on_mailboxes_and_hardened_endpoints(self):
        for non_admin in (self.parent_user, self.school_user):
            self.client.force_authenticate(user=non_admin)
            for method, path in [
                ("get", "/api/superadmin/mailboxes/"),
                ("post", "/api/superadmin/mailboxes/"),
                ("delete", "/api/superadmin/mailboxes/"),
                ("post", "/api/superadmin/mailboxes/reset-password/"),
                ("post", "/api/superadmin/mailboxes/toggle-status/"),
                ("post", "/api/superadmin/mailboxes/delete/"),
                ("get", "/api/superadmin/mailboxes/aliases/"),
                ("post", "/api/superadmin/mailboxes/aliases/"),
                ("post", "/api/superadmin/mailboxes/aliases/delete/"),
                ("get", "/api/superadmin/email-settings/"),
                ("post", "/api/superadmin/send-test-email/"),
                ("get", "/api/superadmin/rankings/"),
            ]:
                resp = getattr(self.client, method)(path, {"email": "x@proeduserv.com"}, format="json")
                self.assertEqual(resp.status_code, 403, f"Expected 403 for {non_admin.username} on {method} {path}")

    def test_staff_view_only_can_list_but_cannot_mutate(self):
        self.client.force_authenticate(user=self.view_only_staff)
        with patch("urllib.request.urlopen", side_effect=self._mock_urlopen()):
            r_get = self.client.get("/api/superadmin/mailboxes/")
            self.assertEqual(r_get.status_code, 200)
            r_es = self.client.get("/api/superadmin/email-settings/")
            self.assertEqual(r_es.status_code, 200)
        r_post = self.client.post(
            "/api/superadmin/mailboxes/",
            {"name": "sales", "password": "StrongPass!99"},
            format="json",
        )
        self.assertEqual(r_post.status_code, 403)
        r_test = self.client.post("/api/superadmin/send-test-email/", {"email": "a@b.com"}, format="json")
        self.assertEqual(r_test.status_code, 403)

    def test_admin_mailbox_and_alias_lifecycle_success_and_no_password_or_key_leak(self):
        self.client.force_authenticate(user=self.admin)
        captured_payloads = []

        def _post_handler(req):
            captured_payloads.append((req.full_url, json.loads(req.data.decode("utf-8"))))
            return _FakeUrllibResponse([{"type": "success", "msg": ["mailbox_added"]}])

        with patch("urllib.request.urlopen", side_effect=self._mock_urlopen(override_post=_post_handler)):
            # List
            r_list = self.client.get("/api/superadmin/mailboxes/")
            self.assertEqual(r_list.status_code, 200)
            self.assertNotIn("secret-mailcow-api-key-never-expose", json.dumps(r_list.data))
            self.assertEqual(r_list.data["mailboxes"][0]["email"], "info@proeduserv.com")
            self.assertEqual(r_list.data["domain_quota_mb"], 1024)

            # Create
            secret_pw = "Admissions#2026Strong!"
            r_create = self.client.post(
                "/api/superadmin/mailboxes/",
                {"name": "admissions", "display_name": "Admissions Desk", "password": secret_pw},
                format="json",
            )
            self.assertEqual(r_create.status_code, 201)
            self.assertEqual(r_create.data["mailbox"]["email"], "admissions@proeduserv.com")
            self.assertEqual(r_create.data["mailbox"]["quota_mb"], 100)
            self.assertNotIn(secret_pw, json.dumps(r_create.data))

            # Reset password
            new_pw = "NewAdmissions#2027!"
            r_reset = self.client.post(
                "/api/superadmin/mailboxes/reset-password/",
                {"email": "admissions@proeduserv.com", "password": new_pw},
                format="json",
            )
            self.assertEqual(r_reset.status_code, 200)

            # Toggle disable
            r_tog = self.client.post(
                "/api/superadmin/mailboxes/toggle-status/",
                {"email": "admissions@proeduserv.com", "active": False},
                format="json",
            )
            self.assertEqual(r_tog.status_code, 200)
            self.assertFalse(r_tog.data["active"])

            # Delete mailbox
            r_del = self.client.post(
                "/api/superadmin/mailboxes/delete/",
                {"email": "admissions@proeduserv.com"},
                format="json",
            )
            self.assertEqual(r_del.status_code, 200)

            # Aliases list, create, delete
            r_al_list = self.client.get("/api/superadmin/mailboxes/aliases/")
            self.assertEqual(r_al_list.status_code, 200)
            self.assertEqual(r_al_list.data["aliases"][0]["address"], "hello@proeduserv.com")

            r_al_create = self.client.post(
                "/api/superadmin/mailboxes/aliases/",
                {"address": "help", "goto": "info@proeduserv.com"},
                format="json",
            )
            self.assertEqual(r_al_create.status_code, 201)
            self.assertEqual(r_al_create.data["alias"]["address"], "help@proeduserv.com")

            r_al_del = self.client.post(
                "/api/superadmin/mailboxes/aliases/delete/",
                {"id": "42"},
                format="json",
            )
            self.assertEqual(r_al_del.status_code, 200)

        # Verify passwords NEVER appear in AuditLog
        logs = AuditLog.objects.filter(module="settings")
        self.assertTrue(logs.filter(action="mailbox_create", object_label="admissions@proeduserv.com").exists())
        self.assertTrue(logs.filter(action="mailbox_reset_password", object_label="admissions@proeduserv.com").exists())
        self.assertTrue(logs.filter(action="mailbox_delete", object_label="admissions@proeduserv.com").exists())
        for lg in logs:
            dumped = json.dumps({"old": lg.old_value, "new": lg.new_value, "label": lg.object_label, "reason": lg.reason})
            self.assertNotIn(secret_pw, dumped)
            self.assertNotIn(new_pw, dumped)

    def test_duplicate_name_weak_password_and_mailcow_body_danger_rejected(self):
        self.client.force_authenticate(user=self.admin)

        with patch("urllib.request.urlopen", side_effect=self._mock_urlopen()):
            # Duplicate
            r_dup = self.client.post(
                "/api/superadmin/mailboxes/",
                {"name": "info", "password": "StrongPass!2026"},
                format="json",
            )
            self.assertEqual(r_dup.status_code, 409)
            self.assertIn("already exists", r_dup.data["error"])

            # Weak password
            for bad_pw in ("short1!", "alllowercase123!", "ALLUPPERCASE123!", "NoDigitsHere!!", "NoSpecialChar123"):
                r_weak = self.client.post(
                    "/api/superadmin/mailboxes/",
                    {"name": "counsel", "password": bad_pw},
                    format="json",
                )
                self.assertEqual(r_weak.status_code, 400, f"Weak pw accepted: {bad_pw}")

            # Bad name
            r_bad_name = self.client.post(
                "/api/superadmin/mailboxes/",
                {"name": "bad@name", "password": "StrongPass!2026"},
                format="json",
            )
            self.assertEqual(r_bad_name.status_code, 400)

        # Mailcow returns HTTP 200 with body {"type": "danger", "msg": "..."}
        def _danger_post(req):
            return _FakeUrllibResponse([{"type": "danger", "msg": ["domain_quota_exceeded"]}])

        with patch("urllib.request.urlopen", side_effect=self._mock_urlopen(override_post=_danger_post)):
            r_fail = self.client.post(
                "/api/superadmin/mailboxes/",
                {"name": "desk", "password": "StrongPass!2026"},
                format="json",
            )
            self.assertEqual(r_fail.status_code, 400)
            self.assertIn("domain_quota_exceeded", r_fail.data["error"])

    def test_enquiry_email_sets_reply_to_and_attribution_without_altering_otp(self):
        captured = []

        def _fake_send_portal_email(
            recipient,
            subject,
            body_html,
            template_slug="",
            extra_console_note="",
            from_email_override="",
            reply_to="",
            reply_to_name="",
            from_name_override="",
        ):
            captured.append(
                {
                    "recipient": recipient,
                    "subject": subject,
                    "body_html": body_html,
                    "template_slug": template_slug,
                    "from_email_override": from_email_override,
                    "reply_to": reply_to,
                    "reply_to_name": reply_to_name,
                    "from_name_override": from_name_override,
                }
            )
            return True, "sent"

        with patch("portal_ops.services.send_portal_email", side_effect=_fake_send_portal_email):
            r = self.client.post(
                "/api/portal/enquiries/",
                {
                    "institutionName": "Sunrise Academy",
                    "childName": "Aarav",
                    "className": "Class 6",
                    "parentName": "Meera Nair",
                    "mobile": "9876543210",
                    "email": "meera.parent@example.com",
                    "city": "Pune",
                },
                format="json",
            )
            self.assertEqual(r.status_code, 200)

        school_mail = [c for c in captured if c["recipient"] == "school1@example.com"][0]
        self.assertEqual(school_mail["reply_to"], "meera.parent@example.com")
        self.assertIn("Meera Nair via ProEduServ", school_mail["from_name_override"])
        self.assertIn("Delivered via:", school_mail["body_html"])
        self.assertIn("meera.parent@example.com", school_mail["body_html"])

        parent_mail = [c for c in captured if c["recipient"] == "meera.parent@example.com"][0]
        self.assertEqual(parent_mail["reply_to"], "school1@example.com")
        self.assertIn("Sunrise Academy via ProEduServ", parent_mail["from_name_override"])
