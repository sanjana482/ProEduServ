"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { formatViews } from "../lib/formatViews";
import EngineeringDiscoveryWidgets from "./EngineeringDiscoveryWidgets";
import { readPreference, PREF_EVENT } from "../lib/preferences";
import { useHomepageCms } from "../lib/useHomepageCms";
import { styleToCss } from "../lib/homepageCms";
import { resolveMediaOriginUrl } from "../lib/api";

interface ShowcaseItem {
  id: number;
  name: string;
  slug: string;
  city: string;
  state: string;
  rating: number;
  views?: number;
  effective_views?: number;
  view_count?: number;
  extra_views?: number;
  badge?: string;
  image?: string;
  link?: string;
  description?: string;
  kind: "college" | "boarding_school";
}

interface BlogItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  author_name?: string;
  views?: number;
  view_count?: number;
  extra_views?: number;
  image_url?: string;
  created_at?: string;
}

export default function HomeAdditionalSections() {
  const { cms } = useHomepageCms();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("Engineering");
  const [recTab, setRecTab] = useState<"boarding" | "engineering" | "management">("boarding");
  const [ratedTab, setRatedTab] = useState<"boarding" | "engineering" | "management">("boarding");
  const [recommendedItems, setRecommendedItems] = useState<ShowcaseItem[]>([]);
  const [highestRatedLive, setHighestRatedLive] = useState<any[]>([]);
  const [liveBlogs, setLiveBlogs] = useState<BlogItem[]>([]);
  const [customHomeFaqs, setCustomHomeFaqs] = useState<Array<{ q: string; a: string; accent: string }>>([]);
  const recScrollRef = useRef<HTMLDivElement | null>(null);
  const blogScrollRef = useRef<HTMLDivElement | null>(null);
  const ratedScrollRef = useRef<HTMLDivElement | null>(null);
  const scrollRow = (ref: { current: HTMLDivElement | null }, dir: number) => {
    const el = ref.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  useEffect(() => {
    const syncPref = () => {
      const pref = readPreference();
      if (pref?.category) setSelectedCategory(pref.category);
    };
    syncPref();
    window.addEventListener(PREF_EVENT, syncPref);
    return () => window.removeEventListener(PREF_EVENT, syncPref);
  }, []);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";
    let active = true;
    const normRecRow = (row: any) => {
      const isSchool = Boolean(row?.boarding_school_data || row?.boarding_school);
      const obj = isSchool ? row?.boarding_school_data : row?.college_data;
      if (!obj) return null;
      const slug = obj.slug || "";
      return {
        id: obj.id,
        name: obj.name,
        slug,
        city: obj.city || "",
        state: obj.state || "",
        rating: Number(obj.effective_rating ?? obj.manual_rating ?? obj.rating ?? 4.5),
        reviews: Number(obj.extra_reviews || 0),
        badge: row.badge || "Recommended",
        kind: isSchool ? "boarding_school" : "college",
        section: row.section || (isSchool ? "boarding_school" : "management"),
        category: row.section === "boarding_school" ? "Boarding School" : row.section === "engineering" ? "Engineering" : "Management",
        image: resolveMediaOriginUrl(obj.cover_image_url || obj.cover_image || ""),
        logo: resolveMediaOriginUrl(obj.logo_url || obj.logo || ""),
        description: obj.description || obj.short_description || "",
        link: isSchool ? `/boarding-school/${slug}` : `/college/${slug}`,
      };
    };
    fetch(`${apiBase}/featured-showcase/?section=all`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (data) => {
        if (data && Array.isArray(data.recommended) && data.recommended.length > 0) {
          if (active) setRecommendedItems(data.recommended);
          return;
        }
        const fb = await fetch(`${apiBase}/sections/recommended/`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const rows = Array.isArray(fb?.results) ? fb.results : Array.isArray(fb) ? fb : [];
        const norm = rows.filter((x: any) => x?.is_active !== false).map(normRecRow).filter(Boolean);
        if (active && norm.length > 0) setRecommendedItems(norm);
      })
      .catch(async () => {
        const fb = await fetch(`${apiBase}/sections/recommended/`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const rows = Array.isArray(fb?.results) ? fb.results : Array.isArray(fb) ? fb : [];
        const norm = rows.filter((x: any) => x?.is_active !== false).map(normRecRow).filter(Boolean);
        if (active && norm.length > 0) setRecommendedItems(norm);
      });

    Promise.all([
      fetch(`${apiBase}/colleges/?section=engineering&ordering=-effective_rating,-extra_reviews&page_size=8`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${apiBase}/colleges/?section=management&ordering=-effective_rating,-extra_reviews&page_size=8`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${apiBase}/boarding-schools/?ordering=-effective_rating,-extra_reviews&page_size=8`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([engJson, mbaJson, bsJson]) => {
        if (!active) return;
        const engs = (engJson?.results || []).map((c: any) => ({ ...c, _kind: "college", _cat: "engineering" }));
        const mbas = (mbaJson?.results || []).map((c: any) => ({ ...c, _kind: "college", _cat: "management" }));
        const bss = (bsJson?.results || []).map((b: any) => ({ ...b, _kind: "boarding_school", _cat: "boarding" }));
        const combined = [...bss, ...engs, ...mbas].sort((a: any, b: any) => {
          const ra = Number(a.effective_rating ?? a.manual_rating ?? a.rating ?? 0);
          const rb = Number(b.effective_rating ?? b.manual_rating ?? b.rating ?? 0);
          if (rb !== ra) return rb - ra;
          return Number(b.extra_reviews || 0) - Number(a.extra_reviews || 0);
        });
        if (combined.length > 0) setHighestRatedLive(combined);
      })
      .catch(() => {});

    fetch(`${apiBase}/blogs/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setLiveBlogs(data.slice(0, 12));
        } else if (active && data && Array.isArray(data.results)) {
          setLiveBlogs(data.results.slice(0, 12));
        }
      })
      .catch(() => {});

    fetch(`${apiBase}/site-config/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!active || !cfg?.home_seo?.faqs_text) return;
        const parsed = String(cfg.home_seo.faqs_text)
          .split(/\r?\n/)
          .map((line: string) => line.trim())
          .filter((line: string) => line.includes("|"))
          .map((line: string, i: number) => {
            const [q, ...rest] = line.split("|");
            return { q: q.trim(), a: rest.join("|").trim(), accent: i % 2 === 0 ? "primary" : "secondary" };
          });
        if (parsed.length > 0) setCustomHomeFaqs(parsed);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: "How is ProEduServ different from traditional admission consultants?",
      a: "Unlike commission-driven brokers who channel students into paying institutions, ProEduServ is an independent educational discovery network. Our ratings are based on official NIRF data, AISHE disclosures, AICTE approvals, and verified parent and alumni audits.",
      accent: "primary",
    },
    {
      q: "Are institute fees and placement reports audited and verified?",
      a: "Yes. Every institute listed on ProEduServ undergoes a rigorous annual fee audit that includes tuition, hostel, mess, and laboratory components. Management placement CTC statistics are cross-referenced with audited placement reports and alumni submissions.",
      accent: "secondary",
    },
    {
      q: "Can parents schedule direct campus visits through ProEduServ?",
      a: "Yes. We partner directly with registrar offices and pastoral wardens to facilitate fast-track campus walkthrough passes for parents, complete with hostel inspections and headmaster interactions.",
      accent: "primary",
    },
    {
      q: "Is the 1-on-1 counseling service completely free for students?",
      a: "Initial discovery counseling, category quota guidance, and institutional comparison reports are 100% free for students and parents across all 28 states and union territories.",
      accent: "secondary",
    },
    {
      q: "What categories of institutions are listed on ProEduServ?",
      a: "ProEduServ covers residential Boarding Schools (CBSE, ICSE, IB, IGCSE, State Board), Engineering Colleges (B.Tech/B.E./M.Tech), and Management B-Schools (MBA/PGDM) across India.",
      accent: "primary",
    },
    {
      q: "How can I compare multiple schools or colleges side by side?",
      a: "Use our Multi-College & School Comparison tool to evaluate annual fees, rankings, boards/exams accepted, placement CTC, and campus facilities side by side.",
      accent: "secondary",
    },
    {
      q: "Does ProEduServ charge any brokerage or hidden admission fee?",
      a: "No. ProEduServ is a zero-brokerage platform—parents and students pay tuition and hostel fees directly to the institution's official account.",
      accent: "primary",
    },
    {
      q: "Are parent and student reviews moderated before publishing?",
      a: "Yes. Every review is verified and moderated by our editorial team to ensure authentic, helpful campus feedback.",
      accent: "secondary",
    },
    {
      q: "Can schools or colleges claim and update their official profile?",
      a: "Yes, authorized registrars and principals can register via Institution Login and submit official profile, fee, and facility updates for approval.",
      accent: "primary",
    },
    {
      q: "How often are fee structures, cutoffs, and rankings updated?",
      a: "Our data verification team updates fee schedules, NIRF ranks, entrance exam cutoffs, and placement statistics ahead of every admission cycle.",
      accent: "secondary",
    },
  ];

  return (
    <>
      {/* SECTION: How ProEduServ Works (Guided 4-Step Instructions) */}
      <section className="w-full py-20 md:py-28 bg-gradient-to-b from-[#fbf4ff] via-[#fdf6f0] to-[#f7eeff] border-y border-purple-200/50 relative overflow-hidden">
        <div className="absolute -top-32 right-10 w-96 h-96 bg-purple-200/40 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-8 w-80 h-80 bg-amber-200/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2 px-3.5 py-1 bg-secondary-fixed/50 w-fit mx-auto rounded-full">
              Guided Admissions Journey
            </span>
            <h2 className="font-serif text-3xl md:text-5xl text-on-surface font-bold mb-4">
              How ProEduServ Works
            </h2>
            <p className="text-base md:text-lg text-on-surface-variant">
              Follow these 4 simple steps to shortlist verified schools and colleges, compare real fees &amp; placements, and enquire directly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-purple-200/70 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-primary text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Step 01 • Select
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-purple-100 text-primary flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">travel_explore</span>
                </div>
                <h3 className="text-xl text-primary font-bold mb-2">Pick Stream &amp; Location</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Click Location or Institutes in the top bar, choose Boarding, Management, or Engineering, and select your preferred state or city.
                </p>
              </div>
              <div className="pt-4 border-t border-purple-100 flex items-center gap-2 text-xs text-primary font-bold">
                <span className="material-symbols-outlined text-base text-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                State &amp; City Filters
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-amber-200/80 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-secondary text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-200"></span> Step 02 • Evaluate
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-secondary flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">fact_check</span>
                </div>
                <h3 className="text-xl text-secondary font-bold mb-2">Check Fees &amp; Cutoffs</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Open any campus profile to inspect course eligibility, annual tuition fees, entrance exams accepted, and past cutoff ranks.
                </p>
              </div>
              <div className="pt-4 border-t border-amber-100 flex items-center gap-2 text-xs text-secondary font-bold">
                <span className="material-symbols-outlined text-base text-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                Transparent Fee Data
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-indigo-200/70 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-indigo-900 text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-300"></span> Step 03 • Compare
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">compare_arrows</span>
                </div>
                <h3 className="text-xl text-indigo-950 font-bold mb-2">Shortlist &amp; Compare</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Shortlist your top choices and compare placements, highest/average packages, rankings, and campus facilities side by side.
                </p>
              </div>
              <div className="pt-4 border-t border-indigo-100 flex items-center gap-2 text-xs text-indigo-900 font-bold">
                <span className="material-symbols-outlined text-base text-indigo-600" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                Side-by-Side Comparison
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-emerald-200/80 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-emerald-800 text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300"></span> Step 04 • Enquire
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">verified_user</span>
                </div>
                <h3 className="text-xl text-emerald-950 font-bold mb-2">Enquire &amp; Apply</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Submit a quick enquiry on the college profile to get admission dates, brochure details, and direct guidance with zero brokerage.
                </p>
              </div>
              <div className="pt-4 border-t border-emerald-100 flex items-center gap-2 text-xs text-emerald-900 font-bold">
                <span className="material-symbols-outlined text-base text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                Zero Hidden Charges
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Recommended Schools & Colleges (Curated Institutional Excellence) */}
      <section className="w-full py-14 md:py-24 bg-[#faf5ff] border-b border-purple-100/70 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-amber-200/25 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-12 gap-5">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2 px-3.5 py-1 bg-secondary-fixed/50 w-fit rounded-full">
                ✨ Curated Institutional Excellence
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl text-on-surface font-bold leading-tight">
                Recommended Schools &amp; Colleges
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant mt-2.5 max-w-2xl leading-relaxed">
                Handpicked institutions vetted for academic rigour, verified placement disclosures, pastoral care standards, and premier campus infrastructure across India.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 flex-shrink-0">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "boarding", label: "Boarding Schools" },
                    { key: "engineering", label: "Engineering Colleges" },
                    { key: "management", label: "Management (MBA)" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setRecTab(t.key);
                      if (recScrollRef.current) recScrollRef.current.scrollLeft = 0;
                    }}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      recTab === t.key
                        ? "bg-[#fc6a1f] text-white shadow-sm"
                        : "bg-white text-primary border border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollRow(recScrollRef, -1)}
                  aria-label="Scroll recommended left"
                  className="w-10 h-10 rounded-full bg-white border border-purple-200 text-primary hover:bg-primary hover:text-white shadow-sm flex items-center justify-center transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollRow(recScrollRef, 1)}
                  aria-label="Scroll recommended right"
                  className="w-10 h-10 rounded-full bg-white border border-purple-200 text-primary hover:bg-primary hover:text-white shadow-sm flex items-center justify-center transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">chevron_right</span>
                </button>
              </div>
              <Link
                href="/states"
                className="inline-flex items-center gap-1.5 bg-primary-container hover:bg-primary text-white text-xs md:text-sm font-bold px-4 sm:px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all"
              >
                <span>Explore All</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </Link>
            </div>
          </div>

          {/* Recommended Institutes Grid (Dynamic from Super Admin Showcase Manager or Homepage Control) */}
          {(() => {
            const rawRecList: any[] =
              cms.recommended?.mode === "manual"
                ? (cms.recommended?.items?.length ? cms.recommended.items : recommendedItems)
                : (recommendedItems.length > 0 ? recommendedItems : (cms.recommended?.items || []));
            const recList = rawRecList.filter((it: any) => {
              const sec = String(it.section || it.category || it.badge || "").toLowerCase();
              const lnk = String(it.link || "").toLowerCase();
              if (it.kind === "boarding_school" || lnk.includes("/boarding-school") || sec.includes("boarding") || sec.includes("school")) {
                return recTab === "boarding";
              }
              if (sec.includes("management") || sec.includes("mba") || sec.includes("pgdm")) {
                return recTab === "management";
              }
              return recTab === "engineering";
            });
            if (recList.length === 0) {
              return (
                <div className="rounded-2xl border border-purple-200/70 bg-white p-6 text-center text-sm text-on-surface-variant mb-6">
                  No recommended{" "}
                  {recTab === "boarding"
                    ? "boarding schools"
                    : recTab === "management"
                    ? "management colleges"
                    : "engineering colleges"}{" "}
                  added yet.{" "}
                  <Link
                    href={recTab === "boarding" ? "/boarding-schools" : recTab === "management" ? "/management-colleges" : "/engineering-colleges"}
                    className="font-bold text-primary underline ml-1"
                  >
                    Browse All →
                  </Link>
                </div>
              );
            }
            return (
            <div
              ref={recScrollRef}
              className="flex gap-4 sm:gap-5 md:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-4 pt-1 px-1 no-scrollbar mb-6"
            >
              {recList.slice(0, 24).map((item: any) => {
                const detailHref = item.link || (item.kind === "boarding_school" ? `/boarding-school/${item.slug}` : `/college/${item.slug}`);
                return (
                  <div
                    key={`${item.kind || "inst"}-${item.id || item.slug}`}
                    className="flex-none w-[82vw] sm:w-[300px] md:w-[310px] lg:w-[292px] snap-start bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group"
                  >
                    <div>
                      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#430d6e] via-[#5b2a86] to-[#fc7129] flex items-center justify-center text-white">
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={resolveMediaOriginUrl(item.image)} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <span className="material-symbols-outlined text-4xl opacity-90">
                            {item.kind === "boarding_school" ? "school" : "account_balance"}
                          </span>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
                        <span className="absolute top-3 left-3 bg-purple-900/90 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-md shadow-sm">
                          {item.badge || "Recommended"}
                        </span>
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white text-xs font-bold">
                          <span className="flex items-center gap-1 bg-black/40 px-2.5 py-0.5 rounded-lg backdrop-blur-sm">
                            <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                            {Number(item.rating || 4.7).toFixed(1)}
                          </span>
                          <span
                            className="flex items-center gap-1 bg-black/40 px-2.5 py-0.5 rounded-lg backdrop-blur-sm"
                            title={`${Number(item.views ?? item.effective_views ?? (Number(item.view_count || 0) + Number(item.extra_views || 0))).toLocaleString("en-IN")} views`}
                          >
                            <span className="material-symbols-outlined text-amber-300 text-sm">visibility</span>
                            {formatViews(Number(item.views ?? item.effective_views ?? (Number(item.view_count || 0) + Number(item.extra_views || 0))))} views
                          </span>
                        </div>
                      </div>
                      <div className="p-5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                          <span className="material-symbols-outlined text-sm text-secondary-container">location_on</span>
                          {item.city}, {item.state}
                        </div>
                        <h3 className="font-serif text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-2 mb-2">
                          {item.name}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          Verified {selectedCategory} institution recommended for academic quality and transparent admissions.
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <Link
                        href={detailHref}
                        className="w-full inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-container text-white text-xs font-bold py-2.5 rounded-xl transition-all"
                      >
                        <span>View Profile</span>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
            );
          })()}
          {/* Fallback Recommended Grid (only shown when Super Admin has not added any Recommended institutions) */}
          {(() => {
            const hasRec =
              (cms.recommended?.mode === "manual" && (cms.recommended?.items?.length || 0) > 0) ||
              recommendedItems.length > 0 ||
              (cms.recommended?.items?.length || 0) > 0;
            return !hasRec;
          })() && (
          <div ref={recScrollRef} className="flex gap-4 sm:gap-5 md:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-4 pt-1 px-1 no-scrollbar">
            {/* Card 1: Mayo College, Ajmer */}
            <div className="flex-none w-[82vw] sm:w-[300px] md:w-[310px] lg:w-[292px] snap-start bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveMediaOriginUrl("https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80")}
                    alt="Mayo College, Ajmer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                  <span className="absolute top-3 left-3 bg-purple-900/90 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-md shadow-sm">
                    Boarding School
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
                    <span className="flex items-center gap-1 bg-black/40 px-2.5 py-0.5 rounded-lg backdrop-blur-sm">
                      <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      4.9 (840+ Reviews)
                    </span>
                    <span className="bg-amber-500/90 text-white text-[10px] px-2 py-0.5 rounded">Estd 1875</span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                    <span className="material-symbols-outlined text-sm text-secondary-container">location_on</span>
                    Ajmer, Rajasthan
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-1 mb-2">
                    Mayo College, Ajmer
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                    187-acre heritage residential campus with 100% pastoral care, 10-hole golf course, and Cambridge / CBSE curriculum.
                  </p>

                  <div className="space-y-2 pt-3 border-t border-purple-50 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Annual Boarding Fee:</span>
                      <strong className="text-primary font-bold">₹7.50 L – ₹9.20 L</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Pastoral Ratio:</span>
                      <strong className="text-slate-800 font-semibold">1:8 Dedicated Staff</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <Link
                  href="/college/mayo-college-ajmer"
                  className="w-full bg-purple-50 hover:bg-primary-container text-primary hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-purple-200"
                >
                  <span>View Campus Profile</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Card 2: SIBM Pune */}
            <div className="flex-none w-[82vw] sm:w-[300px] md:w-[310px] lg:w-[292px] snap-start bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/location-2.jpg"
                    alt="SIBM Pune"
                    loading="lazy"
                    decoding="async"
                    width={300}
                    height={192}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                  <span className="absolute top-3 left-3 bg-amber-600/90 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-md shadow-sm">
                    Management MBA
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
                    <span className="flex items-center gap-1 bg-black/40 px-2.5 py-0.5 rounded-lg backdrop-blur-sm">
                      <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      4.9 (1,420+ Reviews)
                    </span>
                    <span className="bg-emerald-600/90 text-white text-[10px] px-2 py-0.5 rounded">NIRF Top 15</span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                    <span className="material-symbols-outlined text-sm text-secondary-container">location_on</span>
                    Pune, Maharashtra
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-1 mb-2">
                    SIBM, Symbiosis Pune
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                    Premier flagship B-School at Lavale Hilltop. Highest package ₹49.0 LPA with 100% Fortune 500 corporate placements.
                  </p>

                  <div className="space-y-2 pt-3 border-t border-purple-50 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Average CTC:</span>
                      <strong className="text-secondary font-bold">₹28.05 LPA</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Accreditation:</span>
                      <strong className="text-emerald-700 font-semibold">NAAC A++ Grade</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <Link
                  href="/institution/sibm-pune"
                  className="w-full bg-amber-50 hover:bg-secondary text-secondary hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-amber-200"
                >
                  <span>View Institute Details</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Card 3: COEP Technological University */}
            <div className="flex-none w-[82vw] sm:w-[300px] md:w-[310px] lg:w-[292px] snap-start bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveMediaOriginUrl("https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=600&q=80")}
                    alt="COEP Tech University"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                  <span className="absolute top-3 left-3 bg-indigo-900/90 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-md shadow-sm">
                    Engineering B.Tech
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
                    <span className="flex items-center gap-1 bg-black/40 px-2.5 py-0.5 rounded-lg backdrop-blur-sm">
                      <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      4.8 (2,100+ Reviews)
                    </span>
                    <span className="bg-indigo-600/90 text-white text-[10px] px-2 py-0.5 rounded">Govt. Autonomous</span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                    <span className="material-symbols-outlined text-sm text-secondary-container">location_on</span>
                    Pune, Maharashtra
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-1 mb-2">
                    COEP Technological University
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                    Asia&apos;s 3rd oldest engineering institute. MHT-CET &amp; JEE merit admissions with ₹50.5 LPA peak package.
                  </p>

                  <div className="space-y-2 pt-3 border-t border-purple-50 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Annual Tuition:</span>
                      <strong className="text-primary font-bold">₹1.45 L / year</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Placement Rate:</span>
                      <strong className="text-emerald-700 font-semibold">98.4% Conversion</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <Link
                  href="/engineering-colleges"
                  className="w-full bg-indigo-50 hover:bg-indigo-800 text-indigo-900 hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-indigo-200"
                >
                  <span>View Faculty Profile</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Card 4: Woodstock School, Mussoorie */}
            <div className="flex-none w-[82vw] sm:w-[300px] md:w-[310px] lg:w-[292px] snap-start bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveMediaOriginUrl("https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80")}
                    alt="Woodstock School, Mussoorie"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                  <span className="absolute top-3 left-3 bg-emerald-900/90 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-md shadow-sm">
                    IB World Boarding
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-bold">
                    <span className="flex items-center gap-1 bg-black/40 px-2.5 py-0.5 rounded-lg backdrop-blur-sm">
                      <span className="material-symbols-outlined text-amber-400 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      5.0 (620+ Reviews)
                    </span>
                    <span className="bg-emerald-500/90 text-white text-[10px] px-2 py-0.5 rounded">Himalayan Ridge</span>
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                    <span className="material-symbols-outlined text-sm text-secondary-container">location_on</span>
                    Mussoorie, Uttarakhand
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-1 mb-2">
                    Woodstock School
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                    Pristine Himalayan international boarding offering American High School Diploma and IB continuum curriculum.
                  </p>

                  <div className="space-y-2 pt-3 border-t border-purple-50 text-xs">
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Curriculum:</span>
                      <strong className="text-primary font-bold">IB Diploma &amp; AP</strong>
                    </div>
                    <div className="flex justify-between items-center text-slate-600">
                      <span className="font-medium">Global Placements:</span>
                      <strong className="text-emerald-700 font-semibold">100% International</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <Link
                  href="/college/woodstock-school-mussoorie"
                  className="w-full bg-emerald-50 hover:bg-emerald-800 text-emerald-900 hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-emerald-200"
                >
                  <span>Explore Woodstock</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>
          </div>
          )}
        </div>
      </section>

      {/* SECTION: Education Blogs & Admission Guides (Dark Purple Deck Format) */}
      <section className="w-full py-14 md:py-24 bg-[#1f1633] text-white relative overflow-hidden">
        <div className="absolute -left-20 top-1/2 -translate-y-1/2 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -right-20 top-10 w-96 h-96 bg-amber-600/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-12 gap-5">
            <div>
              <span className="text-xs text-secondary-fixed font-bold uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">article</span> ProEduServ Journal &amp; Guides
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl text-white font-bold leading-tight">
                Admission Blogs &amp; Campus Guides
              </h2>
            </div>
            <div className="flex items-center justify-between md:justify-end gap-2.5 flex-wrap">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "boarding", label: "Boarding Schools" },
                    { key: "engineering", label: "Engineering Colleges" },
                    { key: "management", label: "Management (MBA)" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setRatedTab(t.key);
                      if (ratedScrollRef.current) ratedScrollRef.current.scrollLeft = 0;
                    }}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      ratedTab === t.key
                        ? "bg-[#fc6a1f] text-white shadow-sm"
                        : "bg-white text-primary border border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollRow(blogScrollRef, -1)}
                  aria-label="Scroll blogs left"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-900 text-white border border-white/20 flex items-center justify-center transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollRow(blogScrollRef, 1)}
                  aria-label="Scroll blogs right"
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-900 text-white border border-white/20 flex items-center justify-center transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">chevron_right</span>
                </button>
              </div>
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl shadow-lg">
                <span className="material-symbols-outlined text-amber-400 text-lg">auto_stories</span>
                <Link href="/blog" className="text-xs sm:text-sm text-white font-bold hover:underline">All Admission Blogs →</Link>
              </div>
            </div>
          </div>

          <div
            ref={blogScrollRef}
            className="flex gap-4 sm:gap-5 md:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-4 pt-1 px-1 no-scrollbar"
          >
            {(() => {
              const picked =
                cms.blog?.mode === "manual" && cms.blog?.postSlugs?.length
                  ? liveBlogs.filter((b) => cms.blog.postSlugs.includes(b.slug))
                  : liveBlogs;
              return picked.length > 0 ? picked : liveBlogs;
            })().map((blog) => (
              <div
                key={blog.id}
                className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-gradient-to-b from-white/[0.14] to-white/[0.06] backdrop-blur-md rounded-[22px] border border-amber-400/35 shadow-xl hover:border-amber-400/70 transition-all flex flex-col justify-between group overflow-hidden"
              >
                <div>
                  {blog.image_url && (
                    <div className="h-40 w-full overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={resolveMediaOriginUrl(blog.image_url)} alt={blog.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  )}
                  <div className="p-7 pb-0 mb-6">
                    <div className="flex items-center justify-between mb-4 gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 font-bold bg-amber-400/15 border border-amber-400/35 px-2.5 py-0.5 rounded-full">
                        {blog.category || "Admission Guide"}
                      </span>
                      <span className="text-xs text-purple-200 font-medium">
                        {blog.created_at
                          ? new Date(blog.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                          : "Latest Post"}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-bold text-white mb-3 leading-snug line-clamp-2">
                      {blog.title}
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed mb-4 line-clamp-3">
                      {blog.excerpt || "Read our latest verified admission playbook and campus guide."}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between px-7 pb-7 pt-5 border-t border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md text-xs">
                      {(blog.author_name || "PE").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{blog.author_name || "ProEduServ Desk"}</h4>
                      <p className="text-xs text-purple-200 inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs text-amber-300">visibility</span>
                        {Number(blog.views || 0) === 1 ? "1 view" : `${formatViews(Number(blog.views || 0))} views`}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/blog/${blog.slug}`}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-900 text-white flex items-center justify-center transition-all flex-shrink-0"
                    title={blog.title}
                  >
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </Link>
                </div>
              </div>
            ))}
            {liveBlogs.length === 0 && (<>
            <div className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-gradient-to-b from-white/[0.12] to-white/[0.04] backdrop-blur-md p-6 sm:p-7 rounded-[22px] border border-white/15 shadow-xl hover:border-amber-400/50 transition-all flex flex-col justify-between group">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 font-bold bg-amber-400/10 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                    Boarding Guide
                  </span>
                  <span className="text-xs text-purple-200 font-medium">5 min read</span>
                </div>
                <h3 className="font-serif text-xl font-bold text-white mb-3 leading-snug">
                  CBSE vs IB vs ICSE: Choosing the Right Residential School Board
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed mb-4">
                  Compare curriculum rigor, global university recognition, hostel pastoral care, and annual boarding fee structures before finalizing your child&apos;s school.
                </p>
              </div>
              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md text-xs">
                    PE
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Residential Advisory</h4>
                    <p className="text-xs text-purple-200">Updated for 2027–28</p>
                  </div>
                </div>
                <Link
                  href="/blog"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-900 text-white flex items-center justify-center transition-all flex-shrink-0"
                  title="Read Admission Blogs"
                >
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>

            <div className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-gradient-to-b from-white/[0.12] to-white/[0.04] backdrop-blur-md p-6 sm:p-7 rounded-[22px] border border-white/15 shadow-xl hover:border-secondary-container/50 transition-all flex flex-col justify-between group">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1 text-[11px] text-secondary-fixed font-bold bg-secondary-container/20 border border-secondary-container/40 px-2.5 py-0.5 rounded-full">
                    Engineering Admissions
                  </span>
                  <span className="text-xs text-purple-200 font-medium">6 min read</span>
                </div>
                <h3 className="font-serif text-xl font-bold text-white mb-3 leading-snug">
                  How to Evaluate B.Tech Colleges Beyond Rankings: Cutoffs &amp; ROI
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed mb-4">
                  A practical checklist covering JEE Main &amp; state CET cutoffs, median vs highest packages, lab infrastructure, and branch-wise placement trends.
                </p>
              </div>
              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-orange-500 to-amber-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md text-xs">
                    BTech
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Engineering Desk</h4>
                    <p className="text-xs text-purple-200">Cutoffs &amp; Placements</p>
                  </div>
                </div>
                <Link
                  href="/blog"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-secondary-container hover:text-white text-white flex items-center justify-center transition-all flex-shrink-0"
                  title="Read Engineering Blogs"
                >
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>

            <div className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-gradient-to-b from-white/[0.12] to-white/[0.04] backdrop-blur-md p-6 sm:p-7 rounded-[22px] border border-white/15 shadow-xl hover:border-emerald-400/50 transition-all flex flex-col justify-between group">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-bold bg-emerald-400/10 border border-emerald-400/30 px-2.5 py-0.5 rounded-full">
                    MBA &amp; PGDM
                  </span>
                  <span className="text-xs text-purple-200 font-medium">4 min read</span>
                </div>
                <h3 className="font-serif text-xl font-bold text-white mb-3 leading-snug">
                  CAT, XAT &amp; SNAP 2026: Shortlisting High-ROI B-Schools in India
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed mb-4">
                  Understand percentile brackets, total programme fees, average CTC benchmarks, and scholarship options across India&apos;s top management institutes.
                </p>
              </div>
              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md text-xs">
                    MBA
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Management Desk</h4>
                    <p className="text-xs text-purple-200">ROI &amp; Entrance Guide</p>
                  </div>
                </div>
                <Link
                  href="/blog"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-emerald-500 hover:text-white text-white flex items-center justify-center transition-all flex-shrink-0"
                  title="Read Management Blogs"
                >
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>
            </>)}
          </div>
        </div>
      </section>

      {/* SECTION: Explore Engineering Colleges By Branch & By Fees */}
      <EngineeringDiscoveryWidgets category={selectedCategory} />

      {/* SECTION: Highest Rated Schools & Colleges in India (Clean Light Spotlight Format) */}
      <section className="w-full py-14 md:py-24 bg-[#faf6fe] border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-12 gap-5">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2">
                National Benchmark Ratings &amp; Audits
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl text-on-surface font-bold leading-tight">
                Highest Rated Schools &amp; Colleges in India
              </h2>
            </div>
            <div className="flex items-center justify-between md:justify-end gap-2.5 flex-wrap">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "boarding", label: "Boarding Schools" },
                    { key: "engineering", label: "Engineering Colleges" },
                    { key: "management", label: "Management (MBA)" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setRatedTab(t.key);
                      if (ratedScrollRef.current) ratedScrollRef.current.scrollLeft = 0;
                    }}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      ratedTab === t.key
                        ? "bg-[#fc6a1f] text-white shadow-sm"
                        : "bg-white text-primary border border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollRow(ratedScrollRef, -1)}
                  aria-label="Scroll highest rated left"
                  className="w-10 h-10 rounded-full bg-white border border-purple-200 text-primary hover:bg-primary hover:text-white shadow-sm flex items-center justify-center transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">chevron_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollRow(ratedScrollRef, 1)}
                  aria-label="Scroll highest rated right"
                  className="w-10 h-10 rounded-full bg-white border border-purple-200 text-primary hover:bg-primary hover:text-white shadow-sm flex items-center justify-center transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">chevron_right</span>
                </button>
              </div>
              <Link
                href="/states"
                className="text-xs text-primary font-bold bg-white hover:bg-primary hover:text-white px-4 py-2.5 rounded-xl flex items-center gap-1.5 border border-purple-200/80 shadow-sm transition-all"
              >
                <span className="material-symbols-outlined text-amber-500 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                  star
                </span>
                <span>View All Top Rated →</span>
              </Link>
            </div>
          </div>

          <div
            ref={ratedScrollRef}
            className="flex gap-4 sm:gap-5 md:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-4 pt-1 px-1 no-scrollbar"
          >
            {(() => {
              const filteredRated = highestRatedLive.filter((it: any) => {
                if (it._cat) return it._cat === ratedTab;
                if (it._kind === "boarding_school") return ratedTab === "boarding";
                const secs = Array.isArray(it.sections) ? it.sections.map((s: any) => String(s).toLowerCase()) : [];
                if (secs.includes("management")) return ratedTab === "management";
                return ratedTab === "engineering";
              });
              return filteredRated.length > 0 ? (
                filteredRated.slice(0, 12).map((item: any, idx: number) => {
                const isSchool = item._kind === "boarding_school";
                const effRating = Number(item.effective_rating ?? item.manual_rating ?? item.rating ?? 4.5).toFixed(1);
                const revs = Number(item.effective_reviews_count ?? item.extra_reviews ?? 0);
                const viewsCount = Number(item.effective_views ?? item.views ?? (Number(item.view_count || 0) + Number(item.extra_views || 0)));
                const href = isSchool ? `/boarding-school/${item.slug}` : `/college/${item.slug}`;
                const badgeText = isSchool
                  ? "Boarding School"
                  : Array.isArray(item.sections) && item.sections.includes("management")
                  ? "Management (MBA)"
                  : "Engineering (B.Tech)";
                return (
                  <div key={item.slug || idx} className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-white rounded-[24px] shadow-md border border-purple-200/70 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all">
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-primary">
                          {badgeText}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-primary border border-purple-200/70"
                            title={`${viewsCount.toLocaleString("en-IN")} views`}
                          >
                            <span className="material-symbols-outlined text-sm text-secondary">visibility</span>
                            {formatViews(viewsCount)}
                          </span>
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                            {effRating} ★ {revs > 0 ? `(${revs})` : ""}
                          </span>
                        </div>
                      </div>
                      <div>
                        <h3 className="font-serif text-2xl font-bold text-primary line-clamp-2">{item.name}</h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">{[item.city, item.state].filter(Boolean).join(", ")}</p>
                      </div>
                      <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-3">
                        {item.short_description || `Verified ${badgeText.toLowerCase()} campus with transparent fees and admissions on ProEduServ.`}
                      </p>
                    </div>
                    <div className="px-6 pb-6">
                      <Link
                        href={href}
                        className="w-full bg-primary hover:bg-primary-container text-white py-3 rounded-xl transition-all text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
                      >
                        <span>View Profile</span>
                        <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
            <>
            <div className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-white rounded-[24px] shadow-md border border-purple-200/70 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-primary">
                    Boarding School
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                    5.0 ★
                  </span>
                </div>
                <div>
                  <h3 className="font-serif text-2xl font-bold text-primary">The Doon School</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">Dehradun, Uttarakhand • CBSE / IB</p>
                </div>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  72-acre heritage residential campus with 1:8 faculty-student ratio and global university placements.
                </p>
                <div className="grid grid-cols-2 gap-2.5 bg-surface-container-low rounded-2xl p-3.5 text-xs">
                  <div>
                    <span className="text-outline block text-[10px] uppercase font-bold">Rank</span>
                    <strong className="text-primary font-bold">#1 Boarding</strong>
                  </div>
                  <div>
                    <span className="text-outline block text-[10px] uppercase font-bold">Ratio</span>
                    <strong className="text-secondary font-bold">1:8 Pastoral</strong>
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6">
                <Link
                  href="/college/the-doon-school-dehradun"
                  className="w-full bg-primary hover:bg-primary-container text-white py-3 rounded-xl transition-all text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>View Doon School Profile</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>

            <div className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-white rounded-[24px] shadow-md border border-orange-200/80 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-secondary">
                    Engineering (B.Tech)
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                    4.9 ★
                  </span>
                </div>
                <div>
                  <h3 className="font-serif text-2xl font-bold text-primary">R.V. College of Engineering</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">Bengaluru, Karnataka • NAAC • AICTE</p>
                </div>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Premier autonomous engineering campus with strong R&amp;D labs and top-tier tech placements.
                </p>
                <div className="grid grid-cols-2 gap-2.5 bg-surface-container-low rounded-2xl p-3.5 text-xs">
                  <div>
                    <span className="text-outline block text-[10px] uppercase font-bold">Highest CTC</span>
                    <strong className="text-secondary font-bold">₹56.00 LPA</strong>
                  </div>
                  <div>
                    <span className="text-outline block text-[10px] uppercase font-bold">Average CTC</span>
                    <strong className="text-primary font-bold">₹11.47 LPA</strong>
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6">
                <Link
                  href="/top-engineering-colleges"
                  className="w-full bg-secondary-container hover:bg-secondary text-white py-3 rounded-xl transition-all text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>Explore Engineering Colleges</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>

            <div className="flex-none w-[84vw] sm:w-[335px] md:w-[360px] lg:w-[375px] snap-start bg-white rounded-[24px] shadow-md border border-indigo-200/80 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-900">
                    Management (MBA)
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                    4.9 ★
                  </span>
                </div>
                <div>
                  <h3 className="font-serif text-2xl font-bold text-primary">SIBM Pune</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">Pune, Maharashtra • NAAC A++</p>
                </div>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Top residential B-School with Fortune 500 recruiters, global immersion, and high-ROI MBA programmes.
                </p>
                <div className="grid grid-cols-2 gap-2.5 bg-surface-container-low rounded-2xl p-3.5 text-xs">
                  <div>
                    <span className="text-outline block text-[10px] uppercase font-bold">Average CTC</span>
                    <strong className="text-primary font-bold">₹28.05 LPA</strong>
                  </div>
                  <div>
                    <span className="text-outline block text-[10px] uppercase font-bold">Rank</span>
                    <strong className="text-secondary font-bold">NIRF Top 15</strong>
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6">
                <Link
                  href="/college/sibm-pune"
                  className="w-full bg-indigo-700 hover:bg-indigo-800 text-white py-3 rounded-xl transition-all text-xs font-bold shadow-sm flex items-center justify-center gap-1.5"
                >
                  <span>View SIBM Pune Profile</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>
            </>
            );
            })()}
          </div>
        </div>
      </section>

      {/* SECTION: Animated Free Admissions Counselling Banner */}
      {cms.counsellingCta?.style?.visible !== false && (
      <section
        className="w-full py-16 md:py-20 bg-gradient-to-br from-[#35115c] via-[#451773] to-[#260b45] text-white relative overflow-hidden"
        style={styleToCss(cms.counsellingCta?.style)}
      >
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl animate-pulse pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-orange-400/20 blur-3xl animate-pulse pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3 text-center lg:text-left">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#ffb580] bg-white/10 px-3.5 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#fc7129] animate-ping" />
              {cms.counsellingCta?.label || "100% Free & Unbiased Guidance"}
            </span>
            <h2 className="font-serif text-3xl md:text-4xl font-bold leading-tight">
              {cms.counsellingCta?.heading || `Not sure which ${selectedCategory === "Boarding Schools" ? "boarding school" : selectedCategory === "Management" ? "MBA / PGDM college" : "engineering college"} fits best?`}
            </h2>
            <p className="text-sm md:text-base text-purple-100 leading-relaxed">
              {cms.counsellingCta?.description || "Talk to an experienced ProEduServ Counsellor for personalized shortlisting, fee-ROI comparison, cutoff insights, and campus visit scheduling."}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => {
                const link = cms.counsellingCta?.button1?.link;
                if (link && !link.startsWith("#")) {
                  window.location.href = link;
                } else {
                  window.dispatchEvent(new CustomEvent("proeduserv-counsellor"));
                }
              }}
              style={cms.counsellingCta?.style?.buttonColor ? { backgroundColor: cms.counsellingCta.style.buttonColor, color: cms.counsellingCta.style.buttonTextColor || "#ffffff" } : undefined}
              className="px-7 py-4 rounded-2xl bg-[#fc7129] hover:bg-[#e8611c] text-white font-bold text-sm shadow-xl hover:shadow-2xl hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-2.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl animate-bounce">support_agent</span>
              <span>{cms.counsellingCta?.button1?.text || "Talk to a Counsellor Now"}</span>
            </button>
            {cms.counsellingCta?.button2?.text && (
              <Link
                href={cms.counsellingCta.button2.link || "/states"}
                className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm transition-all"
              >
                {cms.counsellingCta.button2.text}
              </Link>
            )}
          </div>
        </div>
      </section>
      )}

      {/* SECTION: Frequently Asked Questions (FAQ) */}
      {cms.faq?.style?.visible !== false && (
      <section className="w-full py-20 md:py-28 bg-[#fdf9ff]" style={styleToCss(cms.faq?.style)}>
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2 px-3 py-1 bg-purple-100 text-primary w-fit mx-auto rounded-full">
              {cms.faq?.label || "Clarity & Assurance"}
            </span>
            <h2 className="font-serif text-3xl md:text-5xl text-on-surface font-bold mb-4">
              {cms.faq?.heading || "Frequently Asked Questions"}
            </h2>
            <p className="text-base text-on-surface-variant">
              {cms.faq?.subtext || "Transparent answers to help students and parents navigate admissions with complete confidence."}
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {(customHomeFaqs.length > 0 ? customHomeFaqs : (cms.faq?.items?.length ? cms.faq.items.map((x, i) => ({ q: x.question, a: x.answer, accent: i % 2 === 0 ? "primary" : "secondary" })) : faqs)).map((faq, idx) => {
              const isOpen = openFaq === idx;
              const isPrimary = faq.accent === "primary";
              return (
                <div
                  key={idx}
                  onClick={() => toggleFaq(idx)}
                  className={`bg-white rounded-2xl p-6 shadow-sm border-l-4 transition-all duration-200 cursor-pointer ${
                    isPrimary ? "border-l-primary-container border-purple-100 hover:border-purple-200" : "border-l-secondary-container border-orange-100 hover:border-orange-200"
                  } border-y border-r hover:shadow-md`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3
                      className={`text-base md:text-lg font-bold select-none ${
                        isPrimary ? "text-primary" : "text-on-surface"
                      }`}
                    >
                      {faq.q}
                    </h3>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${
                        isPrimary
                          ? "bg-purple-50 text-primary"
                          : "bg-orange-50 text-secondary-container"
                      } ${isOpen ? "rotate-180" : ""}`}
                    >
                      <span className="material-symbols-outlined text-lg">
                        keyboard_arrow_down
                      </span>
                    </span>
                  </div>
                  {isOpen && (
                    <div className="pt-4 mt-3 border-t border-slate-100 text-sm md:text-base text-on-surface-variant leading-relaxed animate-fadeIn">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      )}
    </>
  );
}
