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
  Dumbbell,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  HeartHandshake,
  Home,
  MapPin,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Utensils,
} from "lucide-react";
import { aqApi } from "../lib/aqApi";
import { ProEduServLoader } from "./ProEduServLoader";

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

function formatInr(amount?: number | null): string {
  if (!amount || Number.isNaN(Number(amount))) return "Ask school";
  const n = Number(amount);
  if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, "")}L`;
  return `₹${n.toLocaleString("en-IN")}`;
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
    const cat = String(fac.category || "").toLowerCase();
    const text = `${cat} ${label.toLowerCase()}`;
    if (/(hostel|mess|dining|canteen|cafeteria|medical|hospital|health|dorm|infirmary|pastoral)/.test(text)) {
      groups.hostel.items.push({ ...fac, facility: label });
    } else if (/(sport|gym|cricket|football|basketball|swim|tennis|athletic|indoor|playground|horse|riding|music|art|dance)/.test(text)) {
      groups.sports.items.push({ ...fac, facility: label });
    } else if (/(library|lab|laborator|smart|class|computer|auditorium|seminar|science|robotics|steam)/.test(text)) {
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
}: {
  slug: string;
  initialSchool?: any;
  initialApprovedReviews?: any[];
}) {
  const router = useRouter();
  const [data, setData] = useState<any>(initialSchool || null);
  const [similarSchools, setSimilarSchools] = useState<any[]>([]);
  const [loading, setLoading] = useState(!initialSchool);
  const [activeNav, setActiveNav] = useState<string>("sec-overview");
  const [coverFailed, setCoverFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [viewCount, setViewCount] = useState<number>(initialSchool?.effective_views || initialSchool?.view_count || 0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [revealContact, setRevealContact] = useState(false);

  const [approvedReviews, setApprovedReviews] = useState<any[]>(initialApprovedReviews);
  const [reviewForm, setReviewForm] = useState({ author_name: "", rating: 5, title: "", comment: "" });
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);

  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [enqForm, setEnqForm] = useState({ name: "", phone: "", email: "", message: "" });
  const [enqSent, setEnqSent] = useState(false);
  const [enqErr, setEnqErr] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      let school = initialSchool || null;
      if (!school) {
        try {
          const res = await aqApi.get(`/boarding-schools/${encodeURIComponent(slug)}/`);
          if (res.data?.name) school = res.data;
        } catch {
          try {
            const instRes = await aqApi.get(`/institutions/${encodeURIComponent(slug)}/`);
            if (instRes.data?.name) {
              const i = instRes.data;
              const sp = i.school_profile || {};
              school = {
                id: i.id,
                name: i.name,
                slug: i.slug,
                state: i.state,
                city: i.city,
                locality: i.locality,
                address: i.address,
                pincode: i.pincode,
                website: i.website,
                phone: i.phone,
                email: i.email,
                boards: sp.board ? String(sp.board).split(",").map((x: string) => x.trim()).filter(Boolean) : [],
                boarding_type: sp.boarding_type || i.institute_type || "Full Residential",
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
        setViewCount(school.effective_views || school.view_count || 0);
        const loc = [school.city, school.state].filter(Boolean).join(", ");
        document.title = school.seo_title || `${school.name}${loc ? `, ${loc}` : ""} – Boarding Fees, Admission & Facilities | ProEduServ`;
        if (school.id) {
          aqApi.post(`/boarding-schools/${encodeURIComponent(slug)}/increment-view/`).then((v) => {
            if (alive && v.data?.view_count) setViewCount(v.data.view_count);
          }).catch(() => {});
        }
        if (school.state) {
          aqApi.get(`/boarding-schools/?state=${encodeURIComponent(school.state)}&page_size=7`).then((sr) => {
            if (!alive) return;
            const rows = sr.data?.results || sr.data || [];
            setSimilarSchools(rows.filter((x: any) => x.slug !== school.slug).slice(0, 6));
          }).catch(() => {});
        }
      }
      setLoading(false);
    }

    load();
    aqApi.get(`/portal/reviews/?slug=${encodeURIComponent(slug)}`).then((r) => {
      if (alive && Array.isArray(r.data?.results)) setApprovedReviews(r.data.results);
    }).catch(() => {});

    return () => { alive = false; };
  }, [slug, initialSchool]);

  const facilityGroups = useMemo(() => classifyFacilities(data?.facilities || []), [data?.facilities]);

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
      setRevealContact(true);
    } catch (err: any) {
      setEnqErr(err?.response?.data?.error || "Could not submit enquiry. Please try again.");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewForm.author_name.trim() || !reviewForm.comment.trim()) {
      setReviewMsg("Please enter your name and review.");
      return;
    }
    setReviewBusy(true);
    setReviewMsg("");
    try {
      await aqApi.post("/portal/reviews/", {
        institutionSlug: slug,
        institutionName: data?.name || slug,
        institutionKind: "boarding_school",
        ...reviewForm,
      });
      setReviewMsg("Thank you! Your review has been submitted for moderation.");
      setReviewForm({ author_name: "", rating: 5, title: "", comment: "" });
    } catch {
      setReviewMsg("Could not submit review right now.");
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
  const coverImg = cleanVal(data.cover_image_url) || cleanVal(data.cover_image);
  const logoImg = cleanVal(data.logo_url) || cleanVal(data.logo);
  const boardsText = Array.isArray(data.boards) && data.boards.length ? data.boards.join(" / ") : "CBSE / ICSE";
  const feeRange =
    data.annual_fee_min_inr && data.annual_fee_max_inr && data.annual_fee_min_inr !== data.annual_fee_max_inr
      ? `${formatInr(data.annual_fee_min_inr)} – ${formatInr(data.annual_fee_max_inr)}`
      : data.annual_fee_min_inr
      ? formatInr(data.annual_fee_min_inr)
      : "Ask school";

  const topStats = [
    { label: "Annual Fee", value: feeRange },
    { label: "Boards", value: boardsText },
    { label: "Grades", value: cleanVal(data.grades_offered) || "Class 1 - 12" },
  ];

  const eyebrowText = [cleanVal(data.boarding_type) || "RESIDENTIAL SCHOOL", cleanVal(data.ownership), data.established_year ? `EST. ${data.established_year}` : ""]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();

  const navTabs = [
    { id: "sec-overview", label: "Overview" },
    { id: "sec-fees", label: "Fee Structure" },
    { id: "sec-facilities", label: "Facilities & Hostel" },
    { id: "sec-admissions", label: "Admissions" },
    { id: "sec-gallery", label: "Campus Photos" },
    { id: "sec-faqs", label: "FAQs" },
    { id: "sec-reviews", label: "Reviews" },
  ];

  const rawPhone = cleanVal(data.phone) || cleanVal(data.contacts?.find((c: any) => c.type === "phone")?.value);
  const rawEmail = cleanVal(data.email) || cleanVal(data.contacts?.find((c: any) => c.type === "email")?.value);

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

        <div className="relative lg:absolute lg:inset-y-0 lg:right-0 lg:w-[60%] h-72 sm:h-96 lg:h-full group">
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
            <div className="absolute bottom-5 right-5 sm:right-10 z-20 w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white shadow-2xl border border-white/60 overflow-hidden flex items-center justify-center p-1.5">
              {logoImg && !logoFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoImg} alt={`${data.name} logo`} onError={() => setLogoFailed(true)} className="w-full h-full object-contain" />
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
          <div className="lg:w-[46%] space-y-5 min-w-0">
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
                <Home className="w-3.5 h-3.5 text-[#ff9a55]" /> {cleanVal(data.boarding_type) || "Full Residential"}
              </span>
              {cleanVal(data.gender_type) && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                  <Users className="w-3.5 h-3.5 text-[#ff9a55]" /> {data.gender_type}
                </span>
              )}
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.06] tracking-tight">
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
                {Number(data.rating || 4.5).toFixed(1)} ★
              </span>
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

            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl line-clamp-3">
              {cleanVal(data.description) || `${displayName} is a ${cleanVal(data.boarding_type) || "residential"} school in ${cleanVal(data.city) || "India"} offering ${boardsText} curriculum for ${cleanVal(data.grades_offered) || "K-12 students"}.`}
            </p>

            <div className="flex flex-wrap gap-8 pt-1">
              {topStats.map((s) => (
                <div key={s.label} className="min-w-[100px]">
                  <small className="block text-[11px] font-semibold uppercase tracking-wider text-white/70">{s.label}</small>
                  <div className="text-lg font-extrabold text-white mt-0.5">{s.value}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEnquiryOpen(true)}
                className="px-6 py-3 rounded-xl bg-[#fc6a1f] hover:bg-[#e85a12] text-white font-bold text-sm shadow-lg transition cursor-pointer"
              >
                Request Admission Info →
              </button>
              <a
                href="#sec-fees"
                className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm backdrop-blur-xs transition"
              >
                View Fee Structure
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* STICKY SECTION PILL NAVIGATION */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-purple-100 shadow-xs">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 flex items-center gap-2 overflow-x-auto py-3">
          {navTabs.map((t) => (
            <a
              key={t.id}
              href={`#${t.id}`}
              onClick={() => setActiveNav(t.id)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                activeNav === t.id ? "bg-[#4b1a7a] text-white shadow-xs" : "text-slate-600 hover:bg-purple-50 hover:text-[#4b1a7a]"
              }`}
            >
              {t.label}
            </a>
          ))}
        </div>
      </div>

      {/* MAIN TWO-COLUMN BODY */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-7">
          {/* OVERVIEW & SCHOOL QUICK FACTS */}
          <section id="sec-overview" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">
              <Sparkles className="w-4 h-4" /> School Overview &amp; Key Facts
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">About {displayName}</h2>
            <p className={`text-sm text-slate-700 leading-relaxed mt-3 whitespace-pre-line ${showFullDesc ? "" : "line-clamp-5"}`}>
              {cleanVal(data.description) || `${displayName} provides holistic residential education with modern academics, pastoral care, sports infrastructure, and co-curricular development.`}
            </p>
            {cleanVal(data.description).length > 320 && (
              <button type="button" onClick={() => setShowFullDesc(!showFullDesc)} className="mt-2 text-xs font-bold text-[#4b1a7a] hover:underline cursor-pointer">
                {showFullDesc ? "Show less ↑" : "Read more ↓"}
              </button>
            )}

            {/* VidyaVista-style Boarding School Fields Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
              {[
                { label: "Affiliation / Board", val: boardsText, icon: BookOpen },
                { label: "Boarding Type", val: cleanVal(data.boarding_type) || "Full Residential", icon: Home },
                { label: "Gender", val: cleanVal(data.gender_type) || "Co-ed", icon: Users },
                { label: "Grades Offered", val: cleanVal(data.grades_offered) || "Class 1 - Class 12", icon: GraduationCap },
                { label: "Medium", val: cleanVal(data.medium_of_instruction) || "English", icon: Globe },
                { label: "Ownership", val: cleanVal(data.ownership) || "Private", icon: Building2 },
                { label: "Established", val: data.established_year ? String(data.established_year) : "—", icon: Calendar },
                { label: "Campus Area", val: data.campus_area_acres ? `${data.campus_area_acres} Acres` : "—", icon: Award },
                { label: "Student-Teacher Ratio", val: cleanVal(data.student_teacher_ratio) || "—", icon: HeartHandshake },
              ].map((fact) => {
                const Icon = fact.icon;
                return (
                  <div key={fact.label} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
                      <Icon className="w-3.5 h-3.5 text-[#4b1a7a]" /> {fact.label}
                    </div>
                    <div className="mt-1 text-sm font-bold text-[#35115c]">{fact.val}</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* FEE STRUCTURE */}
          <section id="sec-fees" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Tuition &amp; Residential Charges</div>
            <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Boarding School Fee Structure</h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-purple-100">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f5efff] text-[#35115c] text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Fee Type</th>
                    <th className="px-4 py-3">Grade Group</th>
                    <th className="px-4 py-3">Boarding Type</th>
                    <th className="px-4 py-3">Annual Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-50">
                  {Array.isArray(data.fees) && data.fees.length > 0 ? (
                    data.fees.map((f: any, idx: number) => (
                      <tr key={f.id || idx} className="hover:bg-purple-50/40">
                        <td className="px-4 py-3 font-semibold capitalize">{f.fee_type || "Tuition"}</td>
                        <td className="px-4 py-3">{f.grade_group || "All Grades"}</td>
                        <td className="px-4 py-3">{f.boarding_type || data.boarding_type || "Full Boarding"}</td>
                        <td className="px-4 py-3 font-bold text-[#4b1a7a]">
                          {f.amount_min_inr && f.amount_max_inr && f.amount_min_inr !== f.amount_max_inr
                            ? `${formatInr(f.amount_min_inr)} – ${formatInr(f.amount_max_inr)}`
                            : formatInr(f.amount_min_inr || f.amount_max_inr)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-3 font-semibold">Annual Boarding &amp; Tuition</td>
                      <td className="px-4 py-3">{cleanVal(data.grades_offered) || "All Grades"}</td>
                      <td className="px-4 py-3">{cleanVal(data.boarding_type) || "Full Residential"}</td>
                      <td className="px-4 py-3 font-bold text-[#4b1a7a]">{feeRange}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {data.admission_fee_inr && (
              <p className="mt-3 text-xs text-slate-600">
                One-time Admission / Registration Fee: <strong>{formatInr(data.admission_fee_inr)}</strong>
              </p>
            )}
          </section>

          {/* FACILITIES & HOSTEL */}
          <section id="sec-facilities" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Campus Life &amp; Amenities</div>
            <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Hostel, Sports &amp; Academic Facilities</h2>
            {facilityGroups.length > 0 ? (
              <div className="mt-5 grid sm:grid-cols-2 gap-4">
                {facilityGroups.map((g) => (
                  <div key={g.key} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                    <div className="flex items-center gap-2 font-bold text-sm text-[#35115c] mb-2.5">
                      {g.key === "hostel" ? <Utensils className="w-4 h-4 text-[#fc6a1f]" /> : g.key === "sports" ? <Dumbbell className="w-4 h-4 text-[#fc6a1f]" /> : <Building2 className="w-4 h-4 text-[#fc6a1f]" />}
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
              <p className="mt-3 text-sm text-slate-500">Residential dormitories, dining hall, library, smart classrooms, and sports grounds available on campus.</p>
            )}
          </section>

          {/* ADMISSIONS PROCESS */}
          <section id="sec-admissions" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Session 2026-27</div>
            <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Admission Process &amp; Documents</h2>
            <div className="grid sm:grid-cols-3 gap-4 mt-4">
              {[
                { step: "01", title: "Enquiry & Interaction", desc: "Submit the admission enquiry form to connect with the school admissions office." },
                { step: "02", title: "Assessment / Campus Visit", desc: "Schedule a campus tour and student interaction / entrance assessment." },
                { step: "03", title: "Document & Fee Confirmation", desc: "Submit birth certificate, previous mark sheets, TC, and confirm boarding seat." },
              ].map((s) => (
                <div key={s.step} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#4b1a7a] text-white text-[11px] font-bold">Step {s.step}</span>
                  <h3 className="font-bold text-sm text-[#35115c] mt-2">{s.title}</h3>
                  <p className="text-xs text-slate-600 mt-1">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* GALLERY */}
          {Array.isArray(data.images) && data.images.length > 0 && (
            <section id="sec-gallery" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
              <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Campus Photos</div>
              <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Photo Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                {data.images.map((im: any, idx: number) => (
                  <div key={im.id || idx} className="aspect-[4/3] rounded-xl overflow-hidden bg-purple-50 border border-purple-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.url || im.image} alt={`${displayName} campus ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* FAQS */}
          <section id="sec-faqs" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Parent Questions</div>
            <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Frequently Asked Questions</h2>
            <div className="mt-4 space-y-2.5">
              {(Array.isArray(data.faqs) && data.faqs.length
                ? data.faqs
                : [
                    { question: `What curriculum does ${displayName} follow?`, answer: `${displayName} offers ${boardsText} curriculum for ${cleanVal(data.grades_offered) || "K-12"}.` },
                    { question: `What is the annual fee at ${displayName}?`, answer: `The indicative annual fee range is ${feeRange} depending on grade and boarding option.` },
                    { question: `Is hostel accommodation available?`, answer: `Yes, ${displayName} is a ${cleanVal(data.boarding_type) || "residential"} campus with supervised hostel and dining facilities.` },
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
                  {openFaqIdx === idx && <div className="px-4 py-3 text-xs sm:text-sm text-slate-600 bg-white">{f.answer}</div>}
                </div>
              ))}
            </div>
          </section>

          {/* REVIEWS */}
          <section id="sec-reviews" className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Parent &amp; Student Feedback</div>
            <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Reviews &amp; Ratings</h2>
            {approvedReviews.length > 0 && (
              <div className="mt-4 space-y-3">
                {approvedReviews.map((rv: any, idx: number) => (
                  <div key={rv.id || idx} className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4">
                    <div className="flex items-center justify-between">
                      <strong className="text-sm text-[#35115c]">{rv.author_name || "Parent"}</strong>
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
                <MessageSquarePlus className="w-4 h-4 text-[#fc6a1f]" /> Write a Review
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={reviewForm.author_name}
                  onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                  placeholder="Your Name *"
                  className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs"
                />
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <input
                value={reviewForm.title}
                onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                placeholder="Review headline (optional)"
                className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs"
              />
              <textarea
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share your experience with academics, hostel, teachers..."
                className="w-full rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs h-20"
              />
              <button type="submit" disabled={reviewBusy} className="px-4 py-2 rounded-lg bg-[#4b1a7a] text-white text-xs font-bold cursor-pointer">
                {reviewBusy ? "Submitting..." : "Submit Review"}
              </button>
              {reviewMsg && <div className="text-xs font-semibold text-emerald-700">{reviewMsg}</div>}
            </form>
          </section>

          {/* SIMILAR SCHOOLS */}
          {similarSchools.length > 0 && (
            <section className="bg-white rounded-2xl border border-purple-100 p-6 sm:p-7 shadow-xs">
              <div className="text-xs font-bold uppercase tracking-wider text-[#fc6a1f]">Explore More</div>
              <h2 className="font-serif text-2xl font-bold text-[#35115c] mt-1">Similar Boarding Schools in {data.state}</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {similarSchools.map((s) => (
                  <Link
                    key={s.slug}
                    href={`/boarding-school/${s.slug}`}
                    className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4 hover:border-[#fc6a1f] transition block"
                  >
                    <div className="text-sm font-bold text-[#35115c] line-clamp-2">{s.name}</div>
                    <div className="text-xs text-slate-500 mt-1">{[s.city, s.state].filter(Boolean).join(", ")}</div>
                    <div className="text-xs font-bold text-[#fc6a1f] mt-2">
                      {s.annual_fee_min_inr ? formatInr(s.annual_fee_min_inr) : "View Details →"}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT SIDEBAR: ENQUIRY + CONTACT CARD */}
        <aside className="lg:col-span-4 space-y-6">
          <div id="enquiry" className="sticky top-20 space-y-5">
            <div className="bg-white rounded-2xl border border-purple-100 p-6 shadow-sm">
              <div className="inline-block px-3 py-1 rounded-full bg-orange-50 text-[#fc6a1f] text-[11px] font-bold uppercase">
                Free Admission Support
              </div>
              <h3 className="font-serif text-xl font-bold text-[#35115c] mt-2">Enquire About {displayName}</h3>
              <p className="text-xs text-slate-600 mt-1">Get fee brochure, hostel availability, and admission dates directly.</p>

              {enqSent ? (
                <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-800 font-semibold">
                  Thank you! Your enquiry has been sent to {displayName}. Our counsellor will call you shortly.
                </div>
              ) : (
                <form onSubmit={sendEnquiry} className="mt-4 space-y-3">
                  <input
                    value={enqForm.name}
                    onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                    placeholder="Parent / Student Name *"
                    className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    value={enqForm.phone}
                    onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })}
                    placeholder="10-digit Mobile Number *"
                    className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-xs"
                  />
                  <input
                    type="email"
                    value={enqForm.email}
                    onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                    placeholder="Email Address"
                    className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-xs"
                  />
                  <textarea
                    value={enqForm.message}
                    onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })}
                    placeholder="Preferred class / boarding query..."
                    className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-xs h-20"
                  />
                  {enqErr && <div className="text-xs text-red-600 font-semibold">{enqErr}</div>}
                  <button type="submit" className="w-full py-3 rounded-xl bg-[#fc6a1f] hover:bg-[#e85a12] text-white font-bold text-xs shadow-md cursor-pointer">
                    Request Callback &amp; Fee Brochure →
                  </button>
                </form>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-purple-100 p-6 shadow-xs space-y-3 text-xs">
              <h4 className="font-serif text-base font-bold text-[#35115c]">Campus Address &amp; Contact</h4>
              {cleanVal(data.address) && <p className="text-slate-600">{data.address}</p>}
              {rawPhone && (
                <div>
                  <span className="text-slate-500">Phone: </span>
                  <strong className="text-[#35115c]">{revealContact ? rawPhone : maskPhone(rawPhone)}</strong>
                </div>
              )}
              {rawEmail && (
                <div>
                  <span className="text-slate-500">Email: </span>
                  <strong className="text-[#35115c]">{revealContact ? rawEmail : maskEmail(rawEmail)}</strong>
                </div>
              )}
              {(rawPhone || rawEmail) && !revealContact && (
                <button
                  type="button"
                  onClick={() => setRevealContact(true)}
                  className="text-[11px] font-bold text-[#4b1a7a] hover:underline cursor-pointer"
                >
                  Click to reveal full contact →
                </button>
              )}
              {cleanVal(data.website) && (
                <div>
                  <a href={data.website} target="_blank" rel="noopener noreferrer" className="font-bold text-[#fc6a1f] hover:underline">
                    Visit Official Website ↗
                  </a>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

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
                <input value={enqForm.name} onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })} placeholder="Your Name *" className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs" />
                <input value={enqForm.phone} onChange={(e) => setEnqForm({ ...enqForm, phone: e.target.value })} placeholder="Mobile Number *" className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs" />
                <input value={enqForm.email} onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })} placeholder="Email" className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs" />
                <textarea value={enqForm.message} onChange={(e) => setEnqForm({ ...enqForm, message: e.target.value })} placeholder="Message" className="w-full rounded-xl border border-purple-200 px-3 py-2 text-xs h-20" />
                {enqErr && <div className="text-xs text-red-600">{enqErr}</div>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEnquiryOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">Close</button>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[#fc6a1f] text-white text-xs font-bold cursor-pointer">Submit Enquiry</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
