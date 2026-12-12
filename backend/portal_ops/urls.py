from django.urls import path
from . import views
from . import portal_views as pv

urlpatterns = [
    # Portal Auth (used by /login, /register, /parent, /school & Entry Popup)
    path("portal/auth/captcha", views.portal_captcha),
    path("portal/auth/captcha/", views.portal_captcha),
    path("portal/auth/check-email", views.portal_check_email),
    path("portal/auth/send-otp", views.portal_send_otp),
    path("portal/auth/send-otp/", views.portal_send_otp),
    path("portal/auth/verify-otp", views.portal_verify_otp),
    path("portal/auth/verify-otp/", views.portal_verify_otp),
    path("portal/auth/parent/register", views.portal_parent_register),
    path("portal/auth/school/register", views.portal_school_register),
    path("portal/auth/login", views.portal_login),
    path("portal/auth/reset-password", views.portal_reset_password),
    path("portal/auth/change-password", views.portal_change_password),

    # Super Admin Operations & RBAC
    path("superadmin/overview/", views.superadmin_overview),
    path("superadmin/team/", views.superadmin_team),
    path("superadmin/team/<int:user_id>/", views.superadmin_team_detail),
    path("superadmin/permission-requests/", views.superadmin_permission_requests),
    path("superadmin/permission-requests/<int:req_id>/decide/", views.superadmin_permission_request_decide),
    path("superadmin/approvals/", views.superadmin_approvals_list),
    path("superadmin/approvals/<int:req_id>/decide/", views.superadmin_approval_decide),
    path("superadmin/duplicates/", views.superadmin_duplicates),
    path("superadmin/tickets/", views.superadmin_tickets),
    path("superadmin/tickets/<int:ticket_id>/reply/", views.superadmin_ticket_reply),

    # Plans, Subscriptions, Invoices
    path("superadmin/plans/", views.superadmin_plans),
    path("superadmin/plans/<int:plan_id>/", views.superadmin_plan_detail),
    path("superadmin/coupons/", views.superadmin_coupons),
    path("superadmin/coupons/<int:coupon_id>/", views.superadmin_coupon_detail),
    path("superadmin/subscriptions/", views.superadmin_subscription_manage),
    path("superadmin/subscriptions/<int:sub_id>/", views.superadmin_subscription_manage),

    # Content, SEO Landing Pages, Redirects, Site Control, Master Data, Email, Rankings
    path("superadmin/content/", views.superadmin_content),
    path("superadmin/content/<int:item_id>/", views.superadmin_content_detail),
    path("superadmin/landing-pages/", views.superadmin_landing_pages),
    path("superadmin/landing-pages/<int:lp_id>/recalculate/", views.superadmin_landing_recalculate),
    path("superadmin/redirects/", views.superadmin_redirects),
    path("superadmin/redirects/<int:rule_id>/", views.superadmin_redirects),
    path("superadmin/site-config/", views.superadmin_site_config),
    path("superadmin/master-data/", views.superadmin_master_data),
    path("superadmin/master-data/<int:item_id>/", views.superadmin_master_data),
    path("superadmin/email-settings/", views.superadmin_email_settings),
    path("superadmin/email-templates/", views.superadmin_email_templates),
    path("superadmin/send-test-email/", views.superadmin_send_test_email),
    path("superadmin/rankings/", views.superadmin_rankings),

    # Logs, Revert, Export, Broadcast, Global Search
    path("superadmin/logs/", views.superadmin_logs),
    path("superadmin/revert/<int:snap_id>/", views.superadmin_revert_snapshot),
    path("superadmin/export/<str:kind>/", views.superadmin_export),
    path("superadmin/broadcast/", views.superadmin_broadcast),
    path("superadmin/global-search/", views.superadmin_global_search),

    # Smart Search, Notifications, Popup, Recommendations
    path("search/", views.smart_search),
    path("notifications/", views.notifications_api),
    path("notifications/<int:notif_id>/", views.notifications_api),
    path("popup/", views.entry_popup_api),
    path("site-config/", views.public_site_config),
    path("recommendations/", views.recommendations_api),
    path("portal/enquiries/", views.portal_enquiries_create),
    path("portal/cookie-consent/", views.portal_cookie_consent),
    path("portal/schools-search", pv.portal_schools_search),
    path("portal/coupons/check", pv.portal_coupons_check),
    path("portal/parent/dashboard", pv.portal_parent_dashboard),
    path("portal/parent/shortlist/toggle", pv.portal_parent_shortlist_toggle),
    path("portal/reviews/", pv.public_institution_reviews),
    path("portal/school/dashboard", pv.portal_school_dashboard),
    path("portal/school/reviews/<int:review_id>/reply", pv.portal_school_review_reply),
    path("portal/school/leads/<int:lead_id>/unlock", pv.portal_school_unlock_lead),
    path("portal/school/leads/<int:lead_id>/update", pv.portal_school_update_lead),
    path("portal/school/profile", pv.portal_school_save_profile),
    path("portal/school/subscribe", pv.portal_school_subscribe),

    # Public Blogs, Landing Page SEO & Featured/Recommended Showcase
    path("blogs/", pv.public_blogs_list),
    path("blogs/<slug:slug>/view/", pv.public_blog_track_view),
    path("blogs/<slug:slug>/view", pv.public_blog_track_view),
    path("blogs/<slug:slug>/", pv.public_blog_detail),
    path("landing-page/", pv.public_landing_page_by_path),
    path("listing-seo/", pv.public_listing_seo),
    path("featured-showcase/", pv.public_featured_showcase),

    path("superadmin/enquiries/", views.superadmin_enquiries_list),
    path("superadmin/enquiries/<int:enq_id>/status/", views.superadmin_enquiry_status),
    path("superadmin/portal-users/", views.superadmin_portal_users),
    path("superadmin/portal-users/<int:acc_id>/reset-password/", views.superadmin_portal_user_reset_password),
    path("superadmin/portal-users/<int:acc_id>/approve-stage/", views.superadmin_portal_user_approve_stage),
    path("superadmin/reviews-activity/", views.superadmin_reviews_activity),
    path("superadmin/reviews/<int:review_id>/decide/", views.superadmin_review_decide),
    path("superadmin/institutions-picker/", views.superadmin_institutions_picker),
    path("superadmin/listing-override/", views.superadmin_listing_overrides),
]
