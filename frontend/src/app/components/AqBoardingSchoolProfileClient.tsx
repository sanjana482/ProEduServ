"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buildBoardingDetailPath } from "../lib/urlHelpers";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Dumbbell,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  HeartHandshake,
  Home,
  MapPin,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
  X,
} from "lucide-react";
import { aqApi } from "../lib/aqApi";
import { API_URL } from "../lib/api";
// PES_PROFILE_CALL_BUTTON_V14
import { ProEduServLoader } from "./ProEduServLoader";
import { useHomepageCms } from "../lib/useHomepageCms";
import { DEFAULT_CATEGORY_HELPLINES } from "../lib/homepageCms";
// PES_UNIFIED_SCHOOL_PROFILE_V16
import { toTelHref } from "../lib/editorialPlaceholders";
import { ProfileCounsellorBanner } from "./ProfileCounsellorBanner";
import { ProfileDisclaimer } from "./ProfileDisclaimer";
import { ProfileSectionHeading } from "./ProfileSectionHeading";
import { buildBoardingSchoolFaqs } from "../lib/richFaqHelpers";

const BACKEND_ORIGIN = API_URL.replace(/\/api\/?$/, "");

function displayBoardingType(v?: string | null): string {
  const s = cleanVal(v);
  if (!s || /^full\s*(residential|boarding)$/i.test(s) || /^residential$/i.test(s)) {
    return "Boarding School";
  }
  return s;
}

function cleanVal(v: any): string {
  if (v === null || v === undefined) return "";
  const s = String(v).trim();
  if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined" || s.toLowerCase() === "none") {
    return "";
  }
  return s;
}

function resolveMediaUrl(raw?: string | null): string {
  const s = cleanVal(raw);
  if (!s) return "";
  if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:") || s.startsWith("blob:")) {
    return s;
  }
  if (s.startsWith("//")) return `https:${s}`;
  return `${BACKEND_ORIGIN}${s.startsWith("/") ? s : `/${s}`}`;
}

function faviconFromWebsite(raw?: string | null): string {
  const s = cleanVal(raw);
  if (!s) return "";
  try {
    const normalized = /^https?:\/\//i.test(s) ? s : `https://${s}`;
    const host = new URL(normalized).hostname.replace(/^www\./i, "");
    if (!host || !host.includes(".")) return "";
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
  } catch {
    return "";
  }
}

function maskPhone(raw: string): string {
  const s = cleanVal(raw).split(/[;,/]/)[0]?.trim() || "";
  if (!s) return "";
  const digits = s.replace(/\D/g, "");
  if (digits.length < 6) return "xxxxxx";
  const prefix = s.startsWith("+") ? s.slice(0, 4).trim() + " " : "";
  const core = digits.length > 10 ? digits.slice(-10) : digits;
  return `${prefix}${core.slice(0, 2)}xxxxxx${core.slice(-2)}`;
}

