"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Dumbbell,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  HeartHandshake,
  MapPin,
  MessageSquarePlus,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Utensils,
  X,
} from "lucide-react";
import { aqApi } from "../lib/aqApi";
import { resolveMediaOriginUrl } from "../lib/api";
import { API_URL } from "../lib/api";
// PES_PROFILE_CALL_BUTTON_V14
import { ProEduServLoader } from "./ProEduServLoader";
import { useHomepageCms } from "../lib/useHomepageCms";
import { DEFAULT_CATEGORY_HELPLINES } from "../lib/homepageCms";
// PES_COLLEGE_COUNSELLOR_BANNER_V16
import { toTelHref } from "../lib/editorialPlaceholders";
import { ProfileCounsellorBanner } from "./ProfileCounsellorBanner";

type TabKey =
  | "overview"
  | "courses"
  | "fees"
  | "admission"
  | "cutoffs"
  | "placements"
  | "rankings"
  | "campus";

function cleanVal(v: any): string {
  if (v === null || v === undefined) return "";
  const s = String(v).trim();
  if (!s || s.toLowerCase() === "null" || s.toLowerCase() === "undefined" || s.toLowerCase() === "none") {
    return "";
  }
  return s;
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

type FacilityCategoryKey = "academic" | "hostel" | "sports" | "infra" | "other";

function classifyFacilities(facilities: any[]) {
  const seen = new Set<string>();
  const unique = facilities.filter((fac: any) => {
    const key = String(fac.facility || "").trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const groups: Record<
    FacilityCategoryKey,
    { key: FacilityCategoryKey; title: string; items: any[] }
  > = {
    academic: { key: "academic", title: "Academic & Research", items: [] },
    hostel: { key: "hostel", title: "Hostel & Dining", items: [] },
    sports: { key: "sports", title: "Sports & Wellness", items: [] },
    infra: { key: "infra", title: "Campus Infrastructure & Tech", items: [] },
    other: { key: "other", title: "Student Life & Other", items: [] },
  };

  for (const fac of unique) {
    const text = `${fac.facility || ""} ${fac.description || ""}`.toLowerCase();
    if (/(lab|library|research|auditorium|seminar|classroom|studio|workshop|innovation|computer|center|centre|smart\s*class)/.test(text)) {
      groups.academic.items.push(fac);
    } else if (/(hostel|mess|canteen|cafeteria|dining|residence|accommodation|guest\s*house|dorm)/.test(text)) {
      groups.hostel.items.push(fac);
    } else if (/(sport|gym|swim|cricket|football|basketball|tennis|badminton|stadium|fitness|medical|hospital|health|clinic|yoga|track|athletic)/.test(text)) {
      groups.sports.items.push(fac);
    } else if (/(wifi|wi-fi|internet|transport|bus|shuttle|bank|atm|parking|security|cctv|solar|power|campus|amphitheatre|store|convenience)/.test(text)) {
      groups.infra.items.push(fac);
    } else {
      groups.other.items.push(fac);
    }
  }

  return Object.values(groups).filter((g) => g.items.length > 0);
}

export function AqCollegeProfileClient({
  slug,
  initialData,
  lockSeoMeta = false,
}: {
  slug: string;
  initialData?: any;
  initialTab?: TabKey;
  lockSeoMeta?: boolean;
}) {
  const router = useRouter();
  const { cms, contact } = useHomepageCms();
  const [data, setData] = useState<any>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState("");
  const [activeJump, setActiveJump] = useState("sec-about");

  const [courseLevel, setCourseLevel] = useState("All");
  const [cutoffQuery, setCutoffQuery] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showFacilityDetails, setShowFacilityDetails] = useState(false);
  const [showFullAbout, setShowFullAbout] = useState(false);
  const [showFullCampusDesc, setShowFullCampusDesc] = useState(false);
  const [showAllSpecialties, setShowAllSpecialties] = useState(false);
  const [showAllExams, setShowAllExams] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);
  const [expandedCutoffGroups, setExpandedCutoffGroups] = useState<Record<string, boolean>>({});
  const [shortlisted, setShortlisted] = useState(false);
  const [viewCount, setViewCount] = useState<number>(initialData?.effective_views ?? initialData?.view_count ?? 0);
  const [similarItems, setSimilarItems] = useState<any[]>([]);
  const [logoFailed, setLogoFailed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  const [leadForm, setLeadForm] = useState({ name: "", phone: "", email: "", interest: "" });
  const [leadStatus, setLeadStatus] = useState("");
  const [leadLoading, setLeadLoading] = useState(false);

  // Claim Institution State
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimForm, setClaimForm] = useState({ name: "", designation: "", email: "", phone: "" });
  const [claimStatus, setClaimStatus] = useState("");

  // Reviews State
  const [userReviews, setUserReviews] = useState<any[]>([]);
  const [reviewForm, setReviewForm] = useState({ author: "", rating: 5, comment: "" });
  const [reviewStatus, setReviewStatus] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const getAuthToken = () => {
    if (typeof window === "undefined") return "";
    return (
      localStorage.getItem("vv_portal_token") ||
      localStorage.getItem("proeduserv_token") ||
      localStorage.getItem("portal_token") ||
      ""
    );
  };

  const redirectToLogin = () => {
    if (typeof window === "undefined") return;
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/login?next=${next}`;
  };

  useEffect(() => {
    if (initialData) return;
    setLoading(true);
    aqApi
      .get(`/colleges/${slug}/`)
      .then((res) => {
        setData(res.data);
        if (typeof res.data?.effective_views === "number") setViewCount(res.data.effective_views);
        else if (typeof res.data?.view_count === "number") setViewCount(res.data.view_count);
        if (typeof document !== "undefined" && res.data?.name && !lockSeoMeta && !(typeof window !== "undefined" && window.location.pathname.startsWith("/vendor-details/"))) {
          const loc = [res.data.city, res.data.state].filter(Boolean).join(", ");
          document.title = res.data.seo_title || `${res.data.name}${loc ? `, ${loc}` : ""} – Fees, Courses & Placements | ProEduServ`;
          if (res.data.seo_description) {
            let meta = document.querySelector('meta[name="description"]');
            if (!meta) {
              meta = document.createElement('meta');
              meta.setAttribute('name', 'description');
              document.head.appendChild(meta);
            }
            meta.setAttribute('content', res.data.seo_description);
          }
        }
      })
      .catch(() => setError("Institution profile not found."))
      .finally(() => setLoading(false));
  }, [slug, initialData]);

  useEffect(() => {
    if (!slug) return;
    const w = window as unknown as { __pesViewTracked?: Set<string> };
    w.__pesViewTracked = w.__pesViewTracked || new Set<string>();
    const loadKey = `college:${slug}`;
    if (w.__pesViewTracked.has(loadKey)) return;
    w.__pesViewTracked.add(loadKey);

    let alive = true;
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "college", slug }),
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const nextViews = d?.effective_views ?? d?.view_count;
        if (alive && typeof nextViews === "number") setViewCount(nextViews);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!data) return;
    let alive = true;
    (async () => {
      const fetchList = async (qs: string) => {
        try {
          const r = await fetch(`${API_URL}${qs}`, { cache: "no-store" });
          if (!r.ok) return [];
          const j = await r.json();
          return j?.results || j || [];
        } catch {
          return [];
        }
      };
      const [cityList, stateList] = await Promise.all([
        data.city ? fetchList(`/colleges/?city=${encodeURIComponent(data.city)}&page_size=8`) : Promise.resolve([]),
        data.state ? fetchList(`/colleges/?state=${encodeURIComponent(data.state)}&page_size=8`) : Promise.resolve([]),
      ]);
      const seen = new Set<string>();
      const regional: any[] = [];
      for (const item of [...cityList, ...stateList]) {
        if (!item?.slug || item.slug === slug || seen.has(item.slug)) continue;
        seen.add(item.slug);
        regional.push(item);
        if (regional.length >= 6) break;
      }
      if (regional.length === 0) {
        const anyList = await fetchList("/colleges/?page_size=8");
        for (const item of anyList) {
          if (!item?.slug || item.slug === slug || seen.has(item.slug)) continue;
          seen.add(item.slug);
          regional.push(item);
          if (regional.length >= 6) break;
        }
      }
      if (alive) setSimilarItems(regional);
    })();
    return () => {
      alive = false;
    };
  }, [data, slug]);

  useEffect(() => {
    const token = getAuthToken();
    setIsLoggedIn(Boolean(token));
    aqApi
      .get(`/portal/reviews/?slug=${encodeURIComponent(slug)}`)
      .then((res) => {
        if (Array.isArray(res.data?.results)) {
          setUserReviews(res.data.results);
        }
      })
      .catch(() => {});

    if (token) {
      try {
        const rawUser =
          localStorage.getItem("vv_portal_user") ||
          localStorage.getItem("proeduserv_portal_user") ||
          localStorage.getItem("portal_user");
        if (rawUser) {
          const parsed = JSON.parse(rawUser);
          if (parsed?.name || parsed?.full_name) {
            setReviewForm((prev) => ({ ...prev, author: prev.author || parsed.name || parsed.full_name }));
          }
        }
      } catch {}
      aqApi
        .get("/portal/parent/dashboard", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          const list = res.data?.shortlisted || [];
          const found = list.some(
            (s: any) => s.slug === slug || (data?.id && Number(s.schoolId) === Number(data.id))
          );
          setShortlisted(found);
        })
        .catch(() => {});
    }
  }, [slug, data?.id]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const sections = Array.from(document.querySelectorAll<HTMLElement>("section[id^='sec-']"));
        if (sections.length === 0) return;
        const offset = window.scrollY + 190;
        let currentId = sections[0].id;
        for (const el of sections) {
          if (el.offsetTop <= offset) {
            currentId = el.id;
          }
        }
        setActiveJump((prev) => {
          if (prev !== currentId) {
            const btn = document.querySelector(`[data-jump-id="${currentId}"]`);
            btn?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          }
          return currentId;
        });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [slug]);

  const inr = (n?: number | null) => (n == null ? "–" : `₹${Number(n).toLocaleString("en-IN")}`);

  const jumpTo = (id: string) => {
    setActiveJump(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const extractDegreeKey = (rawLabel: string) => {
    const s = String(rawLabel || "").trim();
    if (!s) return "Other Programmes";
    const upper = s.toUpperCase();
    if (/^B\.?\s*TECH\b|^BACHELOR OF TECHNOLOGY/.test(upper)) return "B.Tech";
    if (/^M\.?\s*TECH\b|^MASTER OF TECHNOLOGY/.test(upper)) return "M.Tech";
    if (/^B\.?\s*E\b/.test(upper)) return "B.E.";
    if (/^M\.?\s*E\b/.test(upper)) return "M.E.";
    if (/^B\.?\s*ARCH\b/.test(upper)) return "B.Arch";
    if (/^M\.?\s*ARCH\b/.test(upper)) return "M.Arch";
    if (/^B\.?\s*SC\b/.test(upper)) return "B.Sc";
    if (/^M\.?\s*SC\b/.test(upper)) return "M.Sc";
    if (/^BBA\b/.test(upper)) return "BBA";
    if (/^MBA\b|^PGDM\b/.test(upper)) return "MBA / PGDM";
    if (/^PH\.?\s*D\b|^DOCTOR OF PHILOSOPHY/.test(upper)) return "Ph.D";
    if (/^BCA\b/.test(upper)) return "BCA";
    if (/^MCA\b/.test(upper)) return "MCA";
    return s.split(/[(:–-]/)[0].trim() || s;
  };

  const effectiveCourses = useMemo(() => {
    if (data?.courses?.length > 0) {
      const seen = new Set<string>();
      return data.courses.filter((c: any) => {
        const deg = String(c.degree || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const sp = String(c.specialization || c.display_name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        const key = `${deg}::${sp}::${c.fee_min_inr ?? ""}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    if (!data?.specialties?.length) return [];
    return (data.specialties as string[]).map((sp, idx) => {
      const text = String(sp || "").trim();
      const deg = extractDegreeKey(text);
      return {
        id: `sp-${idx}`,
        degree: deg,
        display_name: text,
        level: /^(M\.|MBA|PG|MCA)/i.test(deg) ? "PG" : /^(PH\.?D)/i.test(deg) ? "Doctorate" : "UG",
        duration: "",
        seats: null,
        exams_accepted: [],
        eligibility: "",
        fee_raw_text: "",
      };
    });
  }, [data?.courses, data?.specialties]);

  const coursesByDegree = useMemo(() => {
    const active =
      courseLevel === "All"
        ? effectiveCourses
        : effectiveCourses.filter((c: any) => (c.level || "").toLowerCase() === courseLevel.toLowerCase());
    const groups: Record<string, any[]> = {};
    for (const c of active) {
      const key = extractDegreeKey(c.degree || c.display_name || "Other Programmes");
      if (!groups[key]) groups[key] = [];
      groups[key].push(c);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [effectiveCourses, courseLevel]);

  const feeSections = useMemo(() => {
    const raw = data?.fees || [];
    const degreeTuition: Record<string, any[]> = {};
    const boardingRows: any[] = [];
    const hostelRows: any[] = [];
    const messRows: any[] = [];
    const applicationRows: any[] = [];
    const examRows: any[] = [];
    const securityRows: any[] = [];
    const registrationRows: any[] = [];
    const otherRows: any[] = [];

    for (const f of raw) {
      const ft = String(f.fee_type || "other").toLowerCase().trim();
      if (ft === "tuition") {
        const key = extractDegreeKey(f.label || "Other Programmes");
        if (!degreeTuition[key]) degreeTuition[key] = [];
        degreeTuition[key].push(f);
      } else if (ft === "boarding") boardingRows.push(f);
      else if (ft === "hostel") hostelRows.push(f);
      else if (ft === "mess") messRows.push(f);
      else if (ft === "application") applicationRows.push(f);
      else if (ft === "exam") examRows.push(f);
      else if (ft === "security_deposit") securityRows.push(f);
      else if (ft === "registration") registrationRows.push(f);
      else otherRows.push(f);
    }

    const sortByLabel = (arr: any[]) =>
      [...arr].sort((a, b) => String(a.label || "").localeCompare(String(b.label || "")));

    const degreeTuitionGroups = Object.entries(degreeTuition)
      .map(([deg, rows]) => [deg, sortByLabel(rows)] as [string, any[]])
      .sort(([a], [b]) => a.localeCompare(b));

    const extraFeeTables = [
      { key: "boarding", title: "Boarding & Residential Fees", subtitle: "Grade-wise or annual residential boarding fee breakdown.", rows: sortByLabel(boardingRows) },
      { key: "hostel", title: "Hostel Fees", subtitle: "Room-wise and annual hostel accommodation charges.", rows: sortByLabel(hostelRows) },
      { key: "mess", title: "Mess & Dining Fees", subtitle: "Annual or semester mess and dining charges.", rows: sortByLabel(messRows) },
      { key: "application", title: "Application Fees", subtitle: "One-time admission and application processing charges.", rows: sortByLabel(applicationRows) },
      { key: "registration", title: "Registration Fees", subtitle: "Enrolment and registration charges.", rows: sortByLabel(registrationRows) },
      { key: "exam", title: "Examination Fees", subtitle: "Semester / annual examination fees.", rows: sortByLabel(examRows) },
      { key: "security_deposit", title: "Security & Caution Deposit", subtitle: "Refundable caution / security deposit amounts.", rows: sortByLabel(securityRows) },
      { key: "other", title: "Other & Miscellaneous Fees", subtitle: "Library, laboratory, development, and other institutional fees.", rows: sortByLabel(otherRows) },
    ].filter((t) => t.rows.length > 0);

    return {
      degreeTuitionGroups,
      extraFeeTables,
      hasAny: degreeTuitionGroups.length > 0 || extraFeeTables.length > 0,
    };
  }, [data?.fees]);

  const classifiedFacilities = useMemo(
    () => (data?.facilities?.length ? classifyFacilities(data.facilities) : []),
    [data?.facilities]
  );

  const toggleShortlist = async () => {
    const token = getAuthToken();
    if (!token) {
      redirectToLogin();
      return;
    }
    try {
      const res = await aqApi.post(
        "/portal/parent/shortlist/toggle",
        { schoolId: data?.id || 0, slug, schoolName: data?.name || "", institutionKind: "college" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShortlisted(Boolean(res.data?.shortlisted));
    } catch (err: any) {
      if (err?.response?.status === 401) {
        redirectToLogin();
      }
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.name.trim() || leadForm.phone.replace(/\D/g, "").length < 10) {
      setLeadStatus("Please enter your name and a valid 10-digit mobile number.");
      return;
    }
    setLeadLoading(true);
    setLeadStatus("");
    try {
      await aqApi.post("/leads/", {
        name: leadForm.name.trim(),
        phone: leadForm.phone.trim(),
        email: leadForm.email.trim(),
        stream_interest: `College — ${data?.name || ""}${leadForm.interest ? ` (${leadForm.interest})` : ""}`,
      });
      setLeadStatus("Thank you! A counsellor will call you back shortly.");
      setLeadForm({ name: "", phone: "", email: "", interest: "" });
    } catch {
      setLeadStatus("Could not submit right now. Please try again.");
    } finally {
      setLeadLoading(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.name.trim() || !claimForm.email.trim() || claimForm.phone.replace(/\D/g, "").length < 10) {
      setClaimStatus("Please fill in your name, official email, and 10-digit phone number.");
      return;
    }
    try {
      await aqApi.post("/leads/", {
        name: claimForm.name.trim(),
        phone: claimForm.phone.trim(),
        email: claimForm.email.trim(),
        stream_interest: `CLAIM PROFILE — ${data?.name || slug} (${claimForm.designation || "Representative"})`,
      });
    } catch {
      // fallback message still confirms request
    }
    setClaimStatus("Claim request submitted! Our verification team will contact you within 24–48 hours.");
    setClaimForm({ name: "", designation: "", email: "", phone: "" });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAuthToken();
    if (!token) {
      redirectToLogin();
      return;
    }
    if (!reviewForm.comment.trim()) {
      setReviewStatus("Please enter your review.");
      return;
    }
    try {
      const res = await aqApi.post(
        "/portal/reviews/",
        {
          schoolId: data?.id || null,
          slug,
          institutionName: data?.name || slug,
          institutionKind: "college",
          rating: reviewForm.rating,
          text: reviewForm.comment.trim(),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReviewForm((prev) => ({ ...prev, comment: "", rating: 5 }));
      setReviewStatus(
        res.data?.message ||
          "Thank you! Your review has been sent to Super Admin for approval and will appear on the website once approved."
      );
    } catch (err: any) {
      if (err?.response?.status === 401) {
        redirectToLogin();
        return;
      }
      setReviewStatus(err?.response?.data?.error || "Could not submit review right now.");
    }
  };

  if (loading) {
    return <ProEduServLoader label="Loading..." />;
  }

  if (error || !data) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-red-600 font-semibold">{error || "Profile not found"}</p>
        <Link href="/" className="px-5 py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold">
          ← Back Home
        </Link>
      </div>
    );
  }

  const displayName = cleanVal(data.popular_name) || cleanVal(data.name) || "College";
  const nameWords = displayName.split(/\s+/).filter(Boolean);
  const nameLead = nameWords.length > 1 ? nameWords.slice(0, -1).join(" ") : displayName;
  const nameTail = nameWords.length > 1 ? nameWords[nameWords.length - 1] : "";

  const initials = nameWords
    .slice(0, 3)
    .map((w: string) => w[0])
    .join("")
    .toUpperCase();

  const logoImg = resolveMediaOriginUrl(
    cleanVal(data.logo) ||
    cleanVal(data.logo_url) ||
    cleanVal(data.images?.find((img: any) => img.kind === "logo")?.image) ||
    cleanVal(data.images?.find((img: any) => img.kind === "logo")?.url)
  );

  const coverImg = resolveMediaOriginUrl(
    cleanVal(data.cover_image) ||
    cleanVal(data.cover_image_url) ||
    cleanVal(data.images?.find((img: any) => img.kind === "cover")?.image) ||
    cleanVal(data.images?.find((img: any) => img.kind === "cover")?.url) ||
    cleanVal(data.images?.find((img: any) => img.kind !== "logo")?.image) ||
    cleanVal(data.images?.find((img: any) => img.kind !== "logo")?.url)
  );

  const topStats: { label: string; value: string; highlight?: boolean }[] = [];
  if (data.rankings?.length > 0) {
    const r0 = data.rankings[0];
    topStats.push({ label: `${r0.agency} ${cleanVal(r0.category)}`.trim(), value: `#${r0.rank}` });
  }
  if (data.highest_package_lpa)
    topStats.push({ label: "Highest Package", value: `₹${data.highest_package_lpa} LPA`, highlight: true });
  if (data.average_package_lpa)
    topStats.push({ label: "Average Package", value: `₹${data.average_package_lpa} LPA`, highlight: true });
  if (topStats.length < 3 && data.placement_percent)
    topStats.push({ label: "Placement Rate", value: `${data.placement_percent}%`, highlight: true });
  if (topStats.length < 3 && data.established_year)
    topStats.push({ label: "Established", value: String(data.established_year) });

  const courseLevels = [
    "All",
    ...Array.from(new Set<string>(effectiveCourses.map((c: any) => cleanVal(c.level)).filter(Boolean))),
  ];
  const filteredCourses = effectiveCourses.filter(
    (c: any) => courseLevel === "All" || (c.level || "").toLowerCase() === courseLevel.toLowerCase()
  );

  const filteredCutoffs = (data.cutoffs || []).filter((ct: any) => {
    if (!cutoffQuery.trim()) return true;
    const q = cutoffQuery.toLowerCase();
    return `${ct.course || ""} ${ct.exam || ""} ${ct.category || ""} ${ct.source_table || ""}`.toLowerCase().includes(q);
  });

  const eyebrowText = [
    cleanVal(data.ownership),
    cleanVal(data.institution_type),
    data.established_year ? `Est. ${data.established_year}` : "",
    ...(data.accreditation || []).map((a: any) => cleanVal(a)).filter(Boolean).slice(0, 3),
  ]
    .filter(Boolean)
    .join(" · ");

  const rawDesc = cleanVal(data.description).replace(/\s+/g, " ");
  const shortDesc = rawDesc
    ? rawDesc.length > 185
      ? `${rawDesc.slice(0, 185).trim()}…`
      : rawDesc
    : `${cleanVal(data.ownership) || "Leading"} ${cleanVal(data.institution_type) || "institution"} in ${[cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ")}${data.established_year ? `, established in ${data.established_year}` : ""}.`;

  const brochureUrl = cleanVal(data.documents?.[0]?.file) || cleanVal(data.documents?.[0]?.url);

  const existingReviews = Array.isArray(data.reviews) ? data.reviews : [];
  const allReviews = [...userReviews, ...existingReviews];

  const jumpSections = [
    { id: "sec-about", label: "About", show: Boolean(cleanVal(data.description)) },
    { id: "sec-highlights", label: "Highlights", show: Boolean(data.highlights?.length) },
    { id: "sec-courses", label: "Courses", show: coursesByDegree.length > 0 },
    { id: "sec-fees", label: "Fees", show: feeSections.hasAny },
    { id: "sec-admission", label: "Admissions", show: Boolean(data.entrance_exams?.length || data.important_dates?.length) },
    { id: "sec-cutoffs", label: "Cutoffs", show: Boolean(data.cutoffs?.length) },
    {
      id: "sec-placements",
      label: "Placements",
      show: Boolean(
        data.placements?.length ||
          data.recruiters?.length ||
          data.highest_package_lpa ||
          data.average_package_lpa ||
          data.median_package_lpa ||
          data.placement_percent
      ),
    },
    { id: "sec-rankings", label: "Rankings", show: Boolean(data.rankings?.length) },
    { id: "sec-scholarships", label: "Scholarships", show: Boolean(data.scholarships?.length) },
    { id: "sec-facilities", label: "Facilities", show: classifiedFacilities.length > 0 },
    { id: "sec-gallery", label: "Gallery", show: Boolean(data.images?.length) },
    { id: "sec-location", label: "Location", show: Boolean(cleanVal(data.address) || cleanVal(data.website)) },
    { id: "sec-faqs", label: "FAQs", show: true },
    { id: "sec-reviews", label: "Reviews", show: true },
  ].filter((s) => s.show);

  const facilityCategoryIcon = (k: FacilityCategoryKey) => {
    if (k === "academic") return <BookOpen className="w-4 h-4" />;
    if (k === "hostel") return <Utensils className="w-4 h-4" />;
    if (k === "sports") return <Dumbbell className="w-4 h-4" />;
    if (k === "infra") return <Building2 className="w-4 h-4" />;
    return <Sparkles className="w-4 h-4" />;
  };

  const facilityDetailNotes = (data.facilities || []).filter(
    (fac: any) =>
      String(fac.facility || "").trim().length > 45 ||
      (fac.description && fac.description.trim().toLowerCase() !== String(fac.facility || "").trim().toLowerCase())
  );

  return (
    <div className="min-h-screen bg-surface pb-16">
      {/* FULL-SCREEN EDGE-TO-EDGE HERO BANNER WITH EXACT CURVE & ORANGE ACCENT LINE */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#35115c] via-[#451773] to-[#260b45] text-white shadow-xl lg:min-h-[calc(100vh-175px)] flex flex-col justify-center">
        {/* SVG ClipPath for smooth quadratic arc on the right image */}
        <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
          <defs>
            <clipPath id="aq-hero-arc-clip" clipPathUnits="objectBoundingBox">
              <path d="M 0.24 0 Q -0.04 0.50 0.24 1 L 1 1 L 1 0 Z" />
            </clipPath>
          </defs>
        </svg>

        {/* Right Full-Bleed Curved Cover Image + Exact Orange Crescent Arc */}
        <div className="relative lg:absolute lg:inset-y-0 lg:right-0 lg:w-[60%] h-72 sm:h-96 lg:h-full group">
          {/* Exact Orange Curve Line touching arc at y=8% & y=92% and bowing cleanly on purple side */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-20"
          >
            <defs>
              <linearGradient id="aq-hero-arc-stroke" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fc6a1f" stopOpacity="0" />
                <stop offset="12%" stopColor="#fc6a1f" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#ff7b29" stopOpacity="1" />
                <stop offset="88%" stopColor="#fc6a1f" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#fc6a1f" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 19.9 8 Q -7 50 19.9 92"
              fill="none"
              stroke="url(#aq-hero-arc-stroke)"
              strokeWidth="2.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Animated Glow Behind Curve Edge */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute -left-8 inset-y-0 w-32 bg-gradient-to-r from-[#fc6a1f]/35 to-transparent blur-2xl opacity-80 group-hover:opacity-100 animate-pulse pointer-events-none z-10"
          />

          <div className="relative w-full h-full overflow-hidden lg:[clip-path:url(#aq-hero-arc-clip)] bg-[#240d3a]">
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

            {/* Subtle Edge Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15 pointer-events-none" />

            {/* Bottom-Right White Square Logo Badge */}
            <div className="absolute bottom-5 right-5 sm:right-10 z-20 w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white shadow-2xl border border-white/60 overflow-hidden flex items-center justify-center p-1.5">
              {logoImg && !logoFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoImg}
                  alt={`${data.name} logo`}
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="font-serif text-lg font-bold text-[#35115c]">{initials || "PE"}</span>
              )}
            </div>
          </div>

          {/* Far-Right Vertical Eyebrow Metadata Strip */}
          {eyebrowText && (
            <div className="hidden xl:flex items-center justify-center px-2.5 py-5 absolute right-0 inset-y-0 z-20 bg-[#260b45]/60 backdrop-blur-xs text-[10px] font-medium tracking-widest text-white/80 [writing-mode:vertical-rl]">
              {eyebrowText}
            </div>
          )}
        </div>

        {/* Left Content Container */}
        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 py-10 sm:py-12 lg:py-12">
          <div className="lg:w-[46%] space-y-6 min-w-0">
            <div className="flex items-center gap-3 text-sm text-white/85">
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Go back"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <Link href="/" className="hover:text-white transition">
                Institutes
              </Link>
              <span className="text-white/50">›</span>
              <span className="font-semibold text-white truncate">{displayName}</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.06] tracking-tight">
              <span className="text-white">{nameLead}</span>
              {nameTail && (
                <>
                  {" "}
                  <span className="text-[#ff7b29] block sm:inline">{nameTail}.</span>
                </>
              )}
            </h1>

            <div className="flex flex-wrap items-center gap-3.5 text-sm">
              {data.rating && (
                <span className="px-3.5 py-1.5 rounded-full bg-[#fc6a1f] text-white font-bold shadow-xs">
                  {Number(data.rating).toFixed(1)} ★
                </span>
              )}
              {(cleanVal(data.city) || cleanVal(data.state)) && (
                <span className="inline-flex items-center gap-1.5 text-white/95 font-medium">
                  <MapPin className="w-4 h-4 text-[#ff9a55]" />
                  {[cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ")}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 text-white/80">
                <Eye className="w-4 h-4 text-[#ff9a55]" />
                <span>· {viewCount.toLocaleString("en-IN")} views</span>
              </span>
            </div>

            <p className="text-sm sm:text-base lg:text-[17px] text-white/85 leading-relaxed max-w-xl">{shortDesc}</p>

            {topStats.length > 0 && (
              <div className="flex flex-wrap gap-8 pt-2">
                {topStats.slice(0, 3).map((s) => (
                  <div key={s.label} className="min-w-[110px]">
                    <small className="block text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white/70">
                      {s.label}
                    </small>
                    <b
                      className={`font-serif text-2xl sm:text-3xl font-extrabold block mt-1 ${
                        s.highlight ? "text-[#ff7b29]" : "text-white"
                      }`}
                    >
                      {s.value}
                    </b>
                  </div>
                ))}
              </div>
            )}

            {(() => {
              const secs = Array.isArray(data?.sections)
                ? data.sections.map((s: any) => String(s).toLowerCase())
                : [];
              const itype = String(data?.institution_type || "").toLowerCase();
              const helplineCat: "boarding" | "management" | "engineering" =
                itype.includes("school") ||
                (secs.includes("boarding") && !secs.includes("engineering") && !secs.includes("management"))
                  ? "boarding"
                  : (secs.includes("management") && !secs.includes("engineering")) ||
                      (!secs.includes("engineering") &&
                        (itype.includes("management") || itype.includes("mba") || itype.includes("pgdm") || itype.includes("business")))
                    ? "management"
                    : "engineering";
              const collegeHelpline = cms.categoryHelplines?.[helplineCat] || DEFAULT_CATEGORY_HELPLINES[helplineCat];
              const resolvedHeroPhone =
                cleanVal(collegeHelpline?.phone) ||
                cleanVal(
                  helplineCat === "boarding"
                    ? contact?.boarding_phone
                    : helplineCat === "management"
                    ? contact?.management_phone
                    : contact?.engineering_phone
                ) ||
                cleanVal(contact?.support_phone) ||
                DEFAULT_CATEGORY_HELPLINES[helplineCat].phone;
              const collegeTelHref = toTelHref(resolvedHeroPhone);
              return (
                <>
            {/* ACTION BUTTONS INSIDE HERO (Enquire, Call, Shortlist, Compare) */}
            <div className="flex flex-wrap items-center gap-3.5 pt-3">
              <button
                type="button"
                onClick={() => {
                  const instKind: "college" | "boarding_school" =
                    String(data?.institution_type || "").toLowerCase().includes("school") ||
                    (Array.isArray(data?.sections) &&
                      data.sections.some((s: string) => String(s).toLowerCase().includes("boarding")))
                      ? "boarding_school"
                      : "college";
                  const courseNames = effectiveCourses
                    .map((c: any) =>
                      String(
                        c.display_name ||
                          (c.specialization ? `${c.degree} — ${c.specialization}` : c.degree) ||
                          ""
                      ).trim()
                    )
                    .filter(Boolean);
                  const schoolGrades =
                    instKind === "boarding_school" && data?.grades_offered
                      ? [String(data.grades_offered)]
                      : [];
                  window.dispatchEvent(
                    new CustomEvent("proeduserv-enquire", {
                      detail: {
                        schoolName: data?.name || "Selected Institution",
                        schoolId: data?.id,
                        city: data?.city || "",
                        kind: instKind,
                        options: instKind === "boarding_school" ? schoolGrades : courseNames,
                      },
                    })
                  );
                }}
                className="px-7 py-3.5 rounded-full text-sm font-bold bg-[#fc6a1f] hover:bg-[#e55a12] text-white shadow-lg transition cursor-pointer"
              >
                Enquire Now
              </button>
              <button
                type="button"
                aria-pressed={shortlisted}
                onClick={toggleShortlist}
                className={`px-6 py-3.5 rounded-full text-sm font-bold border transition cursor-pointer ${
                  shortlisted
                    ? "bg-white text-[#35115c] border-white"
                    : "bg-white/15 text-white border-white/30 hover:bg-white/25"
                }`}
              >
                {shortlisted ? "♥ Shortlisted" : "♡ Shortlist"}
              </button>
              <a
                href={collegeTelHref}
                className="px-6 py-3.5 rounded-full text-sm font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg transition inline-flex items-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>{collegeHelpline.callButtonText || "Call Admission Desk"} • {collegeHelpline.phone}</span>
              </a>
              <Link
                href="/compare"
                className="px-6 py-3.5 rounded-full text-sm font-bold bg-white/15 text-white border border-white/30 hover:bg-white/25 transition"
              >
                Compare
              </Link>
            </div>
                </>
              );
            })()}
          </div>
        </div>
      </section>

      {/* STICKY SECTION JUMP-NAV */}
      {jumpSections.length > 1 && (
        <nav
          className="sticky top-16 md:top-20 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-y border-primary-container/10 shadow-sm"
          aria-label="Profile sections"
        >
          <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center gap-2 overflow-x-auto no-scrollbar py-2.5">
            {jumpSections.map((s) => (
              <button
                key={s.id}
                type="button"
                data-jump-id={s.id}
                onClick={() => jumpTo(s.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeJump === s.id
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      {/* MAIN CONTINUOUS LAYOUT + RIGHT SIDEBAR (Boarding School Profile Style) */}
      <div className="max-w-7xl mx-auto w-full px-4 md:px-6 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT CONTINUOUS SECTIONS IN EXACT REQUESTED ORDER */}
          <main className="lg:col-span-8 space-y-10 min-w-0">
            {/* 1. ABOUT */}
            {cleanVal(data.description) && (
              <section
                id="sec-about"
                className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 border-l-4 border-l-secondary shadow-sm scroll-mt-36 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                      Institution Profile
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                      About {displayName}
                    </h2>
                  </div>
                  {cleanVal(data.affiliation) && (
                    <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-surface-container-low text-primary">
                      {data.affiliation}
                    </span>
                  )}
                </div>
                <p className="text-on-surface-variant text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                  {showFullAbout || data.description.length <= 360
                    ? data.description
                    : `${data.description.slice(0, 360).trim()}…`}
                </p>
                {data.description.length > 360 && (
                  <button
                    type="button"
                    onClick={() => setShowFullAbout((v) => !v)}
                    className="text-xs font-bold text-[#fc6a1f] hover:underline cursor-pointer"
                  >
                    {showFullAbout ? "Show Less ▴" : "Read More ▾"}
                  </button>
                )}
              </section>
            )}

            {/* 2. KEY HIGHLIGHTS */}
            {data.highlights?.length > 0 && (
              <section
                id="sec-highlights"
                className="scroll-mt-36 bg-gradient-to-br from-surface-container-lowest to-surface-container-low rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm space-y-5"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                    At a Glance
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                    Key Highlights of {displayName}
                  </h2>
                </div>
                {(() => {
                  const longItems = data.highlights.filter(
                    (h: any) => String(h.value || "").length > 42 || String(h.value || "").split(",").length >= 4
                  );
                  const shortItems = data.highlights.filter(
                    (h: any) => !(String(h.value || "").length > 42 || String(h.value || "").split(",").length >= 4)
                  );
                  return (
                    <div className="space-y-4">
                      {shortItems.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {shortItems.map((h: any) => (
                            <div
                              key={h.id}
                              className="p-4 rounded-2xl bg-white border border-primary-container/10 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between min-h-[88px]"
                            >
                              <span className="text-[11px] font-bold uppercase tracking-wider text-outline block">
                                {String(h.label || "").replace(/_/g, " ")}
                              </span>
                              <span className="font-bold text-primary text-base mt-1.5 block leading-snug">
                                {h.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {longItems.map((h: any) => (
                        <div
                          key={h.id}
                          className="p-4 sm:p-5 rounded-2xl bg-white border border-primary-container/10 shadow-xs space-y-2.5"
                        >
                          <span className="text-[11px] font-bold uppercase tracking-wider text-outline block">
                            {String(h.label || "").replace(/_/g, " ")}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {String(h.value || "")
                              .split(",")
                              .map((part: string) => part.trim())
                              .filter(Boolean)
                              .map((part: string, idx: number) => (
                                <span
                                  key={idx}
                                  className="px-3 py-1 rounded-full bg-surface-container-low border border-primary-container/15 text-xs sm:text-sm font-semibold text-primary"
                                >
                                  {part}
                                </span>
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </section>
            )}

            {/* 3. SPECIALTIES & KEY STRENGTHS */}
            {data.specialties?.length > 0 && (
              <section
                id="sec-specialties"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                      Core Strengths
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                      Specialties &amp; Key Strengths
                    </h2>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-secondary-fixed text-secondary">
                    {data.specialties.length} highlights
                  </span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {(showAllSpecialties ? data.specialties : data.specialties.slice(0, 9)).map((s: string, i: number) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-low border border-primary-container/10 text-xs font-medium text-primary"
                    >
                      <Check className="w-3.5 h-3.5 text-[#fc6a1f] shrink-0" />
                      <span>{s}</span>
                    </span>
                  ))}
                </div>
                {data.specialties.length > 9 && (
                  <button
                    type="button"
                    onClick={() => setShowAllSpecialties((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low border border-primary-container/20 text-primary text-xs font-bold hover:bg-surface-container cursor-pointer"
                  >
                    {showAllSpecialties ? "Show Less ▴" : `Show More (+${data.specialties.length - 9}) ▾`}
                  </button>
                )}
              </section>
            )}

            {/* 4. COURSES & ELIGIBILITY */}
            {coursesByDegree.length > 0 && (
              <section
                id="sec-courses"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                      Academic Programmes
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                      Courses &amp; Eligibility of {displayName} ({filteredCourses.length})
                    </h2>
                    <p className="text-sm text-on-surface-variant mt-1">
                      Degree-wise intake, eligibility, entrance exams, and tuition fee.
                    </p>
                  </div>
                  {courseLevels.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {courseLevels.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setCourseLevel(lvl)}
                          className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border transition cursor-pointer ${
                            courseLevel === lvl
                              ? "bg-[#35115c] border-[#35115c] text-white"
                              : "bg-surface-container-low border-primary-container/15 text-on-surface-variant hover:text-primary"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-5">
                  {coursesByDegree.map(([degreeName, degreeRows]) => {
                    const hasIntake = degreeRows.some((c: any) => c.seats != null && String(c.seats).trim() !== "");
                    const colCount = hasIntake ? 5 : 4;
                    return (
                      <div key={degreeName} className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-serif text-base md:text-lg font-bold text-primary flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-[#fc6a1f]" />
                            <span>{degreeName} Programmes ({degreeRows.length})</span>
                          </h3>
                          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-secondary-fixed text-secondary font-bold">
                            {degreeName}
                          </span>
                        </div>
                        {/* Mobile Clean List View (No Cramped Boxed Table) */}
                        <div className="md:hidden divide-y divide-primary-container/15 border-y border-primary-container/15">
                          {degreeRows.map((c: any) => (
                            <div key={c.id} className="py-3.5 space-y-2">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="font-bold text-sm text-primary leading-snug">
                                    {cleanVal(c.display_name) || `${cleanVal(c.degree)} ${cleanVal(c.specialization)}`.trim()}
                                  </p>
                                  {cleanVal(c.level) && (
                                    <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-primary uppercase">
                                      {c.level}
                                    </span>
                                  )}
                                </div>
                                <span className="text-xs font-extrabold text-[#fc6a1f] whitespace-nowrap shrink-0">
                                  {cleanVal(c.fee_raw_text) || (c.fee_min_inr ? inr(c.fee_min_inr) : "On request")}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                                {cleanVal(c.duration) && <span>Duration: <strong className="text-primary">{c.duration}</strong></span>}
                                {hasIntake && c.seats != null && <span>Intake: <strong className="text-primary">{c.seats}</strong></span>}
                                {(c.exams_accepted || []).length > 0 && <span>Exams: <strong className="text-primary">{c.exams_accepted.join(", ")}</strong></span>}
                              </div>
                              {cleanVal(c.eligibility) && (
                                <p className="text-xs text-[#3a2550] bg-[#f5effc] rounded-xl px-3 py-2 leading-relaxed">
                                  <strong className="text-[#35115c] uppercase text-[10px] mr-1.5">Eligibility:</strong>
                                  {c.eligibility}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto border border-primary-container/20 rounded-2xl shadow-xs">
                          <table className="w-full border-collapse text-sm sm:text-[15px]">
                            <thead>
                              <tr className="bg-[#35115c] text-white text-xs uppercase tracking-wider">
                                <th className="py-3 px-4 text-left">Programme / Specialization</th>
                                <th className="py-3 px-4 text-left">Duration</th>
                                {hasIntake && <th className="py-3 px-4 text-center">Intake</th>}
                                <th className="py-3 px-4 text-left">Exams Accepted</th>
                                <th className="py-3 px-4 text-right">Tuition Fee</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white">
                              {degreeRows.map((c: any) => (
                                <React.Fragment key={c.id}>
                                  <tr className="bg-white hover:bg-purple-50/40 transition-colors border-t border-primary-container/15">
                                    <td className="py-3.5 px-4 font-bold text-primary">
                                      <div>{cleanVal(c.display_name) || `${cleanVal(c.degree)} ${cleanVal(c.specialization)}`.trim()}</div>
                                      {cleanVal(c.level) && (
                                        <span className="inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-primary uppercase">
                                          {c.level}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">
                                      {cleanVal(c.duration) || "—"}
                                    </td>
                                    {hasIntake && (
                                      <td className="py-3.5 px-4 text-center text-on-surface font-semibold tabular-nums">
                                        {c.seats ?? "—"}
                                      </td>
                                    )}
                                    <td className="py-3.5 px-4 text-on-surface-variant">
                                      {(c.exams_accepted || []).length > 0 ? c.exams_accepted.join(", ") : "—"}
                                    </td>
                                    <td className="py-3.5 px-4 text-right font-bold text-[#fc6a1f] whitespace-nowrap tabular-nums">
                                      {cleanVal(c.fee_raw_text) || (c.fee_min_inr ? inr(c.fee_min_inr) : "On request")}
                                    </td>
                                  </tr>
                                  {cleanVal(c.eligibility) && (
                                    <tr className="bg-[#f5effc] border-b-2 border-primary-container/20">
                                      <td colSpan={colCount} className="py-2.5 px-4 text-xs sm:text-sm text-[#3a2550] leading-relaxed">
                                        <span className="inline-block font-bold text-[#35115c] bg-white px-2 py-0.5 rounded-md border border-primary-container/15 mr-2 text-[11px] uppercase tracking-wide">
                                          Eligibility
                                        </span>
                                        {c.eligibility}
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 5. TUITION FEE STRUCTURE */}
            {feeSections.hasAny && (
              <section
                id="sec-fees"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-6"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Fee Breakdown</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Tuition Fee Structure of {displayName}</h2>
                </div>

                {feeSections.degreeTuitionGroups.map(([degreeName, rows]) => (
                  <div key={degreeName} className="space-y-2.5">
                    <h3 className="font-serif text-lg font-bold text-primary">{degreeName} Tuition Fees</h3>
                    <div className="overflow-x-auto border border-primary-container/15 rounded-2xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-surface-container text-primary text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Programme / Specialization</th>
                            <th className="py-2.5 px-3.5 text-left">Category</th>
                            <th className="py-2.5 px-3.5 text-left">Duration / Period</th>
                            <th className="py-2.5 px-3.5 text-right">Annual Fee</th>
                            <th className="py-2.5 px-3.5 text-right">Total / Published Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-primary-container/10 bg-white">
                          {rows.map((f: any) => (
                            <tr key={f.id} className="hover:bg-surface-container-low/50">
                              <td className="py-2.5 px-3.5 font-medium text-primary">{f.label}</td>
                              <td className="py-2.5 px-3.5 text-on-surface-variant">{cleanVal(f.category) || "All"}</td>
                              <td className="py-2.5 px-3.5 text-on-surface-variant">
                                {[f.duration_years ? `${f.duration_years} yrs` : null, f.period?.replace(/_/g, " ")]
                                  .filter(Boolean)
                                  .join(" · ") || "—"}
                              </td>
                              <td className="py-2.5 px-3.5 text-right tabular-nums text-primary">
                                {inr(f.annual_fee_min_inr || f.amount_min_inr)}
                              </td>
                              <td className="py-2.5 px-3.5 text-right text-[#fc6a1f] font-bold tabular-nums">
                                {cleanVal(f.raw_text) || inr(f.total_fee_min_inr || f.amount_max_inr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {feeSections.extraFeeTables.map((tbl) => (
                  <div key={tbl.key} className="space-y-2.5">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-primary">{tbl.title}</h3>
                      <p className="text-sm text-on-surface-variant">{tbl.subtitle}</p>
                    </div>
                    <div className="overflow-x-auto border border-primary-container/15 rounded-2xl">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="bg-surface-container text-primary text-[11px] uppercase tracking-wider">
                            <th className="py-2.5 px-3.5 text-left">Fee Component</th>
                            <th className="py-2.5 px-3.5 text-left">Category</th>
                            <th className="py-2.5 px-3.5 text-left">Period</th>
                            <th className="py-2.5 px-3.5 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-primary-container/10 bg-white">
                          {tbl.rows.map((f: any) => (
                            <tr key={f.id} className="hover:bg-surface-container-low/50">
                              <td className="py-2.5 px-3.5 font-medium text-primary">{cleanVal(f.label) || tbl.title}</td>
                              <td className="py-2.5 px-3.5 text-on-surface-variant">{cleanVal(f.category) || "All"}</td>
                              <td className="py-2.5 px-3.5 text-on-surface-variant capitalize">
                                {[f.duration_years ? `${f.duration_years} yrs` : null, f.period?.replace(/_/g, " ")]
                                  .filter(Boolean)
                                  .join(" · ") || "—"}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-bold text-[#fc6a1f] tabular-nums">
                                {cleanVal(f.raw_text) || inr(f.annual_fee_min_inr || f.amount_min_inr || f.total_fee_min_inr)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* 6. ADMISSION SECTION (ENTRANCE EXAMS ACCEPTED + IMPORTANT DATES WITH "MORE" TOGGLES) */}
            {(data.entrance_exams?.length > 0 || data.important_dates?.length > 0) && (
              <section
                id="sec-admission"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-7"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Admissions</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Admission Process &amp; Schedule of {displayName}</h2>
                </div>

                {data.entrance_exams?.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-base font-bold text-primary">
                        Entrance Exams Accepted ({data.entrance_exams.length})
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(showAllExams ? data.entrance_exams : data.entrance_exams.slice(0, 6)).map((ex: any) => (
                        <div
                          key={ex.id}
                          className="rounded-2xl bg-surface-container-low/80 border border-primary-container/15 p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-primary truncate">{ex.exam}</div>
                            <div className="text-xs text-on-surface-variant truncate">
                              {cleanVal(ex.event) || "Admission / Selection"}
                            </div>
                          </div>
                          {cleanVal(ex.date_text) && (
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-[#fc6a1f] border border-primary-container/10 shrink-0">
                              {ex.date_text}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                    {data.entrance_exams.length > 6 && (
                      <button
                        type="button"
                        onClick={() => setShowAllExams((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low border border-primary-container/20 text-primary text-xs font-bold hover:bg-surface-container cursor-pointer"
                      >
                        {showAllExams
                          ? "Show Less ▴"
                          : `Show More Exams (+${data.entrance_exams.length - 6}) ▾`}
                      </button>
                    )}
                  </div>
                )}

                {data.important_dates?.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-primary-container/10">
                    <h3 className="font-serif text-base font-bold text-primary flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#fc6a1f]" />
                      <span>Important Admission Dates ({data.important_dates.length})</span>
                    </h3>
                    <div className="relative pl-5 border-l-2 border-primary-container/20 space-y-3">
                      {(showAllDates ? data.important_dates : data.important_dates.slice(0, 5)).map((dt: any) => (
                        <div
                          key={dt.id}
                          className="relative rounded-2xl bg-surface-container-low/70 border border-primary-container/10 p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <span className="absolute -left-[25px] top-4 w-3 h-3 rounded-full bg-[#fc6a1f] ring-4 ring-white" />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-primary">{dt.event}</div>
                            <div className="text-xs text-on-surface-variant">
                              {[cleanVal(dt.course), cleanVal(dt.exam)].filter(Boolean).join(" · ") || "All Programmes"}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-bold text-primary">{cleanVal(dt.date_text) || "—"}</span>
                            <span className="px-2.5 py-0.5 text-[11px] rounded-full bg-secondary-fixed text-secondary font-semibold capitalize">
                              {cleanVal(dt.status) || "upcoming"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {data.important_dates.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setShowAllDates((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-container-low border border-primary-container/20 text-primary text-xs font-bold hover:bg-surface-container cursor-pointer"
                      >
                        {showAllDates
                          ? "Show Less ▴"
                          : `Show More Dates (+${data.important_dates.length - 5}) ▾`}
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* MIDDLE PROFILE COUNSELLOR BANNER -> Super Admin Counselling Leads */}
            {(() => {
              const secArr = Array.isArray(data.sections) ? data.sections.map((x: any) => String(x).toLowerCase()) : [];
              const itype = String(data?.institution_type || "").toLowerCase();
              const refLower =
                typeof window !== "undefined"
                  ? `${window.location.search} ${document.referrer || ""}`.toLowerCase()
                  : "";
              let helplineCat: "boarding" | "management" | "engineering" =
                itype.includes("school") ||
                (secArr.some((s: string) => s.includes("boarding") || s.includes("school")) &&
                  !secArr.some((s: string) => s.includes("engineering") || s.includes("management")))
                  ? "boarding"
                  : secArr.some((s: string) => s.includes("management") || s.includes("mba") || s.includes("pgdm")) &&
                    !secArr.some((s: string) => s.includes("engineering"))
                  ? "management"
                  : "engineering";
              if (refLower.includes("management-college") || refLower.includes("category=management")) {
                helplineCat = "management";
              } else if (refLower.includes("engineering-college") || refLower.includes("category=engineering")) {
                helplineCat = "engineering";
              } else if (refLower.includes("boarding-school") || refLower.includes("category=boarding")) {
                helplineCat = "boarding";
              }
              const hl = cms.categoryHelplines?.[helplineCat] || DEFAULT_CATEGORY_HELPLINES[helplineCat];
              const hlPhone =
                cleanVal(hl?.phone) ||
                cleanVal(
                  helplineCat === "boarding"
                    ? contact?.boarding_phone
                    : helplineCat === "management"
                    ? contact?.management_phone
                    : contact?.engineering_phone
                ) ||
                cleanVal(contact?.support_phone) ||
                DEFAULT_CATEGORY_HELPLINES[helplineCat].phone;
              const courseOpts = effectiveCourses
                .map((c: any) => cleanVal(c.display_name || c.degree))
                .filter(Boolean);
              return (
                <ProfileCounsellorBanner
                  kind={helplineCat === "boarding" ? "boarding_school" : "college"}
                  category={helplineCat}
                  instituteName={displayName}
                  instituteId={data.id}
                  city={cleanVal(data.city)}
                  state={cleanVal(data.state)}
                  helplinePhone={hlPhone}
                  options={Array.from(new Set<string>(courseOpts)).slice(0, 12)}
                />
              );
            })()}

            {/* 7. CUTOFFS (WITH "MORE" TOGGLE WHEN ROWS > 6) */}
            {data.cutoffs?.length > 0 && (() => {
              const deduped = Array.from(
                new Map<string, any>(
                  filteredCutoffs.map((ct: any) => [
                    `${ct.course}|${ct.exam}|${ct.year}|${ct.round}|${ct.category}|${ct.opening_rank}|${ct.closing_rank}`,
                    ct,
                  ])
                ).values()
              );
              const byExamYear: Record<string, any[]> = {};
              for (const ct of deduped) {
                const examLabel = ct.exam && ct.exam.toLowerCase() !== "general" ? ct.exam : ct.source_table || "General";
                const groupKey = [examLabel, ct.year].filter(Boolean).join(" · ");
                if (!byExamYear[groupKey]) byExamYear[groupKey] = [];
                byExamYear[groupKey].push(ct);
              }
              return (
                <section
                  id="sec-cutoffs"
                  className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Merit &amp; Ranks</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Cutoffs of {displayName} ({deduped.length})</h2>
                </div>
                    <span className="text-xs text-outline">Grouped by Exam &amp; Year</span>
                  </div>
                  <input
                    value={cutoffQuery}
                    onChange={(e) => setCutoffQuery(e.target.value)}
                    placeholder="Search a branch, exam, or category..."
                    aria-label="Search cutoff"
                    className="w-full h-10 px-4 text-sm text-primary bg-surface-container-low border border-primary-container/20 rounded-xl outline-none focus:border-[#35115c]"
                  />

                  <div className="space-y-5">
                    {Object.entries(byExamYear).map(([groupTitle, rows]) => {
                      const isScholarship =
                        groupTitle.toLowerCase().includes("scholarship") ||
                        rows.every((r: any) => /^\d+%/.test(String(r.course || "").trim()));
                      const hasRound = !isScholarship && rows.some((r: any) => r.round && String(r.round).trim() !== "—");
                      const hasOpening = !isScholarship && rows.some((r: any) => r.opening_rank != null);
                      const hasCategory = rows.some((r: any) => r.category || r.quota);
                      const isExpanded = Boolean(expandedCutoffGroups[groupTitle]);
                      const visibleRows = isExpanded ? rows.slice(0, 100) : rows.slice(0, 6);

                      return (
                        <div key={groupTitle} className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-serif text-base font-bold text-primary">
                              {groupTitle} {isScholarship ? "" : "Cutoffs "}({rows.length})
                            </h3>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary-fixed text-secondary font-semibold">
                              {isScholarship ? "Scholarship Criteria" : groupTitle}
                            </span>
                          </div>
                          <div className="overflow-x-auto border border-primary-container/15 rounded-2xl">
                            <table className="w-full border-collapse text-sm">
                              <thead className="bg-[#35115c] text-white">
                                <tr className="text-[11px] uppercase tracking-wider">
                                  <th className="py-2.5 px-3.5 text-left">
                                    {isScholarship ? "Scholarship Waiver" : "Programme / Branch"}
                                  </th>
                                  {hasRound && <th className="py-2.5 px-3.5 text-left">Round</th>}
                                  {hasCategory && (
                                    <th className="py-2.5 px-3.5 text-left">
                                      {isScholarship ? "Eligibility / Category" : "Category / Quota"}
                                    </th>
                                  )}
                                  {hasOpening && <th className="py-2.5 px-3.5 text-right">Opening</th>}
                                  <th className="py-2.5 px-3.5 text-right">
                                    {isScholarship ? "Min. Score / %" : "Closing"}
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-primary-container/10 bg-white">
                                {visibleRows.map((ct: any) => {
                                  const prog =
                                    ct.course && ct.course !== ct.category
                                      ? ct.course
                                      : ct.source_table || ct.metric_label || "General";
                                  return (
                                    <tr key={ct.id} className="hover:bg-surface-container-low/50">
                                      <td className="py-2.5 px-3.5 text-primary font-medium">{prog}</td>
                                      {hasRound && <td className="py-2.5 px-3.5 text-on-surface-variant">{ct.round || "—"}</td>}
                                      {hasCategory && (
                                        <td className="py-2.5 px-3.5 text-on-surface">
                                          {[ct.category, ct.quota].filter(Boolean).join(" · ") || "—"}
                                        </td>
                                      )}
                                      {hasOpening && (
                                        <td className="py-2.5 px-3.5 text-right tabular-nums">{ct.opening_rank ?? "—"}</td>
                                      )}
                                      <td className="py-2.5 px-3.5 text-right tabular-nums text-[#fc6a1f] font-bold">
                                        {ct.closing_rank != null ? (isScholarship ? `${ct.closing_rank}%` : ct.closing_rank) : "—"}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                          {rows.length > 6 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCutoffGroups((prev) => ({ ...prev, [groupTitle]: !prev[groupTitle] }))
                              }
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-container-low border border-primary-container/20 text-primary text-xs font-bold hover:bg-surface-container cursor-pointer"
                            >
                              {isExpanded ? "Show Less ▴" : `Show More Cutoffs (+${rows.length - 6}) ▾`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {/* 8. PLACEMENTS */}
            {(data.highest_package_lpa ||
              data.average_package_lpa ||
              data.median_package_lpa ||
              data.placement_percent ||
              data.placements?.length > 0 ||
              data.recruiters?.length > 0) && (
              <section
                id="sec-placements"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-5"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Career Outcomes</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Placements &amp; Career Outcomes of {displayName}</h2>
                </div>

                {(data.highest_package_lpa ||
                  data.average_package_lpa ||
                  data.median_package_lpa ||
                  data.placement_percent) && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {data.highest_package_lpa && (
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-[#35115c] to-[#4b1a7a] text-white">
                        <small className="block text-[10px] uppercase tracking-wider text-white/75">Highest Package</small>
                        <b className="font-serif text-xl font-bold text-[#ff9a55] tabular-nums">₹{data.highest_package_lpa} LPA</b>
                      </div>
                    )}
                    {data.average_package_lpa && (
                      <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/15">
                        <small className="block text-[10px] uppercase tracking-wider text-outline">Average Package</small>
                        <b className="font-serif text-xl font-bold text-primary tabular-nums">₹{data.average_package_lpa} LPA</b>
                      </div>
                    )}
                    {data.median_package_lpa && (
                      <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/15">
                        <small className="block text-[10px] uppercase tracking-wider text-outline">Median Package</small>
                        <b className="font-serif text-xl font-bold text-primary tabular-nums">₹{data.median_package_lpa} LPA</b>
                      </div>
                    )}
                    {data.placement_percent && (
                      <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/15">
                        <small className="block text-[10px] uppercase tracking-wider text-outline">Placement Rate</small>
                        <b className="font-serif text-xl font-bold text-[#fc6a1f] tabular-nums">{data.placement_percent}%</b>
                      </div>
                    )}
                  </div>
                )}

                {data.placements?.length > 0 && (
                  <div className="overflow-x-auto border border-primary-container/15 rounded-2xl">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-surface-container text-primary text-[11px] uppercase tracking-wider">
                          <th className="py-2.5 px-3.5 text-left">Year</th>
                          <th className="py-2.5 px-3.5 text-left">Course</th>
                          <th className="py-2.5 px-3.5 text-right">Highest</th>
                          <th className="py-2.5 px-3.5 text-right">Average</th>
                          <th className="py-2.5 px-3.5 text-right">Median</th>
                          <th className="py-2.5 px-3.5 text-right">Placed %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-primary-container/10 bg-white">
                        {data.placements.map((p: any) => (
                          <tr key={p.id}>
                            <td className="py-2.5 px-3.5 tabular-nums">{cleanVal(p.year) || "–"}</td>
                            <td className="py-2.5 px-3.5 text-primary font-medium">{cleanVal(p.course) || "Overall"}</td>
                            <td className="py-2.5 px-3.5 text-right tabular-nums text-[#fc6a1f] font-bold">
                              {p.highest_package_lpa ? `₹${p.highest_package_lpa} LPA` : "–"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right tabular-nums">
                              {p.average_package_lpa ? `₹${p.average_package_lpa} LPA` : "–"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right tabular-nums">
                              {p.median_package_lpa ? `₹${p.median_package_lpa} LPA` : "–"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right tabular-nums">
                              {p.placement_percent ? `${p.placement_percent}%` : "–"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {data.recruiters?.length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-primary-container/10">
                    <h3 className="font-serif text-lg font-bold text-primary">Top Recruiters</h3>
                    <div className="flex flex-wrap gap-2.5">
                      {data.recruiters.map((r: any) => (
                        <span
                          key={r.id}
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-low border border-primary-container/10 text-sm font-semibold text-primary hover:border-[#fc6a1f]/40 hover:bg-white hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#fc6a1f] animate-pulse" />
                          <span>{r.company_name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* 9. RANKINGS */}
            {data.rankings?.length > 0 && (
              <section
                id="sec-rankings"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-4"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">National Benchmarks</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Rankings &amp; Recognition of {displayName}</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {data.rankings.map((rk: any) => (
                    <div
                      key={rk.id}
                      className="rounded-2xl bg-surface-container-low/80 border border-primary-container/15 p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-bold text-primary text-sm">{rk.agency}</div>
                        <div className="text-xs text-outline mt-0.5">
                          {[cleanVal(rk.category), rk.year].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                      <b className="font-serif text-2xl font-extrabold text-[#fc6a1f] tabular-nums">#{rk.rank}</b>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 10. SCHOLARSHIPS */}
            {data.scholarships?.length > 0 && (
              <section
                id="sec-scholarships"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-4"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Financial Aid</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Scholarships &amp; Financial Aid of {displayName}</h2>
                </div>
                <div className="space-y-3">
                  {data.scholarships.map((sc: any) => (
                    <div
                      key={sc.id}
                      className="rounded-2xl bg-surface-container-low/70 border border-primary-container/10 p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <b className="text-primary text-sm">{sc.name}</b>
                        {cleanVal(sc.amount_raw) && (
                          <span className="px-3 py-0.5 rounded-full bg-secondary-fixed text-[#fc6a1f] text-xs font-bold">
                            {sc.amount_raw}
                          </span>
                        )}
                      </div>
                      {cleanVal(sc.eligibility) && (
                        <p className="text-xs text-on-surface-variant leading-relaxed">{sc.eligibility}</p>
                      )}
                      {cleanVal(sc.details) && <p className="text-xs text-outline leading-relaxed">{sc.details}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}



            {/* 11. CAMPUS & ENVIRONMENT */}
            {cleanVal(data.campus_description) && (
              <section
                id="sec-campus-env"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-3"
              >
                <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Campus Life</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Campus &amp; Environment of {displayName}</h2>
                </div>
                <p className="text-on-surface-variant text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                  {showFullCampusDesc || data.campus_description.length <= 360
                    ? data.campus_description
                    : `${data.campus_description.slice(0, 360).trim()}…`}
                </p>
                {data.campus_description.length > 360 && (
                  <button
                    type="button"
                    onClick={() => setShowFullCampusDesc((v) => !v)}
                    className="text-xs font-bold text-[#fc6a1f] hover:underline cursor-pointer"
                  >
                    {showFullCampusDesc ? "Show Less ▴" : "Read More ▾"}
                  </button>
                )}
              </section>
            )}

            {/* 12. CAMPUS FACILITIES (CLASSIFIED INTO CLEAN CATEGORIES) */}
            {classifiedFacilities.length > 0 && (
              <section
                id="sec-facilities"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Infrastructure</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Campus Facilities of {displayName}</h2>
                </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-surface-container-low text-primary">
                    {classifiedFacilities.reduce((acc, g) => acc + g.items.length, 0)} facilities across{" "}
                    {classifiedFacilities.length} categories
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {classifiedFacilities.map((grp) => (
                    <div
                      key={grp.key}
                      className="rounded-2xl bg-surface-container-low/75 border border-primary-container/15 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-primary-container/10">
                        <div className="flex items-center gap-2 text-primary font-bold text-sm">
                          <span className="w-7 h-7 rounded-lg bg-[#35115c] text-white flex items-center justify-center shrink-0">
                            {facilityCategoryIcon(grp.key)}
                          </span>
                          <span>{grp.title}</span>
                        </div>
                        <span className="text-[11px] font-bold text-[#fc6a1f]">{grp.items.length}</span>
                      </div>
                      <ul className="space-y-1.5">
                        {grp.items.map((fac: any) => (
                          <li key={fac.id} className="text-xs text-on-surface flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#fc6a1f] shrink-0 mt-0.5" />
                            <span>{fac.facility}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {facilityDetailNotes.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowFacilityDetails((v) => !v)}
                      className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-surface-container-low border border-primary-container/15 text-xs font-bold text-primary cursor-pointer"
                    >
                      <span>View Detailed Facility Notes ({facilityDetailNotes.length})</span>
                      <span className="text-[#fc6a1f]">{showFacilityDetails ? "Hide ▴" : "Expand ▾"}</span>
                    </button>
                    {showFacilityDetails && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 bg-surface-container-low border border-primary-container/10 rounded-xl p-4">
                        {facilityDetailNotes.map((fac: any) => (
                          <div key={`note-${fac.id}`} className="py-1.5 border-b border-primary-container/10 space-y-0.5">
                            <b className="text-xs font-semibold text-primary block">{fac.facility}</b>
                            {cleanVal(fac.description) && (
                              <p className="text-[11px] text-on-surface-variant leading-snug">{fac.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 13. PHOTO GALLERY */}
            {data.images?.length > 0 && (
              <section
                id="sec-gallery"
                className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                  <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">Visual Tour</span>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Photo Gallery of {displayName}</h2>
                </div>
                  <span className="text-xs text-outline">Click any photo to enlarge ({data.images.length})</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {data.images.map((img: any, idx: number) => {
                    const src = resolveMediaOriginUrl(cleanVal(img.image) || cleanVal(img.url));
                    if (!src) return null;
                    return (
                      <button
                        key={img.id || idx}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="group aspect-[4/3] rounded-2xl border border-primary-container/15 overflow-hidden bg-surface-container-low hover:border-[#fc6a1f] transition cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`${data.name} ${img.kind || "campus"}`}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 14. CLAIM THIS INSTITUTION (Homepage Peach Banner Style) */}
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
                      FOR PRINCIPALS, DEANS &amp; REGISTRARS
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1e1230] leading-snug">
                      Are you from {displayName}? Claim this institute.
                    </h2>
                    <p className="text-sm text-[#4f3b33] leading-relaxed max-w-xl">
                      Keep your official courses, audited fee structure, placement highlights, and admission deadlines accurate for prospective students and parents.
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

              {showClaimForm && (
                <form onSubmit={handleClaimSubmit} className="bg-white/90 rounded-2xl p-5 space-y-3 border border-[#f5c7ab]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={claimForm.name}
                      onChange={(e) => setClaimForm({ ...claimForm, name: e.target.value })}
                      placeholder="Your Full Name *"
                      className="h-10 px-3.5 rounded-xl bg-white border border-primary-container/20 text-primary text-sm outline-none focus:border-[#430d6e]"
                    />
                    <input
                      value={claimForm.designation}
                      onChange={(e) => setClaimForm({ ...claimForm, designation: e.target.value })}
                      placeholder="Designation (e.g. Admissions Officer)"
                      className="h-10 px-3.5 rounded-xl bg-white border border-primary-container/20 text-primary text-sm outline-none focus:border-[#430d6e]"
                    />
                    <input
                      type="email"
                      value={claimForm.email}
                      onChange={(e) => setClaimForm({ ...claimForm, email: e.target.value })}
                      placeholder="Official College Email *"
                      className="h-10 px-3.5 rounded-xl bg-white border border-primary-container/20 text-primary text-sm outline-none focus:border-[#430d6e]"
                    />
                    <input
                      value={claimForm.phone}
                      onChange={(e) => setClaimForm({ ...claimForm, phone: e.target.value })}
                      placeholder="Phone Number *"
                      className="h-10 px-3.5 rounded-xl bg-white border border-primary-container/20 text-primary text-sm outline-none focus:border-[#430d6e]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-[#430d6e] hover:bg-[#5b2a86] text-white text-sm font-bold cursor-pointer"
                    >
                      Submit Claim Request →
                    </button>
                    {claimStatus && <span className="text-xs text-[#b8430b] font-semibold">{claimStatus}</span>}
                  </div>
                </form>
              )}
            </section>

            {/* 15. DOCUMENTS & BROCHURES (ALWAYS VISIBLE WITH BROCHURE LINK) */}
            <section
              id="sec-documents"
              className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm space-y-5"
            >
              <div>
                <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                  Prospectus &amp; Guides
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                  Documents &amp; Brochures of {displayName}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {data.documents?.length > 0 &&
                  data.documents.map((doc: any) => (
                    <a
                      key={doc.id}
                      href={doc.file || doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-primary-container/15 bg-surface-container-low hover:bg-[#35115c] hover:text-white group transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#35115c]/10 group-hover:bg-white/15 text-[#fc6a1f] flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{cleanVal(doc.title) || "Official Brochure PDF"}</div>
                          <div className="text-xs opacity-75">Official Document</div>
                        </div>
                      </div>
                      <span className="text-xs font-bold shrink-0">Download ↗</span>
                    </a>
                  ))}

                {[
                  {
                    title: `${displayName} Admission Brochure 2026–27`,
                    subtitle: "Complete campus overview, programmes & admission process",
                    cta: brochureUrl ? "Open Brochure ↗" : "Get Brochure →",
                  },
                  {
                    title: "Course-Wise Fee & Scholarship Guide",
                    subtitle: "Annual tuition breakdown, hostel fees & financial aid options",
                    cta: "Request Copy →",
                  },
                ].map((item, idx) =>
                  idx === 0 && brochureUrl ? (
                    <a
                      key={item.title}
                      href={brochureUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 p-4 rounded-2xl border border-primary-container/15 bg-surface-container-low hover:bg-[#35115c] hover:text-white group transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#fc6a1f]/15 group-hover:bg-white/15 text-[#fc6a1f] flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{item.title}</div>
                          <div className="text-xs opacity-75 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-xs font-bold shrink-0">{item.cta}</span>
                    </a>
                  ) : (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => {
                  const instKind: "college" | "boarding_school" =
                    String(data?.institution_type || "").toLowerCase().includes("school") ||
                    (Array.isArray(data?.sections) &&
                      data.sections.some((s: string) => String(s).toLowerCase().includes("boarding")))
                      ? "boarding_school"
                      : "college";
                  const courseNames = effectiveCourses
                    .map((c: any) =>
                      String(
                        c.display_name ||
                          (c.specialization ? `${c.degree} — ${c.specialization}` : c.degree) ||
                          ""
                      ).trim()
                    )
                    .filter(Boolean);
                  const schoolGrades =
                    instKind === "boarding_school" && data?.grades_offered
                      ? [String(data.grades_offered)]
                      : [];
                  window.dispatchEvent(
                    new CustomEvent("proeduserv-enquire", {
                      detail: {
                        schoolName: data?.name || "Selected Institution",
                        schoolId: data?.id,
                        city: data?.city || "",
                        kind: instKind,
                        options: instKind === "boarding_school" ? schoolGrades : courseNames,
                      },
                    })
                  );
                }}
                      className="text-left flex items-center justify-between gap-3 p-4 rounded-2xl border border-primary-container/15 bg-surface-container-low hover:bg-[#35115c] hover:text-white group transition-all duration-200 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#fc6a1f]/15 group-hover:bg-white/15 text-[#fc6a1f] flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{item.title}</div>
                          <div className="text-xs opacity-75 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <span className="text-xs font-bold shrink-0">{item.cta}</span>
                    </button>
                  )
                )}
              </div>
            </section>

            {/* 16. LOCATION — SINGLE UNIFIED BOX WITH DETAILS ON TOP & MASKED PHONE/EMAIL */}
            <section
              id="sec-location"
              className="scroll-mt-36 bg-surface-container-lowest rounded-3xl border border-primary-container/10 shadow-sm overflow-hidden"
            >
              <div className="p-6 sm:p-9 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                      Campus Address &amp; Map
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                      Location &amp; Contact Details of {displayName}
                    </h2>
                  </div>
                  <span className="text-xs px-3 py-1 rounded-full bg-secondary-fixed text-[#fc6a1f] font-bold">
                    {[cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ")}
                  </span>
                </div>

                {/* Details Strip Above Map Inside the Same Single Box */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-container-low rounded-2xl p-4 sm:p-5 border border-primary-container/10">
                  {cleanVal(data.address) && (
                    <div className="sm:col-span-2 flex items-start gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#35115c]/10 text-[#35115c] flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="w-4 h-4" />
                      </span>
                      <div>
                        <small className="block text-[11px] font-bold uppercase tracking-wider text-outline">Campus Address</small>
                        <b className="text-sm font-medium text-primary leading-relaxed">
                          {[cleanVal(data.address), cleanVal(data.city), cleanVal(data.state), cleanVal(data.pincode)]
                            .filter(Boolean)
                            .join(", ")}
                        </b>
                      </div>
                    </div>
                  )}

                  {maskPhone(data.phone) && (
                    <div className="flex items-center gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#35115c]/10 text-[#35115c] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-base">call</span>
                      </span>
                      <div>
                        <small className="block text-[11px] font-bold uppercase tracking-wider text-outline">Admissions Helpline</small>
                        <b className="text-sm font-semibold text-primary tabular-nums">{maskPhone(data.phone)}</b>
                      </div>
                    </div>
                  )}

                  {maskEmail(data.email) && (
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-secondary-fixed text-[#fc6a1f] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-base">mail</span>
                      </span>
                      <div className="min-w-0">
                        <small className="block text-[11px] font-bold uppercase tracking-wider text-outline">Official Email</small>
                        <b className="text-sm font-semibold text-primary break-all">{maskEmail(data.email)}</b>
                      </div>
                    </div>
                  )}

                  {cleanVal(data.website) && (
                    <div className="sm:col-span-2 flex items-center gap-3 min-w-0 pt-2 border-t border-primary-container/10">
                      <span className="w-9 h-9 rounded-xl bg-secondary-fixed text-[#fc6a1f] flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <small className="block text-[11px] font-bold uppercase tracking-wider text-outline">Official Website</small>
                        <a
                          href={data.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-semibold text-primary hover:underline break-all"
                        >
                          {data.website.replace(/^https?:\/\//, "")} ↗
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                {/* Google Map Inside Same Single Box (Red Pin) */}
                <div className="rounded-2xl border border-primary-container/15 overflow-hidden bg-surface-container-low">
                  {(() => {
                    const mapQuery =
                      data.latitude && data.longitude
                        ? `${data.latitude},${data.longitude}`
                        : `${data.name} ${cleanVal(data.city)} ${cleanVal(data.state)}`;
                    return (
                      <>
                        <iframe
                          title={`${data.name} Google Map`}
                          className="w-full h-72 sm:h-80 border-0"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                        />
                        <div className="px-4 py-2.5 border-t border-primary-container/10 flex justify-between items-center text-xs bg-white">
                          <span className="text-outline flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-red-600" />
                            <span>{[cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ") || "Campus Location"}</span>
                          </span>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#fc6a1f] font-bold hover:underline"
                          >
                            Open in Google Maps ↗
                          </a>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </section>
          </main>

          {/* STICKY RIGHT SIDEBAR — ENQUIRE */}
          <aside id="enquiry" className="lg:col-span-4 lg:sticky lg:top-[136px] space-y-5 scroll-mt-36">
            <form
              onSubmit={handleLeadSubmit}
              className="bg-white border border-primary-container/15 rounded-3xl overflow-hidden shadow-md"
            >
              <div className="px-6 py-5 bg-gradient-to-br from-[#35115c] to-[#4b1a7a] text-white">
                <div className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#ff7b29]">
                  ADMISSION ENQUIRY
                </div>
                <h2 className="font-serif text-2xl font-bold mt-1">Enquire</h2>
                <p className="text-xs text-white/80 mt-1 leading-relaxed">
                  Share a few details and our admissions team will reach out.
                </p>
              </div>
              <div className="p-6 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#35115c] mb-1.5">Student name</label>
                  <input
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    placeholder="Full name"
                    className="w-full h-10 px-3.5 text-sm text-primary bg-white border border-primary-container/20 rounded-xl outline-none focus:border-[#35115c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#35115c] mb-1.5">Phone</label>
                  <input
                    value={leadForm.phone}
                    onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                    placeholder="+91"
                    inputMode="tel"
                    className="w-full h-10 px-3.5 text-sm text-primary bg-white border border-primary-container/20 rounded-xl outline-none focus:border-[#35115c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#35115c] mb-1.5">Email</label>
                  <input
                    type="email"
                    value={leadForm.email}
                    onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                    placeholder="you@gmail.com"
                    className="w-full h-10 px-3.5 text-sm text-primary bg-white border border-primary-container/20 rounded-xl outline-none focus:border-[#35115c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#35115c] mb-1.5">Course / stream</label>
                  <select
                    value={leadForm.interest}
                    onChange={(e) => setLeadForm({ ...leadForm, interest: e.target.value })}
                    className="w-full h-10 px-3.5 text-sm text-primary bg-white border border-primary-container/20 rounded-xl outline-none focus:border-[#35115c]"
                  >
                    <option value="">Select course</option>
                    <option value="B.Tech / B.E.">B.Tech / B.E.</option>
                    <option value="M.Tech / M.E.">M.Tech / M.E.</option>
                    <option value="MBA / PGDM">MBA / PGDM</option>
                    <option value="BBA / B.Com">BBA / B.Com</option>
                    <option value="B.Sc / M.Sc">B.Sc / M.Sc</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={leadLoading}
                  className="w-full h-11 rounded-xl text-sm font-bold bg-[#fc6a1f] hover:bg-[#e55a12] text-white shadow-sm transition cursor-pointer mt-1"
                >
                  {leadLoading ? "Submitting..." : "Enquire Now"}
                </button>
                {(() => {
                  const secs = Array.isArray(data?.sections)
                    ? data.sections.map((s: any) => String(s).toLowerCase())
                    : [];
                  const itype = String(data?.institution_type || "").toLowerCase();
                  const helplineCat: "boarding" | "management" | "engineering" =
                    itype.includes("school") ||
                    (secs.includes("boarding") && !secs.includes("engineering") && !secs.includes("management"))
                      ? "boarding"
                      : (secs.includes("management") && !secs.includes("engineering")) ||
                          (!secs.includes("engineering") &&
                            (itype.includes("management") || itype.includes("mba") || itype.includes("pgdm") || itype.includes("business")))
                        ? "management"
                        : "engineering";
                  const hl = cms.categoryHelplines?.[helplineCat] || DEFAULT_CATEGORY_HELPLINES[helplineCat];
                  const sidePhone =
                    cleanVal(hl?.phone) ||
                    cleanVal(
                      helplineCat === "boarding"
                        ? contact?.boarding_phone
                        : helplineCat === "management"
                        ? contact?.management_phone
                        : contact?.engineering_phone
                    ) ||
                    cleanVal(contact?.support_phone) ||
                    DEFAULT_CATEGORY_HELPLINES[helplineCat].phone;
                  return (
                    <a
                      href={toTelHref(sidePhone)}
                      className="w-full h-11 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-sm font-bold flex items-center justify-center gap-2 transition"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call {sidePhone}</span>
                    </a>
                  );
                })()}
                {leadStatus && <p className="text-xs text-[#35115c] font-semibold">{leadStatus}</p>}
              </div>
            </form>
          </aside>
        </div>
      </div>

      {/* FULL-WIDTH BOTTOM SECTIONS (NO ENQUIRE FORM ON THE SIDE) */}
      <div className="max-w-7xl mx-auto w-full px-4 md:px-6 mt-12 space-y-12">
        {/* FAQs (Always shown with smart fallback when DB FAQs are empty) */}
        {(() => {
          const faqList =
            Array.isArray(data.faqs) && data.faqs.length > 0
              ? data.faqs
              : [
                  {
                    question: `What courses and programmes are offered at ${displayName}?`,
                    answer: `${displayName}${cleanVal(data.city) ? ` in ${cleanVal(data.city)}` : ""} offers ${
                      effectiveCourses.length > 0
                        ? effectiveCourses
                            .slice(0, 4)
                            .map((c: any) => cleanVal(c.display_name || c.degree))
                            .filter(Boolean)
                            .join(", ")
                        : "undergraduate and postgraduate degree programmes"
                    }.`,
                  },
                  {
                    question: `How can I apply for admission to ${displayName}?`,
                    answer: `You can submit the Admission Enquiry form on this page or connect with a ProEduServ Counsellor to get eligibility details, fee breakdown, and counselling support for ${displayName}.`,
                  },
                  {
                    question: `Are hostel and campus facilities available at ${displayName}?`,
                    answer: `${displayName} provides academic classrooms, laboratories, library resources, and student support facilities${
                      cleanVal(data.city) || cleanVal(data.state)
                        ? ` in ${[cleanVal(data.city), cleanVal(data.state)].filter(Boolean).join(", ")}`
                        : ""
                    }.`,
                  },
                ];
          return (
          <section id="sec-faqs" className="scroll-mt-36 bg-[#fdf9ff] rounded-3xl p-6 sm:p-10 border border-purple-100 shadow-xs space-y-6">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-xs font-bold uppercase tracking-wider block mb-2 px-3 py-1 bg-purple-100 text-primary w-fit mx-auto rounded-full">
                Clarity &amp; Assurance
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl text-primary font-bold">
                Frequently Asked Questions of {displayName}
              </h2>
            </div>
            <div className="max-w-4xl mx-auto flex flex-col gap-3.5">
              {faqList.map((fq: any, idx: number) => {
                const isOpen = openFaqIdx === idx;
                const isPrimary = idx % 2 === 0;
                return (
                  <div
                    key={fq.id || idx}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className={`bg-white rounded-2xl p-5 sm:p-6 shadow-sm border-l-4 border-y border-r transition-all duration-300 cursor-pointer hover:shadow-md ${
                      isPrimary
                        ? "border-l-[#35115c] border-purple-100 hover:border-purple-200"
                        : "border-l-[#fc6a1f] border-orange-100 hover:border-orange-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h3 className={`text-sm sm:text-base font-bold select-none ${isPrimary ? "text-primary" : "text-on-surface"}`}>
                        {fq.question}
                      </h3>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                          isPrimary ? "bg-purple-50 text-primary" : "bg-orange-50 text-[#fc6a1f]"
                        } ${isOpen ? "rotate-180" : ""}`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </span>
                    </div>
                    {isOpen && (
                      <div className="pt-3.5 mt-3 border-t border-slate-100 text-sm text-on-surface-variant leading-relaxed animate-fadeIn">
                        {fq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
          );
        })()}

        {/* STUDENT & ALUMNI REVIEWS (FULL WIDTH) */}
        <section
          id="sec-reviews"
          className="scroll-mt-36 bg-surface-container-lowest rounded-3xl p-6 sm:p-10 border border-primary-container/10 shadow-sm space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                Campus Feedback
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary flex items-center gap-2">
                <MessageSquarePlus className="w-6 h-6 text-[#fc6a1f]" />
                <span>Student &amp; Alumni Reviews of {displayName}</span>
              </h2>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-surface-container-low text-primary">
              {allReviews.length} review(s)
            </span>
          </div>

          {allReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allReviews.map((rev: any, idx: number) => (
                <div
                  key={rev.id || idx}
                  className="rounded-2xl bg-surface-container-low/80 border border-primary-container/10 p-5 space-y-2 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                >
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-sm sm:text-base text-primary">{rev.author || "Verified Student"}</b>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#fc6a1f] text-white text-xs font-bold">
                      {rev.rating || 5} ★
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed">{rev.comment}</p>
                  {rev.schoolReply && (
                    <div className="mt-2 rounded-xl border border-primary/15 bg-white p-3 text-xs text-primary">
                      <span className="font-bold">Official Reply ({rev.schoolReplyBy || displayName}): </span>
                      <span className="text-on-surface-variant">{rev.schoolReply}</span>
                    </div>
                  )}
                  {rev.date && <div className="text-xs text-outline">{rev.date}</div>}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-surface-container-low/70 border border-dashed border-primary-container/25 p-6 text-center space-y-1.5">
              <p className="font-bold text-base text-primary">No reviews yet for {displayName}</p>
              <p className="text-sm text-on-surface-variant">
                Have you studied here or visited the campus? Share your experience below to help future students!
              </p>
            </div>
          )}

          <form onSubmit={handleReviewSubmit} className="rounded-2xl bg-surface-container-low/50 border border-primary-container/15 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-primary uppercase tracking-wider">Write a Review</div>
              {!isLoggedIn && (
                <button
                  type="button"
                  onClick={redirectToLogin}
                  className="text-xs font-bold text-[#fc6a1f] underline cursor-pointer"
                >
                  Login required to submit review &rarr;
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={reviewForm.author}
                onChange={(e) => setReviewForm({ ...reviewForm, author: e.target.value })}
                placeholder="Your Name"
                className="h-10 px-3.5 rounded-xl bg-white border border-primary-container/20 text-sm text-primary outline-none focus:border-[#35115c]"
              />
              <div className="flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-white border border-primary-container/20">
                <span className="text-sm text-outline mr-1">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                    className="cursor-pointer hover:scale-110 transition-transform"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= reviewForm.rating ? "fill-[#fc6a1f] text-[#fc6a1f]" : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              placeholder="Share details about faculty, placements, campus life & facilities..."
              rows={3}
              className="w-full p-3.5 rounded-xl bg-white border border-primary-container/20 text-sm text-primary outline-none focus:border-[#35115c]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#35115c] hover:bg-[#4b1a7a] text-white text-sm font-bold cursor-pointer transition"
              >
                Submit Review
              </button>
              {reviewStatus && <span className="text-xs text-[#fc6a1f] font-semibold">{reviewStatus}</span>}
            </div>
          </form>
        </section>

        {/* SIMILAR COLLEGES (FULL WIDTH 3-COL GRID WITH ANIMATION) */}
        {similarItems.length > 0 && (
          <section id="sec-similar" className="scroll-mt-36 space-y-5">
            <div>
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                Explore More Campuses
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                Similar Colleges in {cleanVal(data.city) || cleanVal(data.state)}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {similarItems.map((item: any) => (
                <Link
                  key={item.id}
                  href={`/college/${item.slug}`}
                  className="group bg-surface-container-lowest rounded-3xl p-5 border border-primary-container/10 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-[#fc6a1f]/40 transition-all duration-300 flex flex-col justify-between gap-3"
                >
                  <div>
                    <span className="text-[11px] font-bold text-[#fc6a1f] uppercase tracking-wider">
                      {cleanVal(item.ownership) || "College"}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-primary line-clamp-2 mt-1 group-hover:text-[#fc6a1f] transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-outline mt-1">
                      {[cleanVal(item.city), cleanVal(item.state)].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs sm:text-sm pt-3 border-t border-primary-container/10">
                    <span className="text-on-surface-variant font-medium">
                      {item.courses_count ? `${item.courses_count} Courses` : "View Profile"}
                    </span>
                    <span className="font-bold text-[#35115c] group-hover:translate-x-1 transition-transform">
                      Explore →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* GALLERY LIGHTBOX */}
      {lightboxIdx !== null && data.images?.[lightboxIdx] && (() => {
        const imgs = data.images;
        const active = imgs[lightboxIdx];
        const src = resolveMediaOriginUrl(active.image || active.url);
        return (
          <div
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setLightboxIdx(null)}
          >
            <div className="relative max-w-[92vw] max-h-[88vh] flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx - 1 + imgs.length) % imgs.length)}
                  className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={data.name} className="max-h-[78vh] max-w-[80vw] rounded-2xl object-contain" />
              {imgs.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % imgs.length)}
                  className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="w-9 h-9 rounded-full bg-white text-primary flex items-center justify-center absolute -top-4 -right-4 shadow-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
