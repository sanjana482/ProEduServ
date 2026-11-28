"use client";

import React, { useState } from "react";
import Link from "next/link";
import EngineeringDiscoveryWidgets from "./EngineeringDiscoveryWidgets";

export default function HomeAdditionalSections() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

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
  ];

  return (
    <>
      {/* SECTION: How ProEduServ Works (Warm Ambient Gradient & Glowing Step Cards) */}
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
              A zero-brokerage, transparent four-stage pathway engineered to eliminate conflicting advice and pair families with the ideal campus.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Step 01 */}
            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-purple-200/70 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-primary text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span> Step 01 • Instant
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-purple-100 text-primary flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">travel_explore</span>
                </div>
                <h3 className="text-xl text-primary font-bold mb-2">Discover &amp; Compare</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Filter across 14,500+ verified institutes, real audited annual fees, faculty-student ratios, and NIRF cutoffs.
                </p>
              </div>
              <div className="pt-4 border-t border-purple-100 flex items-center gap-2 text-xs text-primary font-bold">
                <span className="material-symbols-outlined text-base text-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                100% Audited Fees
              </div>
            </div>

            {/* Step 02 */}
            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-amber-200/80 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-secondary text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-200"></span> Step 02 • 1-on-1
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-amber-100 text-secondary flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">psychology_alt</span>
                </div>
                <h3 className="text-xl text-secondary font-bold mb-2">Unbiased Counseling</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Connect directly with certified senior counselors specialized in Boarding Schools, top MBA, and B.Tech entrance quotas.
                </p>
              </div>
              <div className="pt-4 border-t border-amber-100 flex items-center gap-2 text-xs text-secondary font-bold">
                <span className="material-symbols-outlined text-base text-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                Non-Commissioned Mentors
              </div>
            </div>

            {/* Step 03 */}
            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-indigo-200/70 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-indigo-900 text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-300"></span> Step 03 • Immersive
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">view_in_ar</span>
                </div>
                <h3 className="text-xl text-indigo-950 font-bold mb-2">Verified Walkthroughs</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Explore interactive 360-degree virtual walkthroughs or schedule fast-track in-person parent campus passes.
                </p>
              </div>
              <div className="pt-4 border-t border-indigo-100 flex items-center gap-2 text-xs text-indigo-900 font-bold">
                <span className="material-symbols-outlined text-base text-indigo-600" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                Hostel &amp; Lab Audits
              </div>
            </div>

            {/* Step 04 */}
            <div className="bg-surface-container-lowest rounded-[22px] p-6 shadow-md hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-emerald-200/80 flex flex-col justify-between relative group">
              <div className="absolute -top-3 left-6 bg-emerald-800 text-white text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-md flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-300"></span> Step 04 • Official
              </div>
              <div className="pt-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-inner mb-5 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-3xl">verified_user</span>
                </div>
                <h3 className="text-xl text-emerald-950 font-bold mb-2">Direct Allotment</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Track application rounds, scholarship evaluations, and fee escrow deposits directly with institute authorities.
                </p>
              </div>
              <div className="pt-4 border-t border-emerald-100 flex items-center gap-2 text-xs text-emerald-900 font-bold">
                <span className="material-symbols-outlined text-base text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>
                  verified
                </span>
                Zero Intermediaries
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Recommended Schools & Colleges (Curated Institutional Excellence) */}
      <section className="w-full py-20 md:py-28 bg-[#faf5ff] border-b border-purple-100/70 relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-10 w-80 h-80 bg-amber-200/25 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2 px-3.5 py-1 bg-secondary-fixed/50 w-fit rounded-full">
                ✨ Curated Institutional Excellence
              </span>
              <h2 className="font-serif text-3xl md:text-5xl text-on-surface font-bold">
                Recommended Schools &amp; Colleges
              </h2>
              <p className="text-base text-on-surface-variant mt-3 max-w-2xl leading-relaxed">
                Handpicked institutions vetted for academic rigour, verified placement disclosures, pastoral care standards, and premier campus infrastructure across India.
              </p>
            </div>
            <Link
              href="/states"
              className="inline-flex items-center gap-2 bg-primary-container hover:bg-primary text-white text-xs md:text-sm font-bold px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition-all flex-shrink-0"
            >
              <span>Explore All 14,500+ Institutes</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </Link>
          </div>

          {/* Recommended Institutes Grid (4 Distinct Cards across categories) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Card 1: Mayo College, Ajmer */}
            <div className="bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80"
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
                  href="/boarding-schools"
                  className="w-full bg-purple-50 hover:bg-primary-container text-primary hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-purple-200"
                >
                  <span>View Campus Profile</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Card 2: SIBM Pune */}
            <div className="bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=600&q=80"
                    alt="SIBM Pune"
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
            <div className="bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=600&q=80"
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
            <div className="bg-white rounded-[24px] shadow-md hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border border-purple-100 overflow-hidden flex flex-col justify-between group">
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=600&q=80"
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
                  href="/boarding-schools"
                  className="w-full bg-emerald-50 hover:bg-emerald-800 text-emerald-900 hover:text-white text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-emerald-200"
                >
                  <span>Explore Woodstock</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Highest Rated Schools & Colleges (High Rating Institutes in Exact Voices of Trust Deck Format) */}
      <section className="w-full py-20 md:py-28 bg-[#1f1633] text-white relative overflow-hidden">
        <div className="absolute -left-20 top-1/2 -translate-y-1/2 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -right-20 top-10 w-96 h-96 bg-amber-600/15 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <span className="text-xs text-secondary-fixed font-bold uppercase tracking-wider block mb-2 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm">stars</span> National Benchmark Ratings &amp; Audits
              </span>
              <h2 className="font-serif text-3xl md:text-5xl text-white font-bold">
                Highest Rated Schools &amp; Colleges in India
              </h2>
            </div>
            <div className="flex items-center gap-2.5 bg-white/10 backdrop-blur-md border border-white/15 px-5 py-2.5 rounded-2xl shadow-lg">
              <div className="flex items-center gap-0.5 text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className="material-symbols-outlined text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                ))}
              </div>
              <span className="text-base text-white font-bold">4.96 / 5.0</span>
              <span className="text-xs text-purple-200 font-medium">(Verified National Audits)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Institute 1: The Doon School */}
            <div className="bg-gradient-to-b from-white/[0.12] to-white/[0.04] backdrop-blur-md p-7 rounded-[22px] border border-white/15 shadow-xl hover:border-amber-400/50 transition-all flex flex-col justify-between group">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                    ))}
                    <span className="text-xs font-bold text-white ml-1">5.0 / 5.0</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 font-bold bg-amber-400/10 border border-amber-400/30 px-2.5 py-0.5 rounded-full">
                    <span className="material-symbols-outlined text-xs">verified</span> #1 All-India Boarding
                  </span>
                </div>
                <div className="text-amber-400/40 text-4xl font-serif leading-none mb-2">“</div>
                <p className="text-sm md:text-base text-slate-100 italic leading-relaxed mb-4">
                  Ranked #1 All-India Residential School for 18 consecutive years. Exemplary 1:8 pastoral ratio, 72-acre heritage estate, and 100% admissions into Ivy League, Oxford, Cambridge &amp; premier Indian universities.
                </p>
              </div>
              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md">
                    DS
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">The Doon School</h4>
                    <p className="text-xs text-purple-200">Dehradun, Uttarakhand • CBSE / IB Boarding</p>
                  </div>
                </div>
                <Link
                  href="/boarding-schools"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-amber-400 hover:text-slate-900 text-white flex items-center justify-center transition-all flex-shrink-0"
                  title="View Doon School"
                >
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Institute 2: SIBM Pune */}
            <div className="bg-gradient-to-b from-white/[0.12] to-white/[0.04] backdrop-blur-md p-7 rounded-[22px] border border-white/15 shadow-xl hover:border-secondary-container/50 transition-all flex flex-col justify-between group">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                    ))}
                    <span className="text-xs font-bold text-white ml-1">4.9 / 5.0</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-secondary-fixed font-bold bg-secondary-container/20 border border-secondary-container/40 px-2.5 py-0.5 rounded-full">
                    <span className="material-symbols-outlined text-xs">school</span> NAAC A++ • NIRF Top 15
                  </span>
                </div>
                <div className="text-secondary-container/40 text-4xl font-serif leading-none mb-2">“</div>
                <p className="text-sm md:text-base text-slate-100 italic leading-relaxed mb-4">
                  India&apos;s premier residential MBA destination with ₹28.05 LPA average CTC, 100% verified placement record across Fortune 500 recruiters, and world-class hilltop campus at Lavale, Pune.
                </p>
              </div>
              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-orange-500 to-amber-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md">
                    SB
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">SIBM Pune</h4>
                    <p className="text-xs text-purple-200">Pune, Maharashtra • SNAP Accredited MBA</p>
                  </div>
                </div>
                <Link
                  href="/institution/sibm-pune"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-secondary-container hover:text-white text-white flex items-center justify-center transition-all flex-shrink-0"
                  title="View SIBM Pune"
                >
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Institute 3: COEP Technological University */}
            <div className="bg-gradient-to-b from-white/[0.12] to-white/[0.04] backdrop-blur-md p-7 rounded-[22px] border border-white/15 shadow-xl hover:border-emerald-400/50 transition-all flex flex-col justify-between group">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1 text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                    ))}
                    <span className="text-xs font-bold text-white ml-1">4.9 / 5.0</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-bold bg-emerald-400/10 border border-emerald-400/30 px-2.5 py-0.5 rounded-full">
                    <span className="material-symbols-outlined text-xs">verified</span> Govt. Autonomous Engg
                  </span>
                </div>
                <div className="text-emerald-400/40 text-4xl font-serif leading-none mb-2">“</div>
                <p className="text-sm md:text-base text-slate-100 italic leading-relaxed mb-4">
                  Asia&apos;s 3rd oldest engineering university with ₹50.5 LPA peak package, cutting-edge AI &amp; robotics research facilities, and a stellar 98.4% placement conversion rate in core engineering domains.
                </p>
              </div>
              <div className="flex items-center justify-between pt-5 border-t border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-bold flex items-center justify-center flex-shrink-0 shadow-md">
                    CP
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">COEP Tech University</h4>
                    <p className="text-xs text-purple-200">Pune, Maharashtra • B.Tech / M.Tech Faculty</p>
                  </div>
                </div>
                <Link
                  href="/engineering-colleges"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-emerald-500 hover:text-white text-white flex items-center justify-center transition-all flex-shrink-0"
                  title="View COEP Tech"
                >
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Explore Engineering Colleges By Branch & By Fees */}
      <EngineeringDiscoveryWidgets />

      {/* SECTION: Upcoming Admissions & Cutoff Calendar 2025-26 (Dynamic Color Coded) */}
      <section className="w-full py-20 md:py-28 bg-[#faf6fe] border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2">
                Deadlines &amp; Entrance Schedules
              </span>
              <h2 className="font-serif text-3xl md:text-5xl text-on-surface font-bold">
                Upcoming Admissions Calendar 2025–26
              </h2>
            </div>
            <div className="text-xs text-on-surface-variant bg-surface-container-high px-3.5 py-2 rounded-xl flex items-center gap-2 border border-purple-200/50 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-secondary-container animate-ping"></span>
              <span className="font-semibold text-primary">Live Council Notification Feeds</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* CAT CARD */}
            <div className="bg-white rounded-[22px] shadow-lg border-2 border-orange-200 overflow-hidden flex flex-col justify-between hover:shadow-xl transition-all">
              <div className="bg-gradient-to-r from-orange-600 to-amber-500 text-white p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md uppercase tracking-wide">
                    MBA / PGDM Intake
                  </span>
                  <span className="text-xs bg-red-500/90 text-white px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span> Closing Soon
                  </span>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-white">CAT, SNAP &amp; XAT 2025</h3>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <p className="text-sm text-on-surface-variant mb-5">
                  Official application windows &amp; GD-PI shortlist dates for top 50 B-Schools across Mumbai, Delhi NCR, and Bangalore.
                </p>
                <div className="bg-amber-50/70 border border-amber-200/70 p-4 rounded-xl space-y-2.5 text-xs text-on-surface-variant mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Registration Deadline:</span>
                    <strong className="text-orange-950 font-bold bg-orange-100 px-2 py-0.5 rounded">30 Nov 2024</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Entrance Exam:</span>
                    <strong className="text-on-surface font-semibold">Dec 2024 – Jan 2025</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Expected Cutoff:</span>
                    <strong className="text-orange-700 font-bold">88% – 99.5% ile</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/colleges?category=Management+Colleges"
                    className="flex-1 bg-secondary-container hover:bg-secondary text-white py-3 rounded-xl transition-all text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-sm">notifications_active</span> Set Deadline Alert
                  </Link>
                  <Link
                    href="/colleges?category=Management+Colleges"
                    className="px-3.5 py-3 rounded-xl border-2 border-orange-300 text-orange-900 hover:bg-orange-50 text-xs font-bold"
                  >
                    Brochure
                  </Link>
                </div>
              </div>
            </div>

            {/* JEE CARD */}
            <div className="bg-white rounded-[22px] shadow-lg border-2 border-indigo-200 overflow-hidden flex flex-col justify-between hover:shadow-xl transition-all">
              <div className="bg-gradient-to-r from-indigo-700 to-blue-600 text-white p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md uppercase tracking-wide">
                    Engineering B.Tech
                  </span>
                  <span className="text-xs bg-emerald-500 text-white px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span> Round 1 Active
                  </span>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-white">JEE Main &amp; MHT-CET</h3>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <p className="text-sm text-on-surface-variant mb-5">
                  Autonomous university choice filling, state merit lists, and direct institute quota seat allocation schedules.
                </p>
                <div className="bg-indigo-50/70 border border-indigo-200/70 p-4 rounded-xl space-y-2.5 text-xs text-on-surface-variant mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Option Form Entry:</span>
                    <strong className="text-indigo-950 font-bold bg-indigo-100 px-2 py-0.5 rounded">Active Today</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Cap Round 1 Allotment:</span>
                    <strong className="text-on-surface font-semibold">12 Dec 2024</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Seat Acceptance Fee:</span>
                    <strong className="text-indigo-700 font-bold">₹1,000 Regulated</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/colleges?category=Engineering+Colleges"
                    className="flex-1 bg-indigo-700 hover:bg-indigo-800 text-white py-3 rounded-xl transition-all text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-sm">notifications_active</span> Set Deadline Alert
                  </Link>
                  <Link
                    href="/colleges?category=Engineering+Colleges"
                    className="px-3.5 py-3 rounded-xl border-2 border-indigo-300 text-indigo-900 hover:bg-indigo-50 text-xs font-bold"
                  >
                    Brochure
                  </Link>
                </div>
              </div>
            </div>

            {/* BOARDING CARD */}
            <div className="bg-white rounded-[22px] shadow-lg border-2 border-purple-200 overflow-hidden flex flex-col justify-between hover:shadow-xl transition-all">
              <div className="bg-gradient-to-r from-primary-container to-purple-700 text-white p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md uppercase tracking-wide">
                    Boarding Schools
                  </span>
                  <span className="text-xs bg-amber-400 text-purple-950 px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 shadow-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-950 animate-pulse"></span> Open Admissions
                  </span>
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-white">CBSE &amp; CISCE Residential</h3>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <p className="text-sm text-on-surface-variant mb-5">
                  Class 4 to 11 entrance assessments, pastoral interviews, and scholarship trials across Dehradun, Ooty, and Mussoorie.
                </p>
                <div className="bg-purple-50/70 border border-purple-200/70 p-4 rounded-xl space-y-2.5 text-xs text-on-surface-variant mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Campus Assessment:</span>
                    <strong className="text-purple-950 font-bold bg-purple-100 px-2 py-0.5 rounded">Nov 2024 – Feb 2025</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Fee Schedule Release:</span>
                    <strong className="text-on-surface font-semibold">Available Now</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">Pastoral Interview:</span>
                    <strong className="text-primary font-bold">Hybrid / In-Person</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href="/colleges?category=Boarding+Schools"
                    className="flex-1 bg-primary hover:bg-primary-container text-white py-3 rounded-xl transition-all text-xs font-bold shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-sm">notifications_active</span> Set Deadline Alert
                  </Link>
                  <Link
                    href="/colleges?category=Boarding+Schools"
                    className="px-3.5 py-3 rounded-xl border-2 border-purple-300 text-purple-900 hover:bg-purple-50 text-xs font-bold"
                  >
                    Brochure
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: Frequently Asked Questions (FAQ) */}
      <section className="w-full py-20 md:py-28 bg-[#fdf9ff]">
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2 px-3 py-1 bg-purple-100 text-primary w-fit mx-auto rounded-full">
              Clarity &amp; Assurance
            </span>
            <h2 className="font-serif text-3xl md:text-5xl text-on-surface font-bold mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-base text-on-surface-variant">
              Transparent answers to help students and parents navigate admissions with complete confidence.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {faqs.map((faq, idx) => {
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
    </>
  );
}