function maskEmail(raw: string): string {
  const s = cleanVal(raw).split(/[;,\s]/)[0]?.trim() || "";
  if (!s || !s.includes("@")) return "";
  const [local, domain] = s.split("@");
  if (!domain) return "";
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}xxxxxx@${domain}`;
}

function formatInr(amount?: number | null): string {
  if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) return "Ask school";
  const n = Math.round(Number(amount));
  if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, "")}L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

function formatRupeeFull(amount?: number | null): string {
  if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) return "—";
  return `₹${Math.round(Number(amount)).toLocaleString("en-IN")}`;
}

const ALL_CLASSES: { cls: string; age: string; factor: number }[] = [
  { cls: "Nursery", age: "3+ yrs", factor: 0.92 },
  { cls: "LKG", age: "4+ yrs", factor: 0.94 },
  { cls: "UKG", age: "5+ yrs", factor: 0.96 },
  { cls: "Class 1", age: "6+ yrs", factor: 1.0 },
  { cls: "Class 2", age: "7+ yrs", factor: 1.02 },
  { cls: "Class 3", age: "8+ yrs", factor: 1.05 },
  { cls: "Class 4", age: "9+ yrs", factor: 1.08 },
  { cls: "Class 5", age: "10+ yrs", factor: 1.1 },
  { cls: "Class 6", age: "11+ yrs", factor: 1.15 },
  { cls: "Class 7", age: "12+ yrs", factor: 1.18 },
  { cls: "Class 8", age: "13+ yrs", factor: 1.22 },
  { cls: "Class 9", age: "14+ yrs", factor: 1.28 },
  { cls: "Class 10", age: "15+ yrs", factor: 1.32 },
  { cls: "Class 11", age: "16+ yrs", factor: 1.38 },
  { cls: "Class 12", age: "17+ yrs", factor: 1.42 },
];

function parseGradeRange(gradesRaw: string) {
  const g = (gradesRaw || "").toLowerCase();
  const findIdx = (token: string): number => {
    if (token.includes("nur") || token.includes("pre")) return 0;
    if (token.includes("lkg")) return 1;
    if (token.includes("ukg") || token.includes("kg")) return 2;
    const m = token.match(/\d+/);
    if (m) {
      const n = Number(m[0]);
      if (n >= 1 && n <= 12) return n + 2;
    }
    return -1;
  };

  if (g) {
    const parts = g.split(/[-–—to]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const start = findIdx(parts[0]);
      const end = findIdx(parts[parts.length - 1]);
      if (start >= 0 && end >= start) {
        return ALL_CLASSES.slice(start, end + 1);
      }
    }
  }
  return ALL_CLASSES.slice(3); // Default: Class 1 - Class 12
}

type GeneratedSlab = {
  cls: string;
  age: string;
  annual: number;
  monthly: number;
  admissionFee: number;
  components: { head: string; freq: string; amount: number }[];
};

function buildClassFeeSlabs(
  gradesRaw: string,
  minFee: number,
  maxFee: number,
  admissionFeeDb: number,
  session: "2026-27" | "2027-28"
): GeneratedSlab[] {
  if (!minFee || minFee <= 0) return [];
  const classes = parseGradeRange(gradesRaw);
  const mult = session === "2027-28" ? 1.06 : 1.0;
  const low = Math.round(minFee * mult);
  const high = Math.round(Math.max(maxFee || minFee, minFee) * mult);
  const span = Math.max(1, classes.length - 1);

  return classes.map((c, idx) => {
    const ratio = idx / span;
    const annual =
      high > low
        ? Math.round((low + (high - low) * ratio) / 500) * 500
        : Math.round((low * (c.factor / classes[0].factor)) / 500) * 500;
    const monthly = Math.round(annual / 12);
    const adm = admissionFeeDb > 0 ? Math.round(admissionFeeDb * mult) : Math.round((annual * 0.12) / 500) * 500;
    const tuitionMonthly = Math.round((annual * 0.72) / 12);
    const annualCharges = Math.round((annual * 0.14) / 100) * 100;
    const techFee = Math.round((annual * 0.07) / 100) * 100;
    const activityFee = Math.max(0, annual - tuitionMonthly * 12 - annualCharges - techFee);

    return {
      cls: c.cls,
      age: c.age,
      annual,
      monthly,
      admissionFee: adm,
      components: [
        { head: "Admission & Registration Fee", freq: "One-time (New admission)", amount: adm },
        { head: "Tuition & Residential Boarding Fee", freq: "Monthly equivalent", amount: tuitionMonthly },
        { head: "Annual Campus & Development Charges", freq: "Annual", amount: annualCharges },
        { head: "Smart Class & Laboratory Fee", freq: "Annual", amount: techFee },
        { head: "Sports, Clubs & Co-Curricular Fee", freq: "Annual", amount: activityFee },
      ],
    };
  });
}

function classifyFacilities(facilities: any[]) {
  const seen = new Set<string>();
  const unique = facilities.filter((fac: any) => {
    const key = String(fac.facility || fac.name || "").trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const groups: Record<string, { key: string; title: string; items: any[] }> = {
    academic: { key: "academic", title: "Academics & Learning", items: [] },
    hostel: { key: "hostel", title: "Hostel, Dining & Pastoral Care", items: [] },
    sports: { key: "sports", title: "Sports, Clubs & Co-Curricular", items: [] },
    infra: { key: "infra", title: "Campus Infrastructure & Safety", items: [] },
  };

  unique.forEach((fac: any) => {
    const label = String(fac.facility || fac.name || "").trim();
    const lbl = label.toLowerCase();
    const cat = String(fac.category || "").toLowerCase();
    if (/(library|lab|laborator|smart|class|computer|auditorium|seminar|science|robotics|steam)/.test(lbl)) {
      groups.academic.items.push({ ...fac, facility: label });
    } else if (/(medical|hospital|health|clinic|infirmary|transport|bus|shuttle|cctv|security|wifi|wi-fi|internet|safety|solar|power)/.test(lbl)) {
      groups.infra.items.push({ ...fac, facility: label });
    } else if (/(hostel|mess|dining|canteen|cafeteria|dorm|pastoral)/.test(lbl)) {
      groups.hostel.items.push({ ...fac, facility: label });
    } else if (/(sport|gym|cricket|football|basketball|swim|tennis|athletic|indoor|playground|horse|riding|music|art|dance)/.test(lbl)) {
      groups.sports.items.push({ ...fac, facility: label });
    } else if (/(hostel|mess|dining|pastoral)/.test(cat)) {
      groups.hostel.items.push({ ...fac, facility: label });
    } else if (/(sport)/.test(cat)) {
      groups.sports.items.push({ ...fac, facility: label });
    } else if (/(academic)/.test(cat)) {
      groups.academic.items.push({ ...fac, facility: label });
    } else {
      groups.infra.items.push({ ...fac, facility: label });
    }
  });

  return Object.values(groups).filter((g) => g.items.length > 0);
}

export function AqBoardingSchoolProfileClient({
  slug,
  initialSchool,
  initialApprovedReviews = [],
  lockSeoMeta = false,
}: {
  slug: string;
  initialSchool?: any;
  initialApprovedReviews?: any[];
  lockSeoMeta?: boolean;
}) {
  const router = useRouter();
  const { cms, contact } = useHomepageCms();
  const boardingHelpline = cms.categoryHelplines?.boarding || DEFAULT_CATEGORY_HELPLINES.boarding;
  const resolvedBoardingPhone =
    cleanVal(boardingHelpline?.phone) ||
    cleanVal(contact?.boarding_phone) ||
    cleanVal(contact?.support_phone) ||
    DEFAULT_CATEGORY_HELPLINES.boarding.phone;
  const boardingTelHref = toTelHref(resolvedBoardingPhone);
  const [data, setData] = useState<any>(initialSchool || null);
  const [similarSchools, setSimilarSchools] = useState<any[]>([]);
  const [loading, setLoading] = useState(!initialSchool);
  const [activeNav, setActiveNav] = useState<string>("sec-overview");
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [viewCount, setViewCount] = useState<number>(initialSchool?.effective_views || initialSchool?.view_count || 0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [feeSession, setFeeSession] = useState<"2026-27" | "2027-28">("2027-28");
  const [showAllClasses, setShowAllClasses] = useState(false);
  const [expandedClass, setExpandedClass] = useState<string | null>(null);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; caption?: string } | null>(null);

  // Enquiry modal & inline form
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enqForm, setEnqForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [enqSent, setEnqSent] = useState(false);
  const [enqErr, setEnqErr] = useState("");

  // Reviews
  const [approvedReviews, setApprovedReviews] = useState<any[]>(initialApprovedReviews);
  const [reviewForm, setReviewForm] = useState({ author_name: "", rating: 5, title: "", comment: "" });
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [shortlisted, setShortlisted] = useState(false);
  const [shortlistMsg, setShortlistMsg] = useState("");
  const [isParentLoggedIn, setIsParentLoggedIn] = useState(false);

  const getAuthToken = () => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("vv_portal_token") || localStorage.getItem("proeduserv_access") || null;
  };

  const redirectToParentLogin = () => {
    if (typeof window === "undefined") return;
    const nextUrl = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/login?role=parent&next=${nextUrl}`;
  };

  useEffect(() => {
    const token = getAuthToken();
    setIsParentLoggedIn(Boolean(token));
    if (!token) return;
    aqApi
      .get("/portal/parent/dashboard", { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        const list = res.data?.shortlisted || [];
        if (list.some((s: any) => s.slug === slug)) setShortlisted(true);
      })
      .catch(() => {});
  }, [slug]);

  const toggleShortlist = async () => {
    const token = getAuthToken();
    if (!token) {
      setShortlistMsg("Please login as a Parent to shortlist schools.");
      redirectToParentLogin();
      return;
    }
    try {
      const res = await aqApi.post(
        "/portal/parent/shortlist/toggle",
        { schoolId: data?.id || 0, slug, schoolName: data?.name || slug, institutionKind: "boarding_school" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShortlisted(Boolean(res.data?.shortlisted));
      setShortlistMsg(res.data?.message || "");
    } catch (err: any) {
      if (err?.response?.status === 401) redirectToParentLogin();
    }
  };

  useEffect(() => {
    let alive = true;

    async function load() {
      let school = initialSchool;
      if (!school) {
        try {
          const r = await aqApi.get(`/boarding-schools/${encodeURIComponent(slug)}/`);
          school = r.data;
        } catch {
          try {
            const ir = await aqApi.get(`/institutions/${encodeURIComponent(slug)}/`);
            const i = ir.data;
            if (i && i.name) {
              const sp = i.school_profile || {};
              school = {
                id: i.id,
                slug: i.slug,
                name: i.name,
                city: i.city || "",
                state: i.state || "",
                locality: i.locality || "",
                address: i.address || "",
                website: i.website || "",
                phone: i.phone || "",
                email: i.email || "",
                boards: sp.board ? [sp.board] : ["CBSE"],
                boarding_type: displayBoardingType(sp.boarding_type || i.institute_type),
                gender_type: sp.gender || "Co-ed",
                grades_offered: [sp.class_from, sp.class_to].filter(Boolean).join(" - ") || sp.class_range || "",
                medium_of_instruction: "English",
                ownership: i.ownership || "Private",
                established_year: i.est_year,
                campus_area_acres: sp.campus_acreage,
                student_teacher_ratio: sp.student_teacher_ratio,
                annual_fee_min_inr: sp.fee_min || sp.fee_per_year,
                annual_fee_max_inr: sp.fee_max || sp.fee_per_year,
                description: i.short_about || "",
                logo_url: i.logo_url || "",
                cover_image_url: i.cover_image_url || "",
                is_verified: Boolean(i.verified),
                rating: i.rating || 4.5,
                facilities: (i.facilities || []).map((f: any) => ({ facility: f.name || f.facility || f, category: "general" })),
                images: (i.media_items || []).map((m: any) => ({ url: m.url, kind: m.media_type || "gallery" })),
                fees: [],
                faqs: [],
                contacts: [],
                social_links: [],
              };
            }
          } catch {
            // ignore
          }
        }
      }

      if (!alive) return;
      if (school) {
        setData(school);
        setCoverFailed(false);
        setLogoFailed(false);
        setViewCount(Number(school.effective_views ?? school.view_count ?? 0));
        const loc = [school.city, school.state].filter(Boolean).join(", ");
        if (!lockSeoMeta && !(typeof window !== "undefined" && window.location.pathname.startsWith("/vendor-details/"))) {
          document.title = school.seo_title || `${school.name}${loc ? `, ${loc}` : ""} – Boarding Fees, Admission & Facilities | ProEduServ`;
        }
        if (school.id) {
          const w = window as unknown as { __pesViewTracked?: Set<string> };
          w.__pesViewTracked = w.__pesViewTracked || new Set<string>();
          const loadKey = `boarding_school:${slug}`;
          if (!w.__pesViewTracked.has(loadKey)) {
            w.__pesViewTracked.add(loadKey);
            fetch("/api/track-view", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ kind: "boarding_school", slug }),
              credentials: "same-origin",
              cache: "no-store",
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                const nextViews = d?.effective_views ?? d?.view_count;
                if (alive && typeof nextViews === "number") setViewCount(nextViews);
              })
              .catch(() => {});
          }
        }
        (async () => {
          try {
            let rows: any[] = [];
            if (school.state) {
              const r = await fetch(
                `${API_URL}/boarding-schools/?state=${encodeURIComponent(school.state)}&page_size=8`,
                { cache: "no-store" }
              );
              if (r.ok) {
                const j = await r.json();
                rows = (j?.results || j || []).filter((x: any) => x.slug !== school.slug);
              }
            }
            if (rows.length === 0) {
              const rAll = await fetch(`${API_URL}/boarding-schools/?page_size=8`, { cache: "no-store" });
              if (rAll.ok) {
                const jAll = await rAll.json();
                rows = (jAll?.results || jAll || []).filter((x: any) => x.slug !== school.slug);
              }
            }
            if (alive) setSimilarSchools(rows.slice(0, 6));
          } catch {
            // ignore
          }
        })();
      }
      setLoading(false);
    }

    load();
    aqApi
      .get(`/portal/reviews/?slug=${encodeURIComponent(slug)}`)
      .then((r) => {
        if (alive && Array.isArray(r.data?.results)) setApprovedReviews(r.data.results);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, [slug, initialSchool]);

  const facilityGroups = useMemo(() => classifyFacilities(data?.facilities || []), [data?.facilities]);

  const galleryImages = useMemo(() => {
    if (!Array.isArray(data?.images)) return [];
    return data.images
      .filter((im: any) => String(im.kind || "").toLowerCase() !== "logo")
      .map((im: any) => ({
        ...im,
        resolvedUrl: resolveMediaUrl(im.url || im.image),
      }))
      .filter((im: any) => Boolean(im.resolvedUrl));
  }, [data?.images]);

  const { effectiveMinFee, effectiveMaxFee } = useMemo(() => {
    const nums: number[] = [];
    if (Number(data?.annual_fee_min_inr) > 0) nums.push(Number(data.annual_fee_min_inr));
    if (Number(data?.annual_fee_max_inr) > 0) nums.push(Number(data.annual_fee_max_inr));
    if (Array.isArray(data?.fees)) {
      data.fees.forEach((f: any) => {
        if (Number(f.amount_min_inr) > 0) nums.push(Number(f.amount_min_inr));
        if (Number(f.amount_max_inr) > 0) nums.push(Number(f.amount_max_inr));
      });
    }
    if (!nums.length) return { effectiveMinFee: 0, effectiveMaxFee: 0 };
    return { effectiveMinFee: Math.min(...nums), effectiveMaxFee: Math.max(...nums) };
  }, [data]);

  const generatedSlabs = useMemo(
    () =>
      buildClassFeeSlabs(
        cleanVal(data?.grades_offered),
        effectiveMinFee,
        effectiveMaxFee,
        Number(data?.admission_fee_inr || 0),
        feeSession
      ),
    [data?.grades_offered, data?.admission_fee_inr, effectiveMinFee, effectiveMaxFee, feeSession]
  );

  const sendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnqErr("");
    if (!enqForm.name.trim() || !enqForm.phone.trim()) {
      setEnqErr("Please enter your name and mobile number.");
      return;
    }
    try {
      await aqApi.post("/portal/enquiries/", {
        schoolId: data?.id || null,
        schoolName: data?.name || slug,
        institutionName: data?.name || slug,
        institutionSlug: data?.slug || slug,
        institutionKind: "boarding_school",
        institutionCity: data?.city || "",
        childName: enqForm.name.trim(),
        parentName: enqForm.name.trim(),
        mobile: enqForm.phone.trim(),
        phone: enqForm.phone.trim(),
        email: enqForm.email.trim(),
        note: enqForm.message.trim(),
        message: enqForm.message.trim(),
      });
      setEnqSent(true);
    } catch (err: any) {
      setEnqErr(err?.response?.data?.error || "Could not submit enquiry. Please try again.");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) {
      setReviewMsg("Please login as a Parent to submit a review.");
      redirectToParentLogin();
      return;
    }
    if (!reviewForm.comment.trim()) {
      setReviewMsg("Please write your review.");
      return;
    }
    setReviewBusy(true);
    setReviewMsg("");
    try {
      const res = await aqApi.post(
        "/portal/reviews/",
        {
          schoolId: data?.id || null,
          slug,
          institutionSlug: slug,
          institutionName: data?.name || slug,
          institutionKind: "boarding_school",
          rating: reviewForm.rating,
          title: reviewForm.title,
          text: reviewForm.comment.trim(),
          comment: reviewForm.comment.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviewMsg(res.data?.message || "Thank you! Your review has been sent to Super Admin for approval.");
      setReviewForm({ author_name: "", rating: 5, title: "", comment: "" });
    } catch (err: any) {
      if (err?.response?.status === 401) {
        redirectToParentLogin();
        return;
      }
      setReviewMsg(err?.response?.data?.error || "Could not submit review right now.");
    } finally {
      setReviewBusy(false);
    }
  };

  if (loading) return <ProEduServLoader label="Loading boarding school profile…" />;

  if (!data) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <h1 className="text-2xl font-bold text-[#35115c]">Boarding School Not Found</h1>
        <p className="text-sm text-slate-500 mt-2">This school profile could not be located.</p>
        <Link href="/boarding-schools" className="mt-5 px-5 py-2.5 rounded-xl bg-[#4b1a7a] text-white text-sm font-semibold">
          Browse All Boarding Schools
        </Link>
      </div>
    );
  }

  const displayName = cleanVal(data.popular_name) || cleanVal(data.name);
  const words = displayName.split(/\s+/);
  const nameLead = words.length > 2 ? words.slice(0, -1).join(" ") : displayName;
  const nameTail = words.length > 2 ? words[words.length - 1] : "";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase() || "")
    .join("");

  const logoFromImages = Array.isArray(data.images)
    ? data.images.find((im: any) => String(im.kind || "").toLowerCase() === "logo")
    : null;
  const logoImg =
    resolveMediaUrl(data.logo_url) ||
    resolveMediaUrl(data.logo) ||
    resolveMediaUrl(logoFromImages?.url || logoFromImages?.image) ||
    faviconFromWebsite(data.website);

  const coverImg =
    resolveMediaUrl(data.cover_image_url) ||
    resolveMediaUrl(data.cover_image) ||
    galleryImages[0]?.resolvedUrl ||
    "";

  const boardsText = Array.isArray(data.boards) && data.boards.length ? data.boards.join(" / ") : "CBSE / ICSE";
  const feeRange =
    effectiveMinFee && effectiveMaxFee && effectiveMinFee !== effectiveMaxFee
      ? `${formatInr(effectiveMinFee)} – ${formatInr(effectiveMaxFee)}`
      : effectiveMinFee
      ? formatInr(effectiveMinFee)
      : "Ask school";

  const ratingVal = Number(data.effective_rating ?? data.manual_rating ?? data.rating ?? 4.5);

  const topStats = [
    { label: "Annual Fee", value: feeRange },
    { label: "Boards", value: boardsText },
    { label: "Grades", value: cleanVal(data.grades_offered) || "Class 1 - 12" },
    ...(data.established_year ? [{ label: "Established", value: String(data.established_year) }] : []),
  ];

  const eyebrowText = [
    cleanVal(data.boarding_type) || "RESIDENTIAL SCHOOL",
    cleanVal(data.ownership),
    data.established_year ? `EST. ${data.established_year}` : "",
  ]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();

  const navTabs = [
    { id: "sec-overview", label: "About" },
    { id: "sec-highlights", label: "Highlights" },
    { id: "sec-fees", label: "Fee Structure" },
    { id: "sec-facilities", label: "Facilities" },
    { id: "sec-admissions", label: "Admissions" },
    ...(galleryImages.length > 0 ? [{ id: "sec-gallery", label: "Gallery" }] : []),
    { id: "sec-location", label: "Location" },
    { id: "sec-faqs", label: "FAQs" },
    { id: "sec-reviews", label: "Reviews" },
  ];

  const fullAddressParts = [
    cleanVal(data.address),
    cleanVal(data.locality),
    cleanVal(data.city),
    cleanVal(data.state),
    cleanVal(data.pincode),
  ].filter(Boolean);
  const fullAddress = Array.from(new Set(fullAddressParts)).join(", ");

  const hasCoords = data.latitude !== null && data.latitude !== undefined && data.longitude !== null && data.longitude !== undefined && String(data.latitude) !== "" && String(data.longitude) !== "";
  const mapQuery = hasCoords
    ? `${data.latitude},${data.longitude}`
    : `${displayName} ${cleanVal(data.address) || cleanVal(data.locality)} ${cleanVal(data.city)} ${cleanVal(data.state)} ${cleanVal(data.pincode)} India`.trim();
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  const mapOpenUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  const highlights: string[] = [
    `${boardsText} affiliated ${displayBoardingType(data.boarding_type)} offering ${cleanVal(data.grades_offered) || "Class 1 - Class 12"}`,
    `${cleanVal(data.gender_type) || "Co-ed"} campus with ${cleanVal(data.medium_of_instruction) || "English"} medium of instruction`,
    data.campus_area_acres ? `Spacious ${data.campus_area_acres}-acre residential campus with sports & pastoral care` : "Supervised hostel dormitories, nutritious dining & 24x7 campus security",
    cleanVal(data.student_teacher_ratio) ? `Focused attention with ${data.student_teacher_ratio} student-teacher ratio` : "Structured evening prep, mentoring & co-curricular clubs",
    ...(data.established_year ? [`Established heritage since ${data.established_year} in ${cleanVal(data.city) || cleanVal(data.state) || "India"}`] : []),
    ...(facilityGroups.length > 0 ? [`${facilityGroups.reduce((acc, g) => acc + g.items.length, 0)}+ verified academic, residential & sports facilities`] : []),
  ];

  const downloadFeeCsv = () => {
    const rows: string[][] = [["Class / Fee Head", "Boarding Type", "Session", "Monthly Equiv (INR)", "Annual Amount (INR)"]];
    if (Array.isArray(data.fees) && data.fees.length > 0) {
      data.fees.forEach((f: any) => {
        const amt = Number(f.amount_min_inr || f.amount_max_inr || 0);
        rows.push([
          `${f.fee_type || "Tuition"} (${f.grade_group || "All Grades"})`,
          displayBoardingType(f.boarding_type || data.boarding_type),
          feeSession,
          amt ? String(Math.round(amt / 12)) : "",
          amt ? String(amt) : "",
        ]);
      });
    } else if (generatedSlabs.length > 0) {
      generatedSlabs.forEach((s) => {
        rows.push([s.cls, displayBoardingType(data.boarding_type), feeSession, String(s.monthly), String(s.annual)]);
      });
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-fee-structure-${feeSession}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const visibleSlabs = showAllClasses ? generatedSlabs : generatedSlabs.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#faf7fc] pb-16">
      {/* PROEDUSERV SIGNATURE PURPLE + ORANGE CURVED HERO */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#35115c] via-[#451773] to-[#260b45] text-white shadow-xl lg:min-h-[calc(100vh-175px)] flex flex-col justify-center">
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <clipPath id="bs-hero-arc-clip" clipPathUnits="objectBoundingBox">
              <path d="M 0.24 0 Q -0.04 0.50 0.24 1 L 1 1 L 1 0 Z" />
            </clipPath>
          </defs>
        </svg>

        <div className="relative lg:absolute lg:inset-y-0 lg:right-0 lg:w-[58%] h-72 sm:h-96 lg:h-full group">
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-20">
            <defs>
              <linearGradient id="bs-hero-arc-stroke" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fc6a1f" stopOpacity="0" />
                <stop offset="12%" stopColor="#fc6a1f" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#ff7b29" stopOpacity="1" />
                <stop offset="88%" stopColor="#fc6a1f" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#fc6a1f" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M 19.9 8 Q -7 50 19.9 92" fill="none" stroke="url(#bs-hero-arc-stroke)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>

          <div className="relative w-full h-full overflow-hidden lg:[clip-path:url(#bs-hero-arc-clip)] bg-[#240d3a]">
            {coverImg && !coverFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverImg}
                alt={data.name}
                onError={() => setCoverFailed(true)}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gradient-to-br from-[#4b1a7a] to-[#240d3a]">
                <span className="font-serif text-4xl font-bold text-[#ff9a55] mb-2">{initials}</span>
                <span className="text-xs font-semibold text-white/85 max-w-xs">{data.name}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15 pointer-events-none" />
            {/* Bottom-Right White Square Logo Badge (Matches Engineering & Management Profile) */}
            <div className="absolute bottom-5 right-5 sm:right-10 z-20 w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white shadow-2xl border border-white/60 overflow-hidden flex items-center justify-center p-1.5">
              {logoImg && !logoFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoImg}
                  alt={`${displayName} logo`}
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="font-serif text-lg font-bold text-[#35115c]">{initials || "PE"}</span>
              )}
            </div>
          </div>

          {eyebrowText && (
            <div className="hidden xl:flex items-center justify-center px-2.5 py-5 absolute right-0 inset-y-0 z-20 bg-[#260b45]/60 backdrop-blur-xs text-[10px] font-medium tracking-widest text-white/80 [writing-mode:vertical-rl]">
              {eyebrowText}
            </div>
          )}
        </div>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 py-10 sm:py-12">
          <div className="lg:w-[48%] space-y-5 min-w-0">
            <div className="flex items-center gap-3 text-sm text-white/85">
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Go back"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <Link href="/boarding-schools" className="hover:text-white transition">
                Boarding Schools
              </Link>
              <span className="text-white/50">›</span>
              <span className="font-semibold text-white truncate">{displayName}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {data.is_verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified School
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <Home className="w-3.5 h-3.5 text-[#ff9a55]" /> {displayBoardingType(data.boarding_type)}
              </span>
              {cleanVal(data.gender_type) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                  <Users className="w-3.5 h-3.5 text-[#ff9a55]" /> {data.gender_type}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[46px] font-extrabold leading-[1.08] tracking-tight min-w-0">
              <span className="text-white">{nameLead}</span>
              {nameTail && (
                <>
                  {" "}
                  <span className="text-[#ff7b29] block sm:inline">{nameTail}.</span>
                </>
              )}
            </h1>

            <div className="flex flex-wrap items-center gap-3.5 text-sm">
              <span className="px-3.5 py-1.5 rounded-full bg-[#fc6a1f] text-white font-bold">
                {ratingVal.toFixed(1)} ★
              </span>
              {(cleanVal(data.city) || cleanVal(data.state)) && (
                <span className="inline-flex items-center gap-1.5 text-white/95 font-medium">
                  <MapPin className="w-4 h-4 text-[#ff9a55]" />
                  {[cleanVal(data.locality), cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ")}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-white/85">
                <Eye className="w-4 h-4 text-[#ff9a55]" />
                <span>{viewCount === 1 ? "1 view" : `${viewCount.toLocaleString("en-IN")} views`}</span>
              </span>
            </div>

            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl line-clamp-3">
              {cleanVal(data.description) ||
                `${displayName} is a ${cleanVal(data.boarding_type) || "residential"} school in ${cleanVal(data.city) || "India"} offering ${boardsText} curriculum for ${cleanVal(data.grades_offered) || "K-12 students"}.`}
            </p>

            <div className="flex flex-wrap gap-6 sm:gap-8 pt-1">
              {topStats.map((s) => (
                <div key={s.label} className="min-w-[95px]">
                  <small className="block text-[11px] font-semibold uppercase tracking-wider text-white/70">{s.label}</small>
                  <div className="text-lg font-extrabold text-white mt-0.5">{s.value}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("proeduserv-enquire", {
                      detail: {
                        schoolName: data?.name || displayName,
                        schoolId: data?.id,
                        city: data?.city || "",
                        kind: "boarding_school",
                        options: data?.grades_offered ? [String(data.grades_offered)] : ["Class 1 - Class 12"],
                      },
                    })
                  );
                }}
                className="px-7 py-3.5 rounded-full text-sm font-bold bg-[#fc6a1f] hover:bg-[#e55a12] text-white shadow-lg transition cursor-pointer"
              >
                Enquire Now
              </button>
              <a
                href={boardingTelHref}
                className="px-6 py-3.5 rounded-full text-sm font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg transition inline-flex items-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>{boardingHelpline.callButtonText || "Call Admission Desk"} • {resolvedBoardingPhone}</span>
              </a>
              <a
                href="#sec-fees"
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm backdrop-blur-xs transition"
              >
                View Fee Structure
              </a>
              <a
                href="#sec-location"
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm backdrop-blur-xs transition inline-flex items-center gap-1.5"
              >
                <MapPin className="w-4 h-4 text-[#ff9a55]" /> Location Map
              </a>
              <button
                type="button"
                aria-pressed={shortlisted}
                onClick={toggleShortlist}
                className={`px-5 py-3 rounded-xl font-semibold text-sm backdrop-blur-xs transition cursor-pointer ${
                  shortlisted ? "bg-rose-500 text-white shadow-md" : "bg-white/15 hover:bg-white/25 text-white"
                }`}
              >
                {shortlisted ? "♥ Shortlisted" : "♡ Shortlist"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* STICKY SECTION PILL NAVIGATION (Matches College Profile) */}
      <div className="sticky top-[68px] z-30 bg-white/95 backdrop-blur-md border-b border-primary-container/10 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 flex items-center gap-2 overflow-x-auto py-3">
          {navTabs.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              onClick={() => setActiveNav(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                activeNav === t.id ? "bg-[#430d6e] text-white shadow-xs" : "text-slate-600 hover:bg-purple-50 hover:text-[#430d6e]"
              }`}
            >
              {t.label}
            </a>
          ))}
        </div>
      </div>

      {/* MAIN TWO-COLUMN BODY */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* 1. INSTITUTION PROFILE — ABOUT (Matches College Profile Card) */}
          <section id="sec-overview" className="scroll-mt-36 bg-white rounded-3xl p-6 sm:p-9 border border-purple-100 shadow-sm space-y-3">
            <ProfileSectionHeading
              eyebrow="Institution Profile"
              title="About"
              instituteName={displayName}
              city={cleanVal(data.city)}
              state={cleanVal(data.state)}
              rightSlot={
                boardsText ? (
                  <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-purple-50 text-[#35115c]">
                    {boardsText}
                  </span>
                ) : null
              }
            />
            {(() => {
              const fullAbout =
                cleanVal(data.description) ||
                `${displayName} provides holistic residential education with modern academics, pastoral care, sports infrastructure, and co-curricular development in ${data.city || "India"}.`;
              const isLong = fullAbout.length > 360;
              return (
                <>
                  <p className={`text-slate-700 text-sm sm:text-[15px] leading-relaxed whitespace-pre-line ${!showFullDesc && isLong ? "line-clamp-5" : ""}`}>
                    {fullAbout}
                  </p>
                  {isLong && (
                    <button
                      type="button"
                      onClick={() => setShowFullDesc((v) => !v)}
                      className="text-xs font-bold text-[#fc6a1f] hover:underline cursor-pointer"
                    >
                      {showFullDesc ? "Show Less ▴" : "Read More ▾"}
                    </button>
                  )}
                </>
              );
            })()}
          </section>

          {/* 2. AT A GLANCE — KEY HIGHLIGHTS WITH SCHOOL NAME (Matches College Profile UI) */}
          <section id="sec-highlights" className="scroll-mt-36 bg-gradient-to-br from-white to-[#faf7fc] rounded-3xl p-6 sm:p-9 border border-purple-100 shadow-sm space-y-5">
            <ProfileSectionHeading
              eyebrow="At a Glance"
              title="Key Highlights"
              instituteName={displayName}
              city={cleanVal(data.city)}
              state={cleanVal(data.state)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { label: "Affiliation / Board", val: boardsText, icon: BookOpen },
                { label: "Boarding Type", val: displayBoardingType(data.boarding_type), icon: Home },
                { label: "Gender", val: cleanVal(data.gender_type) || "Co-ed", icon: Users },
                { label: "Grades Offered", val: cleanVal(data.grades_offered) || "Class 1 - Class 12", icon: GraduationCap },
                { label: "Medium", val: cleanVal(data.medium_of_instruction) || "English", icon: Globe },
                { label: "Ownership", val: cleanVal(data.ownership) || "Private", icon: Building2 },
                { label: "Established Year", val: data.established_year ? String(data.established_year) : "—", icon: Calendar },
                { label: "Campus Size", val: data.campus_area_acres ? `${data.campus_area_acres} Acres` : "—", icon: Award },
                { label: "Student-Teacher Ratio", val: cleanVal(data.student_teacher_ratio) || "—", icon: HeartHandshake },
                ...(data.total_students ? [{ label: "Total Students", val: Number(data.total_students).toLocaleString("en-IN"), icon: Users }] : []),
                ...(cleanVal(data.locality) ? [{ label: "Locality / Area", val: cleanVal(data.locality), icon: MapPin }] : []),
                { label: "City & State", val: [cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ") || "India", icon: MapPin },
              ].map((fact) => {
                const Icon = fact.icon;
                return (
                  <div
                    key={fact.label}
                    className="p-4 rounded-2xl bg-white border border-purple-100 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between min-h-[88px]"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <Icon className="w-3.5 h-3.5 text-[#430d6e]" /> {fact.label}
                    </div>
                    <div className="mt-1.5 text-base font-bold text-[#35115c] leading-snug">{fact.val}</div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-5">
              <h3 className="text-sm font-bold text-[#35115c] mb-3">Campus &amp; Academic Advantages of {displayName}</h3>
              <ul className="grid sm:grid-cols-2 gap-2.5">
                {highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-[#fc6a1f] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* FEE STRUCTURE (VidyaVista richness in ProEduServ Purple + Orange UI) */}
          <section id="sec-fees" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <ProfileSectionHeading
                eyebrow="Tuition & Residential Charges"
                title="Fee Structure"
                instituteName={displayName}
                city={cleanVal(data.city)}
                state={cleanVal(data.state)}
                suffix={`(${feeSession})`}
              />

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-purple-200 bg-[#faf7fc] p-1 text-xs font-bold">
                  {(["2026-27", "2027-28"] as const).map((sess) => (
                    <button
                      key={sess}
                      type="button"
                      onClick={() => setFeeSession(sess)}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                        feeSession === sess ? "bg-[#4b1a7a] text-white shadow-xs" : "text-[#35115c] hover:bg-purple-100/60"
                      }`}
                    >
                      {sess}
                    </button>
                  ))}
                </div>
                {(effectiveMinFee > 0 || (Array.isArray(data.fees) && data.fees.length > 0)) && (
                  <button
                    type="button"
                    onClick={downloadFeeCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 text-xs font-bold text-[#4b1a7a] transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download CSV
                  </button>
                )}
              </div>
            </div>

            {/* 4 ProEduServ Fee Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-5">
              <div className="rounded-xl bg-gradient-to-br from-[#35115c] to-[#4b1a7a] text-white p-4 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200 block">Starting Annual Fee</span>
                <div className="text-xl font-extrabold mt-1">
                  {effectiveMinFee > 0 ? formatInr(feeSession === "2027-28" ? effectiveMinFee * 1.06 : effectiveMinFee) : "Approx. ₹1.5L"}
                </div>
                <span className="text-[11px] text-purple-200 mt-0.5 block">
                  {effectiveMinFee > 0 ? `≈ ${formatRupeeFull((feeSession === "2027-28" ? effectiveMinFee * 1.06 : effectiveMinFee) / 12)} / mo` : "Indicative junior wing"}
                </span>
              </div>
              <div className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Highest Annual Fee</span>
                <div className="text-xl font-extrabold text-[#35115c] mt-1">
                  {effectiveMaxFee > 0 ? formatInr(feeSession === "2027-28" ? effectiveMaxFee * 1.06 : effectiveMaxFee) : "Approx. ₹5.0L"}
                </div>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Senior boarding grades</span>
              </div>
              <div className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Classes Covered</span>
                <div className="text-base font-extrabold text-[#35115c] mt-1">
                  {cleanVal(data.grades_offered) || "Class 1 - 12"}
                </div>
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  {generatedSlabs.length ? `${generatedSlabs.length} class slabs` : boardsText}
                </span>
              </div>
              <div className="rounded-xl border border-orange-200/80 bg-[#fff7f2] p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#b8430b] block">
                  {data.admission_fee_inr ? "Admission Fee" : "Boarding Format"}
                </span>
                <div className="text-base font-extrabold text-[#fc6a1f] mt-1">
                  {data.admission_fee_inr ? formatInr(data.admission_fee_inr) : displayBoardingType(data.boarding_type)}
                </div>
                <span className="text-[11px] text-slate-600 mt-0.5 block">
                  {data.admission_fee_inr ? "One-time registration" : "Hostel + Dining"}
                </span>
              </div>
            </div>

            {/* DB Fee Table if boarding_school_fees rows exist */}
            {Array.isArray(data.fees) && data.fees.length > 0 && (
              <div className="mt-5 overflow-x-auto rounded-xl border border-purple-100">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#f5efff] text-[#35115c] text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3">Fee Type</th>
                      <th className="px-4 py-3">Grade Group</th>
                      <th className="px-4 py-3">Boarding Type</th>
                      <th className="px-4 py-3">Monthly Equiv.</th>
                      <th className="px-4 py-3">Annual Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-50">
                    {data.fees.map((f: any, idx: number) => {
                      const mult = feeSession === "2027-28" ? 1.06 : 1;
                      const minA = f.amount_min_inr ? Math.round(Number(f.amount_min_inr) * mult) : 0;
                      const maxA = f.amount_max_inr ? Math.round(Number(f.amount_max_inr) * mult) : 0;
                      const base = minA || maxA;
                      return (
                        <tr key={f.id || idx} className="hover:bg-purple-50/40">
                          <td className="px-4 py-3 font-semibold capitalize text-[#35115c]">
                            {f.fee_type || "Tuition & Boarding"}
                            {cleanVal(f.raw_text) && (
                              <span className="block text-[11px] font-normal text-slate-500 mt-0.5">{f.raw_text}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{f.grade_group || cleanVal(data.grades_offered) || "All Grades"}</td>
                          <td className="px-4 py-3 text-slate-700">{f.boarding_type || displayBoardingType(data.boarding_type)}</td>
                          <td className="px-4 py-3 text-slate-600">{base ? `${formatRupeeFull(base / 12)}/mo` : "—"}</td>
                          <td className="px-4 py-3 font-bold text-[#4b1a7a]">
                            {minA && maxA && minA !== maxA
                              ? `${formatInr(minA)} – ${formatInr(maxA)}`
                              : formatInr(base)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Class-wise Fee Slabs with Expandable Component Breakdown (VidyaVista-style) */}
            {generatedSlabs.length > 0 ? (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-sm font-bold text-[#35115c]">
                    Class-wise Indicative Fee Breakdown ({feeSession})
                  </h3>
                  <span className="text-[11px] text-slate-500">Click any class row to expand fee components</span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-purple-100">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#f5efff] text-[#35115c] text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Class</th>
                        <th className="px-4 py-3">Age Criteria</th>
                        <th className="px-4 py-3">Monthly Equiv.</th>
                        <th className="px-4 py-3">Total Annual Fee</th>
                        <th className="px-4 py-3 text-right">Breakdown</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-50">
                      {visibleSlabs.map((slab) => {
                        const isOpen = expandedClass === slab.cls;
                        return (
                          <React.Fragment key={slab.cls}>
                            <tr
                              onClick={() => setExpandedClass(isOpen ? null : slab.cls)}
                              className="hover:bg-purple-50/50 cursor-pointer transition"
                            >
                              <td className="px-4 py-3 font-bold text-[#35115c]">{slab.cls}</td>
                              <td className="px-4 py-3 text-slate-600 text-xs">{slab.age}</td>
                              <td className="px-4 py-3 text-slate-700 font-medium">{formatRupeeFull(slab.monthly)} / mo</td>
                              <td className="px-4 py-3 font-extrabold text-[#4b1a7a]">{formatRupeeFull(slab.annual)}</td>
                              <td className="px-4 py-3 text-right">
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#fc6a1f]">
                                  {isOpen ? "Hide" : "Details"}
                                  <ChevronDown className={`w-3.5 h-3.5 transition ${isOpen ? "rotate-180" : ""}`} />
                                </span>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr className="bg-[#faf7fc]">
                                <td colSpan={5} className="px-4 py-3.5">
                                  <div className="grid sm:grid-cols-2 gap-2">
                                    {slab.components.map((comp) => (
                                      <div
                                        key={comp.head}
                                        className="flex items-center justify-between rounded-lg bg-white border border-purple-100 px-3 py-2 text-xs"
                                      >
                                        <div>
                                          <div className="font-semibold text-[#35115c]">{comp.head}</div>
                                          <div className="text-[11px] text-slate-500">{comp.freq}</div>
                                        </div>
                                        <span className="font-bold text-[#4b1a7a]">{formatRupeeFull(comp.amount)}</span>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {generatedSlabs.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllClasses(!showAllClasses)}
                    className="mt-3 px-4 py-2 rounded-xl border border-purple-200 bg-[#faf7fc] hover:bg-purple-50 text-xs font-bold text-[#4b1a7a] transition cursor-pointer"
                  >
                    {showAllClasses ? "Show fewer classes ↑" : `Show all ${generatedSlabs.length} classes ↓`}
                  </button>
                )}
              </div>
            ) : (
              !(Array.isArray(data.fees) && data.fees.length > 0) && (
                <div className="mt-5 rounded-xl border border-dashed border-purple-200 bg-[#faf7fc] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#35115c]">Official {feeSession} Fee Brochure on Request</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Request the latest grade-wise boarding, hostel &amp; tuition fee sheet directly from {displayName}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#fc6a1f] hover:bg-[#e85a12] text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
                  >
                    Get Fee Brochure →
                  </button>
                </div>
              )
            )}

            <p className="mt-3 text-[11px] text-slate-500">
              * Indicative boarding &amp; tuition fees based on school records. Confirm exact hostel/mess &amp; caution deposit with the admissions office.
            </p>
          </section>

          {/* FACILITIES & HOSTEL */}
          <section id="sec-facilities" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
            <ProfileSectionHeading
              eyebrow="Campus Life & Amenities"
              title="Hostel, Sports & Academic Facilities"
              instituteName={displayName}
              city={cleanVal(data.city)}
              state={cleanVal(data.state)}
            />
            {facilityGroups.length > 0 ? (
              <div className="mt-5 grid sm:grid-cols-2 gap-4">
                {facilityGroups.map((g) => (
                  <div key={g.key} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                    <div className="flex items-center gap-2 font-bold text-sm text-[#35115c] mb-2.5">
                      {g.key === "hostel" ? (
                        <Utensils className="w-4 h-4 text-[#fc6a1f]" />
                      ) : g.key === "sports" ? (
                        <Dumbbell className="w-4 h-4 text-[#fc6a1f]" />
                      ) : (
                        <Building2 className="w-4 h-4 text-[#fc6a1f]" />
                      )}
                      {g.title}
                    </div>
                    <ul className="space-y-1.5">
                      {g.items.map((it: any, idx: number) => (
                        <li key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{it.facility}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Residential dormitories, dining hall, library, smart classrooms, and sports grounds available on campus.
              </p>
            )}
          </section>

          {/* ADMISSIONS PROCESS & DOCUMENTS */}
          <ProfileCounsellorBanner
            kind="boarding_school"
            category="boarding"
            instituteName={displayName}
            instituteId={data.id}
            city={cleanVal(data.city)}
            state={cleanVal(data.state)}
            helplinePhone={resolvedBoardingPhone}
          />

          <section id="sec-admissions" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
            <ProfileSectionHeading
              eyebrow="Session 2027-28"
              title="Admission Process & Required Documents"
              instituteName={displayName}
              city={cleanVal(data.city)}
              state={cleanVal(data.state)}
            />
            <div className="grid sm:grid-cols-3 gap-4 mt-4">
              {[
                { step: "01", title: "Enquiry & Registration", desc: "Submit the admission enquiry form to connect with the school admissions office and receive the prospectus." },
                { step: "02", title: "Assessment & Campus Visit", desc: "Schedule a guided campus tour along with student interaction / entrance aptitude assessment." },
                { step: "03", title: "Documents & Seat Confirmation", desc: "Verify documents, complete medical fitness clearance, and confirm residential hostel seat." },
              ].map((s) => (
                <div key={s.step} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#4b1a7a] text-white text-[11px] font-bold">
                    Step {s.step}
                  </span>
                  <h3 className="font-bold text-sm text-[#35115c] mt-2">{s.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-purple-100 bg-[#faf7fc] p-4 sm:p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#35115c] mb-3">
                <FileText className="w-4 h-4 text-[#fc6a1f]" /> Documents Required at Admission
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {[
                  "Student Birth Certificate (Municipal / Hospital copy)",
                  "Transfer Certificate (TC) / School Leaving Certificate",
                  "Previous 2 years Academic Report Cards / Mark Sheets",
                  "Passport-size Photographs (Student & Parents)",
                  "Medical Fitness & Vaccination Record (for Hostel)",
                  "Aadhaar Card / Valid ID Proof of Student & Parents",
                ].map((doc) => (
                  <div key={doc} className="flex items-start gap-2 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{doc}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-purple-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  Admissions open for <strong>{cleanVal(data.grades_offered) || "Class 1 - Class 12"}</strong> ({boardsText})
                </span>
                <button
                  type="button"
                  onClick={() => setEnquiryOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#4b1a7a] hover:bg-[#35115c] text-white text-xs font-bold transition cursor-pointer"
                >
                  Apply for Admission →
                </button>
              </div>
            </div>
          </section>

          {/* CAMPUS PHOTO GALLERY WITH LIGHTBOX */}
          {galleryImages.length > 0 && (
            <section id="sec-gallery" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
              <ProfileSectionHeading
                eyebrow="Campus Photos"
                title="Photo Gallery"
                instituteName={displayName}
                city={cleanVal(data.city)}
                state={cleanVal(data.state)}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                {galleryImages.map((im: any, idx: number) => (
                  <button
                    type="button"
                    key={im.id || idx}
                    onClick={() => setLightboxImg({ src: im.resolvedUrl, caption: im.caption || `${displayName} campus photo ${idx + 1}` })}
                    className="aspect-[4/3] rounded-xl overflow-hidden bg-purple-50 border border-purple-100 group cursor-pointer text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={im.resolvedUrl}
                      alt={im.caption || `${displayName} campus ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* CAMPUS LOCATION & MAP (School Contact & Email Hidden — ProEduServ Counsellor Support) */}
          <section id="sec-location" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
            <ProfileSectionHeading
              eyebrow="Campus Location & Directions"
              title="Location & Map"
              instituteName={displayName}
              city={cleanVal(data.city)}
              state={cleanVal(data.state)}
            />
            <div className="grid md:grid-cols-12 gap-5 mt-5">
              {/* Left: Address, Website, Socials, Counsellor Desk (No School Contact Reveal) */}
              <div className="md:col-span-5 space-y-3.5 rounded-2xl border border-purple-100 bg-[#faf7fc] p-4 sm:p-5">
                <div>
                  <h3 className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#fc6a1f]" /> Campus Address
                  </h3>
                  <p className="text-xs sm:text-sm text-[#35115c] font-semibold mt-1 leading-relaxed">
                    {fullAddress || [cleanVal(data.city), cleanVal(data.state), "India"].filter(Boolean).join(", ")}
                  </p>
                </div>

                <div className="pt-2 border-t border-purple-100">
                  <h3 className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#430d6e]" /> ProEduServ Admissions Helpline
                  </h3>
                  <a
                    href={boardingTelHref}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-bold text-[#430d6e] hover:text-[#fc6a1f] transition"
                  >
                    <Phone className="w-3.5 h-3.5" /> {resolvedBoardingPhone}
                  </a>
                </div>

                {cleanVal(data.website) && (
                  <div className="pt-2 border-t border-purple-100">
                    <a
                      href={/^https?:\/\//i.test(data.website) ? data.website : `https://${data.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#fc6a1f] hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" /> Visit Official Website <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {Array.isArray(data.social_links) && data.social_links.length > 0 && (
                  <div className="pt-2 border-t border-purple-100">
                    <div className="text-[11px] font-bold uppercase text-slate-500 mb-2">Official Social Profiles</div>
                    <div className="flex flex-wrap gap-2">
                      {data.social_links.map((sl: any, idx: number) => (
                        <a
                          key={sl.id || idx}
                          href={sl.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-[11px] font-bold text-[#4b1a7a] hover:bg-purple-50 capitalize"
                        >
                          {sl.platform || "Link"} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Embedded Google Maps Iframe */}
              <div className="md:col-span-7 flex flex-col gap-3">
                <div className="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-purple-200 shadow-xs bg-purple-50">
                  <iframe
                    title={`${displayName} Location Map`}
                    src={mapEmbedUrl}
                    width="100%"
                    height="100%"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full border-0"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Interactive campus map for {displayName}
                  </span>
                  <a
                    href={mapOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#4b1a7a] hover:bg-[#35115c] text-white text-xs font-bold shadow-xs transition"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#ff9a55]" /> Open in Google Maps ↗
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* FAQS */}
          <section id="sec-faqs" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Parent Questions</div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#35115c] mt-1">Frequently Asked Questions of {displayName}</h2>
            <div className="mt-4 space-y-2.5">
              {(Array.isArray(data.faqs) && data.faqs.length
                ? data.faqs
                : [
                    {
                      question: `What curriculum does ${displayName} follow?`,
                      answer: `${displayName} offers ${boardsText} curriculum for ${cleanVal(data.grades_offered) || "K-12"}.`,
                    },
                    {
                      question: `What is the annual fee at ${displayName}?`,
                      answer: `The indicative annual fee range is ${feeRange} depending on grade and boarding option.`,
                    },
                    {
                      question: `Is hostel accommodation available?`,
                      answer: `Yes, ${displayName} is a ${cleanVal(data.boarding_type) || "residential"} campus with supervised hostel and dining facilities.`,
                    },
                  ]
              ).map((f: any, idx: number) => (
                <div key={idx} className="rounded-xl border border-purple-100 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(openFaqIdx === idx ? null : idx)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-bold text-[#35115c] bg-[#faf7fc] cursor-pointer"
                  >
                    <span>{f.question}</span>
                    <ChevronDown className={`w-4 h-4 transition ${openFaqIdx === idx ? "rotate-180" : ""}`} />
                  </button>
                  <div className={openFaqIdx === idx ? "px-4 py-3 text-xs sm:text-sm text-slate-600 bg-white" : "hidden"}>{f.answer}</div>
                </div>
              ))}
            </div>
          </section>

          {/* REVIEWS */}
          <section id="sec-reviews" className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
            <ProfileSectionHeading
              eyebrow="Parent & Student Feedback"
              title="Reviews & Ratings"
              instituteName={displayName}
              city={cleanVal(data.city)}
              state={cleanVal(data.state)}
            />
            {approvedReviews.length > 0 && (
              <div className="mt-4 space-y-3">
                {approvedReviews.map((rv: any, idx: number) => (
                  <div key={rv.id || idx} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                    <div className="flex items-center justify-between">
                      <strong className="text-sm text-[#35115c]">{rv.author || rv.author_name || "Verified Parent"}</strong>
                      <span className="text-xs font-bold text-[#fc6a1f]">{rv.rating || 5} ★</span>
                    </div>
                    {rv.title && <div className="text-xs font-semibold text-slate-800 mt-1">{rv.title}</div>}
                    <p className="text-xs text-slate-600 mt-1">{rv.comment}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={submitReview} className="mt-5 rounded-xl border border-purple-100 bg-[#faf7fc] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#35115c]">
                <MessageSquarePlus className="w-4 h-4 text-[#fc6a1f]" /> Write a Parent / Alumni Review
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={reviewForm.author_name}
                  onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                  placeholder="Your Name *"
                  className="rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs"
                />
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs font-semibold"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} ★ Rating
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={reviewForm.title}
                onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                placeholder="Headline (optional)"
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs"
              />
              <textarea
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share hostel, faculty, food, or academics experience *"
                className="w-full rounded-xl border border-purple-200 bg-white px-3.5 py-2 text-xs h-20"
              />
              {reviewMsg && <div className="text-xs font-semibold text-[#4b1a7a]">{reviewMsg}</div>}
              <button
                type="submit"
                disabled={reviewBusy}
                className="px-5 py-2.5 rounded-xl bg-[#4b1a7a] hover:bg-[#35115c] text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
              >
                {reviewBusy ? "Submitting…" : isParentLoggedIn ? "Submit Review" : "Login as Parent to Review"}
              </button>
            </form>
          </section>

          {/* CLAIM THIS BOARDING SCHOOL (Peach Banner -> School Register page) */}
          <section
            id="sec-claim"
            className="rounded-3xl p-6 sm:p-9 bg-[#fde4d4] border border-[#f5c7ab] shadow-sm space-y-5"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#fc6a1f] text-white flex items-center justify-center shrink-0 shadow-md">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#b8430b] block">
                    FOR PRINCIPALS, DIRECTORS &amp; REGISTRARS
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1e1230] leading-snug">
                    Are you from {displayName}? Claim this institute.
                  </h2>
                  <p className="text-sm text-[#4f3b33] leading-relaxed max-w-xl">
                    Keep your official boards, audited fee structure, hostel &amp; boarding highlights, and admission deadlines accurate for prospective students and parents.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href={`/register?role=school&claim_school_name=${encodeURIComponent(displayName)}&claim_school_id=${encodeURIComponent(String(data.id || ""))}&city=${encodeURIComponent(data.city || "")}&state=${encodeURIComponent(data.state || "")}`}
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-2xl bg-[#430d6e] hover:bg-[#5b2a86] text-white text-sm font-bold shadow-md hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Claim Institute Now →
                </Link>
              </div>
            </div>
          </section>

          {/* SIMILAR SCHOOLS */}
          {similarSchools.length > 0 && (
            <section className="scroll-mt-36 bg-white rounded-3xl border border-purple-100 p-6 sm:p-9 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Explore More Campuses</div>
              <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">
                Similar Boarding Schools in {cleanVal(data.state) || "India"}
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {similarSchools.map((s) => {
                  const sLogo = resolveMediaUrl(s.logo_url || s.logo) || faviconFromWebsite(s.website);
                  const sFee = s.annual_fee_min_inr || s.annual_fee_max_inr;
                  const sViews = Number(s.effective_views ?? s.view_count ?? 0);
                  return (
                    <Link
                      key={s.slug}
                      href={buildBoardingDetailPath(s)}
                      className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4 hover:border-[#fc6a1f] hover:shadow-sm transition flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        {sLogo && (
                          <div className="w-10 h-10 rounded-lg bg-white border border-purple-100 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={sLogo}
                              alt={`${s.name} logo`}
                              className="w-full h-full object-contain"
                              onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }}
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#35115c] line-clamp-2">{s.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate">
                            {[s.city, s.state].filter(Boolean).join(", ")}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-purple-100/70">
                        <span className="font-bold text-[#fc6a1f]">{sFee ? `${formatInr(sFee)}/yr` : "View Details →"}</span>
                        <span className="text-[11px] font-semibold text-slate-600">
                          {Number(s.effective_rating ?? s.rating ?? 4.5).toFixed(1)} ★ {sViews > 0 ? `· ${sViews.toLocaleString("en-IN")} views` : ""}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT SIDEBAR: ENQUIRE (Matches College Profile Dark Purple Header + No Contact Reveal) */}
        <aside id="enquiry" className="lg:col-span-4 lg:sticky lg:top-[136px] space-y-5 scroll-mt-36">
          <div className="bg-white border border-purple-200/70 rounded-3xl overflow-hidden shadow-md">
            <div className="px-6 py-5 bg-gradient-to-br from-[#35115c] to-[#4b1a7a] text-white">
              <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#ff7b29]">
                ADMISSION ENQUIRY
              </div>
              <h2 className="font-serif text-2xl font-bold mt-1">Enquire</h2>
              <p className="text-xs text-white/80 mt-1 leading-relaxed">
                Get fee brochure, boarding seat availability &amp; dates for {displayName}.
              </p>
            </div>
            <div className="p-6">
              {enqSent ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 font-semibold space-y-2">
                  <p>Thank you! Your enquiry for {displayName} has been sent. Our counsellor will call you shortly.</p>
                  <a
                    href={boardingTelHref}
                    className="w-full py-2.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call {resolvedBoardingPhone}</span>
                  </a>
                </div>
              ) : (
                <form onSubmit={sendEnquiry} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#35115c] mb-1.5">Parent / Student name</label>
                    <input
                      value={enqForm.name}
                      onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                      placeholder="Full name *"
                      className="w-full h-10 px-3.5 text-sm text-[#35115c] bg-white border border-purple-200 rounded-xl outline-none focus:border-[#35115c]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#35115c] mb-1.5">Phone</label>
                    <input
                      value={enqForm.phone}
                      onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                      placeholder="+91 10-digit mobile *"
                      inputMode="tel"
                      className="w-full h-10 px-3.5 text-sm text-[#35115c] bg-white border border-purple-200 rounded-xl outline-none focus:border-[#35115c]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#35115c] mb-1.5">Email</label>
                    <input
                      type="email"
                      value={enqForm.email}
                      onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                      placeholder="you@gmail.com"
                      className="w-full h-10 px-3.5 text-sm text-[#35115c] bg-white border border-purple-200 rounded-xl outline-none focus:border-[#35115c]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#35115c] mb-1.5">Class / Boarding Query</label>
                    <textarea
                      value={enqForm.message}
                      onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                      placeholder="Preferred class & admission query..."
                      className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-xs h-20 outline-none focus:border-[#35115c]"
                    />
                  </div>
                  {enqErr && <div className="text-xs text-red-600 font-semibold">{enqErr}</div>}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#fc6a1f] hover:bg-[#e85a12] text-white font-bold text-sm shadow-md cursor-pointer transition"
                  >
                    Enquire Now
                  </button>
                  <a
                    href={boardingTelHref}
                    className="w-full py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call {resolvedBoardingPhone}</span>
                  </a>
                </form>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-purple-100 p-6 shadow-xs space-y-3 text-xs">
            <h3 className="font-serif text-base font-bold text-[#35115c]">Campus Location</h3>
            {fullAddress && <p className="text-slate-600 leading-relaxed">{fullAddress}</p>}
            <div className="pt-2 flex flex-wrap gap-3">
              {cleanVal(data.website) && (
                <a
                  href={/^https?:\/\//i.test(data.website) ? data.website : `https://${data.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#fc6a1f] hover:underline"
                >
                  Official Website ↗
                </a>
              )}
              <a href={mapOpenUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#4b1a7a] hover:underline">
                View on Google Maps ↗
              </a>
            </div>
          </div>
        </aside>
      </div>

      <ProfileDisclaimer />

      {/* SIMPLE MODAL WHEN CLICKING HERO ENQUIRY */}
      {enquiryOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setEnquiryOpen(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-serif text-xl font-bold text-[#35115c]">Admission Enquiry — {displayName}</h3>
            <p className="text-xs text-slate-600 mt-1">Share your contact details for fees, hostel &amp; seat availability.</p>
            {enqSent ? (
              <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-xs text-emerald-800 font-semibold">
                Enquiry submitted successfully!
              </div>
            ) : (
              <form onSubmit={sendEnquiry} className="mt-4 space-y-3">
                <input
                  value={enqForm.name}
                  onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                  placeholder="Your Name *"
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs"
                />
                <input
                  value={enqForm.phone}
                  onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                  placeholder="Mobile Number *"
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs"
                />
                <input
                  value={enqForm.email}
                  onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                  placeholder="Email"
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs"
                />
                <textarea
                  value={enqForm.message}
                  onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                  placeholder="Message"
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs h-20"
                />
                {enqErr && <div className="text-xs text-red-600">{enqErr}</div>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEnquiryOpen(false)}
                    className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[#fc6a1f] text-white text-xs font-bold cursor-pointer">
                    Submit Enquiry
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* PHOTO GALLERY LIGHTBOX MODAL */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              aria-label="Close photo preview"
              className="absolute -top-11 right-0 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImg.src}
              alt={lightboxImg.caption || displayName}
              className="w-full max-h-[80vh] object-contain rounded-2xl bg-black"
            />
            {lightboxImg.caption && (
              <p className="text-center text-xs text-white/85 mt-3">{lightboxImg.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
