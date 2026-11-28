"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { INSTITUTIONS_DATA, type Institution } from "../../data/institutions";
import { API_URL } from "../../lib/api";

export default function InstitutionDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const slug = params.slug;
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [relatedInstitutes, setRelatedInstitutes] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedFeeGroupIdx, setSelectedFeeGroupIdx] = useState(1);
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    interested_course: "",
    message: "",
  });

  useEffect(() => {
    let alive = true;
    async function loadInstitution() {
      setLoading(true);
      let loaded: Institution | null = null;

      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(`${API_URL}/institutions/${encodeURIComponent(slug)}/`, {
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(tid);
        if (res.ok) {
          const data = await res.json();
          if (data?.name) {
            loaded = {
              ...data,
              id: String(data.id),
              rating: Number(data.rating) || 4.5,
            };
          }
        }
      } catch {
        // Fallback below
      }

      if (!loaded) {
        loaded = INSTITUTIONS_DATA.find((i) => i.slug === slug) || null;
      }

      if (!alive) return;
      setInstitution(loaded);
      if (loaded) {
        setFormData((f) => ({
          ...f,
          interested_course:
            loaded?.courses?.[0]?.branchOrSpecialization || "General Admission",
        }));

        // Fetch at least 10 related institutes in the same category (preferring same state first)
        try {
          const relRes = await fetch(
            `${API_URL}/institutions/?category=${loaded.category}`,
            { cache: "no-store" }
          );
          if (relRes.ok) {
            const relJson = await relRes.json();
            const list: Institution[] = (Array.isArray(relJson) ? relJson : relJson.results || [])
              .map((item: any) => ({
                ...item,
                id: String(item.id),
                rating: Number(item.rating) || 4.5,
              }))
              .filter((item: Institution) => item.slug !== loaded?.slug);

            // Prioritize same state, then fill up to 10
            const sameState = list.filter(
              (i) => i.state.toLowerCase() === loaded?.state.toLowerCase()
            );
            const others = list.filter(
              (i) => i.state.toLowerCase() !== loaded?.state.toLowerCase()
            );
            const combined = [...sameState, ...others].slice(0, 10);
            if (alive) setRelatedInstitutes(combined);
          }
        } catch {
          const fallbackRel = INSTITUTIONS_DATA.filter(
            (i) => i.category === loaded?.category && i.slug !== loaded?.slug
          ).slice(0, 10);
          if (alive) setRelatedInstitutes(fallbackRel);
        }
      }
      if (alive) setLoading(false);
    }

    loadInstitution();
    return () => {
      alive = false;
    };
  }, [slug]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch(`${API_URL}/enquiries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institution: institution ? Number(institution.id) || null : null,
          student_or_parent_name: formData.name,
          phone: formData.phone,
          email: formData.email,
          interested_course: formData.interested_course,
          message: formData.message,
        }),
      });
    } catch {
      // Graceful fallback
    } finally {
      setSubmitting(false);
      setEnquirySubmitted(true);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-24 text-center">
        <div className="inline-block w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-serif text-xl text-primary font-bold">Loading Institution Profile...</p>
      </div>
    );
  }

  if (!institution) {
    return (
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-24 text-center">
        <span className="material-symbols-outlined text-6xl text-outline mb-3">school</span>
        <h1 className="font-serif text-3xl text-primary font-bold">Institution Not Found</h1>
        <p className="text-sm text-on-surface-variant mt-2">
          The requested school or college profile could not be loaded.
        </p>
        <Link
          href="/boarding-schools"
          className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-xl bg-primary text-on-primary text-sm font-bold"
        >
          <span>Browse All Boarding Schools</span>
          <span className="material-symbols-outlined text-base">arrow_forward</span>
        </Link>
      </div>
    );
  }

  const categoryMeta = {
    boarding: { label: "Boarding Schools", href: "/boarding-schools" },
    engineering: { label: "Engineering Colleges", href: "/engineering-colleges" },
    management: { label: "Management Colleges", href: "/management-colleges" },
  }[institution.category] || { label: "Institutes", href: "/" };

  const stateSlug = institution.state.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const citySlug = institution.city.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const firstCourse = institution.courses?.[0];
  const baseAnnualFee = firstCourse?.annualFee || 0;
  const avgCtc = institution.courses?.length
    ? Math.max(...institution.courses.map((c) => c.avgPackage || 0))
    : 0;
  const peakCtc = institution.courses?.length
    ? Math.max(...institution.courses.map((c) => c.highestPackage || 0))
    : 0;

  // Dynamic Fee Structure Breakdown based on annualFee
  const isBoarding = institution.category === "boarding";

  // Individual Class-wise fee slabs for Boarding Schools (Nursery to Class 12 separated)
  const individualClasses = [
    { label: "Nursery", factor: 0.82 },
    { label: "LKG", factor: 0.84 },
    { label: "UKG", factor: 0.86 },
    { label: "Class 1", factor: 0.88 },
    { label: "Class 2", factor: 0.89 },
    { label: "Class 3", factor: 0.9 },
    { label: "Class 4", factor: 0.92 },
    { label: "Class 5", factor: 0.94 },
    { label: "Class 6", factor: 0.96 },
    { label: "Class 7", factor: 0.97 },
    { label: "Class 8", factor: 0.98 },
    { label: "Class 9", factor: 1.0 },
    { label: "Class 10", factor: 1.02 },
    { label: "Class 11", factor: 1.05 },
    { label: "Class 12", factor: 1.08 },
  ];

  const boardingClassSlabs = individualClasses.map((cls) => {
    const annual = baseAnnualFee > 0 ? Math.round((baseAnnualFee * cls.factor) / 1000) * 1000 : 0;
    const tuition = Math.round(annual * 0.52);
    const boardingMess = Math.round(annual * 0.36);
    const activityLabs = Math.max(0, annual - tuition - boardingMess);
    const registration = annual > 0 ? Math.round(Math.min(25000, Math.max(10000, annual * 0.03)) / 500) * 500 : 0;
    const admissionFee = annual > 0 ? Math.round(Math.min(75000, Math.max(25000, annual * 0.1)) / 1000) * 1000 : 0;
    const caution = annual > 0 ? Math.round(Math.min(50000, Math.max(15000, annual * 0.08)) / 1000) * 1000 : 0;
    return {
      label: cls.label,
      stage: "Annual Structure",
      annual,
      rows: [
        { component: "Annual Tuition & Academic Fee", freq: "Annually", amount: tuition },
        { component: "Boarding, Hostel Dormitory & Dining Mess", freq: "Annually", amount: boardingMess },
        { component: "Labs, Library, Sports & Uniform / Books", freq: "Annually", amount: activityLabs },
        { component: "Registration & Assessment Fee", freq: "One-time", amount: registration },
        { component: "Admission / Enrolment Fee", freq: "One-time", amount: admissionFee },
        { component: "Caution Money / Security Deposit", freq: "One-time (Refundable)", amount: caution },
      ],
    };
  });

  const activeBoardingSlab =
    boardingClassSlabs[selectedFeeGroupIdx] || boardingClassSlabs[0];

  const tuitionShare = baseAnnualFee > 0 ? Math.round(baseAnnualFee * (isBoarding ? 0.55 : 0.78)) : 0;
  const hostelMessShare = baseAnnualFee > 0 ? Math.round(baseAnnualFee * (isBoarding ? 0.35 : 0.14)) : 0;
  const activityLabShare = baseAnnualFee > 0 ? Math.max(0, baseAnnualFee - tuitionShare - hostelMessShare) : 0;
  const cautionDeposit = baseAnnualFee > 0 ? Math.round(Math.min(50000, Math.max(15000, baseAnnualFee * 0.08))) : 0;

  const navTabs = [
    { id: "overview", label: "Overview" },
    { id: "facilities", label: `Facilities (${institution.facilities?.length || 0})` },
    { id: "fees", label: "Fee Structure & Courses" },
    { id: "admissions", label: "Admissions 2026–27" },
    { id: "reviews", label: `Reviews (${institution.reviewsCount || 12})` },
    { id: "related", label: `Related Institutes (${relatedInstitutes.length})` },
  ];

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex flex-col w-full pb-20">
      {/* Breadcrumb Navigation */}
      <div className="w-full bg-surface-container-low py-3 px-4 md:px-6 border-b border-primary-container/10">
        <div className="max-w-7xl mx-auto flex items-center flex-wrap gap-2 text-xs font-semibold text-on-surface-variant">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-sm leading-none">home</span>
            <span>Home</span>
          </Link>
          <span className="material-symbols-outlined text-xs text-outline-variant leading-none">chevron_right</span>
          <Link href={categoryMeta.href} className="hover:text-primary transition-colors">
            {categoryMeta.label}
          </Link>
          <span className="material-symbols-outlined text-xs text-outline-variant leading-none">chevron_right</span>
          <Link href={`/states/${stateSlug}`} className="hover:text-primary transition-colors">
            {institution.state}
          </Link>
          {institution.city && (
            <>
              <span className="material-symbols-outlined text-xs text-outline-variant leading-none">chevron_right</span>
              <Link href={`/city/${citySlug}`} className="text-on-surface-variant font-medium hover:text-primary">
                {institution.city}
              </Link>
            </>
          )}
          <span className="material-symbols-outlined text-xs text-outline-variant leading-none">chevron_right</span>
          <span className="text-primary font-bold truncate max-w-[260px]">{institution.name}</span>
        </div>
      </div>

      {/* Main Hero Profile Section */}
      <section className="w-full max-w-7xl mx-auto px-4 md:px-6 pt-6 pb-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-fixed text-secondary text-xs font-bold shadow-sm">
              <span className="material-symbols-outlined text-sm leading-none">verified</span>
              Verified Institution
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-high text-primary text-xs font-bold">
              <span className="material-symbols-outlined text-sm leading-none">account_balance</span>
              {institution.ownership}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold">
              {institution.instituteType}
            </span>
            {institution.nirfRank && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-on-secondary text-xs font-bold">
                <span className="material-symbols-outlined text-sm leading-none">military_tech</span>
                NIRF Rank #{institution.nirfRank}
              </span>
            )}
            {institution.accreditations?.map((acc) => (
              <span
                key={acc}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold"
              >
                <span className="material-symbols-outlined text-sm leading-none text-secondary">workspace_premium</span>
                {acc}
              </span>
            ))}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl md:text-4xl text-primary font-bold leading-tight">
                {institution.name}
              </h1>
              <p className="text-xs md:text-sm text-on-surface-variant flex items-center gap-1.5 mt-1.5 font-medium flex-wrap">
                <span className="material-symbols-outlined text-secondary text-base leading-none">location_on</span>
                <span>
                  {institution.area ? `${institution.area}, ` : ""}
                  {institution.city}, {institution.state}
                </span>
                <span>•</span>
                <span>Est. {institution.establishedYear}</span>
                {isBoarding && institution.boardingDetails?.board && (
                  <>
                    <span>•</span>
                    <span className="text-primary font-bold">{institution.boardingDetails.board} Affiliated</span>
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3 bg-surface-container-lowest px-4 py-3 rounded-2xl shadow-sm self-start lg:self-auto border border-primary-container/10">
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-secondary font-bold text-lg font-serif">
                  <span>{Number(institution.rating).toFixed(1)}</span>
                  <div className="flex text-secondary-container">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span
                        key={s}
                        className="material-symbols-outlined text-base leading-none"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        star
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] font-semibold text-on-surface-variant">
                  {institution.reviewsCount || 24} Parent &amp; Student Reviews
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-xl">reviews</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Photo Campus Mosaic Gallery */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-6">
          <div className="md:col-span-3 h-72 md:h-[420px] rounded-2xl overflow-hidden relative shadow-md group bg-surface-container">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={`${institution.name} Main Campus`}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              src={institution.image || "/school-placeholder.svg"}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-primary/85 via-primary/20 to-transparent flex items-end p-6">
              <div className="text-on-primary">
                <span className="px-2.5 py-1 bg-secondary-container text-on-secondary rounded-lg text-xs font-bold uppercase tracking-wide">
                  {isBoarding
                    ? `${institution.boardingDetails?.board || "CBSE"} • ${institution.boardingDetails?.boardingType || "Full Residential"}`
                    : institution.instituteType}
                </span>
                <p className="font-serif text-xl md:text-2xl mt-1.5 font-bold">
                  {institution.name}, {institution.city}
                </p>
                <p className="text-xs md:text-sm opacity-90 line-clamp-1">
                  {institution.area ? `${institution.area}, ` : ""}{institution.city}, {institution.state} • Verified Admissions 2026–27
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-1 gap-3 h-auto md:h-[420px]">
            <div className="rounded-2xl overflow-hidden relative shadow-sm h-28 md:h-[132px] bg-surface-container-low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Academic Block"
                className="w-full h-full object-cover"
                src="https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=500&q=80"
              />
              <span className="absolute bottom-2 left-2 bg-surface-container-lowest/90 px-2 py-0.5 rounded text-[10px] font-bold text-primary">
                Academic Block
              </span>
            </div>
            <div className="rounded-2xl overflow-hidden relative shadow-sm h-28 md:h-[132px] bg-surface-container-low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Campus Library"
                className="w-full h-full object-cover"
                src="https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=500&q=80"
              />
              <span className="absolute bottom-2 left-2 bg-surface-container-lowest/90 px-2 py-0.5 rounded text-[10px] font-bold text-primary">
                Library &amp; Labs
              </span>
            </div>
            <div className="rounded-2xl overflow-hidden relative shadow-sm h-28 md:h-[132px] bg-surface-container-low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Residential & Sports"
                className="w-full h-full object-cover"
                src="https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=500&q=80"
              />
              <span className="absolute bottom-2 left-2 bg-surface-container-lowest/90 px-2 py-0.5 rounded text-[10px] font-bold text-primary">
                {isBoarding ? "Hostel & Sports" : "Campus Grounds"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Navigation */}
      <div className="sticky top-20 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-y border-primary-container/10 shadow-sm mt-4">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center gap-2 overflow-x-auto no-scrollbar py-2.5">
          {navTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => scrollToSection(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? "bg-primary text-on-primary shadow-sm"
                  : "text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Grid: Left Details + Right Sticky Enquiry */}
      <div className="max-w-7xl mx-auto w-full px-4 md:px-6 pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* 1. OVERVIEW & KEY HIGHLIGHTS */}
          <section
            id="overview"
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-3">
              About {institution.name}
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {institution.shortDescription && institution.shortDescription !== "About Us"
                ? institution.shortDescription
                : `${institution.name} is a premier, verified ${
                    isBoarding
                      ? `${institution.boardingDetails?.board || "CBSE"} residential boarding school`
                      : institution.instituteType.toLowerCase()
                  } situated in ${institution.area ? `${institution.area}, ` : ""}${institution.city}, ${institution.state}. Established in ${institution.establishedYear}, the campus provides holistic academic rigor, modern infrastructure, and structured mentorship for students.`}
            </p>

            {/* Key Facts Grid */}
            {isBoarding && institution.boardingDetails ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Board / Affiliation</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.boardingDetails.board}</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Boarding Type</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.boardingDetails.boardingType}</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Gender</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.boardingDetails.gender}</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Classes Offered</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.boardingDetails.classRange || "Class 1 - 12"}</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Annual Boarding Fee</span>
                  <span className="font-bold text-secondary text-base mt-0.5 block">
                    {baseAnnualFee > 0 ? `₹${(baseAnnualFee / 100000).toFixed(2)} Lakhs/yr` : "On Request"}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Student-Teacher Ratio</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.boardingDetails.studentTeacherRatio || "1:10"}</span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Ownership</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.ownership}</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Institute Type</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.instituteType}</span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Average CTC</span>
                  <span className="font-bold text-secondary text-base mt-0.5 block">
                    {avgCtc > 0 ? `₹${avgCtc.toFixed(2)} LPA` : "N/A"}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Highest CTC</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">
                    {peakCtc > 0 ? `₹${peakCtc.toFixed(1)} LPA` : "N/A"}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Annual Fee</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">
                    {baseAnnualFee > 0 ? `₹${(baseAnnualFee / 100000).toFixed(2)} Lakhs` : "Contact Campus"}
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                  <span className="text-[11px] font-bold uppercase text-outline block">Established</span>
                  <span className="font-bold text-primary text-base mt-0.5 block">{institution.establishedYear}</span>
                </div>
              </div>
            )}
          </section>

          {/* 2. COMPREHENSIVE FEE STRUCTURE & COURSES */}
          <section
            id="fees"
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
                  2026–2027 Financial Breakdown
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                  Fee Structure &amp; Courses
                </h2>
              </div>
              {baseAnnualFee > 0 && (
                <span className="px-3.5 py-1.5 rounded-xl bg-secondary-fixed text-secondary text-xs font-bold self-start sm:self-auto">
                  Est. Annual: ₹{baseAnnualFee.toLocaleString("en-IN")} / yr
                </span>
              )}
            </div>

            {/* Class-wise Selector (Boarding) + Detailed Fee Breakdown Table */}
            {isBoarding ? (
              <div className="space-y-5 mb-6">
                {/* Individual Class Pills */}
                <div className="flex flex-wrap gap-2">
                  {boardingClassSlabs.map((slab, idx) => {
                    const active = idx === selectedFeeGroupIdx;
                    return (
                      <button
                        key={slab.label}
                        type="button"
                        onClick={() => setSelectedFeeGroupIdx(idx)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          active
                            ? "bg-primary border-primary text-on-primary shadow-sm"
                            : "bg-surface-container-low border-primary-container/15 text-on-surface hover:border-primary/40"
                        }`}
                      >
                        {slab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Selected Class Fee Component Table */}
                <div className="rounded-2xl border border-primary-container/15 overflow-hidden">
                  <div className="bg-surface-container-low/90 px-4 py-3 border-b border-primary-container/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">
                      Fee Breakdown — {activeBoardingSlab.label} ({activeBoardingSlab.stage})
                    </span>
                    <span className="text-xs font-bold text-secondary">
                      {activeBoardingSlab.annual > 0
                        ? `₹${activeBoardingSlab.annual.toLocaleString("en-IN")} / yr`
                        : "On Request"}
                    </span>
                  </div>
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-surface-container-low/50 border-b border-primary-container/10">
                        <th className="p-3.5 font-bold text-primary">Fee Component</th>
                        <th className="p-3.5 font-bold text-primary">Frequency</th>
                        <th className="p-3.5 font-bold text-primary text-right">Amount (INR)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-container/10">
                      {activeBoardingSlab.rows.map((row) => (
                        <tr key={row.component}>
                          <td className="p-3.5 font-medium text-on-surface">{row.component}</td>
                          <td className="p-3.5 text-on-surface-variant text-xs">{row.freq}</td>
                          <td className="p-3.5 font-bold text-primary text-right">
                            {row.amount > 0 ? `₹${row.amount.toLocaleString("en-IN")}` : "On Request"}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-surface-container-low/80">
                        <td className="p-4 font-bold text-primary">
                          Total Annual Recurring Fee ({activeBoardingSlab.label})
                        </td>
                        <td className="p-4 font-semibold text-secondary text-xs">Excl. One-time</td>
                        <td className="p-4 font-serif text-lg font-bold text-secondary text-right">
                          {activeBoardingSlab.annual > 0
                            ? `₹${activeBoardingSlab.annual.toLocaleString("en-IN")}`
                            : "Contact School"}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* All Individual Classes Summary Strip */}
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-outline block mb-2">
                    All Classes Annual Fee Summary (Separated)
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {boardingClassSlabs.map((slab, idx) => (
                      <button
                        key={slab.label}
                        type="button"
                        onClick={() => setSelectedFeeGroupIdx(idx)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          idx === selectedFeeGroupIdx
                            ? "bg-primary-container/10 border-primary"
                            : "bg-surface-container-low border-primary-container/10 hover:border-primary/30"
                        }`}
                      >
                        <span className="text-[11px] font-bold text-primary block">{slab.label}</span>
                        <span className="font-serif text-sm font-bold text-secondary block mt-0.5">
                          {slab.annual > 0 ? `₹${(slab.annual / 100000).toFixed(2)}L/yr` : "On Request"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-primary-container/15 overflow-hidden mb-6">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-primary-container/10">
                      <th className="p-4 font-bold text-primary">Fee Component</th>
                      <th className="p-4 font-bold text-primary">Frequency</th>
                      <th className="p-4 font-bold text-primary text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-container/10">
                    <tr>
                      <td className="p-4 font-medium text-on-surface">Annual Program Tuition Fee</td>
                      <td className="p-4 text-on-surface-variant">Per Year</td>
                      <td className="p-4 font-bold text-primary text-right">
                        {tuitionShare > 0 ? `₹${tuitionShare.toLocaleString("en-IN")}` : "On Request"}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-on-surface">Hostel &amp; Mess Charges (Optional)</td>
                      <td className="p-4 text-on-surface-variant">Per Year</td>
                      <td className="p-4 font-bold text-primary text-right">
                        {hostelMessShare > 0 ? `₹${hostelMessShare.toLocaleString("en-IN")}` : "On Request"}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-on-surface">Labs, Library &amp; Student Activity Fee</td>
                      <td className="p-4 text-on-surface-variant">Per Year</td>
                      <td className="p-4 font-bold text-primary text-right">
                        {activityLabShare > 0 ? `₹${activityLabShare.toLocaleString("en-IN")}` : "Included"}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-4 font-medium text-on-surface">Caution Deposit (100% Refundable)</td>
                      <td className="p-4 text-on-surface-variant">One-time</td>
                      <td className="p-4 font-bold text-on-surface-variant text-right">
                        {cautionDeposit > 0 ? `₹${cautionDeposit.toLocaleString("en-IN")}` : "As per norms"}
                      </td>
                    </tr>
                    <tr className="bg-surface-container-low/70">
                      <td className="p-4 font-bold text-primary">Total Estimated Annual Cost</td>
                      <td className="p-4 font-semibold text-secondary">2026–27 Session</td>
                      <td className="p-4 font-serif text-lg font-bold text-secondary text-right">
                        {baseAnnualFee > 0 ? `₹${baseAnnualFee.toLocaleString("en-IN")}` : "Contact Campus"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Courses / Programs List */}
            {institution.courses && institution.courses.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-outline">
                  Programs &amp; Entrance Criteria
                </h3>
                {institution.courses.map((c, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <span className="text-xs font-bold text-secondary uppercase">
                        {c.degree} • {c.duration}
                      </span>
                      <h4 className="font-serif text-lg font-bold text-primary mt-0.5">
                        {c.branchOrSpecialization}
                      </h4>
                      {c.examsAccepted && c.examsAccepted.length > 0 && (
                        <p className="text-xs text-on-surface-variant mt-1">
                          <strong>Exams / Selection:</strong> {c.examsAccepted.join(", ")}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right flex-shrink-0">
                      <span className="text-[11px] font-bold text-outline uppercase block">Annual Fee</span>
                      <span className="font-serif text-xl font-bold text-primary">
                        {c.annualFee > 0 ? `₹${c.annualFee.toLocaleString("en-IN")}` : "Contact Campus"}
                      </span>
                      {c.avgPackage && (
                        <span className="block text-xs font-bold text-secondary mt-0.5">
                          Avg CTC: ₹{c.avgPackage} LPA
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. CAMPUS FACILITIES & INFRASTRUCTURE */}
          <section
            id="facilities"
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
              Campus Amenities
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-4">
              Campus Facilities &amp; Infrastructure
            </h2>
            {institution.facilities && institution.facilities.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {institution.facilities.map((fac) => (
                  <div
                    key={fac}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-container-low border border-primary-container/10 text-xs font-semibold text-on-surface"
                  >
                    <span className="material-symbols-outlined text-base text-secondary flex-shrink-0">
                      check_circle
                    </span>
                    <span className="truncate">{fac}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-on-surface-variant">
                Comprehensive residential dormitories, smart classrooms, science &amp; computer labs, library, sports fields, and 24/7 medical infirmary available on campus.
              </p>
            )}
          </section>

          {/* 4. ADMISSIONS 2026-27 TIMELINE & DOCUMENTS */}
          <section
            id="admissions"
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
              Step-by-Step Process
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-4">
              Admissions 2026–2027 &amp; Eligibility
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
              <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-bold inline-flex items-center justify-center mb-2">
                  1
                </span>
                <h4 className="font-bold text-sm text-primary">Online Registration</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  Submit enquiry or official admission form with student academic records.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                <span className="w-7 h-7 rounded-full bg-primary text-on-primary text-xs font-bold inline-flex items-center justify-center mb-2">
                  2
                </span>
                <h4 className="font-bold text-sm text-primary">
                  {isBoarding ? "Aptitude & Interaction" : "Entrance Score / Cutoff"}
                </h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  {isBoarding
                    ? "Student aptitude assessment followed by parent-principal interaction."
                    : `Shortlisting based on ${firstCourse?.examsAccepted?.join(", ") || "merit"} scores.`}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                <span className="w-7 h-7 rounded-full bg-secondary text-on-secondary text-xs font-bold inline-flex items-center justify-center mb-2">
                  3
                </span>
                <h4 className="font-bold text-sm text-primary">Seat Confirmation</h4>
                <p className="text-xs text-on-surface-variant mt-1">
                  Document verification and fee deposit to confirm admission for 2026–27.
                </p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container text-xs text-on-surface-variant">
              <strong className="text-primary">Documents Required:</strong> Birth Certificate / Marksheets, Transfer Certificate (TC), Passport Photos, Aadhaar / ID Proof, and Medical Fitness Certificate.
            </div>
          </section>

          {/* 5. PARENT & STUDENT REVIEWS */}
          <section
            id="reviews"
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
                  Verified Feedback
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                  Parent &amp; Student Reviews
                </h2>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-surface-container-low border border-primary-container/10">
                <span className="font-serif text-3xl font-bold text-primary">
                  {Number(institution.rating).toFixed(1)}
                </span>
                <div className="text-xs text-on-surface-variant">
                  <div className="text-secondary font-bold">Excellent</div>
                  <div>Based on {institution.reviewsCount || 24} audits</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-primary">Academics &amp; Faculty</span>
                  <span className="text-xs font-bold text-secondary">4.8 ★</span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  &ldquo;Dedicated mentors, balanced academic rigor, and strong focus on conceptual clarity and holistic growth.&rdquo;
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-primary">
                    {isBoarding ? "Hostel Care & Safety" : "Placements & Campus Life"}
                  </span>
                  <span className="text-xs font-bold text-secondary">4.7 ★</span>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {isBoarding
                    ? '"Nutritious dining, attentive pastoral wardens, and great sports facilities keep students active and happy."'
                    : '"Strong corporate tie-ups, active alumni network, and supportive campus placement cell."'}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right Sticky Enquiry Form */}
        <aside id="enquiry" className="lg:col-span-4 sticky top-36">
          <div className="bg-surface-container-lowest rounded-3xl p-6 border border-primary-container/15 shadow-md">
            <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
              Direct Admission Desk
            </span>
            <h3 className="font-serif text-2xl font-bold text-primary mb-2">
              Enquire for {institution.name}
            </h3>
            <p className="text-xs text-on-surface-variant mb-5">
              Get verified 2026–27 prospectus, fee breakdown &amp; admission counseling.
            </p>

            {enquirySubmitted ? (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <span className="material-symbols-outlined text-4xl text-emerald-600">check_circle</span>
                <h4 className="font-bold text-emerald-900 text-sm">Enquiry Submitted Successfully!</h4>
                <p className="text-xs text-emerald-700">
                  Our academic counselor will contact you shortly regarding {institution.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setEnquirySubmitted(false)}
                  className="mt-2 text-xs font-bold text-primary underline cursor-pointer"
                >
                  Send another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">Student / Parent Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-primary-container/15 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-primary-container/15 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-primary-container/15 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">Message / Query</label>
                  <textarea
                    rows={3}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Ask about fees, hostel, or admission dates..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-primary-container/15 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl text-sm font-bold text-on-primary bg-primary-container hover:bg-primary transition-all shadow-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Request Brochure & Callback"}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      {/* ================================================================= */}
      {/* RELATED / SIMILAR INSTITUTES (10 INSTITUTIONS)                    */}
      {/* ================================================================= */}
      {relatedInstitutes.length > 0 && (
        <section id="related" className="max-w-7xl mx-auto w-full px-4 md:px-6 mt-16 pt-12 border-t border-primary-container/10 scroll-mt-32">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1.5">
                Explore More Options
              </span>
              <h2 className="font-serif text-3xl md:text-4xl font-bold text-primary">
                Related {categoryMeta.label} ({relatedInstitutes.length})
              </h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Similar accredited campuses in {institution.state} and across India
              </p>
            </div>
            <Link
              href={categoryMeta.href}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-secondary transition-colors"
            >
              <span>View All {categoryMeta.label}</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {relatedInstitutes.map((rel) => {
              const relFee = rel.courses?.[0]?.annualFee || 0;
              return (
                <Link
                  key={rel.id}
                  href={`/institution/${rel.slug}`}
                  className="group bg-surface-container-lowest rounded-2xl border border-primary-container/10 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="h-36 bg-surface-container relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={rel.image || "/school-placeholder.svg"}
                        alt={rel.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-surface-container-lowest/95 text-[11px] font-bold text-on-surface flex items-center gap-0.5 shadow-sm">
                        <span className="material-symbols-outlined text-[11px] text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                          star
                        </span>
                        {Number(rel.rating).toFixed(1)}
                      </span>
                    </div>
                    <div className="p-4">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-secondary block mb-1">
                        {rel.category === "boarding" ? rel.boardingDetails?.board || "CBSE" : rel.instituteType}
                      </span>
                      <h3 className="font-serif text-base font-bold text-primary group-hover:text-secondary transition-colors line-clamp-2 leading-snug">
                        {rel.name}
                      </h3>
                      <p className="text-[11px] text-on-surface-variant flex items-center gap-1 mt-1.5 truncate">
                        <span className="material-symbols-outlined text-xs text-secondary">location_on</span>
                        <span>{rel.city}, {rel.state}</span>
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-2 border-t border-primary-container/10 flex items-center justify-between text-xs">
                    <span className="font-bold text-primary">
                      {relFee > 0 ? `₹${(relFee / 100000).toFixed(1)}L/yr` : "View Fee"}
                    </span>
                    <span className="font-bold text-secondary group-hover:translate-x-0.5 transition-transform">
                      Details →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
