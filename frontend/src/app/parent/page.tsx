"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NotificationBell } from "../components/portal/NotificationBell";
import {
  ArrowRight,
  Bell,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Heart,
  Info,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { clearPortalSession, getPortalToken, portalApi } from "../lib/portalApi";
import { PasswordInput, SkeletonGrid, useCountUp } from "../components/portal/PortalUi";

const CLASSES = [
  "Toddler",
  "Nursery",
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
];

const ADMISSION_HELPLINE_NUMBER = "9172393083";
const ADMISSION_HELPLINE_DISPLAY = "+91 91723 93083";

type Tab = "dashboard" | "enquiries" | "shortlisted" | "reviews" | "preferences" | "password";

interface TrackerStage {
  step: number;
  label: string;
  sublabel: string;
  status: "completed" | "current" | "upcoming" | "rejected";
}

function getApplicationTracker(e: any) {
  const appId = e.applicationNumber || `PRO-${String(e.id || 1000).padStart(4, "0")}`;
  const submittedDate = e.createdAt
    ? new Date(e.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "Submitted";

  const isRejected = e.schoolStatus === "rejected" || e.status === "closed" || e.status === "Rejected";
  const isConverted = e.adminStatus === "converted" || e.status === "Converted" || e.status === "converted";
  const isContactedOrUnlocked =
    Boolean(e.isUnlocked) ||
    e.adminStatus === "contacted" ||
    e.status === "Accepted by School" ||
    e.status === "Contacted";

  let stage2Status: TrackerStage["status"] = "current";
  let stage2Sub = "In Progress";
  let stage3Status: TrackerStage["status"] = "upcoming";
  let stage3Sub = "Pending";
  let stage4Status: TrackerStage["status"] = "upcoming";
  let stage4Sub = "Pending";
  let statusNote =
    "Your application has been received and registered. ProEduServ admission desk is reviewing student profile & eligibility criteria.";

  if (isRejected) {
    stage2Status = "completed";
    stage2Sub = "Verified";
    stage3Status = "rejected";
    stage3Sub = "Rejected by School";
    stage4Status = "rejected";
    stage4Sub = "Application Closed";
    statusNote =
      "The school has reviewed and rejected this application (seats are full or criteria not met). You cannot take admission through this application. Please connect with your assigned ProEduServ counselor for verified alternative premier schools.";
  } else if (isConverted) {
    stage2Status = "completed";
    stage2Sub = "Verified";
    stage3Status = "completed";
    stage3Sub = "Processed";
    stage4Status = "completed";
    stage4Sub = "Seat Confirmed";
    statusNote =
      "Congratulations! Your student interaction & admission process has been completed successfully.";
  } else if (isContactedOrUnlocked) {
    stage2Status = "completed";
    stage2Sub = "Verified";
    stage3Status = "current";
    stage3Sub = "In Progress";
    stage4Status = "upcoming";
    stage4Sub = "Awaiting Final Offer";
    statusNote =
      "Application verified and shared with the school admission office. Counselor is coordinating campus visit & interaction scheduling.";
  }

  const stages: TrackerStage[] = [
    { step: 1, label: "Submitted", sublabel: submittedDate, status: "completed" },
    { step: 2, label: "Verification & Review", sublabel: stage2Sub, status: stage2Status },
    { step: 3, label: "School Processing", sublabel: stage3Sub, status: stage3Status },
    { step: 4, label: "Admission Status", sublabel: stage4Sub, status: stage4Status },
  ];

  return { appId, submittedDate, stages, statusNote, isRejected, isConverted, isContactedOrUnlocked };
}

export default function ParentDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const [profile, setProfile] = useState<any>(null);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [shortlisted, setShortlisted] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const [expandedAppId, setExpandedAppId] = useState<number | null>(null);
  const [supportModal, setSupportModal] = useState<any | null>(null);

  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "" });

  const appsCount = useCountUp(enquiries.length);
  const shortlistCount = useCountUp(shortlisted.length);
  const reviewsCount = useCountUp(reviews.length);
  const completionCount = useCountUp(profile?.profileCompletion ?? 70);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadData = useCallback(async () => {
    if (!getPortalToken()) {
      router.replace("/login?role=parent");
      return;
    }
    try {
      const res = await portalApi("/portal/parent/dashboard");
      setProfile(res.profile);
      setEnquiries(res.enquiries || []);
      setShortlisted(res.shortlisted || []);
      setRecommended(res.recommendedSchools || []);
      setReviews(res.reviews || []);
    } catch (e: any) {
      if (e.status === 401 || e.status === 403) {
        router.replace("/login?role=parent");
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTabChange = (t: Tab) => {
    setTab(t);
    setShowNotifications(false);
    setShowProfileMenu(false);
  };

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await portalApi("/portal/parent/dashboard", {
        method: "PUT",
        body: JSON.stringify(profile),
      });
      setProfile(res.profile);
      setRecommended(res.recommendedSchools || []);
      showToast("Education preferences updated successfully.");
      setTab("dashboard");
    } catch (err: any) {
      showToast(err.message || "Could not update education preferences.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleShortlist(schoolId: number) {
    const wasShortlisted = shortlisted.some((s: any) => s.schoolId === schoolId);
    if (wasShortlisted) {
      setShortlisted((prev: any[]) => prev.filter((s: any) => s.schoolId !== schoolId));
    }
    try {
      const res = await portalApi<{ message: string }>("/portal/parent/shortlist/toggle", {
        method: "POST",
        body: JSON.stringify({ schoolId }),
      });
      showToast(res.message);
      const updated = await portalApi("/portal/parent/dashboard");
      setShortlisted(updated.shortlisted || []);
    } catch (e: any) {
      showToast(e.message || "Could not update shortlist.");
      loadData();
    }
  }

  const navItems: { id: Tab; label: string; shortLabel: string; icon: any; badge?: number }[] = [
    { id: "dashboard", label: "My Dashboard", shortLabel: "Home", icon: LayoutDashboard },
    { id: "enquiries", label: `Enquiries & Applications (${enquiries.length})`, shortLabel: "Tracker", icon: Bookmark, badge: enquiries.length },
    { id: "shortlisted", label: `Shortlisted Schools (${shortlisted.length})`, shortLabel: "Shortlist", icon: Heart, badge: shortlisted.length },
    { id: "reviews", label: `My Reviews (${reviews.length})`, shortLabel: "Reviews", icon: Star },
    { id: "preferences", label: "Education Preferences", shortLabel: "Preferences", icon: SlidersHorizontal },
    { id: "password", label: "Change Password", shortLabel: "Password", icon: KeyRound },
  ];

  const q = globalSearch.trim().toLowerCase();
  const filteredRecommended = q
    ? recommended.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.city?.toLowerCase().includes(q) ||
          s.board?.toLowerCase().includes(q)
      )
    : recommended;
  const filteredEnquiries = q
    ? enquiries.filter(
        (e) =>
          e.schoolName?.toLowerCase().includes(q) ||
          e.schoolCity?.toLowerCase().includes(q) ||
          e.className?.toLowerCase().includes(q)
      )
    : enquiries;

  return (
    <div className="min-h-screen flex bg-background text-on-surface">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-primary px-5 py-3.5 text-xs sm:text-sm font-bold text-on-primary shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-outline-variant/50 bg-surface-container-lowest transition-all duration-300 ${
          sidebarCollapsed ? "w-20" : "w-72"
        }`}
      >
        {/* Brand + Collapse Toggle */}
        <div className="flex h-16 items-center justify-between border-b border-outline-variant/40 px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-container text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-serif text-xl font-bold text-primary block leading-none">ProEduServ</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">Parent Portal</span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container hover:text-primary transition"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Profile Summary */}
        {!sidebarCollapsed && (
          <div className="m-4 rounded-2xl border border-outline-variant/50 bg-surface-container-low p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-container text-sm font-extrabold text-white">
                {(profile?.parentName || "P").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-primary">{profile?.parentName || "Parent"}</p>
                <p className="truncate text-xs text-on-surface-variant">
                  Student: <strong>{profile?.studentName || "Not set"}</strong>
                </p>
              </div>
            </div>
            <div className="mt-3.5">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="text-on-surface-variant">Profile Completion</span>
                <span className="text-primary">{profile?.profileCompletion ?? 70}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-secondary-container transition-all duration-500"
                  style={{ width: `${profile?.profileCompletion ?? 70}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => handleTabChange("preferences")}
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary text-xs font-bold text-on-primary hover:bg-primary-container transition"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Update Preferences</span>
              </button>
            </div>
          </div>
        )}

        {/* Sidebar Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabChange(item.id)}
                title={item.label}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-primary to-primary-container text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && <ChevronRight className="h-3.5 w-3.5 opacity-60 shrink-0" />}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant/40 p-3">
          <button
            type="button"
            onClick={() => {
              clearPortalSession();
              router.push("/login?role=parent");
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-bold text-error hover:bg-error-container/50 transition"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-outline-variant/50 bg-surface-container-lowest/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-outline-variant/60 text-primary"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search schools, cities, or applications..."
                className="h-10 w-full rounded-xl border border-outline-variant/60 bg-surface-container-low pl-9 pr-3 text-xs sm:text-sm text-on-surface placeholder:text-outline focus:border-primary focus:bg-surface-container-lowest focus:outline-none transition"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/boarding-schools"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl border border-outline-variant/60 bg-surface-container-low px-3 text-xs font-bold text-primary hover:bg-surface-container transition"
            >
              <span>Browse Schools</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {/* Real-time Backend Notifications (Approvals, Status Updates, Broadcasts) */}
            <NotificationBell />

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((s) => !s);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-low px-2.5 py-1.5 hover:bg-surface-container transition"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-extrabold text-white">
                  {(profile?.parentName || "P").slice(0, 1).toUpperCase()}
                </div>
                <span className="hidden md:block text-xs font-bold text-primary max-w-[120px] truncate">
                  {profile?.parentName || "Parent"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-outline" />
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-2 shadow-xl z-50 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => handleTabChange("preferences")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-on-surface hover:bg-surface-container transition"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                    <span>Education Preferences</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange("password")}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-on-surface hover:bg-surface-container transition"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-primary" />
                    <span>Change Password</span>
                  </button>
                  <div className="my-1 border-t border-outline-variant/40" />
                  <button
                    type="button"
                    onClick={() => {
                      clearPortalSession();
                      router.push("/login?role=parent");
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-error hover:bg-error-container/50 transition"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setMobileNavOpen(false)} />
            <div className="fixed inset-y-0 left-0 w-72 bg-surface-container-lowest p-5 shadow-2xl flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <span className="font-serif text-xl font-bold text-primary">ProEduServ</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-lg p-1.5 text-outline hover:bg-surface-container"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="mt-4 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          handleTabChange(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-xs font-bold transition ${
                          tab === item.id
                            ? "bg-primary text-on-primary"
                            : "text-on-surface-variant hover:bg-surface-container"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearPortalSession();
                  router.push("/login?role=parent");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-xs font-bold text-error hover:bg-error-container/50"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main key={tab} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6 animate-fadeIn">
          {loading ? (
            <div className="space-y-6">
              <div className="h-32 rounded-3xl bg-surface-container animate-pulse" />
              <SkeletonGrid count={4} />
            </div>
          ) : (
            <>
              {/* Overview Stat Cards */}
              {tab === "dashboard" && (
                <>
                  {/* Welcome Header */}
                  <div className="rounded-3xl bg-gradient-to-r from-on-primary-fixed via-primary to-primary-container p-6 sm:p-8 text-on-primary shadow-lg">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary-fixed">
                          <Sparkles className="h-3.5 w-3.5 text-secondary-container" />
                          <span>Education Preference Profile</span>
                        </span>
                        <h1 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-white">
                          Welcome, {profile?.parentName}
                        </h1>
                        <p className="mt-1 text-xs sm:text-sm text-primary-fixed/85">
                          Student: <strong>{profile?.studentName || "Not set"}</strong> &middot;{" "}
                          {profile?.admissionType || "Boarding School"} &middot;{" "}
                          {profile?.lookingForClass || "All Classes"} &middot;{" "}
                          {profile?.preferredCity || "All India"} ({profile?.preferredBoard || "CBSE"})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTabChange("preferences")}
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-primary shadow-sm hover:bg-primary-fixed transition"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span>Edit Preferences</span>
                      </button>
                    </div>
                  </div>

                  {/* 4 Summary Stat Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Active Applications
                      </p>
                      <p className="mt-2 font-serif text-3xl font-bold text-primary">{appsCount}</p>
                      <p className="mt-1 text-xs text-secondary font-semibold">Live 4-stage tracking</p>
                    </div>
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Shortlisted Schools
                      </p>
                      <p className="mt-2 font-serif text-3xl font-bold text-primary">{shortlistCount}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">Saved for comparison</p>
                    </div>
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        My Reviews
                      </p>
                      <p className="mt-2 font-serif text-3xl font-bold text-primary">{reviewsCount}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">Parent feedback shared</p>
                    </div>
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Profile Completion
                      </p>
                      <p className="mt-2 font-serif text-3xl font-bold text-emerald-700">{completionCount}%</p>
                      <p className="mt-1 text-xs text-on-surface-variant">Better school matching</p>
                    </div>
                  </div>

                  {/* Education Preference Profile Details */}
                  <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                    <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3 mb-4">
                      <h2 className="font-serif text-xl font-semibold text-primary">Student &amp; Parent Details</h2>
                      <button
                        type="button"
                        onClick={() => handleTabChange("preferences")}
                        className="text-xs font-bold text-secondary hover:underline"
                      >
                        Update &rarr;
                      </button>
                    </div>
                    <div className="grid gap-3.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl bg-surface-container-low p-3.5 border border-outline-variant/40">
                        <p className="text-xs font-semibold text-on-surface-variant">Student Name</p>
                        <p className="mt-0.5 font-extrabold text-primary">{profile?.studentName || "Not set"}</p>
                      </div>
                      <div className="rounded-xl bg-surface-container-low p-3.5 border border-outline-variant/40">
                        <p className="text-xs font-semibold text-on-surface-variant">Parent Name</p>
                        <p className="mt-0.5 font-extrabold text-primary">{profile?.parentName}</p>
                      </div>
                      <div className="rounded-xl bg-surface-container-low p-3.5 border border-outline-variant/40">
                        <p className="text-xs font-semibold text-on-surface-variant">Official Email</p>
                        <p className="mt-0.5 truncate font-semibold text-on-surface">{profile?.email}</p>
                      </div>
                      <div className="rounded-xl bg-surface-container-low p-3.5 border border-outline-variant/40">
                        <p className="text-xs font-semibold text-on-surface-variant">Contact Number</p>
                        <p className="mt-0.5 font-extrabold text-primary">+91 {profile?.mobile}</p>
                      </div>
                      <div className="rounded-xl bg-surface-container-low p-3.5 border border-outline-variant/40">
                        <p className="text-xs font-semibold text-on-surface-variant">Admission Class &amp; Type</p>
                        <p className="mt-0.5 font-extrabold text-primary">
                          {profile?.admissionType || "Boarding School"} &middot;{" "}
                          {profile?.lookingForClass || "All Classes"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-surface-container-low p-3.5 border border-outline-variant/40">
                        <p className="text-xs font-semibold text-on-surface-variant">Preferred City &amp; Board</p>
                        <p className="mt-0.5 font-extrabold text-primary">
                          {profile?.preferredCity || "All India"} &middot; {profile?.preferredBoard || "CBSE"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Active Applications Live Tracker Widget */}
                  {enquiries.length > 0 && (
                    <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-surface-container-low via-surface-container-lowest to-surface-container p-5 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/40 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white">
                            <Clock className="h-4 w-4" />
                          </span>
                          <div>
                            <h2 className="text-sm font-extrabold text-primary">Active Applications Live Tracker</h2>
                            <p className="text-[11px] text-on-surface-variant">
                              You have {enquiries.length} application{enquiries.length > 1 ? "s" : ""} under systematic processing
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTabChange("enquiries")}
                          className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                        >
                          <span>View All Trackers ({enquiries.length})</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>

                      {(() => {
                        const latest = enquiries[0];
                        const trk = getApplicationTracker(latest);
                        const activeStage = trk.stages.find((s) => s.status === "current") || trk.stages[0];
                        return (
                          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-extrabold text-primary">{latest.schoolName}</span>
                                <span className="rounded-full bg-primary-fixed px-2.5 py-0.5 text-[11px] font-bold text-primary">
                                  #{trk.appId}
                                </span>
                                <span className="text-xs text-outline">&middot; {trk.submittedDate}</span>
                              </div>
                              <p className="mt-1 text-xs text-on-surface-variant">
                                Student:{" "}
                                <strong className="text-on-surface">
                                  {latest.childName || profile?.studentName || "Student"}
                                </strong>{" "}
                                &middot; Class:{" "}
                                <strong className="text-on-surface">
                                  {latest.className || profile?.lookingForClass}
                                </strong>{" "}
                                &middot; Current Step:{" "}
                                <span className="font-extrabold text-primary">
                                  {activeStage.label} ({activeStage.sublabel})
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleTabChange("enquiries")}
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white hover:bg-primary-container transition"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              <span>Track Application</span>
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* Admission Guidance Banner */}
                  <div className="rounded-2xl bg-gradient-to-r from-primary-container via-primary to-on-primary-fixed p-6 text-white shadow-md">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="max-w-xl">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold uppercase">
                          <Sparkles className="h-3 w-3 text-secondary-container" />
                          <span>ProEduServ Admission Guidance</span>
                        </span>
                        <h2 className="mt-2 font-serif text-xl sm:text-2xl font-semibold">
                          Need Guidance on School Admissions for {profile?.studentName || "Your Child"}?
                        </h2>
                        <p className="mt-1 text-xs text-primary-fixed/85">
                          Explore fees, facilities, curricula, boarding safety, and verified parent reviews across India.
                        </p>
                      </div>
                      <Link
                        href="/boarding-schools"
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-5 text-xs font-bold text-primary shadow-sm hover:bg-primary-fixed transition"
                      >
                        <span>Browse &amp; Apply to Schools</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Recommended Schools Accepting Applications */}
                  <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-primary">
                          {profile?.admissionType || "Boarding & Day"} Schools Currently Accepting Applications
                        </h2>
                        <p className="text-xs text-on-surface-variant">
                          Recommended based on your preferences ({profile?.preferredBoard || "All Boards"} &middot;{" "}
                          {profile?.preferredCity || "India"})
                        </p>
                      </div>
                      <Link
                        href="/boarding-schools"
                        className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline"
                      >
                        <span>View All Schools</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredRecommended.slice(0, 6).map((sc: any) => {
                        const isSaved = shortlisted.some((s: any) => s.schoolId === sc.schoolId);
                        return (
                          <div
                            key={sc.schoolId}
                            className="hover-lift flex flex-col justify-between overflow-hidden rounded-2xl border border-outline-variant/50 bg-surface-container-lowest"
                          >
                            <div>
                              <div className="relative h-36 w-full bg-surface-container">
                                <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-surface-container to-surface-container-highest text-primary/40">
                                  <GraduationCap className="h-12 w-12" />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleShortlist(sc.schoolId)}
                                  className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow transition ${
                                    isSaved
                                      ? "bg-secondary-container text-white"
                                      : "bg-white/95 text-primary hover:bg-primary-fixed"
                                  }`}
                                  title="Shortlist School"
                                >
                                  <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                                </button>
                                <span className="absolute bottom-2 left-2 rounded-lg bg-primary/90 px-2.5 py-0.5 text-[11px] font-bold text-white">
                                  ★ {Number(sc.rating || 4.5).toFixed(1)} &middot; {sc.board}
                                </span>
                              </div>
                              <div className="p-4">
                                <h3 className="line-clamp-1 text-sm font-extrabold text-primary">{sc.name}</h3>
                                <p className="mt-0.5 flex items-center gap-1 text-xs text-on-surface-variant">
                                  <MapPin className="h-3 w-3 text-secondary-container" />
                                  <span>
                                    {sc.area}, {sc.city}
                                  </span>
                                </p>
                                <p className="mt-2 text-xs font-bold text-primary">
                                  Annual Fee:{" "}
                                  {sc.fee ? `Rs. ${Number(sc.fee).toLocaleString("en-IN")}` : "Contact School"}
                                </p>
                              </div>
                            </div>
                            <div className="border-t border-outline-variant/40 p-3">
                              <Link
                                href={`/boarding-schools`}
                                className="block w-full rounded-xl bg-gradient-to-r from-primary to-primary-container py-2 text-center text-xs font-bold text-white hover:brightness-110 transition"
                              >
                                View &amp; Apply
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: ENQUIRIES & APPLICATIONS (4-STAGE VISUAL STEPPER) */}
              {tab === "enquiries" && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="font-serif text-2xl font-semibold text-primary">
                        Admission Enquiries &amp; Applications
                      </h1>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        Track the real-time stage of your school admission applications through our verified admission desk.
                      </p>
                    </div>
                    <Link
                      href="/boarding-schools"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white hover:bg-primary-container transition"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Apply to More Schools</span>
                    </Link>
                  </div>

                  {filteredEnquiries.length === 0 ? (
                    <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-12 text-center shadow-sm">
                      <Bookmark className="mx-auto h-10 w-10 text-outline/50" />
                      <p className="mt-3 text-sm font-semibold text-on-surface-variant">
                        You have not sent any school enquiries yet.
                      </p>
                      <Link
                        href="/boarding-schools"
                        className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-5 text-xs font-bold text-white"
                      >
                        <Search className="h-3.5 w-3.5" />
                        <span>Explore Schools &amp; Enquire</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredEnquiries.map((e) => {
                        const trk = getApplicationTracker(e);
                        const isExpanded = expandedAppId === e.id;
                        return (
                          <div
                            key={e.id}
                            className="overflow-hidden rounded-2xl border border-outline-variant/50 bg-surface-container-lowest shadow-sm"
                          >
                            {/* Card Header */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/40 bg-surface-container-low px-5 py-4">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-extrabold text-primary">{e.schoolName}</h3>
                                  {e.schoolCity && (
                                    <span className="flex items-center gap-1 text-xs text-on-surface-variant">
                                      <MapPin className="h-3 w-3 text-secondary-container" />
                                      {e.schoolCity}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs text-on-surface-variant">
                                  Student:{" "}
                                  <strong className="text-on-surface">
                                    {e.childName || profile?.studentName || "Student"}
                                  </strong>{" "}
                                  &middot; Class:{" "}
                                  <strong className="text-on-surface">
                                    {e.className || profile?.lookingForClass}
                                  </strong>{" "}
                                  &middot; Session:{" "}
                                  <span className="font-semibold text-primary">{e.session || "2027-28"}</span>
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2.5">
                                {trk.isRejected ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-error/40 bg-error-container px-3 py-1 text-xs font-bold text-on-error-container">
                                    Application Rejected (#{trk.appId})
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-fixed px-3 py-1 text-xs font-bold text-primary">
                                    <span className="h-2 w-2 rounded-full bg-secondary-container animate-pulse" />
                                    Application ID: #{trk.appId}
                                  </span>
                                )}
                                <span className="text-xs text-outline">Submitted: {trk.submittedDate}</span>
                              </div>
                            </div>

                            {/* 4-Stage Visual Stepper Timeline */}
                            <div className="px-5 py-6 sm:px-8">
                              <div className="grid grid-cols-4 gap-2">
                                {trk.stages.map((st, idx) => {
                                  const isDone = st.status === "completed";
                                  const isCurrent = st.status === "current";
                                  const isStageRejected = st.status === "rejected";
                                  return (
                                    <div key={st.step} className="relative flex flex-col items-center text-center">
                                      {idx < trk.stages.length - 1 && (
                                        <div
                                          className={`absolute top-3.5 sm:top-4 left-1/2 w-full h-1 -z-0 ${
                                            trk.stages[idx + 1].status === "rejected"
                                              ? "bg-error"
                                              : trk.stages[idx + 1].status === "completed" ||
                                                  trk.stages[idx + 1].status === "current"
                                                ? "bg-emerald-500"
                                                : "bg-surface-container-highest"
                                          }`}
                                        />
                                      )}
                                      <div
                                        className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                                          isStageRejected
                                            ? "bg-error text-white ring-4 ring-error-container"
                                            : isDone
                                              ? "bg-emerald-600 text-white ring-4 ring-emerald-100"
                                              : isCurrent
                                                ? "bg-primary text-white ring-4 ring-primary-fixed animate-pulse"
                                                : "border-2 border-outline-variant bg-surface-container-lowest text-outline"
                                        }`}
                                      >
                                        {isStageRejected ? (
                                          <X className="h-4 w-4" />
                                        ) : isDone ? (
                                          <Check className="h-4 w-4" />
                                        ) : isCurrent ? (
                                          <span className="h-2.5 w-2.5 rounded-full bg-white" />
                                        ) : (
                                          <span>{st.step}</span>
                                        )}
                                      </div>
                                      <p
                                        className={`mt-2 text-[10px] sm:text-xs font-extrabold leading-tight ${
                                          isStageRejected
                                            ? "text-error"
                                            : isCurrent
                                              ? "text-primary"
                                              : isDone
                                                ? "text-on-surface"
                                                : "text-outline"
                                        }`}
                                      >
                                        {st.label}
                                      </p>
                                      <span
                                        className={`mt-1 text-[9px] sm:text-[11px] font-semibold ${
                                          isStageRejected
                                            ? "rounded-full bg-error-container px-2 py-0.5 text-on-error-container"
                                            : isCurrent
                                              ? "rounded-full bg-secondary-fixed px-2 py-0.5 text-on-secondary-fixed"
                                              : isDone
                                                ? "text-emerald-700"
                                                : "text-outline"
                                        }`}
                                      >
                                        {st.sublabel}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Status Note */}
                              <div
                                className={`mt-6 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                                  trk.isRejected
                                    ? "border-error/30 bg-error-container/50 text-on-error-container"
                                    : "border-primary/20 bg-surface-container-low text-on-surface"
                                }`}
                              >
                                <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                                <div>
                                  <span className="font-extrabold text-primary">Status Note: </span>
                                  <span>{trk.statusNote}</span>
                                </div>
                              </div>

                              {/* Expandable Details */}
                              {isExpanded && (
                                <div className="mt-4 rounded-xl border border-outline-variant/50 bg-surface-container-low p-4 text-xs space-y-3">
                                  <div className="flex items-center justify-between border-b border-outline-variant/40 pb-2">
                                    <span className="font-bold text-primary uppercase tracking-wider text-[11px]">
                                      Submitted Application Information
                                    </span>
                                    <span className="text-on-surface-variant">Reference: #{trk.appId}</span>
                                  </div>
                                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Student Full Name
                                      </span>
                                      <p className="font-bold text-primary">
                                        {e.childName || profile?.studentName || "Not specified"}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Parent / Guardian Name
                                      </span>
                                      <p className="font-bold text-primary">{e.parentName || profile?.parentName}</p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Registered Mobile
                                      </span>
                                      <p className="font-bold text-primary">+91 {e.mobile || profile?.mobile}</p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Target Class &amp; Session
                                      </span>
                                      <p className="font-bold text-primary">
                                        {e.className || profile?.lookingForClass} ({e.session || "2027-28"})
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Preferred Board &amp; City
                                      </span>
                                      <p className="font-bold text-primary">
                                        {profile?.preferredBoard || "CBSE"} &middot;{" "}
                                        {e.schoolCity || profile?.preferredCity || "India"}
                                      </p>
                                    </div>
                                    <div>
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Assigned Admission Desk
                                      </span>
                                      <p className="font-bold text-emerald-700 flex items-center gap-1">
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        ProEduServ Central Desk (Verified)
                                      </p>
                                    </div>
                                  </div>
                                  {e.note && (
                                    <div className="pt-2 border-t border-outline-variant/40">
                                      <span className="text-[11px] font-semibold text-on-surface-variant">
                                        Special Requirements / Notes:
                                      </span>
                                      <p className="mt-0.5 italic text-on-surface">&ldquo;{e.note}&rdquo;</p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/40 bg-surface-container-low px-5 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setExpandedAppId(isExpanded ? null : e.id)}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-xs font-bold text-primary hover:bg-surface-container transition"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  <span>{isExpanded ? "Hide Details" : "View Application Details"}</span>
                                  {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSupportModal(e)}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-primary/25 bg-primary-fixed/50 px-3.5 text-xs font-bold text-primary hover:bg-primary-fixed transition"
                                >
                                  <Headphones className="h-3.5 w-3.5 text-secondary" />
                                  <span>Admission Support Desk</span>
                                </button>
                              </div>
                              <Link
                                href="/boarding-schools"
                                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white hover:bg-primary-container transition"
                              >
                                <span>View School</span>
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: SHORTLISTED SCHOOLS */}
              {tab === "shortlisted" && (
                <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h1 className="font-serif text-2xl font-semibold text-primary">Shortlisted Schools</h1>
                  {shortlisted.length === 0 ? (
                    <div className="py-12 text-center">
                      <Heart className="mx-auto h-10 w-10 text-outline/40" />
                      <p className="mt-3 text-sm text-on-surface-variant">
                        No schools shortlisted yet. Click the heart button on any school card to save it here for
                        comparison.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      {shortlisted.map((sc: any) => (
                        <div
                          key={sc.schoolId}
                          className="hover-lift flex items-center justify-between gap-3 rounded-2xl border border-outline-variant/50 bg-surface-container-low/50 p-4"
                        >
                          <div>
                            <h3 className="font-extrabold text-primary">{sc.name}</h3>
                            <p className="text-xs text-on-surface-variant">
                              {sc.city}, {sc.state} &middot; {sc.board}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Link
                              href="/boarding-schools"
                              className="inline-flex h-9 items-center justify-center rounded-xl bg-primary px-3.5 text-xs font-bold text-white"
                            >
                              Open
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleShortlist(sc.schoolId)}
                              className="inline-flex h-9 items-center justify-center rounded-xl bg-error-container px-3 text-xs font-bold text-on-error-container"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: MY REVIEWS */}
              {tab === "reviews" && (
                <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h1 className="font-serif text-2xl font-semibold text-primary">My School Reviews</h1>
                  {reviews.length === 0 ? (
                    <p className="py-12 text-center text-sm text-on-surface-variant">
                      You have not submitted any school reviews yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {reviews.map((r: any) => (
                        <div
                          key={r.id}
                          className="rounded-2xl border border-outline-variant/50 bg-surface-container-low/40 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-extrabold text-primary text-sm">{r.schoolName}</p>
                              <div className="mt-1 flex items-center gap-2">
                                <span className="font-bold text-secondary-container text-xs">
                                  {"★".repeat(r.rating || 5)}
                                </span>
                                {r.isApproved ? (
                                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                                    ✔ Verified &amp; Published
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                                    ⏳ Pending Moderation
                                  </span>
                                )}
                              </div>
                            </div>
                            {r.createdAt && <span className="text-xs text-outline">{r.createdAt}</span>}
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-on-surface">{r.text}</p>
                          {r.schoolReply && (
                            <div className="mt-3 rounded-xl border border-primary/20 bg-surface-container-low p-3 text-xs text-primary">
                              <strong>Official School Reply:</strong> {r.schoolReply}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: EDIT EDUCATION PREFERENCES */}
              {tab === "preferences" && profile && (
                <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h1 className="font-serif text-2xl font-semibold text-primary">Edit Education Preferences</h1>
                  <form onSubmit={savePreferences} className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Parent Name
                      </label>
                      <input
                        value={profile.parentName || ""}
                        onChange={(e) => setProfile({ ...profile, parentName: e.target.value })}
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Student Name
                      </label>
                      <input
                        value={profile.studentName || ""}
                        onChange={(e) => setProfile({ ...profile, studentName: e.target.value })}
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Mobile Number
                      </label>
                      <input
                        maxLength={10}
                        value={profile.mobile || ""}
                        onChange={(e) =>
                          setProfile({ ...profile, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })
                        }
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Official Email Address
                      </label>
                      <input
                        type="email"
                        value={profile.email || ""}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Admission For Class
                      </label>
                      <select
                        value={profile.lookingForClass || "Class 5"}
                        onChange={(e) => setProfile({ ...profile, lookingForClass: e.target.value })}
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm focus:border-primary focus:outline-none"
                      >
                        {CLASSES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        School Type
                      </label>
                      <select
                        value={profile.admissionType || "Boarding School"}
                        onChange={(e) => setProfile({ ...profile, admissionType: e.target.value })}
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm focus:border-primary focus:outline-none"
                      >
                        <option value="Boarding School">Boarding School</option>
                        <option value="Day">Day School</option>
                        <option value="Play School">Play School</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Preferred City
                      </label>
                      <input
                        value={profile.preferredCity || ""}
                        onChange={(e) => setProfile({ ...profile, preferredCity: e.target.value })}
                        placeholder="e.g. Dehradun, Mussoorie, Pune"
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant px-3.5 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                        Preferred Board
                      </label>
                      <select
                        value={profile.preferredBoard || "CBSE"}
                        onChange={(e) => setProfile({ ...profile, preferredBoard: e.target.value })}
                        className="mt-1 h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm focus:border-primary focus:outline-none"
                      >
                        <option value="CBSE">CBSE</option>
                        <option value="ICSE">ICSE / CISCE</option>
                        <option value="IB">IB Board</option>
                        <option value="Cambridge">Cambridge / IGCSE</option>
                        <option value="State Board">State Board</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 pt-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex h-11 items-center justify-center rounded-xl bg-gradient-to-r from-primary to-primary-container px-6 text-sm font-bold text-white shadow-sm hover:brightness-110 transition disabled:opacity-60"
                      >
                        {saving ? "Saving Preferences..." : "Save Education Preferences"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 6: CHANGE PASSWORD */}
              {tab === "password" && (
                <div className="max-w-md rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h1 className="font-serif text-2xl font-semibold text-primary">Change Password</h1>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await portalApi("/portal/auth/change-password", {
                          method: "POST",
                          body: JSON.stringify(pwdForm),
                        });
                        showToast("Password updated successfully.");
                        setPwdForm({ currentPassword: "", newPassword: "" });
                      } catch (err: any) {
                        showToast(err.message || "Failed to update password.");
                      }
                    }}
                    className="mt-4 space-y-4"
                  >
                    <PasswordInput
                      label="Current Password"
                      value={pwdForm.currentPassword}
                      onChange={(val) => setPwdForm({ ...pwdForm, currentPassword: val })}
                    />
                    <PasswordInput
                      label="New Password (Minimum 6 Characters)"
                      value={pwdForm.newPassword}
                      onChange={(val) => setPwdForm({ ...pwdForm, newPassword: val })}
                      minLength={6}
                      showStrength
                    />
                    <button
                      type="submit"
                      className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-6 text-sm font-bold text-white hover:bg-primary-container transition"
                    >
                      Update Password
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Admission Support Desk Modal */}
      {supportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-surface-container-lowest p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSupportModal(null)}
              className="absolute right-4 top-4 rounded-full p-1 text-outline hover:bg-surface-container"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed text-primary">
                <Headphones className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-primary">ProEduServ Admission Helpdesk</h3>
                <p className="text-xs text-on-surface-variant">
                  Application Reference: #{supportModal.applicationNumber || `PRO-${supportModal.id}`}
                </p>
              </div>
            </div>
            <div className="mt-4 rounded-xl bg-surface-container-low border border-outline-variant/50 p-3 text-xs text-on-surface-variant">
              Target School: <strong className="text-primary">{supportModal.schoolName}</strong>
              <br />
              Student:{" "}
              <strong className="text-primary">{supportModal.childName || profile?.studentName || "Student"}</strong> (
              {supportModal.className})
            </div>
            <p className="mt-3 text-xs text-on-surface-variant">
              Our Senior Admission Counselor will assist you with fee structure, campus visit booking, interaction
              scheduling, and documentation.
            </p>
            <div className="mt-5 space-y-2.5">
              <a
                href={`https://wa.me/${ADMISSION_HELPLINE_NUMBER}?text=${encodeURIComponent(
                  `Hello ProEduServ Admission Desk, I need assistance regarding my application #${
                    supportModal.applicationNumber || `PRO-${supportModal.id}`
                  } for ${supportModal.schoolName}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-bold text-white"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Connect with Counselor on WhatsApp</span>
              </a>
              <a
                href={`tel:+${ADMISSION_HELPLINE_NUMBER}`}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary bg-surface-container-lowest py-2.5 text-xs font-bold text-primary hover:bg-surface-container"
              >
                <Phone className="h-4 w-4" />
                <span>Call Admission Helpline ({ADMISSION_HELPLINE_DISPLAY})</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  showToast("Callback request registered! Our senior counselor will call you shortly.");
                  setSupportModal(null);
                }}
                className="w-full rounded-xl bg-primary py-2.5 text-xs font-bold text-white hover:bg-primary-container transition"
              >
                Request Priority Callback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-outline-variant/60 bg-surface-container-lowest/95 py-2 px-1 backdrop-blur-md lg:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabChange(item.id)}
              className={`relative flex flex-col items-center gap-0.5 text-[10px] font-bold ${
                active ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.shortLabel}</span>
              {item.badge ? (
                <span className="absolute -top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-secondary-container px-1 text-[9px] font-extrabold text-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
