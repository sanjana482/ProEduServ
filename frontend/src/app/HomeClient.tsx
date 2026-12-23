"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import HomeAdditionalSections from "./components/HomeAdditionalSections";
import FeaturedBento, { type BentoSource } from "./components/FeaturedBento";
import LocationModal from "./components/LocationModal";
import AnimatedBackground from "./components/AnimatedBackground";
import { InstantSearchBar } from "./components/InstantSearchBar";
import JsonLd from "./components/JsonLd";
import { readPreference, PREF_EVENT } from "./lib/preferences";
import { useHomepageCms } from "./lib/useHomepageCms";
import { styleToCss } from "./lib/homepageCms";
import { API_URL, resolveMediaOriginUrl } from "./lib/api";

export default function HomeClient() {
  const router = useRouter();
  const { cms, dbStats, homeSeo } = useHomepageCms();
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("All India");
  const [selectedCategory, setSelectedCategory] = useState("Engineering");
  const [statePickerTarget, setStatePickerTarget] = useState<{ name: string; slug: string } | null>(null);
  const [featuredTab, setFeaturedTab] = useState<"boarding" | "engineering" | "management">("boarding");
  const [featuredItems, setFeaturedItems] = useState<BentoSource[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [homeHero, setHomeHero] = useState<{ badge?: string; title?: string; subtitle?: string }>({});

  useEffect(() => {
    const syncFromCookie = () => {
      const pref = readPreference();
      if (pref?.location) {
        setSelectedLocation(pref.location);
      } else {
        setSelectedLocation("All India");
      }
      if (pref?.category) {
        setSelectedCategory(pref.category);
      }
    };
    syncFromCookie();
    window.addEventListener(PREF_EVENT, syncFromCookie);
    return () => window.removeEventListener(PREF_EVENT, syncFromCookie);
  }, []);

  useEffect(() => {
    const apiBase = API_URL;
    let active = true;
    const normalizeSectionRow = (row: any) => {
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
        views: Number(obj.view_count || 0) + Number(obj.extra_views || 0),
        badge: row.badge || "Featured",
        highlight: row.highlight_text || "",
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
        if (Array.isArray(data?.featured) && data.featured.length > 0) {
          if (active) setFeaturedItems(data.featured);
          return;
        }
        const fb = await fetch(`${apiBase}/sections/featured/`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const rows = Array.isArray(fb?.results) ? fb.results : Array.isArray(fb) ? fb : [];
        const norm = rows.filter((x: any) => x?.is_active !== false).map(normalizeSectionRow).filter(Boolean);
        if (active) setFeaturedItems(norm);
      })
      .catch(async () => {
        const fb = await fetch(`${apiBase}/sections/featured/`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        const rows = Array.isArray(fb?.results) ? fb.results : Array.isArray(fb) ? fb : [];
        const norm = rows.filter((x: any) => x?.is_active !== false).map(normalizeSectionRow).filter(Boolean);
        if (active) setFeaturedItems(norm);
      });

    fetch(`${apiBase}/site-config/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!active || !cfg?.home_seo) return;
        if (cfg.home_seo.seo_title && cfg.home_seo.seo_title !== "ProEduServ - India's Trusted Academic Search Platform") document.title = cfg.home_seo.seo_title;
        if (cfg.home_seo.seo_description) {
          let meta = document.querySelector('meta[name="description"]');
          if (!meta) {
            meta = document.createElement('meta');
            meta.setAttribute('name', 'description');
            document.head.appendChild(meta);
          }
          meta.setAttribute('content', cfg.home_seo.seo_description);
        }
      })
      .catch(() => {});

    fetch(`${apiBase}/sections/content/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        const c = res?.content || res?.results?.[0] || res;
        if (active && c) {
          const clean = (v?: string) => (v ? String(v).replace(/^"+|"+$/g, "").trim() : undefined);
          setHomeHero({
            badge: clean(c.hero_tag || c.hero_badge),
            title: clean(c.hero_title),
            subtitle: clean(c.hero_subtitle),
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const heroCfg = cms.hero;
  const heroStatsCfg = cms.heroStats;
  const instCta = cms.institutionCta;
  const featuredCfg = cms.featured;
  // Every featured institution (boarding + management + engineering, mixed). Manual picks win when mode = Manual.
  const pickedFeatured = Array.isArray(featuredCfg.items) ? featuredCfg.items : [];
  const rawBentoItems: any[] =
    pickedFeatured.length > 0
      ? pickedFeatured
      : featuredItems;
  const bentoItems: any[] = rawBentoItems.length > 0 ? rawBentoItems : [
    {
      id: "def-1",
      name: "College of Engineering Pune (COEP Tech)",
      slug: "coep-technological-university-pune",
      city: "Pune",
      state: "Maharashtra",
      rating: 4.8,
      reviews: 1420,
      badge: "Engineering (B.Tech)",
      description: "Established in 1854, Asia's 3rd oldest engineering institute with strong placements & MHT-CET/JEE cutoffs.",
      link: "/engineering-colleges/maharashtra",
    },
    {
      id: "def-2",
      name: "Symbiosis Institute of Business Management (SIBM)",
      slug: "sibm-pune",
      city: "Pune",
      state: "Maharashtra",
      rating: 4.9,
      reviews: 980,
      badge: "Management (MBA)",
      description: "Flagship B-School under Symbiosis Deemed University with 300-acre residential hilltop campus.",
      link: "/management-colleges/maharashtra",
    },
    {
      id: "def-3",
      name: "The Doon School",
      slug: "the-doon-school-dehradun",
      city: "Dehradun",
      state: "Uttarakhand",
      rating: 4.9,
      reviews: 640,
      badge: "Boarding School",
      description: "Heritage 72-acre residential boarding campus offering IB & ISC with 1:8 pastoral faculty ratio.",
      link: "/boarding-schools/uttarakhand",
    },
  ];

  const formatAutoStat = (st: { value: string; auto: boolean; key?: string }) => {
    if (!st.auto || !dbStats) return st.value;
    if (st.key === "totalInstitutes" && dbStats.totalInstitutes > 0) {
      return `${dbStats.totalInstitutes.toLocaleString("en-IN")}+`;
    }
    if (st.key === "totalStates" && dbStats.totalStates > 0) {
      return String(dbStats.totalStates);
    }
    if (st.key === "totalCities" && dbStats.totalCities > 0) {
      return `${dbStats.totalCities}+`;
    }
    return st.value;
  };

  useEffect(() => {
    const title = homeSeo?.seo_title || cms.seo?.title;
    const desc = homeSeo?.seo_description || cms.seo?.description;
    if (title && title !== "ProEduServ - India's Trusted Academic Search Platform" && typeof document !== "undefined") document.title = title;
    if (desc && typeof document !== "undefined") {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "description");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", desc);
    }
  }, [homeSeo, cms.seo]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pref = readPreference();
    const catRoute = pref?.category?.toLowerCase().includes("management")
      ? "management-colleges"
      : pref?.category?.toLowerCase().includes("boarding")
      ? "boarding-schools"
      : "engineering-colleges";

    if (selectedLocation && selectedLocation !== "All India") {
      const slug = selectedLocation.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      router.push(`/${catRoute}/${slug}`);
    } else if (searchQuery.trim()) {
      router.push(`/${catRoute}/maharashtra?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      setIsLocationModalOpen(true);
    }
  };
  const homeSchemaFaqs = (
    cms.faq?.items?.length
      ? cms.faq.items
      : [
          {
            question: "How is ProEduServ different from traditional admission consultants?",
            answer: "ProEduServ is an independent educational discovery network powered by verified fee audits, NIRF/AISHE data, and zero-brokerage admissions counselling.",
          },
          {
            question: "Are institute fees and placement reports audited and verified?",
            answer: "Yes. Every school and college listing tracks annual tuition, hostel charges, entrance exam cutoffs, and placement disclosures.",
          },
          {
            question: "Can parents schedule direct campus visits through ProEduServ?",
            answer: "Yes. Families can connect directly with ProEduServ Academic Advisors to schedule guided campus visits and hostel inspections.",
          },
          {
            question: "Is the 1-on-1 counselling service completely free for students and parents?",
            answer: "Yes. Shortlisting, institutional comparisons, and admissions advisory are 100% free across all 28 states and union territories.",
          },
          {
            question: "What categories of institutions are listed on ProEduServ?",
            answer: "ProEduServ covers residential Boarding Schools (CBSE, ICSE, IB, IGCSE, State Board), Engineering Colleges (B.Tech/B.E./M.Tech), and Management B-Schools (MBA/PGDM) across India.",
          },
          {
            question: "How can I compare multiple schools or colleges side by side?",
            answer: "Use our Multi-College & School Comparison tool to evaluate annual fees, rankings, boards/exams accepted, placement CTC, and campus facilities side by side.",
          },
          {
            question: "Does ProEduServ charge any brokerage or hidden admission fee?",
            answer: "No. ProEduServ is a zero-brokerage platform—parents and students pay tuition and hostel fees directly to the institution's official account.",
          },
          {
            question: "Are parent and student reviews moderated before publishing?",
            answer: "Yes. Every review is verified and moderated by our editorial team to ensure authentic, helpful campus feedback.",
          },
          {
            question: "Can schools or colleges claim and update their official profile?",
            answer: "Yes, authorized registrars and principals can register via Institution Login and submit official profile, fee, and facility updates for approval.",
          },
          {
            question: "How often are fee structures, cutoffs, and rankings updated?",
            answer: "Our data verification team updates fee schedules, NIRF ranks, entrance exam cutoffs, and placement statistics ahead of every admission cycle.",
          },
        ]
  );

  return (
    <div className="flex flex-col w-full">
      <JsonLd
        website={{
          name: "ProEduServ",
          url: "/",
          description: homeSeo?.seo_description || cms.seo?.description,
          searchTarget: "/engineering-colleges?q=",
          telephone: cms.footer?.helpline || undefined,
          email: cms.footer?.email || undefined,
        }}
        faqs={homeSchemaFaqs}
      />
      {/* Interactive Animated Background Behind Hero */}
      <div className="relative w-full overflow-hidden isolate">
        <AnimatedBackground />

        {/* HERO SECTION: Split Layout */}
        <div className="max-w-7xl mx-auto px-4 md:px-6 pt-6 md:pt-12 pb-16 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            {/* Left Hero Content */}
            <div className="lg:col-span-7 flex flex-col items-start">
              {/* Institutional Verified Tag */}
              <div className="animate-fade-in-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-high text-primary font-label-sm text-xs font-semibold shadow-sm mb-6 border border-primary-container/10" style={heroCfg.style?.badgeColor ? { backgroundColor: heroCfg.style.badgeColor, color: "#fff" } : undefined}>
                <span className="material-symbols-outlined text-secondary-container text-base">
                  verified
                </span>
                <span>{heroCfg.badge || homeHero.badge}</span>
              </div>

              {/* Main Serif Headline */}
              <h1
                className="animate-fade-in-up font-serif text-4xl sm:text-5xl md:text-6xl text-on-surface mb-6 tracking-tight leading-[1.15]"
                style={{ animationDelay: "150ms", ...(heroCfg.style?.headingColor ? { color: heroCfg.style.headingColor } : {}) }}
              >
                {heroCfg.title || homeHero.title}
              </h1>

              <p
                className="animate-fade-in-up font-sans text-base md:text-lg text-on-surface-variant max-w-xl mb-10 leading-relaxed"
                style={{ animationDelay: "250ms", ...(heroCfg.style?.subtextColor ? { color: heroCfg.style.subtextColor } : {}) }}
              >
                {heroCfg.subtitle || homeHero.subtitle}
              </p>

              {/* Search Bar Box with Live College & School Autocomplete + Location Trigger */}
              <div className="animate-fade-in-up w-full max-w-2xl mb-12 relative z-30" style={{ animationDelay: "350ms" }}>
                <InstantSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onSubmit={handleSearchSubmit}
                  placeholder={heroCfg.searchPlaceholder || "Search school, college or city (e.g. Pune, RVCE, Doon)..."}
                  rightSlot={
                    <button
                      type="button"
                      onClick={() => setIsLocationModalOpen(true)}
                      title="Click to explore all 28 states & top cities"
                      style={heroCfg.style?.buttonColor ? { backgroundColor: heroCfg.style.buttonColor, color: heroCfg.style.buttonTextColor || "#ffffff" } : undefined}
                      className="bg-primary-container hover:bg-primary text-on-primary font-semibold text-sm px-6 py-3.5 rounded-xl shadow-sm hover:shadow-md active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 flex-shrink-0 group cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-lg">
                        location_on
                      </span>
                      <span>{selectedLocation !== "All India" ? selectedLocation : (heroCfg.locationLabel || "Location")}</span>
                    </button>
                  }
                />
              </div>

              {/* 3 Stat Metrics */}
              {heroStatsCfg.visible !== false && (
              <div
                className="animate-fade-in-up grid grid-cols-3 gap-2 sm:gap-3 md:gap-6 w-full max-w-xl"
                style={{ animationDelay: "450ms" }}
              >
                {heroStatsCfg.items.slice(0, 3).map((st, idx) => (
                  <div key={idx} className="bg-surface-container-lowest p-3 sm:p-4 md:p-5 rounded-2xl shadow-sm hover:-translate-y-1 hover:shadow-md transition-all duration-300 flex flex-col border border-primary-container/10 group cursor-default">
                    <span className="font-serif text-xl sm:text-2xl md:text-3xl text-primary font-bold tracking-tight group-hover:scale-105 transition-transform duration-300 inline-block">
                      {formatAutoStat(st)}
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-bold text-on-surface-variant mt-1 uppercase tracking-wider">
                      {st.label}
                    </span>
                  </div>
                ))}
              </div>
              )}
            </div>

            {/* Right Hero Collage & Architectural Arches */}
            <div className="lg:col-span-5 relative w-full h-[350px] sm:h-[460px] md:h-[540px] flex items-center justify-center">
              {/* Background Architectural Arch 1: Deep Purple */}
              <div className="absolute right-2 sm:right-4 top-2 sm:top-4 w-48 sm:w-72 h-[290px] sm:h-[420px] bg-primary-container rounded-t-[100px] sm:rounded-t-[140px] rounded-b-2xl opacity-90 shadow-xl overflow-hidden hover:scale-[1.02] transition-transform duration-700">
                <div className="w-full h-full bg-gradient-to-t from-primary to-transparent opacity-60" />
              </div>

              {/* Secondary Arch: Orange Terracotta Accent */}
              <div className="animate-float-slow absolute left-2 sm:left-6 bottom-2 sm:bottom-4 w-44 sm:w-60 h-[220px] sm:h-[320px] bg-secondary-container rounded-t-[90px] sm:rounded-t-[120px] rounded-b-2xl opacity-95 shadow-lg transform -rotate-3 overflow-hidden flex flex-col justify-end p-4 sm:p-6 hover:rotate-0 transition-transform duration-500">
                <div className="text-on-primary">
                  <span className="font-serif text-2xl sm:text-3xl md:text-4xl leading-none font-bold block mb-1">
                    {heroStatsCfg.items[3]?.value || "99.4%"}
                  </span>
                  <span className="text-[11px] sm:text-xs font-semibold opacity-90 block">
                    {heroStatsCfg.items[3]?.label || "Parent Satisfaction Rate"}
                  </span>
                </div>
              </div>

              {/* Primary Hero Photo Card Inside Arch Silhouette */}
              <div className="relative z-10 w-52 sm:w-72 md:w-80 h-[280px] sm:h-[400px] rounded-t-[110px] sm:rounded-t-[150px] rounded-b-2xl overflow-hidden shadow-2xl bg-surface-container-lowest group hover:shadow-2xl transition-all duration-500">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  width={320}
                  height={400}
                  fetchPriority="high"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  alt="Student on collegiate campus"
                  src={heroCfg.image && heroCfg.image !== "/hero-campus.jpg" ? heroCfg.image : "https://lh3.googleusercontent.com/aida-public/AB6AXuCcTWdDBkW5neKYtw2PANyUFUeQ_P1S4MCqibrC9Ow7YyiSrCAgkCGTPUaDYXV_3h3_a6jvemmU7SRTLTsJCGhrnVqfGRtpd-uWLwi-D8nlCnX8lk5sbjNS6sCfBc3Oklni0W5mS86TZZ8sL64bCVkUozpdScK1qZ_AUZLAtwGZ09keflxfXrY82J_WeUluk0_kzEOzNfIuDdLFsgROiZ7OCsDKCN_KjqJk6wgrs58X"}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-on-background/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-on-primary">
                  <p className="font-bold text-sm">{heroCfg.tourCard?.title || "Campus Discovery Tour"}</p>
                  <p className="text-xs opacity-90">{heroCfg.tourCard?.subtitle || "Dehradun, Pune & Mumbai"}</p>
                </div>
              </div>

              {/* Floating Badge 1: CBSE & IB Verified */}
              <div className="animate-float absolute -top-2 left-2 z-20 bg-surface-container-lowest/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-3 border border-primary-container/10 hover:scale-105 transition-transform duration-200">
                <div className="w-9 h-9 rounded-xl bg-surface-container-high flex items-center justify-center text-primary flex-shrink-0">
                  <span className="material-symbols-outlined text-xl">workspace_premium</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-primary">CBSE &amp; IB Verified</p>
                  <p className="text-[11px] text-on-surface-variant">Residential Protocols</p>
                </div>
              </div>

              {/* Floating Badge 2: NIRF Top Ranked */}
              <div className="animate-float-reverse absolute bottom-12 -right-4 z-20 bg-surface-container-lowest/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-3 border border-primary-container/10 hover:scale-105 transition-transform duration-200">
                <div className="w-9 h-9 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary flex-shrink-0">
                  <span className="material-symbols-outlined text-xl">military_tech</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-secondary">NIRF Top Ranked</p>
                  <p className="text-[11px] text-on-surface-variant">Validated Placement CTC</p>
                </div>
              </div>

              {/* Micro Stat Pill */}
              <div className="animate-float-slow absolute top-1/2 -left-6 z-20 bg-surface-container-lowest shadow-lg px-3 py-1.5 rounded-xl flex items-center gap-2 border border-primary-container/10">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-secondary-container animate-ping" />
                <span className="text-xs text-on-surface font-semibold">Admissions Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION: Category Exploration (3 Large Numbered Rows) */}
      <section className="w-full py-16 md:py-24 bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-2">
                Institutional Sectors
              </span>
              <h2 className="font-serif text-3xl md:text-4xl text-on-surface">
                Choose the right academic path for your future.
              </h2>
            </div>
            <p className="font-sans text-sm md:text-base text-on-surface-variant max-w-md">
              Browse verified boarding schools, premier MBA campuses, and top engineering institutes across India with transparent fees and placement insights.
            </p>
          </div>

          {/* 3 Distinct Numbered Row Cards */}
          <div className="flex flex-col gap-6">
            {/* ROW 01: Boarding Schools */}
            <div className="hover-lift group bg-surface-container-low hover:bg-surface-container transition-all duration-300 rounded-[20px] p-6 md:p-8 shadow-sm hover:shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-primary-container/5 hover:border-primary-container/20">
              <div className="flex items-start gap-6 md:gap-8 flex-1">
                <span className="font-serif text-4xl md:text-5xl font-bold text-primary-container leading-none opacity-80 pt-1 group-hover:opacity-100 group-hover:scale-110 transition-transform duration-300">
                  01
                </span>
                <div className="flex flex-col max-w-3xl">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="font-serif text-2xl text-primary font-bold group-hover:text-primary-container transition-colors">
                      Boarding Schools
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-container-highest text-primary">
                      Grades IV – XII
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary-fixed text-secondary">
                      Pastoral Care Certified
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed mb-4">
                    Residential excellence, pastoral care, 24/7 security, Cambridge/IB/CBSE curriculums and pristine campus environments across Dehradun, Ooty, Panchgani and Mussoorie.
                  </p>
                  <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant flex-wrap">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">shield</span> CCTV &amp; Medical Infirmary
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">sports_cricket</span> Olympic Athletics
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">menu_book</span> IB World Authorized
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0 flex items-center lg:self-center">
                <Link
                  href="/boarding-schools"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:text-on-primary bg-surface-container-lowest group-hover:bg-primary-container px-6 py-3.5 rounded-xl shadow-sm group-hover:shadow-md transition-all duration-300"
                >
                  <span>Explore Boarding Schools</span>
                  <span className="material-symbols-outlined text-base group-hover:translate-x-1.5 transition-transform duration-300">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </div>

            {/* ROW 02: Management Colleges */}
            <div className="hover-lift group bg-surface-container-low hover:bg-surface-container transition-all duration-300 rounded-[20px] p-6 md:p-8 shadow-sm hover:shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-primary-container/5 hover:border-primary-container/20">
              <div className="flex items-start gap-6 md:gap-8 flex-1">
                <span className="font-serif text-4xl md:text-5xl font-bold text-primary-container leading-none opacity-80 pt-1 group-hover:opacity-100 group-hover:scale-110 transition-transform duration-300">
                  02
                </span>
                <div className="flex flex-col max-w-3xl">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="font-serif text-2xl text-primary font-bold group-hover:text-primary-container transition-colors">
                      Management Colleges
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-container-highest text-primary">
                      MBA / PGDM
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary-fixed text-secondary">
                      AACSB &amp; AMBA
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed mb-4">
                    Premier MBA &amp; PGDM programs with AACSB/AMBA accreditations, verified placement CTC reports, and industry corporate partnerships in Mumbai, Pune, Bangalore, and Delhi NCR.
                  </p>
                  <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant flex-wrap">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">trending_up</span> Median CTC Audit
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">corporate_fare</span> 400+ Fortune Recruiters
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">handshake</span> International Immersion
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0 flex items-center lg:self-center">
                <Link
                  href="/management-colleges"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:text-on-primary bg-surface-container-lowest group-hover:bg-primary-container px-6 py-3.5 rounded-xl shadow-sm group-hover:shadow-md transition-all duration-300"
                >
                  <span>Explore Management Colleges</span>
                  <span className="material-symbols-outlined text-base group-hover:translate-x-1.5 transition-transform duration-300">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </div>

            {/* ROW 03: Engineering Colleges */}
            <div className="hover-lift group bg-surface-container-low hover:bg-surface-container transition-all duration-300 rounded-[20px] p-6 md:p-8 shadow-sm hover:shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8 border border-primary-container/5 hover:border-primary-container/20">
              <div className="flex items-start gap-6 md:gap-8 flex-1">
                <span className="font-serif text-4xl md:text-5xl font-bold text-primary-container leading-none opacity-80 pt-1 group-hover:opacity-100 group-hover:scale-110 transition-transform duration-300">
                  03
                </span>
                <div className="flex flex-col max-w-3xl">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <h3 className="font-serif text-2xl text-primary font-bold group-hover:text-primary-container transition-colors">
                      Engineering Colleges
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-container-highest text-primary">
                      B.Tech / M.Tech
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary-fixed text-secondary">
                      AICTE &amp; NBA Approved
                    </span>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed mb-4">
                    AICTE-approved B.Tech/M.Tech institutions with cutting-edge CS/AI labs, patent filings, and top placement drives in Pune, Bangalore, Mumbai, and Hyderabad.
                  </p>
                  <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant flex-wrap">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">memory</span> Nvidia &amp; AWS Labs
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">psychology</span> Research Incubation
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm text-secondary-container">code</span> 94%+ Placement Drive
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0 flex items-center lg:self-center">
                <Link
                  href="/engineering-colleges"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:text-on-primary bg-surface-container-lowest group-hover:bg-primary-container px-6 py-3.5 rounded-xl shadow-sm group-hover:shadow-md transition-all duration-300"
                >
                  <span>Explore Engineering Colleges</span>
                  <span className="material-symbols-outlined text-base group-hover:translate-x-1.5 transition-transform duration-300">
                    arrow_forward
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Browse by State (Deep Imperial Purple Theme #5B2A86) */}
      <section className="w-full bg-primary-container text-on-primary py-16 md:py-24 relative overflow-hidden">
        <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-primary opacity-40 blur-3xl pointer-events-none animate-pulse-glow" />
        <div
          className="absolute left-10 top-0 w-80 h-80 rounded-full bg-secondary-container opacity-20 blur-3xl pointer-events-none animate-pulse-glow"
          style={{ animationDelay: "3s" }}
        />
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <span className="text-xs font-bold text-secondary-fixed uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base">map</span> Pan-India Academic Geography
              </span>
              <h2 className="font-serif text-3xl md:text-4xl text-surface">
                Browse Institutes by State
              </h2>
            </div>
            <p className="text-sm md:text-base text-secondary-fixed max-w-md">
              Discover verified admissions pipelines tailored to state entrance quotas, domiciliary norms, and regional counseling boards.
            </p>
          </div>

          {/* State Cards 8-Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
            {[
              { name: "Maharashtra", slug: "maharashtra", count: "1,840+ Institutes", hubs: "Mumbai, Pune, Nagpur" },
              { name: "Karnataka", slug: "karnataka", count: "1,420+ Institutes", hubs: "Bangalore, Mysuru, Mangalore" },
              { name: "Delhi NCR", slug: "delhi-ncr", count: "1,180+ Institutes", hubs: "New Delhi, Noida, Gurugram" },
              { name: "Tamil Nadu", slug: "tamil-nadu", count: "1,290+ Institutes", hubs: "Chennai, Coimbatore, Madurai" },
              { name: "Uttarakhand", slug: "uttarakhand", count: "640+ Institutes", hubs: "Dehradun, Mussoorie, Roorkee" },
              { name: "Uttar Pradesh", slug: "uttar-pradesh", count: "1,950+ Institutes", hubs: "Lucknow, Greater Noida, Kanpur" },
              { name: "Telangana", slug: "telangana", count: "890+ Institutes", hubs: "Hyderabad, Warangal" },
              { name: "West Bengal", slug: "west-bengal", count: "760+ Institutes", hubs: "Kolkata, Durgapur, Siliguri" },
            ].map((st) => (
              <button
                key={st.slug}
                type="button"
                onClick={() => setStatePickerTarget({ name: st.name, slug: st.slug })}
                className="text-left group bg-surface-container-lowest/10 hover:bg-surface-container-lowest/25 backdrop-blur-md p-6 rounded-[20px] transition-all duration-300 flex flex-col justify-between h-44 shadow-sm hover:shadow-2xl hover:-translate-y-2 border border-white/10 hover:border-secondary-fixed/40 cursor-pointer"
              >
                <div className="flex justify-between items-start w-full">
                  <span className="font-semibold text-lg text-surface group-hover:text-secondary-fixed transition-colors">
                    {st.name}
                  </span>
                  <span className="material-symbols-outlined text-secondary-fixed text-lg group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-300">
                    north_east
                  </span>
                </div>
                <div>
                  <span className="inline-block px-3 py-1 bg-surface-container-lowest/15 group-hover:bg-surface-container-lowest/30 rounded-lg text-secondary-fixed text-xs font-semibold transition-colors">
                    {st.count}
                  </span>
                  <p className="text-xs text-secondary-fixed/80 mt-2 font-medium">{st.hubs}</p>
                </div>
              </button>
            ))}
          </div>

          {statePickerTarget && (
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setStatePickerTarget(null)}
            >
              <div
                className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-purple-100 space-y-5 text-on-surface"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-secondary block">
                      Select Institute Category
                    </span>
                    <h3 className="font-serif text-2xl font-bold text-primary mt-0.5">
                      Explore {statePickerTarget.name}
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Choose which category you want to browse in {statePickerTarget.name}:
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStatePickerTarget(null)}
                    aria-label="Close category selector"
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="space-y-2.5">
                  <Link
                    href={`/boarding-school-available-in-${statePickerTarget.slug}`}
                    onClick={() => setStatePickerTarget(null)}
                    className="flex items-center justify-between p-4 rounded-2xl border border-purple-200 bg-purple-50/50 hover:bg-[#430d6e] hover:text-white group transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-2xl text-[#fc6a1f]">school</span>
                      <div>
                        <div className="font-bold text-sm">Boarding Schools</div>
                        <div className="text-xs opacity-75">CBSE, ICSE, IB &amp; Residential Schools in {statePickerTarget.name}</div>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
                  </Link>
                  <Link
                    href={`/engineering-college-available-in-${statePickerTarget.slug}`}
                    onClick={() => setStatePickerTarget(null)}
                    className="flex items-center justify-between p-4 rounded-2xl border border-purple-200 bg-purple-50/50 hover:bg-[#430d6e] hover:text-white group transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-2xl text-[#fc6a1f]">memory</span>
                      <div>
                        <div className="font-bold text-sm">Engineering Colleges</div>
                        <div className="text-xs opacity-75">B.Tech, B.E. &amp; M.Tech Institutes in {statePickerTarget.name}</div>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
                  </Link>
                  <Link
                    href={`/management-college-available-in-${statePickerTarget.slug}`}
                    onClick={() => setStatePickerTarget(null)}
                    className="flex items-center justify-between p-4 rounded-2xl border border-purple-200 bg-purple-50/50 hover:bg-[#430d6e] hover:text-white group transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-2xl text-[#fc6a1f]">business_center</span>
                      <div>
                        <div className="font-bold text-sm">Management Colleges (MBA / PGDM)</div>
                        <div className="text-xs opacity-75">Top B-Schools &amp; MBA Campuses in {statePickerTarget.name}</div>
                      </div>
                    </div>
                    <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="mt-12 text-center">
            <Link
              href="/states"
              className="inline-flex items-center gap-2 text-sm font-semibold text-surface hover:text-secondary-fixed transition-colors underline underline-offset-4 group"
            >
              <span>View all 28 States &amp; 8 Union Territories Directory</span>
              <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION: Featured This Week (Institutional Showcase Horizontal Cards) */}
      <section className="w-full py-16 md:py-24 bg-surface">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-6">
            <div>
              <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-2">
                {featuredCfg.label || "Editorial & Partner Selection"}
              </span>
              <h2 className="font-serif text-3xl md:text-4xl text-on-surface">
                {featuredCfg.heading || "Featured Institutions"}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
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
                  onClick={() => setFeaturedTab(t.key)}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                    featuredTab === t.key
                      ? "bg-[#fc6a1f] text-white shadow-sm"
                      : "bg-purple-50 text-primary border border-purple-200 hover:bg-purple-100"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <span className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant bg-surface-container px-3 py-1.5 rounded-full border border-primary-container/10">
                <span className="w-2 h-2 rounded-full bg-secondary-container animate-ping" />
                {featuredCfg.badge || "Live Featured Placement"}
              </span>
            </div>
          </div>

          {/* Horizontal Cards Stack */}
          <div className="flex flex-col gap-6">
            {(() => {
              const filteredFeatured = bentoItems.filter((it: any) => {
                const sec = String(it.section || it.category || it.badge || "").toLowerCase();
                const lnk = String(it.link || "").toLowerCase();
                if (it.kind === "boarding_school" || lnk.includes("/boarding-school") || sec.includes("boarding") || sec.includes("school")) {
                  return featuredTab === "boarding";
                }
                if (sec.includes("management") || sec.includes("mba") || sec.includes("pgdm")) {
                  return featuredTab === "management";
                }
                return featuredTab === "engineering";
              });
              if (filteredFeatured.length > 0) {
                return (
                  <FeaturedBento
                    items={filteredFeatured}
                    categoryLabel={
                      featuredTab === "boarding"
                        ? "Boarding School"
                        : featuredTab === "management"
                        ? "Management (MBA)"
                        : "Engineering (B.Tech)"
                    }
                  />
                );
              }
              return (
              <>
                {featuredTab === "management" && (
                  <div className="hover-lift group bg-surface-container-lowest rounded-[20px] p-5 md:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col lg:flex-row items-stretch lg:items-center gap-6 border border-primary-container/10 hover:border-primary-container/30">
                    <div className="w-full lg:w-72 h-48 lg:h-44 rounded-xl overflow-hidden flex-shrink-0 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        loading="lazy"
                        decoding="async"
                        width={288}
                        height={176}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                        alt="SIBM Pune"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAtQ2zwHD9efiWiP0iLRBa7F-plLFyUgwzofg2Slf3L8cAI9gLgc3N3no88UHTuXQ7r3bEhRy7MkcmeBX0cD_IHjFVBrpZMPCTtYvKo1zfPK3ddOCMxKwfAT20uKpCxyBRSm-odXoxugqInNVd6SH2Tpy0uwcS4dPp3pBgizhcGzjVLWLDsNFvb_ctL01G58L4BplbfqA7xE2oNkq4i8pevctPuguHTZXsZQKUq0rP3"
                      />
                      <div className="absolute top-3 left-3 bg-secondary-container text-on-primary font-semibold text-xs px-2.5 py-1 rounded-md shadow-sm">
                        Management (MBA)
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs text-on-surface-variant flex items-center gap-1 font-semibold">
                          <span className="material-symbols-outlined text-sm text-secondary">location_on</span> Pune, Maharashtra
                        </span>
                        <span className="text-outline-variant">•</span>
                        <div className="flex items-center gap-1 text-secondary-container text-xs font-bold">
                          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          <span className="text-on-surface">4.9</span>
                          <span className="text-on-surface-variant font-normal">(980 reviews)</span>
                        </div>
                      </div>
                      <h3 className="font-serif text-xl md:text-2xl text-on-surface font-bold truncate mb-2 group-hover:text-primary transition-colors">
                        Symbiosis Institute of Business Management (SIBM)
                      </h3>
                      <p className="text-xs md:text-sm text-on-surface-variant line-clamp-2 mb-3">
                        Flagship B-School under Symbiosis Deemed University. 300-acre residential hilltop campus, AACSB member, SNAP accepted with top-tier corporate placements.
                      </p>
                      <div className="flex items-center gap-3 flex-wrap text-xs text-on-surface-variant">
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">NIRF #17</span>
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">Avg CTC: ₹26.77 LPA</span>
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">Highest CTC: ₹35.05 LPA</span>
                      </div>
                    </div>
                    <div className="lg:w-60 flex-shrink-0 flex flex-col justify-between items-start lg:items-end gap-4 lg:pl-6 border-t lg:border-t-0 pt-4 lg:pt-0">
                      <div className="lg:text-right">
                        <span className="text-xs text-on-surface-variant block">Course Package</span>
                        <span className="font-serif text-xl font-bold text-primary">₹24,20,000 Total</span>
                      </div>
                      <Link
                        href="/management-colleges/maharashtra"
                        className="w-full lg:w-auto inline-flex items-center justify-center text-xs font-semibold text-on-primary bg-secondary-container hover:bg-secondary active:scale-95 px-5 py-2.5 rounded-xl shadow-sm transition-all gap-1.5"
                      >
                        <span>View Details</span>
                        <span className="material-symbols-outlined text-base">chevron_right</span>
                      </Link>
                    </div>
                  </div>
                )}

                {featuredTab === "engineering" && (
                  <div className="hover-lift group bg-surface-container-lowest rounded-[20px] p-5 md:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col lg:flex-row items-stretch lg:items-center gap-6 border border-primary-container/10 hover:border-primary-container/30">
                    <div className="w-full lg:w-72 h-48 lg:h-44 rounded-xl overflow-hidden flex-shrink-0 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        loading="lazy"
                        decoding="async"
                        width={288}
                        height={176}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                        alt="COEP Tech"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuCuNwq1L0KGNCP6iFErrW3nESIrlCdpctljHYuTOI-sAhoZjDEEANStmzIObp64N2ga6eHfMQQ8T2jLzznz11Q0Gr07EO8SKKmh2AUUymBxa0uf7yYjWPvAyougndyE6ofb316VIrICoqLiQUoaMsNf0q3fZZTvoZQ1nLorChuDumd1IAxRbLv2OnnHhxNKzYpS0GmybaDOk-KBDKHGChsU3Bv9VOCAQlYmeBKfbq_P"
                      />
                      <div className="absolute top-3 left-3 bg-secondary-container text-on-primary font-semibold text-xs px-2.5 py-1 rounded-md shadow-sm">
                        Engineering (B.Tech)
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs text-on-surface-variant flex items-center gap-1 font-semibold">
                          <span className="material-symbols-outlined text-sm text-secondary">location_on</span> Shivajinagar, Pune
                        </span>
                        <span className="text-outline-variant">•</span>
                        <div className="flex items-center gap-1 text-secondary-container text-xs font-bold">
                          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          <span className="text-on-surface">4.8</span>
                          <span className="text-on-surface-variant font-normal">(1,420 reviews)</span>
                        </div>
                      </div>
                      <h3 className="font-serif text-xl md:text-2xl text-on-surface font-bold truncate mb-2 group-hover:text-primary transition-colors">
                        College of Engineering Pune (COEP Tech)
                      </h3>
                      <p className="text-xs md:text-sm text-on-surface-variant line-clamp-2 mb-3">
                        Established in 1854, Asia&apos;s 3rd oldest engineering institute. Elite academic pedigree, MHT-CET &amp; JEE Main accepted with CS median packages of ₹14.5 LPA.
                      </p>
                      <div className="flex items-center gap-3 flex-wrap text-xs text-on-surface-variant">
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">NIRF #52</span>
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">Govt Autonomous</span>
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">Peak CTC: ₹50.5 LPA</span>
                      </div>
                    </div>
                    <div className="lg:w-60 flex-shrink-0 flex flex-col justify-between items-start lg:items-end gap-4 lg:pl-6 border-t lg:border-t-0 pt-4 lg:pt-0">
                      <div className="lg:text-right">
                        <span className="text-xs text-on-surface-variant block">Subsidized Annual Tuition</span>
                        <span className="font-serif text-xl font-bold text-primary">₹1,65,000 / yr</span>
                      </div>
                      <Link
                        href="/engineering-colleges/maharashtra"
                        className="w-full lg:w-auto inline-flex items-center justify-center text-xs font-semibold text-on-primary bg-secondary-container hover:bg-secondary active:scale-95 px-5 py-2.5 rounded-xl shadow-sm transition-all gap-1.5"
                      >
                        <span>View Details</span>
                        <span className="material-symbols-outlined text-base">chevron_right</span>
                      </Link>
                    </div>
                  </div>
                )}

                {featuredTab === "boarding" && (
                  <div className="hover-lift group bg-surface-container-lowest rounded-[20px] p-5 md:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col lg:flex-row items-stretch lg:items-center gap-6 border border-primary-container/10 hover:border-primary-container/30">
                    <div className="w-full lg:w-72 h-48 lg:h-44 rounded-xl overflow-hidden flex-shrink-0 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        loading="lazy"
                        decoding="async"
                        width={288}
                        height={176}
                        className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                        alt="Doon Valley"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuD0QgfnG45NF_C4POJJg-bXAKX7UDnUI7cSObjNAduZiaANQJ7esHcf8qODahncZ4w0G7WDyyy0ydjoP4lQ1HNTYXiCdPmWEcH4XpskUWROzvTt2KVJBnVO5j3s-m9FvKSTN2F-grPg7lJCwCuvVE3Mj-4leiHd4E8T1vHYnQMpOAUzfvGE75XPUMRYB-bN7YOYKgDzVUTTSscsyTNUoqmU-1JkBsp88PNbxCttgAaN"
                      />
                      <div className="absolute top-3 left-3 bg-secondary-container text-on-primary font-semibold text-xs px-2.5 py-1 rounded-md shadow-sm">
                        Boarding School
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs text-on-surface-variant flex items-center gap-1 font-semibold">
                          <span className="material-symbols-outlined text-sm text-secondary">location_on</span> Dehradun, Uttarakhand
                        </span>
                        <span className="text-outline-variant">•</span>
                        <div className="flex items-center gap-1 text-secondary-container text-xs font-bold">
                          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          <span className="text-on-surface">4.9</span>
                          <span className="text-on-surface-variant font-normal">(320+ parent reviews)</span>
                        </div>
                      </div>
                      <h3 className="font-serif text-xl md:text-2xl text-on-surface font-bold truncate mb-2 group-hover:text-primary transition-colors">
                        The Doon Valley Residential School
                      </h3>
                      <p className="text-xs md:text-sm text-on-surface-variant line-clamp-2 mb-3">
                        Co-educational residential learning affiliated with CISCE and IB Diploma Programme. 70-acre green campus with equestrian facilities and comprehensive pastoral wardenship.
                      </p>
                      <div className="flex items-center gap-3 flex-wrap text-xs text-on-surface-variant">
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">CBSE &amp; IB DP</span>
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">Boys &amp; Girls Boarding</span>
                        <span className="px-2.5 py-1 rounded-md bg-surface-container font-semibold text-primary">Est. 1968</span>
                      </div>
                    </div>
                    <div className="lg:w-60 flex-shrink-0 flex flex-col justify-between items-start lg:items-end gap-4 lg:pl-6 border-t lg:border-t-0 pt-4 lg:pt-0">
                      <div className="lg:text-right">
                        <span className="text-xs text-on-surface-variant block">Annual All-Inclusive Fee</span>
                        <span className="font-serif text-xl font-bold text-primary">From ₹5.8 Lakhs/yr</span>
                      </div>
                      <Link
                        href="/boarding-schools/uttarakhand"
                        className="w-full lg:w-auto inline-flex items-center justify-center text-xs font-semibold text-on-primary bg-secondary-container hover:bg-secondary active:scale-95 px-5 py-2.5 rounded-xl shadow-sm transition-all gap-1.5"
                      >
                        <span>View Details</span>
                        <span className="material-symbols-outlined text-base">chevron_right</span>
                      </Link>
                    </div>
                  </div>
                )}
              </>
              );
            })()}
          </div>
        </div>
      </section>

      {/* SECTION: Institutional Partnership CTA Banner */}
      <section className="w-full pb-20 md:pb-28">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="bg-secondary-fixed rounded-[24px] p-8 md:p-12 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col lg:flex-row items-center justify-between gap-8 relative overflow-hidden border border-secondary/10 group">
            <div className="flex items-start gap-6 relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-secondary-container text-on-primary flex items-center justify-center flex-shrink-0 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                <span className="material-symbols-outlined text-3xl">{instCta.icon || "domain_add"}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-secondary uppercase tracking-wider mb-1">
                  {instCta.tag || "For Principals, Deans & Registrars"}
                </span>
                <h3 className="font-serif text-2xl md:text-3xl text-on-surface font-bold tracking-tight mb-2">
                  {instCta.heading || "Run a school or college? List your institute."}
                </h3>
                <p className="text-sm text-on-surface-variant max-w-xl">
                  {instCta.description}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-4 flex-shrink-0 w-full lg:w-auto relative z-10">
              <Link
                href={instCta.button1?.link || "/register?role=school"}
                style={instCta.style?.buttonColor ? { backgroundColor: instCta.style.buttonColor, color: instCta.style.buttonTextColor || "#ffffff" } : undefined}
                className="w-full sm:w-auto inline-flex items-center justify-center text-sm font-semibold text-on-primary bg-primary-container hover:bg-primary active:scale-95 px-8 py-4 rounded-xl shadow-md transition-all gap-2 group/btn"
              >
                <span>{instCta.button1?.text || "Claim or Register Campus"}</span>
                <span className="material-symbols-outlined text-base group-hover/btn:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
              {instCta.button2?.text && (
                <Link
                  href={instCta.button2?.link || "/institution-login"}
                  className="w-full sm:w-auto inline-flex items-center justify-center text-sm font-semibold text-primary bg-surface-container-lowest/80 hover:bg-surface-container-lowest active:scale-95 px-6 py-4 rounded-xl shadow-sm transition-all"
                >
                  <span>{instCta.button2.text}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Additional Sections from code.html (How it works, Recommended Schools, Highest Rated Institutes, Calendar, FAQs) */}
      <HomeAdditionalSections />

      {/* Interactive Location Selection Modal */}
      <LocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSelectLocation={(loc) => setSelectedLocation(loc)}
      />
    </div>
  );
}
