"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { buildCollegeDetailPath } from "../lib/urlHelpers";
import { useRouter } from "next/navigation";
import { NotificationBell } from "../components/portal/NotificationBell";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  FileEdit,
  FileText,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Phone,
  PlusCircle,
  Printer,
  Search,
  ShieldCheck,
  Star,
  Unlock,
  X,
} from "lucide-react";
import {
  clearPortalSession,
  getPortalToken,
  portalApi,
  portalUpload,
  type PortalInvoice,
  type PortalPlan,
  type SchoolLead,
} from "../lib/portalApi";
import { PasswordInput, SkeletonGrid, useCountUp } from "../components/portal/PortalUi";
import SchoolWizard from "../components/portal/SchoolWizard";
import { SchoolModals } from "../components/portal/SchoolModals";

type TabKey = "dashboard" | "school_setup" | "leads" | "wizard" | "plans" | "invoices" | "reviews" | "password";

export default function SchoolDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [account, setAccount] = useState<any>(null);
  const [school, setSchool] = useState<any>(null);
  const [credits, setCredits] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [leads, setLeads] = useState<SchoolLead[]>([]);
  const [invoices, setInvoices] = useState<PortalInvoice[]>([]);
  const [plans, setPlans] = useState<PortalPlan[]>([]);
  const [planRequests, setPlanRequests] = useState<any[]>([]); // PES_PLAN_APPROVAL_V12_UI

  // Multi-school / Branch Management
  const [managedSchools, setManagedSchools] = useState<any[]>([]);
  const [pendingBranchClaims, setPendingBranchClaims] = useState<any[]>([]);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [branchSearchQuery, setBranchSearchQuery] = useState("");
  const [branchSearchResults, setBranchSearchResults] = useState<any[]>([]);
  const [branchSearching, setBranchSearching] = useState(false);
  const [selectedBranchToClaim, setSelectedBranchToClaim] = useState<any | null>(null);
  const [branchProofText, setBranchProofText] = useState("");
  const [branchSubmitting, setBranchSubmitting] = useState(false);

  // Stage 2: Claim Existing School or Add New School
  const [setupMode, setSetupMode] = useState<"claim" | "new">("claim");
  const [claimQuery, setClaimQuery] = useState("");
  const [claimResults, setClaimResults] = useState<any[]>([]);
  const [claimingSearching, setClaimingSearching] = useState(false);
  const [selectedClaimSchool, setSelectedClaimSchool] = useState<any | null>(null);
  const [claimProofText, setClaimProofText] = useState("");
  const [newSchoolForm, setNewSchoolForm] = useState({
    name: "",
    board: "CBSE",
    type: "Day",
    city: "",
    state: "",
    area: "",
    address: "",
    pincode: "",
    phone: "",
    email: "",
    affiliationNo: "",
  });
  const [submittingSchoolReq, setSubmittingSchoolReq] = useState(false);

  // Leads filters, sorting, pagination & drawer
  const [leadFilter, setLeadFilter] = useState<string>("all");
  const [leadSearch, setLeadSearch] = useState<string>("");
  const [leadSort, setLeadSort] = useState<"newest" | "oldest" | "name">("newest");
  const [leadPage, setLeadPage] = useState(1);
  const LEADS_PER_PAGE = 5;
  const [selectedLead, setSelectedLead] = useState<SchoolLead | null>(null);
  const [unlockingId, setUnlockingId] = useState<number | null>(null);
  const [noCreditsModal, setNoCreditsModal] = useState(false);

  // Checkout & Invoice
  const [checkoutPlan, setCheckoutPlan] = useState<PortalPlan | null>(null);
  const [verifiedPlanOtp, setVerifiedPlanOtp] = useState<string>("");
  const [actionOtpModal, setActionOtpModal] = useState<{
    purpose: "school_edit" | "plan_payment" | "school_delete" | "school_add" | "school_claim";
    title: string;
    subtitle: string;
    pendingNextStep?: number;
    pendingPlan?: PortalPlan;
    deleteReason?: string;
    pendingSchoolPayload?: any;
    pendingBranchPayload?: { schoolId: number; proof: string; schoolName: string };
  } | null>(null);
  const [actionOtpCode, setActionOtpCode] = useState("");
  const [actionOtpSending, setActionOtpSending] = useState(false);
  const [actionOtpVerifying, setActionOtpVerifying] = useState(false);
  const [actionOtpMsg, setActionOtpMsg] = useState("");
  const [actionOtpErr, setActionOtpErr] = useState("");
  const [deleteReasonModal, setDeleteReasonModal] = useState<{ open: boolean; reason: string } | null>(null);
  const [paymentMode, setPaymentMode] = useState("upi");
  const [paymentNote, setPaymentNote] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [subscribing, setSubscribing] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<PortalInvoice | null>(null);

  // 10-Step Wizard
  const [wizardStep, setWizardStep] = useState(1);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [form, setForm] = useState<any>({
    name: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
    address: "",
    board: "CBSE",
    type: "Day",
    gender: "Co-ed",
    gradeFrom: "Nursery",
    gradeTo: "Class 12",
    admissionStatus: "open",
    admissionSession: "2027-28",
    contactPerson: "",
    designation: "",
    phone: "",
    landline: "",
    email: "",
    website: "",
    youtubeUrl: "",
    facebookUrl: "",
    instagramUrl: "",
    linkedinUrl: "",
    medium: "English",
    studentTeacherRatio: "20:1",
    schoolTiming: "8:00 AM - 2:30 PM",
    affiliationNo: "",
    campus: "",
    established: "",
    students: "",
    teachers: "",
    about: "",
    facilities: [] as string[],
    feeMin: "",
    feeMax: "",
    feeNote: "",
    feeComponents: [] as any[],
    awards: [] as any[],
    videos: [] as any[],
    photos: [] as any[],
    image: "",
    logoUrl: "",
    brochureUrl: "",
  });

  // Password Change
  const [curPassword, setCurPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // KPI count-ups
  const totalLeadsCount = useCountUp(stats?.totalLeads ?? 0);
  const unlockedLeadsCount = useCountUp(stats?.unlockedLeads ?? 0);
  const shortlistsCount = useCountUp(stats?.shortlists ?? 0);
  const creditsCount = useCountUp(credits?.leadsRemaining ?? 0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4500);
  };

  const loadDashboard = useCallback(async () => {
    if (!getPortalToken()) {
      router.push("/login?role=school");
      return;
    }
    try {
      const res = await portalApi("/portal/school/dashboard");
      setAccount(res.account);
      setSchool(res.school);
      setCredits(res.credits);
      setStats(res.stats);
      setLeads(res.recentLeads || []);
      setInvoices(res.invoices || []);
      setPlans(res.plans || []);
      setPlanRequests(res.planRequests || []);
      setManagedSchools(res.managedSchools || []);
      setPendingBranchClaims(res.pendingBranchClaims || []);

      if (res.account) {
        setClaimProofText(res.account.claimProof || "");
        setNewSchoolForm((prev) => ({
          ...prev,
          name: prev.name || res.account.institutionName || "",
          city: prev.city || res.account.city || "",
          state: prev.state || res.account.state || "",
          phone: prev.phone || res.account.mobile || "",
          email: prev.email || res.account.email || "",
          affiliationNo: prev.affiliationNo || res.account.claimProof || "",
        }));
      }

      if (res.school) {
        const s = res.school;
        setForm({
          name: s.name || "",
          area: s.area || "",
          city: s.city || "",
          state: s.state || "",
          pincode: s.pincode || "",
          address: s.address || "",
          board: s.board || "CBSE",
          type: s.type || "Day",
          gender: s.gender || "Co-ed",
          gradeFrom: s.gradeFrom || "Nursery",
          gradeTo: s.gradeTo || "Class 12",
          admissionStatus: s.admissionStatus || "open",
          admissionSession: s.admissionSession || "2027-28",
          contactPerson: res.account?.contactPerson || "",
          designation: res.account?.designation || "",
          phone: s.phone || "",
          landline: s.landline || "",
          email: s.email || "",
          website: s.website || "",
          youtubeUrl: s.youtubeUrl || "",
          facebookUrl: s.facebookUrl || "",
          instagramUrl: s.instagramUrl || "",
          linkedinUrl: s.linkedinUrl || "",
          medium: s.medium || "English",
          studentTeacherRatio: s.studentTeacherRatio || "",
          schoolTiming: s.schoolTiming || "",
          affiliationNo: s.affiliationNo || "",
          campus: s.campus || "",
          established: s.established || "",
          students: s.students || "",
          teachers: s.teachers || "",
          about: s.about || "",
          facilities: s.facilities || [],
          feeMin: s.feeMin || "",
          feeMax: s.feeMax || "",
          feeNote: s.feeNote || "",
          feeComponents: s.feeComponents?.length
            ? s.feeComponents
            : [{ session: "2027-28", className: "All classes", name: "Annual Tuition Fee", frequency: "Annually", amount: s.feeMin || 65000 }],
          awards: s.awards?.length ? s.awards : [{ name: "", position: "", year: "2025" }],
          videos: s.videos?.length ? s.videos : [{ title: "Campus Virtual Tour", youtubeUrl: s.youtubeUrl || "" }],
          photos: s.photos?.length ? s.photos : [{ url: s.image || "", caption: "Main Campus Building" }],
          image: s.image || "",
          logoUrl: s.logoUrl || "",
          brochureUrl: s.brochureUrl || "",
        });
      }
    } catch (err: any) {
      if (err.status === 401 || err.status === 403) {
        router.push("/login?role=school");
        return;
      }
      setError(err.message || "Failed to load institution dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Claim search
  useEffect(() => {
    if (tab !== "school_setup" || setupMode !== "claim" || claimQuery.trim().length < 2) {
      setClaimResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setClaimingSearching(true);
      try {
        const res = await portalApi(`/portal/schools-search?q=${encodeURIComponent(claimQuery.trim())}`);
        setClaimResults(res.data || []);
      } catch {
        setClaimResults([]);
      } finally {
        setClaimingSearching(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [claimQuery, tab, setupMode]);

  const handleFileUpload = async (file: File, field: "image" | "logoUrl" | "brochureUrl") => {
    if (!file) return;
    try {
      setUploadingField(field);
      const res = await portalUpload(file);
      if (res?.url) {
        setForm((prev: any) => ({ ...prev, [field]: res.url }));
        showToast("File uploaded successfully!");
      }
    } catch (err: any) {
      showToast(err?.message || "File upload failed.");
    } finally {
      setUploadingField(null);
    }
  };

  const handleGalleryUpload = async (file: File, index: number) => {
    if (!file) return;
    try {
      setUploadingField(`photo_${index}`);
      const res = await portalUpload(file);
      if (res?.url) {
        setForm((prev: any) => {
          const next = [...(prev.photos || [])];
          next[index] = { ...next[index], url: res.url };
          return { ...prev, photos: next };
        });
        showToast("Gallery photo uploaded successfully!");
      }
    } catch (err: any) {
      showToast(err?.message || "Gallery photo upload failed.");
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmitSchoolRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (account?.status !== "approved") {
      setError("Your Owner Profile must be approved by the Administrator before submitting a school claim or addition.");
      return;
    }
    if (setupMode === "claim" && !selectedClaimSchool) {
      setError("Please search and select an existing school from the list first.");
      return;
    }
    setError("");
    const payload =
      setupMode === "claim"
        ? { mode: "claim", schoolId: selectedClaimSchool.schoolId, schoolName: selectedClaimSchool.name, claimProof: claimProofText }
        : { mode: "new", ...newSchoolForm, schoolName: newSchoolForm.name };
    await requestActionOtp(setupMode === "claim" ? "school_claim" : "school_add", {
      pendingSchoolPayload: payload,
    });
  };

  const handleUnlockLead = async (lead: SchoolLead) => {
    setUnlockingId(lead.id);
    try {
      const res = await portalApi(`/portal/school/leads/${lead.id}/unlock`, { method: "POST" });
      showToast(res.message || "Lead unlocked! 1 credit used.");
      setSelectedLead(res.lead);
      await loadDashboard();
    } catch (err: any) {
      if (err.status === 402 || err.code === "NO_CREDITS") {
        setNoCreditsModal(true);
      } else {
        setError(err.message || "Could not unlock lead.");
      }
    } finally {
      setUnlockingId(null);
    }
  };

  const handleLeadAction = async (leadId: number, action: string, reason = "", schoolNote = "", followupDate = "") => {
    try {
      const res = await portalApi(`/portal/school/leads/${leadId}/update`, {
        method: "POST",
        body: JSON.stringify({ action, reason, schoolNote, followupDate }),
      });
      showToast("Lead status updated.");
      setLeads((prev) => prev.map((l) => (l.id === leadId ? res.lead : l)));
      if (selectedLead?.id === leadId) setSelectedLead(res.lead);
    } catch (err: any) {
      setError(err.message || "Failed to update lead.");
    }
  };

  const requestActionOtp = async (
    purpose: "school_edit" | "plan_payment" | "school_delete" | "school_add" | "school_claim",
    opts?: {
      pendingNextStep?: number;
      pendingPlan?: PortalPlan;
      deleteReason?: string;
      pendingSchoolPayload?: any;
      pendingBranchPayload?: { schoolId: number; proof: string; schoolName: string };
    }
  ) => {
    setActionOtpCode("");
    setActionOtpErr("");
    setActionOtpMsg("");
    const targetName = opts?.pendingSchoolPayload?.schoolName || opts?.pendingBranchPayload?.schoolName || school?.name || "Institution";
    const modalTitle =
      purpose === "school_edit"
        ? "Verify Email OTP to Submit Institution Changes"
        : purpose === "school_delete"
        ? `Verify Email OTP to Request Deletion of ${targetName}`
        : purpose === "school_add"
        ? `Verify Email OTP to Add ${targetName}`
        : purpose === "school_claim"
        ? `Verify Email OTP to Claim ${targetName}`
        : "Verify Email OTP to Unlock Plan Payment";
    const modalSubtitle =
      purpose === "school_edit"
        ? "Enter the 6-digit OTP sent to your official email before your edited details are sent to Super Admin for approval."
        : purpose === "school_delete"
        ? "Enter the 6-digit OTP sent to your official email. Once verified, you will receive a confirmation email and your deletion request will be sent to Super Admin for approval."
        : purpose === "school_add"
        ? `Enter the 6-digit OTP sent to your official email. Once verified, you will receive a verification email and ${targetName} will be sent to Super Admin for approval.`
        : purpose === "school_claim"
        ? `Enter the 6-digit OTP sent to your official email. Once verified, your claim for ${targetName} will be sent to Super Admin for approval.`
        : `Enter the 6-digit OTP sent to your official email to open payment checkout for ${opts?.pendingPlan?.name || "this plan"}.`;
    setActionOtpModal({
      purpose,
      title: modalTitle,
      subtitle: modalSubtitle,
      pendingNextStep: opts?.pendingNextStep,
      pendingPlan: opts?.pendingPlan,
      deleteReason: opts?.deleteReason,
      pendingSchoolPayload: opts?.pendingSchoolPayload,
      pendingBranchPayload: opts?.pendingBranchPayload,
    });
    setActionOtpSending(true);
    try {
      const res = await portalApi<{ ok: boolean; message: string }>("/portal/school/action-otp/send", {
        method: "POST",
        body: JSON.stringify({ purpose }),
      });
      setActionOtpMsg(res.message || "6-digit OTP sent to your official email.");
    } catch (err: any) {
      setActionOtpErr(err.message || "Could not send verification OTP.");
    } finally {
      setActionOtpSending(false);
    }
  };

  const handleConfirmActionOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionOtpModal) return;
    const clean = actionOtpCode.replace(/\D/g, "").trim();
    if (clean.length !== 6) {
      setActionOtpErr("Please enter the 6-digit verification OTP.");
      return;
    }
    setActionOtpVerifying(true);
    setActionOtpErr("");
    try {
      if (actionOtpModal.purpose === "school_edit") {
        setSavingProfile(true);
        const res = await portalApi("/portal/school/profile", {
          method: "POST",
          body: JSON.stringify({
            ...form,
            wizardStep: actionOtpModal.pendingNextStep || wizardStep,
            otpCode: clean,
          }),
        });
        showToast(res.message || "OTP verified! Changes submitted for Administrator approval.");
        if (actionOtpModal.pendingNextStep) setWizardStep(actionOtpModal.pendingNextStep);
        setActionOtpModal(null);
        await loadDashboard();
      } else if (actionOtpModal.purpose === "school_delete") {
        const res = await portalApi<{ ok: boolean; message: string }>("/portal/school/request-delete", {
          method: "POST",
          body: JSON.stringify({
            reason: actionOtpModal.deleteReason || "Requested by Institution Owner",
            otpCode: clean,
          }),
        });
        showToast(res.message || "OTP verified! Deletion request submitted for Super Admin approval.");
        setActionOtpModal(null);
        await loadDashboard();
      } else if (actionOtpModal.purpose === "school_add" || actionOtpModal.purpose === "school_claim") {
        if (actionOtpModal.pendingBranchPayload) {
          setBranchSubmitting(true);
          const res = await portalApi<{ message: string }>("/portal/school/claim-branch", {
            method: "POST",
            body: JSON.stringify({
              schoolId: actionOtpModal.pendingBranchPayload.schoolId,
              schoolName: actionOtpModal.pendingBranchPayload.schoolName,
              proof: actionOtpModal.pendingBranchPayload.proof,
              otpCode: clean,
            }),
          });
          showToast(res.message || "OTP verified! Branch claim submitted for Super Admin approval.");
          setSelectedBranchToClaim(null);
          setBranchProofText("");
          setBranchSearchQuery("");
          setBranchSearchResults([]);
          setActionOtpModal(null);
          await loadDashboard();
        } else {
          setSubmittingSchoolReq(true);
          const res = await portalApi("/portal/school/request-school", {
            method: "POST",
            body: JSON.stringify({ ...(actionOtpModal.pendingSchoolPayload || {}), otpCode: clean }),
          });
          showToast(res.message || "OTP verified! Institution request submitted for Super Admin approval.");
          setActionOtpModal(null);
          await loadDashboard();
          setTab("dashboard");
        }
      } else {
        await portalApi("/portal/school/action-otp/verify", {
          method: "POST",
          body: JSON.stringify({ purpose: "plan_payment", otpCode: clean }),
        });
        const targetPlan = actionOtpModal.pendingPlan || null;
        setVerifiedPlanOtp(clean);
        setActionOtpModal(null);
        if (targetPlan) {
          setCheckoutPlan(targetPlan);
          setCouponDiscount(0);
        }
        showToast("Email OTP verified! Payment checkout unlocked.");
      }
    } catch (err: any) {
      setActionOtpErr(err.message || "Invalid or expired OTP.");
    } finally {
      setActionOtpVerifying(false);
      setSavingProfile(false);
      setSubmittingSchoolReq(false);
      setBranchSubmitting(false);
    }
  };

  const handleSaveWizardStep = async (nextStep?: number) => {
    if (account?.status !== "approved") {
      setError("Your Owner Profile is pending Administrator approval.");
      return;
    }
    await requestActionOtp("school_edit", { pendingNextStep: nextStep });
  };

  const handleApplyCoupon = async () => {
    if (!checkoutPlan || !couponCode.trim()) return;
    try {
      const res = await portalApi("/portal/coupons/check", {
        method: "POST",
        body: JSON.stringify({ code: couponCode, amount: checkoutPlan.price }),
      });
      setCouponDiscount(res.discountAmount || 0);
      showToast(`Coupon ${res.code} applied! Rs. ${res.discountAmount} discount.`);
    } catch (err: any) {
      setCouponDiscount(0);
      setError(err.message || "Invalid coupon code.");
    }
  };

  const handleSubscribePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setSubscribing(true);
    try {
      const res = await portalApi("/portal/school/subscribe", {
        method: "POST",
        body: JSON.stringify({
          planId: checkoutPlan.id,
          paymentMode,
          paymentNote: paymentNote || "Portal Online Subscription",
          couponCode,
          otpCode: verifiedPlanOtp,
        }),
      });
      showToast(res.message || "Plan request submitted! Waiting for Super Admin approval before activation.");
      setCheckoutPlan(null);
      setCouponCode("");
      setCouponDiscount(0);
      await loadDashboard();
      setTab("plans");
    } catch (err: any) {
      setError(err.message || "Failed to submit plan request.");
    } finally {
      setSubscribing(false);
    }
  };

  const handleSwitchBranch = async (targetId: number) => {
    if (!targetId || targetId === school?.id) {
      setShowAccountSwitcher(false);
      return;
    }
    try {
      const res = await portalApi<{ ok: boolean; message: string }>("/portal/school/switch-branch", {
        method: "POST",
        body: JSON.stringify({ schoolId: targetId }),
      });
      showToast(res.message || "Switched active school.");
      setShowAccountSwitcher(false);
      await loadDashboard();
    } catch (err: any) {
      setError(err.message || "Failed to switch school.");
    }
  };

  const handleSearchBranch = async () => {
    if (branchSearchQuery.trim().length < 2) return;
    setBranchSearching(true);
    try {
      const res = await portalApi<{ data: any[] }>(`/portal/schools-search?q=${encodeURIComponent(branchSearchQuery.trim())}`);
      setBranchSearchResults(res.data || []);
    } catch {
      setBranchSearchResults([]);
    } finally {
      setBranchSearching(false);
    }
  };

  const handleClaimBranchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranchToClaim) return;
    setShowBranchModal(false);
    await requestActionOtp("school_claim", {
      pendingBranchPayload: {
        schoolId: selectedBranchToClaim.schoolId || selectedBranchToClaim.id,
        proof: branchProofText.trim(),
        schoolName: selectedBranchToClaim.name || "Branch Institution",
      },
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await portalApi("/portal/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: curPassword, newPassword }),
      });
      showToast(res.message || "Password updated successfully.");
      setCurPassword("");
      setNewPassword("");
    } catch (err: any) {
      setError(err.message || "Could not change password.");
    }
  };

  const ownerApproved = account?.status === "approved";
  const schoolApproved = account?.schoolLinkStatus === "approved" && Boolean(school?.schoolId);

  const filteredLeads = leads
    .filter((l) => {
      if (leadFilter === "unlocked" && !l.isUnlocked) return false;
      if (leadFilter === "locked" && l.isUnlocked) return false;
      if (leadFilter === "rejected" && l.schoolStatus !== "rejected") return false;
      if (leadFilter === "review_requested" && l.schoolStatus !== "review_requested") return false;
      if (leadSearch.trim()) {
        const q = leadSearch.toLowerCase();
        return (
          l.parentName.toLowerCase().includes(q) ||
          l.childName.toLowerCase().includes(q) ||
          l.className.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (leadSort === "name") return a.parentName.localeCompare(b.parentName);
      if (leadSort === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const totalLeadPages = Math.max(1, Math.ceil(filteredLeads.length / LEADS_PER_PAGE));
  const paginatedLeads = filteredLeads.slice((leadPage - 1) * LEADS_PER_PAGE, leadPage * LEADS_PER_PAGE);

  const yearlyPlans = plans.filter((p) => p.planType === "yearly" || p.planType === "free");
  const topupPacks = plans.filter((p) => p.planType === "topup");

  const navItems: { key: TabKey; label: string; shortLabel: string; icon: any; badge?: string }[] = [
    { key: "dashboard", label: "Dashboard Overview", shortLabel: "Overview", icon: LayoutDashboard },
    {
      key: "school_setup",
      label: schoolApproved ? "Linked School Status" : "Add or Claim School",
      shortLabel: "School",
      icon: Building2,
      badge:
        account?.schoolLinkStatus === "pending_claim" || account?.schoolLinkStatus === "pending_new"
          ? "Pending"
          : undefined,
    },
    { key: "leads", label: `Admission Leads (${stats?.totalLeads ?? 0})`, shortLabel: "Leads", icon: Inbox },
    {
      key: "wizard",
      label: "Edit School Profile (10 Steps)",
      shortLabel: "Profile",
      icon: FileEdit,
      badge: account?.editApprovalStatus === "pending" ? "In Review" : undefined,
    },
    { key: "plans", label: "Plans & Lead Top-ups", shortLabel: "Plans", icon: CreditCard },
    { key: "invoices", label: `GST Invoices (${invoices.length})`, shortLabel: "Invoices", icon: FileText },
    { key: "reviews", label: `Parent Reviews (${school?.reviews?.length ?? 0})`, shortLabel: "Reviews", icon: Star },
    { key: "password", label: "Change Password", shortLabel: "Password", icon: KeyRound },
  ];

  return (
    <div className="min-h-screen flex bg-background text-on-surface">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-primary px-5 py-3.5 text-xs sm:text-sm font-bold text-white shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Collapsible Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-outline-variant/50 bg-surface-container-lowest transition-all duration-300 ${
          sidebarCollapsed ? "w-20" : "w-72"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-outline-variant/40 px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary-container text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="font-serif text-xl font-bold text-primary block leading-none">ProEduServ</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">Institution Suite</span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant/60 text-on-surface-variant hover:bg-surface-container"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="m-4 rounded-2xl border border-outline-variant/50 bg-surface-container-low p-4">
            <div className="flex items-center justify-between text-[11px] font-bold text-primary">
              <span>Profile Completion</span>
              <span>{account?.profileCompletion ?? 20}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-secondary-container transition-all duration-500"
                style={{ width: `${account?.profileCompletion ?? 20}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAccountSwitcher(true)}
              className="mt-3 flex w-full items-center justify-between rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-3 py-2 text-left text-xs font-bold text-primary hover:bg-surface-container transition"
            >
              <span className="truncate">{school?.name || account?.institutionName || "Switch School"}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        )}

        <nav className="flex-1 space-y-1 px-3 py-2 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                title={item.label}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-primary to-primary-container text-white shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant/40 p-3">
          <button
            type="button"
            onClick={() => {
              clearPortalSession();
              router.push("/login?role=school");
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
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
              <input
                type="text"
                value={leadSearch}
                onChange={(e) => {
                  setLeadSearch(e.target.value);
                  setLeadPage(1);
                }}
                placeholder="Search leads by parent, student, class, city..."
                className="h-10 w-full rounded-xl border border-outline-variant/60 bg-surface-container-low pl-9 pr-3 text-xs sm:text-sm focus:border-primary focus:bg-surface-container-lowest focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setTab("plans")}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-xl bg-secondary-container px-3.5 text-xs font-bold text-white shadow-sm hover:brightness-110 transition"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Add Lead Credits ({credits?.leadsRemaining ?? 0})</span>
            </button>

            <NotificationBell />

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((s) => !s);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-low px-2.5 py-1.5"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-extrabold text-white">
                  {(account?.contactPerson || "S").slice(0, 1).toUpperCase()}
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-outline" />
              </button>
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-2 shadow-xl z-50 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAccountSwitcher(true);
                      setShowProfileMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-on-surface hover:bg-surface-container"
                  >
                    <Building2 className="h-3.5 w-3.5 text-primary" />
                    <span>Switch School / Branch</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab("password");
                      setShowProfileMenu(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-on-surface hover:bg-surface-container"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-primary" />
                    <span>Change Password</span>
                  </button>
                  <div className="my-1 border-t border-outline-variant/40" />
                  <button
                    type="button"
                    onClick={() => {
                      clearPortalSession();
                      router.push("/login?role=school");
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-error hover:bg-error-container/50"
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
                  <span className="font-serif text-xl font-bold text-primary">Institution Portal</span>
                  <button type="button" onClick={() => setMobileNavOpen(false)} className="p-1.5 text-outline">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="mt-4 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setTab(item.key);
                          setMobileNavOpen(false);
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-xs font-bold ${
                          tab === item.key ? "bg-primary text-white" : "text-on-surface-variant hover:bg-surface-container"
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
                  router.push("/login?role=school");
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-xs font-bold text-error"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main key={tab} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1480px] w-full mx-auto space-y-6 animate-fadeIn">
          {error && (
            <div className="flex items-center justify-between rounded-2xl border border-error/30 bg-error-container/60 px-4 py-3 text-xs font-semibold text-on-error-container">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button type="button" onClick={() => setError("")} className="font-bold underline">
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-6">
              <div className="h-32 rounded-3xl bg-surface-container animate-pulse" />
              <SkeletonGrid count={4} />
            </div>
          ) : (
            <>
              {/* Institution Hero Header */}
              <div className="rounded-3xl bg-gradient-to-r from-on-primary-fixed via-primary to-primary-container p-6 text-white shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase">
                        <Building2 className="h-3 w-3" />
                        <span>Institution Portal</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          ownerApproved ? "bg-emerald-400/25 text-emerald-100" : "bg-amber-400/25 text-amber-100"
                        }`}
                      >
                        {ownerApproved ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        <span>{ownerApproved ? "Profile Approved" : "Pending Approval"}</span>
                      </span>
                      {account?.schoolLinkStatus === "approved" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary-container/30 px-2.5 py-0.5 text-[11px] font-bold uppercase text-secondary-fixed">
                          <ShieldCheck className="h-3 w-3" />
                          <span>School Linked &amp; Live</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAccountSwitcher(true)}
                      className="mt-3 flex items-center gap-3 rounded-2xl bg-white/12 px-4 py-2.5 text-left hover:bg-white/20 border border-white/20 transition max-w-full"
                    >
                      <Building2 className="h-6 w-6 shrink-0 text-primary-fixed" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-serif text-xl sm:text-2xl font-semibold text-white">
                            {school?.name || account?.institutionName || "School Owner Account"}
                          </span>
                          <ChevronDown className="h-4 w-4 shrink-0 text-primary-fixed" />
                        </div>
                        <p className="text-xs text-primary-fixed/85 truncate">
                          {school?.city ? `${school.city} • ` : ""}
                          {managedSchools.length} {managedSchools.length <= 1 ? "School" : "Branches"} &middot; Switch
                          School
                        </p>
                      </div>
                    </button>

                    <p className="mt-2 text-xs text-primary-fixed-dim">
                      {account?.contactPerson} ({account?.designation}) &middot; +91 {account?.mobile}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="rounded-2xl bg-white/12 px-4 py-2.5 text-center border border-white/15">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-primary-fixed">Lead Credits</p>
                      <p className="text-xl font-extrabold">
                        {creditsCount}{" "}
                        <span className="text-xs font-normal text-primary-fixed-dim">
                          / {credits?.leadsTotal ?? 0}
                        </span>
                      </p>
                    </div>
                    {school?.slug && schoolApproved && (
                      <Link
                        href={school.kind === "boarding_school" ? `/institution/${school.slug}` : buildCollegeDetailPath(school)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20 transition"
                      >
                        <span>View Public Page</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {/* 3-Stage Verification Status Banner */}
              {(!ownerApproved || !schoolApproved || tab === "dashboard") && (
                <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h2 className="font-serif text-xl font-semibold text-primary">
                    Account &amp; School Verification Status
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Every step—Owner Profile, School Addition/Claim, and Profile Edits—is verified by the ProEduServ
                    Administrator before publishing live.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div
                      className={`rounded-2xl border p-4 ${
                        ownerApproved ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/70"
                      }`}
                    >
                      <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                        Stage 1: Owner Profile
                      </span>
                      <p className="mt-1 text-sm font-extrabold text-primary">
                        {ownerApproved ? "Approved by Admin" : "Pending Admin Approval"}
                      </p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        {ownerApproved
                          ? "Your Owner Profile is verified."
                          : "Waiting for Administrator approval."}
                      </p>
                    </div>
                    <div
                      className={`rounded-2xl border p-4 ${
                        schoolApproved
                          ? "border-emerald-200 bg-emerald-50/70"
                          : "border-outline-variant/60 bg-surface-container-low"
                      }`}
                    >
                      <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                        Stage 2: School Listing
                      </span>
                      <p className="mt-1 text-sm font-extrabold text-primary">
                        {schoolApproved
                          ? "School Approved & Linked"
                          : account?.schoolLinkStatus === "pending_claim"
                            ? "Claim Pending Approval"
                            : account?.schoolLinkStatus === "pending_new"
                              ? "New School Pending Approval"
                              : "Add or Claim Your School"}
                      </p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        {schoolApproved ? `Linked to ${school?.name}` : "Claim or add your campus."}
                      </p>
                    </div>
                    <div
                      className={`rounded-2xl border p-4 ${
                        account?.editApprovalStatus === "pending"
                          ? "border-amber-200 bg-amber-50/70"
                          : account?.editApprovalStatus === "approved"
                            ? "border-emerald-200 bg-emerald-50/70"
                            : "border-outline-variant/60 bg-surface-container-low"
                      }`}
                    >
                      <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                        Stage 3: Profile Updates
                      </span>
                      <p className="mt-1 text-sm font-extrabold text-primary">
                        {account?.editApprovalStatus === "pending"
                          ? "Edits Pending Admin Review"
                          : account?.editApprovalStatus === "approved"
                            ? "Latest Edits Published Live"
                            : "Ready for Profile Edits"}
                      </p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        Any edits in the 10-step editor are verified by Admin before going live.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 1: DASHBOARD OVERVIEW */}
              {tab === "dashboard" && (
                <div className="space-y-6">
                  {/* 4 KPI Cards */}
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase text-on-surface-variant">Total Leads Received</p>
                      <p className="mt-2 font-serif text-3xl font-bold text-primary">{totalLeadsCount}</p>
                      <p className="mt-1 text-xs text-secondary font-semibold">
                        {stats?.pendingLeads ?? 0} waiting to unlock
                      </p>
                    </div>
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase text-on-surface-variant">Unlocked Contacts</p>
                      <p className="mt-2 font-serif text-3xl font-bold text-emerald-700">{unlockedLeadsCount}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        {credits?.leadsRemaining ?? 0} credits remaining
                      </p>
                    </div>
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase text-on-surface-variant">Shortlisted by Parents</p>
                      <p className="mt-2 font-serif text-3xl font-bold text-secondary-container">{shortlistsCount}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">High-intent parents</p>
                    </div>
                    <div className="hover-lift rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-5">
                      <p className="text-[11px] font-bold uppercase text-on-surface-variant">Parent Reviews</p>
                      <p className="mt-2 font-serif text-3xl font-bold text-amber-500">{school?.rating ?? "0.0"}</p>
                      <p className="mt-1 text-xs text-on-surface-variant">{stats?.reviews ?? 0} approved reviews</p>
                    </div>
                  </div>

                  {/* Lead Funnel Overview Chart + Current Plan */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-5 rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                      <h3 className="font-serif text-lg font-semibold text-primary">Admission Lead Funnel</h3>
                      <p className="text-xs text-on-surface-variant">Distribution across enquiry stages</p>
                      <div className="mt-4 space-y-3">
                        {[
                          { label: "Total Received", count: stats?.totalLeads ?? 0, color: "bg-primary" },
                          { label: "Unlocked & Contacted", count: stats?.unlockedLeads ?? 0, color: "bg-emerald-600" },
                          { label: "Pending Unlock", count: stats?.pendingLeads ?? 0, color: "bg-secondary-container" },
                          { label: "Rejected", count: stats?.rejectedLeads ?? 0, color: "bg-error" },
                        ].map((row) => {
                          const pct = Math.min(
                            100,
                            Math.round((row.count / Math.max(1, stats?.totalLeads ?? 1)) * 100)
                          );
                          return (
                            <div key={row.label}>
                              <div className="flex justify-between text-xs font-bold mb-1">
                                <span className="text-on-surface">{row.label}</span>
                                <span className="text-primary">{row.count}</span>
                              </div>
                              <div className="h-2.5 w-full rounded-full bg-surface-container">
                                <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-7 rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm flex flex-col justify-between">
                      <div>
                        <span className="rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-primary">
                          Current Membership Plan
                        </span>
                        <h2 className="mt-3 font-serif text-2xl font-semibold text-primary">
                          {credits?.activePlanName}
                        </h2>
                        <p className="mt-1 text-sm text-on-surface-variant">
                          {credits?.hasActivePlan
                            ? `Valid until ${credits.endDate} (${credits.daysRemaining} days remaining) · ${credits.leadsUsed} of ${credits.leadsTotal} lead credits used.`
                            : "Parent phone numbers and email addresses are masked until you activate a 1-Year Membership Plan or Lead Booster Pack."}
                        </p>
                      </div>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setTab("plans")}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container px-5 text-xs font-bold text-white shadow-sm"
                        >
                          <CreditCard className="h-4 w-4" />
                          <span>
                            {credits?.hasActivePlan ? "Buy +50 / +100 Lead Top-up" : "View 1-Year Plans (100 Leads)"}
                          </span>
                        </button>
                        {account?.status === "approved" && (
                          <button
                            type="button"
                            onClick={() => setDeleteReasonModal({ open: true, reason: "" })}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 hover:bg-rose-600 hover:text-white transition"
                          >
                            <span>Request Delete Institution</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setTab("wizard")}
                          className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary px-4 text-xs font-bold text-primary hover:bg-surface-container"
                        >
                          <FileEdit className="h-4 w-4" />
                          <span>Edit 10-Step Profile</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Recent Leads Preview */}
                  <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-primary">
                          Students Looking for Admission in Your School
                        </h2>
                        <p className="text-xs text-on-surface-variant">
                          Parent mobile numbers and emails remain masked until you unlock the lead using 1 plan credit.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab("leads")}
                        className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline"
                      >
                        <span>View All Leads</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {leads.slice(0, 4).map((lead) => (
                        <div
                          key={lead.id}
                          className="rounded-2xl border border-outline-variant/50 bg-surface-container-low/40 p-4 flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-full bg-primary-fixed px-2.5 py-0.5 text-[11px] font-bold text-primary">
                                {lead.leadSourceTag}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  lead.isUnlocked ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {lead.isUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                                <span>{lead.isUnlocked ? "Unlocked" : "Masked"}</span>
                              </span>
                            </div>
                            <h3 className="mt-2.5 text-sm font-extrabold text-primary">
                              {lead.parentName}{" "}
                              <span className="text-xs font-normal text-on-surface-variant">
                                (Child: {lead.childName})
                              </span>
                            </h3>
                            <p className="mt-1 text-xs text-on-surface-variant">
                              Class: <strong className="text-primary">{lead.className}</strong> ({lead.session}) &middot;{" "}
                              {lead.city}
                            </p>
                            <div className="mt-2.5 space-y-1 rounded-xl bg-surface-container-lowest p-2.5 text-xs border border-outline-variant/40">
                              <p className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 text-primary" />
                                <span className={lead.isUnlocked ? "font-bold text-emerald-700" : "font-mono text-error"}>
                                  {lead.mobile}
                                </span>
                              </p>
                              <p className="flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 text-primary" />
                                <span className={lead.isUnlocked ? "font-bold text-primary" : "font-mono text-outline"}>
                                  {lead.email}
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="mt-3">
                            {lead.isUnlocked ? (
                              <button
                                type="button"
                                onClick={() => setSelectedLead(lead)}
                                className="h-9 w-full rounded-xl bg-emerald-600 text-xs font-bold text-white"
                              >
                                View &amp; Follow Up
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={unlockingId === lead.id}
                                onClick={() => handleUnlockLead(lead)}
                                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-primary text-xs font-bold text-white"
                              >
                                <Unlock className="h-3.5 w-3.5" />
                                <span>
                                  {unlockingId === lead.id ? "Unlocking..." : "Accept & Unlock Contact (1 Credit)"}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ADD OR CLAIM SCHOOL */}
              {tab === "school_setup" && (
                <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm sm:p-8">
                  <h2 className="font-serif text-2xl font-semibold text-primary">
                    Stage 2: Claim an Existing School or Add a New School
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
                    Once your Owner Profile is approved, claim your school or submit a new school listing for admin
                    review.
                  </p>

                  {!ownerApproved ? (
                    <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                      Your Owner Profile is currently pending Administrator approval.
                    </div>
                  ) : schoolApproved ? (
                    <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <CheckCircle2 className="h-5 w-5" />
                        <h3 className="text-base font-extrabold">Your School Listing is Approved and Linked</h3>
                      </div>
                      <p className="mt-2 text-sm text-on-surface">
                        Linked School: <strong>{school?.name}</strong> ({school?.city}, {school?.state}) &middot; Board:{" "}
                        <strong>{school?.board}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("wizard")}
                        className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-white"
                      >
                        <FileEdit className="h-4 w-4" />
                        <span>Edit School Profile (10 Steps)</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitSchoolRequest} className="mt-6 space-y-4">
                      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-surface-container p-1.5">
                        <button
                          type="button"
                          onClick={() => setSetupMode("claim")}
                          className={`h-10 rounded-xl text-xs font-bold transition ${
                            setupMode === "claim" ? "bg-primary text-white" : "text-on-surface-variant"
                          }`}
                        >
                          Claim Existing School
                        </button>
                        <button
                          type="button"
                          onClick={() => setSetupMode("new")}
                          className={`h-10 rounded-xl text-xs font-bold transition ${
                            setupMode === "new" ? "bg-primary text-white" : "text-on-surface-variant"
                          }`}
                        >
                          Add a New School Listing
                        </button>
                      </div>

                      {setupMode === "claim" ? (
                        <div className="space-y-4 rounded-2xl border border-outline-variant/50 bg-surface-container-low p-5">
                          <div>
                            <label className="mb-1.5 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Search Your School by Name or City *
                            </label>
                            <input
                              type="text"
                              value={claimQuery}
                              onChange={(e) => {
                                setClaimQuery(e.target.value);
                                setSelectedClaimSchool(null);
                              }}
                              placeholder="Type your school name or city..."
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-sm"
                            />
                          </div>
                          {claimingSearching && <p className="text-xs text-on-surface-variant">Searching directory...</p>}
                          {claimResults.length > 0 && !selectedClaimSchool && (
                            <div className="max-h-56 overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-lowest divide-y divide-outline-variant/30">
                              {claimResults.map((s) => (
                                <button
                                  key={s.schoolId}
                                  type="button"
                                  onClick={() => {
                                    setSelectedClaimSchool(s);
                                    setClaimQuery(`${s.name} (${s.city})`);
                                  }}
                                  className="flex w-full items-center justify-between px-4 py-3 text-left text-xs hover:bg-surface-container"
                                >
                                  <div>
                                    <p className="font-bold text-primary">{s.name}</p>
                                    <p className="text-on-surface-variant">
                                      {s.city}, {s.state} &middot; {s.board}
                                    </p>
                                  </div>
                                  <span className="rounded-full bg-primary-fixed px-3 py-1 font-bold text-primary">
                                    Select
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                          <div>
                            <label className="mb-1.5 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Affiliation Number / Verification Proof *
                            </label>
                            <input
                              type="text"
                              required
                              value={claimProofText}
                              onChange={(e) => setClaimProofText(e.target.value)}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-sm"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-outline-variant/50 bg-surface-container-low p-5">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Full School Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={newSchoolForm.name}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, name: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Board *
                            </label>
                            <select
                              value={newSchoolForm.board}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, board: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
                            >
                              {["CBSE", "ICSE", "IB", "Cambridge", "State Board", "NIOS", "No Board"].map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              School Type *
                            </label>
                            <select
                              value={newSchoolForm.type}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, type: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-sm"
                            >
                              <option value="Day">Day School</option>
                              <option value="Boarding School">Boarding School</option>
                              <option value="Play School">Play School</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              City *
                            </label>
                            <input
                              type="text"
                              required
                              value={newSchoolForm.city}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, city: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              State *
                            </label>
                            <input
                              type="text"
                              required
                              value={newSchoolForm.state}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, state: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Locality / Area
                            </label>
                            <input
                              type="text"
                              value={newSchoolForm.area}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, area: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Affiliation Number
                            </label>
                            <input
                              type="text"
                              value={newSchoolForm.affiliationNo}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, affiliationNo: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[11px] font-bold uppercase text-on-surface-variant">
                              Full Campus Address
                            </label>
                            <input
                              type="text"
                              value={newSchoolForm.address}
                              onChange={(e) => setNewSchoolForm({ ...newSchoolForm, address: e.target.value })}
                              className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm"
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submittingSchoolReq}
                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-xs font-bold text-white"
                      >
                        <span>
                          {submittingSchoolReq
                            ? "Submitting..."
                            : setupMode === "claim"
                              ? "Submit School Claim for Admin Approval"
                              : "Submit New School for Admin Approval"}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* TAB 3: LEADS INBOX (TABLE + FILTER + SORT + PAGINATION + DRAWER) */}
              {tab === "leads" && (
                <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant/40 pb-4">
                    <div>
                      <h2 className="font-serif text-2xl font-semibold text-primary">Parent Admission Leads Inbox</h2>
                      <p className="text-xs text-on-surface-variant">
                        Click &ldquo;Accept &amp; Unlock Contact&rdquo; to reveal the parent&apos;s phone number and
                        email (uses 1 credit).
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={leadFilter}
                        onChange={(e) => {
                          setLeadFilter(e.target.value);
                          setLeadPage(1);
                        }}
                        className="h-10 rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-xs font-semibold"
                      >
                        <option value="all">All Leads ({leads.length})</option>
                        <option value="locked">Masked / Pending ({stats?.pendingLeads ?? 0})</option>
                        <option value="unlocked">Unlocked / Accepted ({stats?.unlockedLeads ?? 0})</option>
                        <option value="rejected">Rejected ({stats?.rejectedLeads ?? 0})</option>
                        <option value="review_requested">Refund Requested ({stats?.reviewRequestedLeads ?? 0})</option>
                      </select>
                      <select
                        value={leadSort}
                        onChange={(e) => setLeadSort(e.target.value as any)}
                        className="h-10 rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-xs font-semibold"
                      >
                        <option value="newest">Sort: Newest First</option>
                        <option value="oldest">Sort: Oldest First</option>
                        <option value="name">Sort: Parent Name</option>
                      </select>
                    </div>
                  </div>

                  {paginatedLeads.length === 0 ? (
                    <div className="py-12 text-center text-sm text-on-surface-variant">
                      No admission leads match your filter.
                    </div>
                  ) : (
                    <>
                      <div className="mt-5 overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-outline-variant/40 text-[11px] uppercase text-on-surface-variant">
                              <th className="pb-3 pr-4">Parent &amp; Student</th>
                              <th className="pb-3 pr-4">Class &amp; City</th>
                              <th className="pb-3 pr-4">Contact</th>
                              <th className="pb-3 pr-4">Status</th>
                              <th className="pb-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-outline-variant/30">
                            {paginatedLeads.map((lead) => (
                              <tr key={lead.id} className="hover:bg-surface-container-low/50 transition">
                                <td className="py-4 pr-4">
                                  <p className="font-extrabold text-primary">{lead.parentName}</p>
                                  <p className="text-xs text-on-surface-variant">
                                    {lead.relation} of <strong>{lead.childName}</strong>
                                  </p>
                                </td>
                                <td className="py-4 pr-4">
                                  <p className="font-bold text-primary">{lead.className}</p>
                                  <p className="text-xs text-on-surface-variant">
                                    {lead.city} &middot; {lead.session}
                                  </p>
                                </td>
                                <td className="py-4 pr-4 text-xs">
                                  <p className={lead.isUnlocked ? "font-bold text-emerald-700" : "font-mono text-error"}>
                                    {lead.mobile}
                                  </p>
                                  <p className={lead.isUnlocked ? "text-on-surface" : "font-mono text-outline"}>
                                    {lead.email}
                                  </p>
                                </td>
                                <td className="py-4 pr-4">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                      lead.adminStatus === "converted" || lead.status === "converted"
                                        ? "bg-emerald-100 text-emerald-800"
                                        : lead.schoolStatus === "rejected"
                                          ? "bg-error-container text-on-error-container"
                                          : lead.isUnlocked
                                            ? "bg-primary-fixed text-primary"
                                            : "bg-amber-50 text-amber-800"
                                    }`}
                                  >
                                    {lead.isUnlocked ? "Unlocked" : lead.schoolStatus === "rejected" ? "Rejected" : "Masked"}
                                  </span>
                                </td>
                                <td className="py-4 text-right">
                                  <div className="inline-flex flex-wrap justify-end gap-1.5">
                                    {!lead.isUnlocked ? (
                                      <button
                                        type="button"
                                        disabled={unlockingId === lead.id}
                                        onClick={() => handleUnlockLead(lead)}
                                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white"
                                      >
                                        {unlockingId === lead.id ? "..." : "Unlock (1 Credit)"}
                                      </button>
                                    ) : (
                                      <>
                                        <a
                                          href={`tel:${lead.mobile}`}
                                          className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white"
                                        >
                                          Call
                                        </a>
                                        <a
                                          href={`https://wa.me/91${lead.mobile}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="rounded-lg bg-[#25D366] px-2.5 py-1.5 text-xs font-bold text-white"
                                        >
                                          <MessageSquare className="h-3.5 w-3.5 inline" />
                                        </a>
                                        {lead.adminStatus !== "converted" && lead.schoolStatus !== "rejected" && (
                                          <button
                                            type="button"
                                            onClick={() => handleLeadAction(lead.id, "convert")}
                                            className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-bold text-white"
                                          >
                                            Confirm
                                          </button>
                                        )}
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedLead(lead)}
                                      className="rounded-lg border border-outline-variant px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-surface-container"
                                    >
                                      Details
                                    </button>
                                    {lead.schoolStatus !== "rejected" && lead.adminStatus !== "converted" && (
                                      <button
                                        type="button"
                                        onClick={() => handleLeadAction(lead.id, "reject", "Criteria not met")}
                                        className="rounded-lg border border-error/40 px-2.5 py-1.5 text-xs font-bold text-error hover:bg-error-container/50"
                                      >
                                        Reject
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination */}
                      {totalLeadPages > 1 && (
                        <div className="mt-4 flex items-center justify-between border-t border-outline-variant/40 pt-4 text-xs">
                          <span className="text-on-surface-variant">
                            Page {leadPage} of {totalLeadPages} ({filteredLeads.length} leads)
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={leadPage <= 1}
                              onClick={() => setLeadPage((p) => p - 1)}
                              className="rounded-lg border border-outline-variant px-3 py-1.5 font-bold disabled:opacity-40"
                            >
                              Previous
                            </button>
                            <button
                              type="button"
                              disabled={leadPage >= totalLeadPages}
                              onClick={() => setLeadPage((p) => p + 1)}
                              className="rounded-lg border border-outline-variant px-3 py-1.5 font-bold disabled:opacity-40"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 4: 10-STEP SCHOOL ONBOARDING WIZARD */}
              {tab === "wizard" && (
                <SchoolWizard
                  wizardStep={wizardStep}
                  setWizardStep={setWizardStep}
                  form={form}
                  setForm={setForm}
                  account={account}
                  savingProfile={savingProfile}
                  uploadingField={uploadingField}
                  handleSaveWizardStep={handleSaveWizardStep}
                  handleFileUpload={handleFileUpload}
                  handleGalleryUpload={handleGalleryUpload}
                />
              )}

              {/* TAB 5: PLANS & TOP-UPS */}
              {tab === "plans" && (
                <div className="space-y-6">
                  {planRequests.filter((pr) => pr.status === "pending").length > 0 && (
                    <div className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-5 shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-amber-900">
                        <Clock className="h-5 w-5 shrink-0 text-amber-600" />
                        <h3 className="text-sm font-extrabold uppercase tracking-wide">
                          Plan Request Pending Super Admin Approval
                        </h3>
                      </div>
                      <p className="text-xs text-amber-800">
                        Your plan &amp; lead credits will activate <strong>ONLY after Super Admin approves</strong> your request.
                      </p>
                      <div className="space-y-2 pt-1">
                        {planRequests
                          .filter((pr) => pr.status === "pending")
                          .map((pr) => (
                            <div
                              key={pr.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-white px-4 py-2.5 text-xs"
                            >
                              <div>
                                <span className="font-extrabold text-primary">{pr.planName}</span>{" "}
                                <span className="text-slate-500">
                                  &bull; Rs. {Number(pr.totalAmount || 0).toLocaleString("en-IN")} &bull; +{pr.leadsIncluded} Leads
                                </span>
                                {pr.createdAt && <p className="text-[11px] text-slate-400">Submitted: {pr.createdAt}</p>}
                              </div>
                              <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold text-amber-800">
                                Pending Admin Approval
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {planRequests[0]?.status === "rejected" && (
                    <div className="rounded-3xl border border-rose-300 bg-rose-50 p-5 shadow-sm space-y-1.5">
                      <div className="flex items-center gap-2 text-rose-800">
                        <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
                        <h3 className="text-sm font-extrabold">
                          Recent Plan Request Rejected: {planRequests[0].planName}
                        </h3>
                      </div>
                      <p className="text-xs text-rose-700">
                        <strong>Admin Reason:</strong> {planRequests[0].reviewReason || "Not approved by Super Admin."}
                      </p>
                      <p className="text-[11px] text-rose-600">
                        No credits were activated. You can submit a corrected plan request below.
                      </p>
                    </div>
                  )}

                  <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                    <span className="rounded-full bg-primary-fixed px-3 py-1 text-xs font-bold text-primary">
                      1-Year Membership Plans
                    </span>
                    <h2 className="mt-2 font-serif text-2xl font-semibold text-primary">
                      Choose a Plan to Unlock Parent Leads &amp; Boost Visibility
                    </h2>
                    <div className="mt-6 grid gap-5 md:grid-cols-2">
                      {yearlyPlans.map((plan) => (
                        <div
                          key={plan.id}
                          className={`relative flex flex-col justify-between rounded-3xl border p-6 ${
                            plan.isPopular
                              ? "border-2 border-secondary-container bg-surface-container-low shadow-md"
                              : "border-outline-variant/60 bg-surface-container-lowest"
                          }`}
                        >
                          {plan.isPopular && (
                            <span className="absolute -top-3 right-5 rounded-full bg-secondary-container px-3.5 py-1 text-[11px] font-extrabold uppercase text-white">
                              Most Popular
                            </span>
                          )}
                          <div>
                            <h3 className="text-lg font-extrabold text-primary">{plan.name}</h3>
                            <p className="mt-1 text-xs text-on-surface-variant">{plan.description}</p>
                            <div className="mt-4 flex items-baseline gap-2">
                              <span className="font-serif text-3xl font-bold text-primary">
                                Rs. {plan.price.toLocaleString("en-IN")}
                              </span>
                              <span className="text-xs text-on-surface-variant">
                                + {plan.gstPercent}% GST &middot; {plan.validityDays} Days
                              </span>
                            </div>
                            <ul className="mt-4 space-y-2 border-t border-outline-variant/40 pt-4 text-xs">
                              {plan.features.map((f, i) => (
                                <li key={i} className="flex items-center gap-2">
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          {planRequests.some((pr) => pr.status === "pending" && Number(pr.planId) === Number(plan.id)) ? (
                            <button
                              type="button"
                              disabled
                              className="mt-6 h-11 w-full rounded-xl border border-amber-300 bg-amber-100 text-sm font-bold text-amber-900 cursor-not-allowed"
                            >
                              Pending Admin Approval
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                requestActionOtp("plan_payment", { pendingPlan: plan });
                              }}
                              className="mt-6 h-11 w-full rounded-xl bg-gradient-to-r from-primary to-primary-container text-sm font-bold text-white"
                            >
                              Request {plan.name}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-3xl border border-primary/20 bg-surface-container-low p-6 shadow-sm">
                    <h3 className="font-serif text-xl font-semibold text-primary">Lead Booster Recharge Packs</h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {topupPacks.map((pack) => (
                        <div
                          key={pack.id}
                          className="flex items-center justify-between gap-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5"
                        >
                          <div>
                            <h4 className="text-base font-extrabold text-primary">{pack.name}</h4>
                            <p className="text-xs text-on-surface-variant">{pack.description}</p>
                            <p className="mt-2 text-lg font-extrabold text-primary">
                              Rs. {pack.price.toLocaleString("en-IN")}
                            </p>
                          </div>
                          {planRequests.some((pr) => pr.status === "pending" && Number(pr.planId) === Number(pack.id)) ? (
                            <button
                              type="button"
                              disabled
                              className="h-10 shrink-0 rounded-xl border border-amber-300 bg-amber-100 px-4 text-xs font-bold text-amber-900 cursor-not-allowed"
                            >
                              Pending Approval
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                requestActionOtp("plan_payment", { pendingPlan: pack });
                              }}
                              className="h-10 shrink-0 rounded-xl bg-secondary-container px-4 text-xs font-bold text-white"
                            >
                              Request +{pack.leadsIncluded} Leads
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: GST INVOICES */}
              {tab === "invoices" && (
                <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h2 className="font-serif text-2xl font-semibold text-primary">
                    Membership History &amp; GST Tax Invoices
                  </h2>
                  {invoices.length === 0 ? (
                    <div className="py-12 text-center text-sm text-on-surface-variant">No invoices generated yet.</div>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-outline-variant/40 text-xs uppercase text-on-surface-variant">
                            <th className="pb-3 pr-4">Invoice No.</th>
                            <th className="pb-3 pr-4">Date</th>
                            <th className="pb-3 pr-4">Description</th>
                            <th className="pb-3 pr-4">Subtotal</th>
                            <th className="pb-3 pr-4">GST (18%)</th>
                            <th className="pb-3 pr-4">Total Paid</th>
                            <th className="pb-3">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/30">
                          {invoices.map((inv) => (
                            <tr key={inv.id}>
                              <td className="py-3.5 pr-4 font-bold text-primary">
                                <div>{inv.invoiceNumber}</div>
                                <span
                                  className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                    inv.status === "paid"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : inv.status === "rejected"
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {inv.status === "paid" ? "Approved / Paid" : inv.status === "rejected" ? "Rejected" : "Pending Admin Approval"}
                                </span>
                              </td>
                              <td className="py-3.5 pr-4 text-xs text-on-surface-variant">{inv.issuedDate}</td>
                              <td className="py-3.5 pr-4 text-xs font-semibold">{inv.planDescription}</td>
                              <td className="py-3.5 pr-4">Rs. {inv.subtotal.toLocaleString("en-IN")}</td>
                              <td className="py-3.5 pr-4">Rs. {inv.gstAmount.toLocaleString("en-IN")}</td>
                              <td className="py-3.5 pr-4 font-extrabold text-primary">
                                Rs. {inv.totalAmount.toLocaleString("en-IN")}
                              </td>
                              <td className="py-3.5">
                                <button
                                  type="button"
                                  onClick={() => setActiveInvoice(inv)}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary-fixed px-3 text-xs font-bold text-primary"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                  <span>View / Print PDF</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="mt-8 pt-6 border-t border-outline-variant/40">
                    <h3 className="font-serif text-xl font-semibold text-primary">Parents Who Shortlisted Your Campus</h3>
                    {!school?.shortlistedBy?.length ? (
                      <p className="mt-2 text-xs text-on-surface-variant">No parents have shortlisted this campus yet.</p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {school.shortlistedBy.map((sb: any) => (
                          <div key={sb.id} className="rounded-2xl border border-outline-variant/40 bg-surface-container-low/40 p-3.5 text-xs flex items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-primary">{sb.parentName}</p>
                              <p className="text-[11px] text-on-surface-variant">{sb.parentEmail}{sb.city ? ` • ${sb.city}` : ""}</p>
                            </div>
                            <span className="text-[10px] font-semibold text-outline">{sb.createdAt}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 7: PARENT REVIEWS */}
              {tab === "reviews" && (
                <div className="rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h2 className="font-serif text-2xl font-semibold text-primary">Parent &amp; Student Reviews</h2>
                  {!school?.reviews?.length ? (
                    <div className="py-12 text-center text-sm text-on-surface-variant">
                      No parent reviews received yet for this school.
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      {school.reviews.map((rv: any) => (
                        <div
                          key={rv.id}
                          className="rounded-2xl border border-outline-variant/50 bg-surface-container-low/40 p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span className="font-extrabold text-primary text-sm">{rv.name}</span>{" "}
                              <span className="rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-bold text-on-surface-variant">
                                {rv.role || "Parent"}
                              </span>
                              {rv.createdAt && <p className="text-[11px] text-outline mt-0.5">{rv.createdAt}</p>}
                            </div>
                            <div className="flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 border border-amber-200">
                              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                              <span>{rv.rating} / 5</span>
                            </div>
                          </div>
                          <p className="mt-3 text-xs leading-relaxed text-on-surface">{rv.text}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-bold ${
                                rv.status === "approved"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : rv.status === "rejected"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {rv.status === "approved"
                                ? "Published on Website"
                                : rv.status === "rejected"
                                ? "Rejected by Super Admin"
                                : "Pending Super Admin Approval"}
                            </span>
                          </div>
                          {rv.schoolReply && rv.schoolReplyStatus !== "rejected" ? (
                            <div className="mt-3 rounded-xl border border-primary/20 bg-surface-container p-3.5 text-xs space-y-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-extrabold text-primary">Official School Reply</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    rv.schoolReplyStatus === "approved"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-amber-100 text-amber-700"
                                  }`}
                                >
                                  {rv.schoolReplyStatus === "approved"
                                    ? "Approved & Live"
                                    : "Awaiting Super Admin Approval"}
                                </span>
                              </div>
                              <p className="text-on-surface-variant">{rv.schoolReply}</p>
                            </div>
                          ) : (
                            <form
                              onSubmit={async (e) => {
                                e.preventDefault();
                                const fd = new FormData(e.currentTarget);
                                const reply = String(fd.get("reply") || "");
                                await portalApi(`/portal/school/reviews/${rv.id}/reply`, {
                                  method: "POST",
                                  body: JSON.stringify({ reply }),
                                });
                                showToast("Reply sent to Super Admin for approval before publishing.");
                                loadDashboard();
                              }}
                              className="mt-3 flex flex-col sm:flex-row gap-2"
                            >
                              <input
                                name="reply"
                                type="text"
                                required
                                placeholder="Write school's official response (goes to Super Admin for approval)..."
                                className="h-10 flex-1 rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-xs"
                              />
                              <button
                                type="submit"
                                className="h-10 rounded-xl bg-primary px-5 text-xs font-bold text-white cursor-pointer"
                              >
                                Submit Reply
                              </button>
                            </form>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-8 pt-6 border-t border-outline-variant/40">
                    <h3 className="font-serif text-xl font-semibold text-primary">Parents Who Shortlisted Your Campus</h3>
                    {!school?.shortlistedBy?.length ? (
                      <p className="mt-2 text-xs text-on-surface-variant">No parents have shortlisted this campus yet.</p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {school.shortlistedBy.map((sb: any) => (
                          <div key={sb.id} className="rounded-2xl border border-outline-variant/40 bg-surface-container-low/40 p-3.5 text-xs flex items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-primary">{sb.parentName}</p>
                              <p className="text-[11px] text-on-surface-variant">{sb.parentEmail}{sb.city ? ` • ${sb.city}` : ""}</p>
                            </div>
                            <span className="text-[10px] font-semibold text-outline">{sb.createdAt}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 8: CHANGE PASSWORD */}
              {tab === "password" && (
                <div className="max-w-md rounded-3xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
                  <h2 className="font-serif text-2xl font-semibold text-primary">
                    Change Institution Account Password
                  </h2>
                  <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
                    <PasswordInput
                      label="Current Password"
                      value={curPassword}
                      onChange={setCurPassword}
                    />
                    <PasswordInput
                      label="New Password (Min 6 chars)"
                      value={newPassword}
                      onChange={setNewPassword}
                      minLength={6}
                      showStrength
                    />
                    <button
                      type="submit"
                      className="h-11 w-full rounded-xl bg-primary px-6 text-sm font-bold text-white"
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

      {/* ACTION OTP VERIFICATION MODAL (SCHOOL EDITS & PLAN PAYMENT) */}
      {deleteReasonModal?.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-extrabold text-rose-700">
              Request Deletion — {school?.name || account?.institutionName || "Institution"}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Deleting your registered institution requires <strong>Email OTP verification</strong> and <strong>Super Admin approval</strong>. Your listing stays live until approved.
            </p>
            <div>
              <label className="mb-1 block text-xs font-bold text-primary">Reason for deletion (optional)</label>
              <textarea
                rows={3}
                value={deleteReasonModal.reason}
                onChange={(e) => setDeleteReasonModal({ open: true, reason: e.target.value })}
                placeholder="e.g. Duplicate listing, campus closed, or restructuring..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteReasonModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const r = deleteReasonModal.reason.trim() || "Requested by Institution Owner";
                  setDeleteReasonModal(null);
                  requestActionOtp("school_delete", { deleteReason: r });
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Send Verification OTP &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {actionOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-primary/15">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-extrabold text-primary">{actionOtpModal.title}</h3>
              <button
                type="button"
                onClick={() => setActionOtpModal(null)}
                className="text-sm font-bold text-slate-500 hover:text-primary"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleConfirmActionOtp} className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-slate-600">{actionOtpModal.subtitle}</p>
              {actionOtpMsg && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  {actionOtpMsg}
                </div>
              )}
              {actionOtpErr && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {actionOtpErr}
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  6-Digit Verification OTP *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={actionOtpCode}
                  onChange={(e) => setActionOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="h-12 w-full rounded-xl border-2 border-primary/30 px-4 text-center text-xl font-extrabold tracking-[0.5em] text-primary"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={actionOtpSending}
                  onClick={() => requestActionOtp(actionOtpModal.purpose, { pendingNextStep: actionOtpModal.pendingNextStep, pendingPlan: actionOtpModal.pendingPlan })}
                  className="font-bold text-primary hover:underline disabled:opacity-50"
                >
                  {actionOtpSending ? "Sending..." : "Resend OTP"}
                </button>
                <span className="text-[11px] text-slate-500">Valid for 10 minutes</span>
              </div>
              <button
                type="submit"
                disabled={actionOtpVerifying || actionOtpCode.trim().length !== 6}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-primary to-primary-container px-5 text-sm font-bold text-white shadow-md disabled:opacity-50"
              >
                {actionOtpVerifying
                  ? "Verifying..."
                  : actionOtpModal.purpose === "school_edit"
                  ? "Verify OTP & Submit Changes to Admin"
                  : actionOtpModal.purpose === "school_delete"
                  ? "Verify OTP & Request Institution Deletion"
                  : actionOtpModal.purpose === "school_add"
                  ? "Verify OTP & Submit New Institution"
                  : actionOtpModal.purpose === "school_claim"
                  ? "Verify OTP & Submit Institution Claim"
                  : "Verify OTP & Continue to Plan Checkout"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* All School Modals & Lead Drawer */}
      <SchoolModals
        noCreditsModal={noCreditsModal}
        setNoCreditsModal={setNoCreditsModal}
        onGoToPlans={() => setTab("plans")}
        selectedLead={selectedLead}
        setSelectedLead={setSelectedLead}
        handleUnlockLead={handleUnlockLead}
        handleLeadAction={handleLeadAction}
        checkoutPlan={checkoutPlan}
        setCheckoutPlan={setCheckoutPlan}
        couponCode={couponCode}
        setCouponCode={setCouponCode}
        couponDiscount={couponDiscount}
        handleApplyCoupon={handleApplyCoupon}
        paymentMode={paymentMode}
        setPaymentMode={setPaymentMode}
        paymentNote={paymentNote}
        setPaymentNote={setPaymentNote}
        subscribing={subscribing}
        handleSubscribePlan={handleSubscribePlan}
        activeInvoice={activeInvoice}
        setActiveInvoice={setActiveInvoice}
        showBranchModal={showBranchModal}
        setShowBranchModal={setShowBranchModal}
        branchSearchQuery={branchSearchQuery}
        setBranchSearchQuery={setBranchSearchQuery}
        handleSearchBranch={handleSearchBranch}
        branchSearching={branchSearching}
        branchSearchResults={branchSearchResults}
        setBranchSearchResults={setBranchSearchResults}
        selectedBranchToClaim={selectedBranchToClaim}
        setSelectedBranchToClaim={setSelectedBranchToClaim}
        branchProofText={branchProofText}
        setBranchProofText={setBranchProofText}
        branchSubmitting={branchSubmitting}
        handleClaimBranchSubmit={handleClaimBranchSubmit}
        showAccountSwitcher={showAccountSwitcher}
        setShowAccountSwitcher={setShowAccountSwitcher}
        managedSchools={managedSchools}
        pendingBranchClaims={pendingBranchClaims}
        activeSchoolId={school?.id}
        handleSwitchBranch={handleSwitchBranch}
      />

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-outline-variant/60 bg-surface-container-lowest/95 py-2 px-1 backdrop-blur-md lg:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
                active ? "text-primary" : "text-on-surface-variant"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
