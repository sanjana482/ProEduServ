"use client";

import Link from "next/link";
import JsonLd from "../../components/JsonLd";
import { useState } from "react";

export default function CityPage({ params }: { params: { city: string } }) {
  const citySlug = params.city || "pune";
  const cityTitle = citySlug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const [activeCategory, setActiveCategory] = useState("all");
  const [activeFilterChips, setActiveFilterChips] = useState([
    `${cityTitle} City`,
    "Engineering & MBA",
    "Rating 4.0+",
  ]);

  const institutes = [
    {
      id: "coep-tech",
      name: "College of Engineering Pune (COEP Tech)",
      badge: "Govt Autonomous • NIRF #52",
      rating: "4.8",
      reviews: "1,420",
      degrees: ["B.Tech / M.Tech", "SPPU Affiliated"],
      location: "Shivajinagar, Central Pune",
      metrics: [
        { label: "Founded", value: "Est. 1854" },
        { label: "Campus", value: "36 Acres" },
        { label: "CS Median", value: "₹14.5 LPA", highlight: true },
      ],
      feeLabel: "Academic Fee",
      fee: "₹1,65,000",
      feeUnit: "/ year",
      status: "Admissions Open",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCuNwq1L0KGNCP6iFErrW3nESIrlCdpctljHYuTOI-sAhoZjDEEANStmzIObp64N2ga6eHfMQQ8T2jLzznz11Q0Gr07EO8SKKmh2AUUymBxa0uf7yYjWPvAyougndyE6ofb316VIrICoqLiQUoaMsNf0q3fZZTvoZQ1nLorChuDumd1IAxRbLv2OnnHhxNKzYpS0GmybaDOk-KBDKHGChsU3Bv9VOCAQlYmeBKfbq_P",
    },
    {
      id: "sibm-pune",
      name: "Symbiosis Institute of Business Management (SIBM)",
      badge: "SNAP Accepted • Top 15 B-School",
      rating: "4.9",
      reviews: "980",
      degrees: ["MBA / Executive", "Lavale Campus"],
      location: "Lavale Hilltop, Mulshi, Pune",
      metrics: [
        { label: "Placement", value: "100% Track" },
        { label: "Avg Package", value: "₹26.7 LPA", highlight: true },
        { label: "Global Tie-up", value: "AACSB" },
      ],
      feeLabel: "Course Package",
      fee: "₹24,20,000",
      feeUnit: " Total",
      status: "Phase II Registrations",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAtQ2zwHD9efiWiP0iLRBa7F-plLFyUgwzofg2Slf3L8cAI9gLgc3N3no88UHTuXQ7r3bEhRy7MkcmeBX0cD_IHjFVBrpZMPCTtYvKo1zfPK3ddOCMxKwfAT20uKpCxyBRSm-odXoxugqInNVd6SH2Tpy0uwcS4dPp3pBgizhcGzjVLWLDsNFvb_ctL01G58L4BplbfqA7xE2oNkq4i8pevctPuguHTZXsZQKUq0rP3",
    },
    {
      id: "mit-wpu",
      name: "MIT World Peace University (MIT-WPU)",
      badge: "Multi-Disciplinary Tech Campus",
      rating: "4.6",
      reviews: "1,150",
      degrees: ["B.Tech, MBA, Design", "65 Acre Campus"],
      location: "Paud Road, Kothrud, Pune",
      metrics: [
        { label: "Patents", value: "150+ Granted" },
        { label: "Recruiters", value: "300+ Corporates" },
        { label: "Ecosystem", value: "Innovation Labs", highlight: true },
      ],
      feeLabel: "Tuition Fee",
      fee: "₹3,10,000",
      feeUnit: "/ year",
      status: "Direct Merit Round",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDHlJZSwye8InTlrlnjHn7jWQYmv9YzGHynHV-pL7HU9fDgXGVmVJpbLdMMPuaM40UMelBIFgnbXqcUdIt_4UYpKeYYTbpwvFqS5KiyILBq1byiqY9NECDBPKRie6nTlv-VQ3-HStJr61nrg4BeZ67iEqWeWJDB76PI3nvgzx2qQTBJ7QiqlKpFMQSI6sMOJ15E1m3DG7-xCYQfrKejSNyOXvbbp4Ixhy85AxeQmFKj",
    },
    {
      id: "pune-boarding",
      name: "Pune Int. Residential Boarding Academy",
      badge: "CBSE & Cambridge IGCSE",
      rating: "4.8",
      reviews: "310",
      degrees: ["Co-ed Residential", "Hinjewadi Hills"],
      location: "Near Phase 3, Hinjewadi, Pune",
      metrics: [
        { label: "Faculty Ratio", value: "1:8 Ratio" },
        { label: "Aquatics", value: "Olympic Pool" },
        { label: "Sports", value: "Equestrian", highlight: true },
      ],
      feeLabel: "Boarding & Tuition",
      fee: "₹4,80,000",
      feeUnit: "/ year",
      status: "Boarding 2025-26",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDgB1nWal0PL5x7BOhRSVFJsWLBFG2Zv9Ms59dfjE4R1XQGV1NlhWGUmNYzso1t5sFQaPyC4sGVwIo7keFckA1k0VR4sg3920VbNtiD3AsivxDr05WuA5sDG5IW6TX3449_YlOPga6CnjQDm8yHEb5uUuy45Avg6rLhymyxoRYSn1fLAZIDnzDuGpyLRw6nio4jRr5PyJXPXOJokmDMZnoSouFH0v-OfNKllT0Nt_TW",
    },
    {
      id: "pict-pune",
      name: "Pune Institute of Computer Tech (PICT)",
      badge: "Renowned for Software Placements",
      rating: "4.7",
      reviews: "890",
      degrees: ["B.Tech CS & AI", "Dhankawadi"],
      location: "Dhankawadi, Katraj-Ambegaon Link, Pune",
      metrics: [
        { label: "Placement", value: "94% Batch" },
        { label: "Peak CTC", value: "₹44 LPA", highlight: true },
        { label: "Focus", value: "Coding Club" },
      ],
      feeLabel: "Annual Fee",
      fee: "₹1,20,000",
      feeUnit: "/ year",
      status: "MHT-CET Cutoffs",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAMcQAUcmJVFeigUnGvhUbpTN0U7io4DElUPXC51eVXwhAJ1ZKKVG8JMnJ8Nk-IzLnqGPXR90ZHk-gl2bP1qo1CpXs4CJfwCTHqGnWn8_wBHiEkdW8eRSdfWgnFfBE9u7M7GNLvEwdGIKiwmUwOaY3ZIqB-xadxgCJqOZBuEOYV_cyzzMOddhGN_QiWXBbPFrbnpKcSZDc-yAy0DYpP1Y3y5lI1mnotpTR8n-6mLMsCH",
    },
    {
      id: "ait-pune",
      name: "Army Institute of Technology (AIT)",
      badge: "NAAC A+ • Armed Forces Ward Inst.",
      rating: "4.8",
      reviews: "520",
      degrees: ["B.Tech CS, IT, ENTC", "Dighi Hills"],
      location: "Alandi Road, Dighi, Pune",
      metrics: [
        { label: "Record", value: "100% Placed" },
        { label: "Avg CS CTC", value: "₹16.2 LPA", highlight: true },
        { label: "Admissions", value: "JEE Main" },
      ],
      feeLabel: "Annual Fee",
      fee: "₹1,80,000",
      feeUnit: "/ year",
      status: "Armed Forces Ward",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCygVL0kX_s9d_SGmBXW-7kDdHWZ0nYCFH7wB9dKGu8QsH2YlW_tR_QrYN5pqwCfFfWSuaGw2PjEAPr3FxxsDdZbSoIZ8HmxGkYHKg9lCOU3_O4q2u6H2aQMay1RjRYBZQMnKleyV-2JCAGhWNJMHb1LtTHrQfkAUrwc220mhlDKGrKfCH7qErOfXTDSVOKdRrM0DyebndIuEjCfNIiQQqInvKo5rvdzl4XVPiOCmsm",
    },
  ];

  return (
    <div className="flex flex-col w-full pb-20">
      <JsonLd
        pageSchema={{
          type: "CollectionPage",
          name: `Top Schools & Colleges in ${cityTitle} | ProEduServ`,
          url: `/city/${citySlug}`,
          description: `Compare verified boarding schools, engineering colleges, and MBA institutes in ${cityTitle}.`,
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: cityTitle, url: `/city/${citySlug}` },
        ]}
        items={institutes.map((inst) => ({
          name: inst.name,
          url: `/city/${citySlug}`,
          description: `${inst.badge} in ${inst.location}`,
          image: inst.image,
          rating: Number(inst.rating) || 4.7,
          priceRange: `${inst.fee} ${inst.feeUnit}`.trim(),
          addressLocality: cityTitle,
        }))}
      />
      {/* Top Atmosphere Wash */}
      <div className="relative w-full overflow-hidden pb-8 pt-4">
        <div className="absolute -top-32 right-1/4 w-96 h-96 rounded-full bg-secondary-fixed/30 blur-3xl pointer-events-none animate-pulse-glow" />
        <div className="absolute -top-20 left-10 w-80 h-80 rounded-full bg-surface-container-high/60 blur-3xl pointer-events-none animate-pulse-glow" style={{ animationDelay: "2s" }} />

        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-sm leading-none">home</span>
              <span>Home</span>
            </Link>
            <span className="material-symbols-outlined text-xs leading-none opacity-40">chevron_right</span>
            <Link href="/states" className="hover:text-primary transition-colors">
              States
            </Link>
            <span className="material-symbols-outlined text-xs leading-none opacity-40">chevron_right</span>
            <Link href="/states/maharashtra" className="hover:text-primary transition-colors">
              Maharashtra
            </Link>
            <span className="material-symbols-outlined text-xs leading-none opacity-40">chevron_right</span>
            <span className="text-primary font-bold">{cityTitle}</span>
          </nav>

          {/* City Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary-fixed text-secondary mb-4 shadow-sm">
                <span className="material-symbols-outlined text-base leading-none text-secondary">school</span>
                <span className="text-xs font-bold uppercase tracking-wider">Oxford of the East</span>
              </div>
              <h1 className="font-serif text-3xl md:text-5xl text-primary tracking-tight mb-4 animate-fade-in-up">
                Educational Institutions in {cityTitle}
              </h1>
              <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">
                Explore 640+ Premier Boarding Schools, Top B-Schools (<span className="text-on-surface font-semibold">Symbiosis, Balaji, PUMBA</span>) and Elite Engineering Colleges (<span className="text-on-surface font-semibold">COEP, MIT-WPU, PICT</span>).
              </p>
            </div>

            {/* City Quick Stats Strip */}
            <div className="flex items-center gap-4 bg-surface-container-lowest p-4 rounded-2xl shadow-sm self-start lg:self-end border border-primary-container/10">
              <div className="flex items-center gap-3 px-3 py-1">
                <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined">apartment</span>
                </div>
                <div>
                  <div className="font-serif text-xl text-on-surface font-bold">640+</div>
                  <div className="text-[11px] font-semibold text-on-surface-variant">Accredited Hubs</div>
                </div>
              </div>
              <div className="w-px h-8 bg-outline-variant/30" />
              <div className="flex items-center gap-3 px-3 py-1">
                <div className="w-10 h-10 rounded-xl bg-secondary-fixed/50 flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined">verified</span>
                </div>
                <div>
                  <div className="font-serif text-xl text-on-surface font-bold">100%</div>
                  <div className="text-[11px] font-semibold text-on-surface-variant">Verified Listings</div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Filter Bar */}
          <div className="bg-surface-container-lowest rounded-2xl p-4 md:p-6 shadow-sm mb-8 border border-primary-container/10">
            {/* Primary Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar">
              {[
                { id: "all", label: "All Institutes", count: null },
                { id: "boarding", label: "Boarding Schools", count: 42 },
                { id: "management", label: "Management (MBA/PGDM)", count: 218 },
                { id: "engineering", label: "Engineering (B.Tech)", count: 245 },
              ].map((c) => {
                const isSelected = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveCategory(c.id)}
                    className={`inline-flex items-center px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 shrink-0 active:scale-95 ${
                      isSelected
                        ? "bg-primary-container text-on-primary shadow-md"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    }`}
                  >
                    <span>{c.label}</span>
                    {c.count && (
                      <span className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isSelected ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface-variant"
                      }`}>
                        {c.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Filter Selectors Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-outline-variant/15">
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">
                  Annual Fee Budget
                </label>
                <div className="flex items-center justify-between w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold cursor-pointer hover:bg-surface-container active:scale-95 transition-all">
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-base">currency_rupee</span>
                    <span>₹1 Lakh – ₹5 Lakhs</span>
                  </span>
                  <span className="material-symbols-outlined text-on-surface-variant text-sm">expand_more</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">
                  User Ratings
                </label>
                <div className="flex items-center justify-between w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold cursor-pointer hover:bg-surface-container active:scale-95 transition-all">
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <span>4.0+ Stars (Top Rated)</span>
                  </span>
                  <span className="material-symbols-outlined text-on-surface-variant text-sm">expand_more</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">
                  Sort Results
                </label>
                <div className="flex items-center justify-between w-full h-11 px-4 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold cursor-pointer hover:bg-surface-container active:scale-95 transition-all">
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-base">sort</span>
                    <span>Highest Rated First</span>
                  </span>
                  <span className="material-symbols-outlined text-on-surface-variant text-sm">expand_more</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">
                  Quick Search
                </label>
                <div className="relative w-full h-11">
                  <input
                    type="text"
                    placeholder="Search locality or institute..."
                    className="w-full h-full pl-9 pr-3 rounded-xl bg-surface-container-low text-xs font-semibold text-on-surface placeholder:text-on-surface-variant/60 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary-container outline-none transition-all"
                  />
                  <span className="material-symbols-outlined absolute left-3 top-3 text-on-surface-variant text-base">
                    search
                  </span>
                </div>
              </div>
            </div>

            {/* Active Filter Chips */}
            {activeFilterChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-outline-variant/10">
                <span className="text-xs font-bold text-on-surface-variant mr-1">Active Criteria:</span>
                {activeFilterChips.map((chip) => (
                  <span
                    key={chip}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-primary text-xs font-semibold hover:bg-surface-container-highest transition-colors"
                  >
                    <span>{chip}</span>
                    <button
                      onClick={() => setActiveFilterChips(activeFilterChips.filter((c) => c !== chip))}
                      className="material-symbols-outlined text-xs hover:text-error transition-colors leading-none"
                    >
                      close
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => setActiveFilterChips([])}
                  className="text-xs font-bold text-secondary hover:underline ml-2"
                >
                  Reset all
                </button>
              </div>
            )}
          </div>

          {/* Institutional Grid Cards (3 Columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {institutes.map((inst) => (
              <div
                key={inst.id}
                className="hover-lift group bg-surface-container-lowest rounded-[20px] shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col justify-between overflow-hidden border border-primary-container/10 hover:border-primary-container/30"
              >
                <div>
                  {/* Image & Badge Container */}
                  <div className="relative h-52 w-full overflow-hidden bg-surface-container">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inst.image}
                      alt={inst.name}
                      className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                    <div className="absolute top-3 left-3">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-secondary text-on-secondary text-[11px] font-bold shadow-md">
                        {inst.badge}
                      </span>
                    </div>
                    <div className="absolute top-3 right-3 bg-surface-container-lowest/90 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1 text-on-surface shadow-sm">
                      <span className="material-symbols-outlined text-secondary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                      <span className="font-bold text-xs">{inst.rating}</span>
                      <span className="text-[10px] text-on-surface-variant font-medium">({inst.reviews})</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2">
                      {inst.degrees.map((deg, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-0.5 rounded-md bg-surface-container-lowest/90 backdrop-blur-sm text-primary text-[11px] font-bold"
                        >
                          {deg}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5">
                    <h2 className="font-serif text-lg font-bold text-on-surface group-hover:text-primary transition-colors line-clamp-1 mb-1">
                      {inst.name}
                    </h2>
                    <p className="text-xs text-on-surface-variant flex items-center gap-1 mb-4 font-medium">
                      <span className="material-symbols-outlined text-xs text-secondary">location_on</span>
                      {inst.location}
                    </p>

                    {/* Metrics 3-box */}
                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-surface-container-low mb-4 text-center">
                      {inst.metrics.map((m, idx) => (
                        <div key={idx} className={idx === 1 ? "border-x border-outline-variant/20" : ""}>
                          <span className="block text-[10px] font-bold text-on-surface-variant uppercase">
                            {m.label}
                          </span>
                          <span className={`text-xs font-bold ${m.highlight ? "text-secondary" : "text-on-surface"}`}>
                            {m.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-baseline justify-between mb-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant block">
                          {inst.feeLabel}
                        </span>
                        <span className="font-serif text-lg text-primary font-bold">
                          {inst.fee}
                          <span className="text-xs text-on-surface-variant font-normal">{inst.feeUnit}</span>
                        </span>
                      </div>
                      <span className="text-xs font-bold text-secondary flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">verified</span>
                        {inst.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* CTAs */}
                <div className="px-5 pb-5 pt-0 grid grid-cols-2 gap-3">
                  <Link
                    href="/institution/sibm-pune"
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-primary bg-surface-container-low hover:bg-surface-container active:scale-95 transition-all text-center"
                  >
                    View Details
                  </Link>
                  <Link
                    href="/institution/sibm-pune#enquiry-form"
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-on-primary bg-primary-container hover:bg-primary active:scale-95 transition-all shadow-sm text-center"
                  >
                    Enquire
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-5 px-4 bg-surface-container-lowest rounded-2xl shadow-sm mb-16 border border-primary-container/10">
            <p className="text-xs font-semibold text-on-surface-variant">
              Showing <span className="font-bold text-on-surface">1–6</span> of <span className="font-bold text-on-surface">640</span> institutes in {cityTitle}
            </p>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <button className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors disabled:opacity-40" disabled>
                <span className="material-symbols-outlined text-base leading-none">arrow_back</span>
              </button>
              <button className="w-8 h-8 rounded-xl bg-primary-container text-on-primary font-bold shadow-sm">
                1
              </button>
              <button className="w-8 h-8 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface transition-all">
                2
              </button>
              <button className="w-8 h-8 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface transition-all">
                3
              </button>
              <button className="w-8 h-8 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors">
                4
              </button>
              <span className="px-1 text-on-surface-variant">...</span>
              <button className="w-8 h-8 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors">
                107
              </button>
              <button className="p-2 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors">
                <span className="material-symbols-outlined text-base leading-none">arrow_forward</span>
              </button>
            </div>
          </div>

          {/* Editorial Section */}
          <section className="bg-surface-container-high/60 rounded-3xl p-8 md:p-12 mb-10 relative overflow-hidden border border-primary-container/10">
            <div className="max-w-4xl relative z-10">
              <div className="inline-flex items-center gap-2 text-secondary text-xs font-bold uppercase tracking-wider mb-3">
                <span className="material-symbols-outlined text-base">menu_book</span>
                <span>Educational Heritage &amp; Ecosystem</span>
              </div>
              <h2 className="font-serif text-2xl md:text-4xl text-primary font-semibold tracking-tight mb-4">
                Why {cityTitle} is India&apos;s Foremost Knowledge Capital
              </h2>
              <p className="text-sm md:text-base text-on-surface-variant mb-10 leading-relaxed">
                Nicknamed the <em>&quot;Oxford of the East&quot;</em> by Jawaharlal Nehru, Pune offers an unparalleled blend of multi-century academic pedigree and twenty-first-century industrial muscle. Home to over 800,000 university scholars, the city consistently commands India&apos;s highest campus placement ratios across IT, mechanical engineering, and executive management.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="hover-lift bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-primary-container/5">
                  <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-2xl">account_balance</span>
                  </div>
                  <h3 className="font-serif text-lg text-on-surface mb-2 font-bold">
                    Academic Heritage
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Anchored by Savitribai Phule Pune University (SPPU) and century-old institutions like COEP and Fergusson, offering unmatched credibility.
                  </p>
                </div>
                <div className="hover-lift bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-primary-container/5">
                  <div className="w-12 h-12 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-2xl">precision_manufacturing</span>
                  </div>
                  <h3 className="font-serif text-lg text-on-surface mb-2 font-bold">
                    Tech &amp; Auto Proximity
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    Direct hiring pipelines into Hinjewadi&apos;s Silicon corridor and Chakan-Bhosari auto clusters including Tata Motors, Infosys, and Tech Mahindra.
                  </p>
                </div>
                <div className="hover-lift bg-surface-container-lowest p-6 rounded-2xl shadow-sm border border-primary-container/5">
                  <div className="w-12 h-12 rounded-xl bg-surface-container-high text-primary flex items-center justify-center mb-4">
                    <span className="material-symbols-outlined text-2xl">diversity_3</span>
                  </div>
                  <h3 className="font-serif text-lg text-on-surface mb-2 font-bold">
                    Vibrant Student Culture
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    A safe, cosmopolitan city with year-round pleasant weather, affordable student co-living, bustling cafes, and dynamic start-up incubators.
                  </p>
                </div>
              </div>

              {/* Advisory Box */}
              <div className="hover-lift mt-8 p-6 rounded-2xl bg-secondary-fixed/40 flex flex-col sm:flex-row items-center justify-between gap-4 border border-secondary/20 group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-2xl">contact_support</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-on-secondary-container">
                      Confused between COEP, SIBM, or International Boarding?
                    </h4>
                    <p className="text-xs text-on-secondary-fixed-variant">
                      Talk with a {cityTitle}-based academic advisor for personalized cut-off evaluation and fee waiver eligibility.
                    </p>
                  </div>
                </div>
                <a
                  href="tel:1800202338"
                  className="shrink-0 px-5 py-2.5 rounded-xl text-xs font-bold bg-secondary text-on-secondary hover:bg-secondary-container active:scale-95 transition-all shadow-sm"
                >
                  Book Free Counseling
                </a>
              </div>
            </div>
            <div className="absolute -right-20 -bottom-20 w-80 h-80 rounded-full bg-primary-fixed/20 blur-3xl pointer-events-none animate-pulse-glow" />
          </section>
        </div>
      </div>
    </div>
  );
}
