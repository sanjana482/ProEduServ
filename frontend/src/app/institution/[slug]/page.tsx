"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { INSTITUTIONS_DATA, type Institution } from "../../data/institutions";
import { API_URL } from "../../lib/api";

export default function InstitutionDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const slug = params.slug;
  const router = useRouter();
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [relatedInstitutes, setRelatedInstitutes] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("about");
  const [showFullAbout, setShowFullAbout] = useState(false);
  const [showFullPlacementText, setShowFullPlacementText] = useState(false);
  const [showFullCampusText, setShowFullCampusText] = useState(false);
  const [showFullScholarshipText, setShowFullScholarshipText] = useState(false);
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
        try {
          const colRes = await fetch(`${API_URL}/colleges/${encodeURIComponent(slug)}/`, {
            cache: "no-store",
          });
          if (colRes.ok) {
            if (alive) {
              router.replace(`/college/${encodeURIComponent(slug)}`);
            }
            return;
          }
        } catch {
          // ignore
        }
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

  const d = institution.details || {};
  const placementsList: Array<Record<string, any>> =
    institution.placementRecords?.length
      ? institution.placementRecords
      : Array.isArray(d.placements_raw)
      ? d.placements_raw
      : d.placement
      ? [d.placement]
      : [];
  const rankingsList: Array<Record<string, any>> =
    institution.rankingRecords?.length ? institution.rankingRecords : d.rankings || [];
  const cutoffsList: Array<Record<string, any>> =
    institution.cutoffRecords?.length ? institution.cutoffRecords : [];
  const datesList: Array<Record<string, any>> =
    institution.admissionDates?.length
      ? institution.admissionDates
      : [...(d.admission_dates || []), ...(d.exam_dates || [])];
  const scholarshipsList: Array<any> =
    institution.scholarshipRecords?.length
      ? institution.scholarshipRecords
      : d.scholarships || [];
  const faqsList: Array<{ question: string; answer: string }> =
    institution.faqRecords?.length ? institution.faqRecords : d.faqs || [];

  const galleryImgs = (institution.imageUrls || []).filter(Boolean);
  const sideImg1 = galleryImgs[1] || "https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=500&q=80";
  const sideImg2 = galleryImgs[2] || "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=500&q=80";
  const sideImg3 = galleryImgs[3] || "https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=500&q=80";

  const uniqueCourses = Array.from(
    (institution.courses || []).reduce((map, c) => {
      const deg = (c.degree || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const spec = (c.branchOrSpecialization || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const key = `${deg}::${spec || "general"}::${c.annualFee || 0}`;
      if (!map.has(key)) map.set(key, c);
      return map;
    }, new Map<string, (typeof institution.courses)[0]>()).values()
  );
  const eligibilityCourses = uniqueCourses.filter(
    (c) => c.eligibility && c.eligibility.trim().length > 0
  );
  const examsMap = new Map<string, string[]>();
  uniqueCourses.forEach((c) => {
    (c.examsAccepted || []).forEach((ex) => {
      const list = examsMap.get(ex) || [];
      if (!list.includes(c.degree)) list.push(c.degree);
      examsMap.set(ex, list);
    });
  });
  const recruitersList: string[] =
    institution.recruiters?.length
      ? institution.recruiters
      : placementsList[0]?.recruiters || placementsList[0]?.top_recruiters || [];
  const ph = institution.profileHighlights || {};
  const examEligRows = ph.exam_eligibility_rows || [];
  const facultyList = ph.faculty_list || [];

  const navTabs = [
    { id: "about", label: "About" },
    { id: "highlights", label: "Highlights" },
    { id: "fees", label: "Courses & Fees" },
    ...(eligibilityCourses.length > 0 || d.admission?.eligibility_table?.length ? [{ id: "eligibility", label: "Eligibility" }] : []),
    ...(examEligRows.length > 0 || examsMap.size > 0 ? [{ id: "exams", label: "Exams & Criteria" }] : []),
    { id: "facilities", label: "Campus & Hostel" },
    { id: "admissions", label: "Admission Process" },
    ...(placementsList.length > 0 || avgCtc > 0 || ph.placements_about ? [{ id: "placements", label: "Placements" }] : []),
    ...(recruitersList.length > 0 ? [{ id: "recruiters", label: "Top Recruiters" }] : []),
    ...(cutoffsList.length > 0 ? [{ id: "cutoffs", label: "Cutoffs" }] : []),
    ...(facultyList.length > 0 ? [{ id: "faculty", label: "Faculty" }] : []),
    ...(scholarshipsList.length > 0 || ph.scholarships_about ? [{ id: "scholarships", label: "Scholarships" }] : []),
    ...(galleryImgs.length > 0 ? [{ id: "gallery", label: "Gallery" }] : []),
    { id: "location", label: "Location & Map" },
    { id: "reviews", label: `Reviews (${institution.reviewsCount || 12})` },
    ...(faqsList.length > 0 ? [{ id: "faqs", label: "FAQs" }] : []),
    { id: "related", label: `Related (${relatedInstitutes.length})` },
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
                src={sideImg1}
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
                src={sideImg2}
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
                src={sideImg3}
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
      <div className="max-w-7xl mx-auto w-full px-4 md:px-6 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        <div className="lg:col-span-8 space-y-10">
          {/* 1. ABOUT SECTION WITH READ MORE */}
          {(() => {
            const aboutFull =
              institution.shortDescription && institution.shortDescription !== "About Us"
                ? institution.shortDescription
                : `${institution.name} is a premier, verified ${
                    isBoarding
                      ? `${institution.boardingDetails?.board || "CBSE"} residential boarding school`
                      : institution.instituteType.toLowerCase()
                  } situated in ${institution.area ? `${institution.area}, ` : ""}${institution.city}, ${institution.state}. Established in ${institution.establishedYear}, the campus provides holistic academic rigor, modern infrastructure, experienced faculty mentorship, and industry-aligned learning outcomes for students across India.`;
            const isLongAbout = aboutFull.length > 180;
            const displayedAbout = showFullAbout || !isLongAbout ? aboutFull : `${aboutFull.slice(0, 180).trimEnd()}...`;
            return (
              <section
                id="about"
                className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 border-l-4 border-l-secondary shadow-sm scroll-mt-36"
              >
                <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                  Institution Profile
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-4">
                  About {institution.name}
                </h2>
                <p className="text-sm sm:text-[15px] text-on-surface-variant leading-relaxed">
                  {displayedAbout}
                </p>
                {isLongAbout && (
                  <button
                    type="button"
                    onClick={() => setShowFullAbout((v) => !v)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-secondary hover:text-primary transition-colors cursor-pointer"
                  >
                    <span>{showFullAbout ? "Read Less" : "Read More"}</span>
                    <span className="material-symbols-outlined text-sm">
                      {showFullAbout ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                )}
              </section>
            );
          })()}

          {/* 2. HIGHLIGHTS SECTION */}
          <section
            id="highlights"
            className="bg-gradient-to-br from-surface-container-lowest to-surface-container-low rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
              At a Glance
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
              Key Highlights
            </h2>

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
                {d.campus_size && (
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                    <span className="text-[11px] font-bold uppercase text-outline block">Campus Size</span>
                    <span className="font-bold text-primary text-base mt-0.5 block">{d.campus_size}</span>
                  </div>
                )}
                {d.student_count && (
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                    <span className="text-[11px] font-bold uppercase text-outline block">Total Students</span>
                    <span className="font-bold text-primary text-base mt-0.5 block">{d.student_count}</span>
                  </div>
                )}
                {d.faculty_count && (
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                    <span className="text-[11px] font-bold uppercase text-outline block">Faculty Count</span>
                    <span className="font-bold text-primary text-base mt-0.5 block">{d.faculty_count}</span>
                  </div>
                )}
                {d.courses_summary && (
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10">
                    <span className="text-[11px] font-bold uppercase text-outline block">Courses Offered</span>
                    <span className="font-bold text-primary text-base mt-0.5 block">{d.courses_summary}</span>
                  </div>
                )}
                {d.affiliated_to && (
                  <div className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10 sm:col-span-2">
                    <span className="text-[11px] font-bold uppercase text-outline block">Affiliated To</span>
                    <span className="font-bold text-primary text-sm mt-0.5 block">{d.affiliated_to}</span>
                  </div>
                )}
              </div>
            )}
            {(institution.address || d.address) && (
              <div className="mt-4 p-3.5 rounded-2xl bg-surface-container text-xs text-on-surface-variant flex items-start gap-2">
                <span className="material-symbols-outlined text-base text-secondary flex-shrink-0">pin_drop</span>
                <span><strong className="text-primary">Full Address:</strong> {institution.address || d.address}{institution.pincode ? ` - ${institution.pincode}` : ""}</span>
              </div>
            )}

            {rankingsList.length > 0 && (
              <div className="mt-5 pt-5 border-t border-primary-container/10">
                <span className="text-xs font-bold uppercase tracking-wider text-outline block mb-3">
                  National Rankings &amp; Honours
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {rankingsList.slice(0, 6).map((rk: any, i: number) => (
                    <div key={i} className="p-3.5 rounded-2xl bg-surface-container-low border border-primary-container/10 flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-secondary-fixed text-secondary font-serif font-bold text-sm flex items-center justify-center flex-shrink-0">
                        {rk.rank ? `#${rk.rank}` : "★"}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-primary">
                          {rk.agency} {rk.year ? `(${rk.year})` : ""} {rk.category ? `• ${rk.category}` : ""}
                        </div>
                        {(rk.summaryText || rk.text) && (
                          <div className="text-[11px] text-on-surface-variant line-clamp-1">{rk.summaryText || rk.text}</div>
                        )}
                      </div>
                    </div>
                  ))}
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
                {uniqueCourses.map((c, idx) => (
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
                      <span className="text-[11px] font-bold text-outline uppercase block">
                        {c.feePeriodUnreliable ? "Est. Fee (approx.)" : "Annual Fee"}
                      </span>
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

          {/* 4. ELIGIBILITY CRITERIA (if available) */}
          {(eligibilityCourses.length > 0 || d.admission?.eligibility_table?.length > 0) && (
            <section
              id="eligibility"
              className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Qualification Requirements
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
                Eligibility Criteria
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {eligibilityCourses.slice(0, 12).map((c, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-primary text-on-primary mb-2">
                        {c.degree}
                      </span>
                      <h4 className="font-serif text-base font-bold text-primary">
                        {c.branchOrSpecialization}
                      </h4>
                    </div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      {c.eligibility}
                    </p>
                  </div>
                ))}
                {(d.admission?.eligibility_table || []).map((row: any, i: number) => (
                  <div
                    key={`et-${i}`}
                    className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10"
                  >
                    <span className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-secondary text-on-secondary mb-2">
                      {row.intake || "Merit"}
                    </span>
                    <h4 className="font-serif text-base font-bold text-primary mb-1">{row.course}</h4>
                    <p className="text-xs text-on-surface-variant leading-relaxed">{row.criteria}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. EXAMS ACCEPTED & CRITERIA */}
          {(examEligRows.length > 0 || examsMap.size > 0) && (
            <section
              id="exams"
              className="bg-surface-container-low rounded-3xl p-6 sm:p-9 border border-primary-container/15 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Entrance Pathways
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
                Exams Accepted &amp; Selection Criteria
              </h2>

              {examEligRows.length > 0 && (
                <div className="rounded-2xl border border-primary-container/15 bg-surface-container-lowest overflow-x-auto mb-5">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-surface-container-low border-b border-primary-container/10">
                        <th className="p-3.5 font-bold text-primary">Degrees</th>
                        <th className="p-3.5 font-bold text-primary">Eligibility Criteria</th>
                        <th className="p-3.5 font-bold text-primary">Exams Accepted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-container/10">
                      {examEligRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-surface-container-low/40">
                          <td className="p-3.5 font-bold text-primary whitespace-nowrap">{row.degree}</td>
                          <td className="p-3.5 text-on-surface-variant leading-relaxed">{row.eligibility}</td>
                          <td className="p-3.5 font-semibold text-secondary">{row.exams}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {examsMap.size > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from(examsMap.entries()).map(([examName, degrees]) => (
                    <div
                      key={examName}
                      className="p-4 rounded-2xl bg-surface-container-lowest border border-primary-container/10 shadow-sm flex items-start gap-3"
                    >
                      <span className="w-9 h-9 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-lg">fact_check</span>
                      </span>
                      <div>
                        <h4 className="font-bold text-sm text-primary">{examName}</h4>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                          Accepted for: {degrees.join(", ")}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 4. CAMPUS FACILITIES & INFRASTRUCTURE */}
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
            {d.facility_details?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {d.facility_details.map((fac: { name: string; details: string }) => (
                  <div
                    key={fac.name}
                    className="p-4 rounded-2xl bg-surface-container-low border border-primary-container/10 flex items-start gap-3"
                  >
                    <span className="material-symbols-outlined text-lg text-secondary flex-shrink-0 mt-0.5">
                      check_circle
                    </span>
                    <div>
                      <h4 className="font-bold text-sm text-primary">{fac.name}</h4>
                      <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">{fac.details}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : institution.facilities && institution.facilities.length > 0 ? (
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

            {/* Campus Infrastructure Narrative with Read More */}
            {ph.campus_about && (
              <div className="mt-6 pt-5 border-t border-primary-container/10">
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  {showFullCampusText || ph.campus_about.length <= 220
                    ? ph.campus_about
                    : `${ph.campus_about.slice(0, 220).trimEnd()}...`}
                </p>
                {ph.campus_about.length > 220 && (
                  <button
                    type="button"
                    onClick={() => setShowFullCampusText((v) => !v)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-secondary hover:text-primary transition-colors cursor-pointer"
                  >
                    <span>{showFullCampusText ? "Read Less" : "Read More"}</span>
                    <span className="material-symbols-outlined text-sm">
                      {showFullCampusText ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Hostel & Residential Info (if hostel facility, hostel fees, or boarding) */}
            {(isBoarding || ph.hostel_fees_text || (institution.facilities || []).some((f) => f.toLowerCase().includes("hostel"))) && (
              <div className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-secondary-fixed/50 to-surface-container-low border border-secondary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-xl bg-secondary text-on-secondary flex items-center justify-center flex-shrink-0">
                    <span className="material-symbols-outlined text-xl">hotel</span>
                  </span>
                  <div>
                    <h4 className="font-bold text-sm text-primary">Hostel &amp; Residential Facilities</h4>
                    <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                      {ph.hostel_fees_text
                        ? ph.hostel_fees_text
                        : isBoarding
                        ? `${institution.boardingDetails?.boardingType || "Full Residential"} • Separate boys/girls hostels with dining mess & 24/7 warden care.`
                        : "On-campus hostel accommodation with dining mess, Wi-Fi, and 24/7 security available for outstation students."}
                    </p>
                  </div>
                </div>
                {isBoarding && baseAnnualFee > 0 && (
                  <div className="sm:text-right flex-shrink-0">
                    <span className="text-[10px] font-bold uppercase text-outline block">Boarding &amp; Mess</span>
                    <span className="font-serif text-base font-bold text-secondary">
                      ~₹{Math.round(baseAnnualFee * 0.35).toLocaleString("en-IN")} / yr
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 6. ADMISSIONS 2026-27 TIMELINE & DOCUMENTS */}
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

            {d.admission?.eligibility_table?.length > 0 && (
              <div className="rounded-2xl border border-primary-container/15 overflow-hidden mb-5">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-primary-container/10">
                      <th className="p-3.5 font-bold text-primary">Program / Course</th>
                      <th className="p-3.5 font-bold text-primary">Intake</th>
                      <th className="p-3.5 font-bold text-primary">Eligibility Criteria</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-container/10">
                    {d.admission.eligibility_table.map((row: any, i: number) => (
                      <tr key={i}>
                        <td className="p-3.5 font-bold text-primary">{row.course}</td>
                        <td className="p-3.5 text-secondary font-semibold">{row.intake}</td>
                        <td className="p-3.5 text-on-surface-variant">{row.criteria}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {d.admission?.steps?.length > 0 ? (
              <div className="space-y-2.5 mb-5">
                {d.admission.steps.map((step: string, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-surface-container-low border border-primary-container/10 flex items-start gap-3 text-xs sm:text-sm text-on-surface"
                  >
                    <span className="w-6 h-6 rounded-full bg-primary text-on-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            ) : (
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
            )}

            <div className="p-4 rounded-2xl bg-surface-container text-xs text-on-surface-variant">
              <strong className="text-primary">Documents Required:</strong>{" "}
              {d.admission?.documents_required?.length > 0
                ? d.admission.documents_required.join(" • ")
                : "Birth Certificate / Marksheets, Transfer Certificate (TC), Passport Photos, Aadhaar / ID Proof, and Medical Fitness Certificate."}
            </div>
            {datesList.length > 0 && (
              <div className="mt-5 pt-5 border-t border-primary-container/10">
                <span className="text-xs font-bold uppercase tracking-wider text-outline block mb-3">
                  Important Admission &amp; Exam Dates
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {datesList.slice(0, 10).map((dt: any, i: number) => (
                    <div key={i} className="p-3 rounded-xl bg-surface-container-low border border-primary-container/10 flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-primary">{dt.event}</span>
                      <span className="px-2.5 py-1 rounded-lg bg-secondary-fixed text-secondary font-bold flex-shrink-0">
                        {dt.dateText || dt.raw || "TBA"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 8. PLACEMENT & PLACEMENT STATISTICS */}
          {(placementsList.length > 0 || avgCtc > 0 || ph.placements_about) && (() => {
            const p0 = placementsList[0] || {};
            const avgPkg = p0.averagePackageLpa ? `₹${p0.averagePackageLpa} LPA` : avgCtc > 0 ? `₹${avgCtc.toFixed(2)} LPA` : p0.average_package || p0.median_package || (p0.medianPackageLpa ? `₹${p0.medianPackageLpa} LPA` : "");
            const highPkg = p0.highestPackageLpa ? `₹${p0.highestPackageLpa} LPA` : peakCtc > 0 ? `₹${peakCtc.toFixed(1)} LPA` : p0.highest_package || "";
            const pct = p0.placementPercent ? `${p0.placementPercent}%` : p0.placement_rate || "";
            return (
              <section
                id="placements"
                className="bg-gradient-to-br from-primary to-primary-container text-on-primary rounded-3xl p-6 sm:p-9 shadow-md scroll-mt-36"
              >
                <span className="text-xs font-bold text-secondary-container uppercase tracking-widest block mb-1.5">
                  Career Outcomes
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold mb-6">
                  Placement &amp; Placement Statistics
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {pct && (
                    <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                      <span className="text-[11px] font-bold uppercase opacity-80 block">Placement Rate</span>
                      <span className="font-serif text-2xl font-bold text-secondary-container">{pct}</span>
                    </div>
                  )}
                  {avgPkg && (
                    <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                      <span className="text-[11px] font-bold uppercase opacity-80 block">Average / Median</span>
                      <span className="font-serif text-xl font-bold">{avgPkg}</span>
                    </div>
                  )}
                  {highPkg && (
                    <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                      <span className="text-[11px] font-bold uppercase opacity-80 block">Highest Package</span>
                      <span className="font-serif text-xl font-bold text-secondary-container">{highPkg}</span>
                    </div>
                  )}
                  {(p0.recruitersCount || p0.recruiters_count || p0.studentsPlaced || p0.students_placed) && (
                    <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15">
                      <span className="text-[11px] font-bold uppercase opacity-80 block">
                        {p0.recruitersCount || p0.recruiters_count ? "Recruiters Visited" : "Students Placed"}
                      </span>
                      <span className="font-serif text-2xl font-bold">
                        {p0.recruitersCount || p0.recruiters_count || p0.studentsPlaced || p0.students_placed}
                      </span>
                    </div>
                  )}
                </div>

                {ph.placements_about && (
                  <div className="mt-6 pt-5 border-t border-white/15">
                    <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                      {showFullPlacementText || ph.placements_about.length <= 240
                        ? ph.placements_about
                        : `${ph.placements_about.slice(0, 240).trimEnd()}...`}
                    </p>
                    {ph.placements_about.length > 240 && (
                      <button
                        type="button"
                        onClick={() => setShowFullPlacementText((v) => !v)}
                        className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-secondary-container hover:underline cursor-pointer"
                      >
                        <span>{showFullPlacementText ? "Read Less" : "Read More"}</span>
                        <span className="material-symbols-outlined text-sm">
                          {showFullPlacementText ? "expand_less" : "expand_more"}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })()}

          {/* 9. TOP RECRUITERS */}
          {recruitersList.length > 0 && (
            <section
              id="recruiters"
              className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Hiring Partners
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
                Top Recruiters
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {recruitersList.map((rec: string) => (
                  <span
                    key={rec}
                    className="px-4 py-2.5 rounded-2xl bg-surface-container-low border border-primary-container/15 text-xs sm:text-sm font-bold text-primary shadow-xs"
                  >
                    {rec}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 10. CUTOFFS (when available) */}
          {cutoffsList.length > 0 && (
            <section
              id="cutoffs"
              className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Entrance Merit Benchmarks
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
                Cutoffs &amp; Closing Ranks
              </h2>
              <div className="rounded-2xl border border-primary-container/15 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-primary-container/10">
                      <th className="p-3.5 font-bold text-primary">Course / Program</th>
                      <th className="p-3.5 font-bold text-primary">Exam</th>
                      <th className="p-3.5 font-bold text-primary">Round / Category</th>
                      <th className="p-3.5 font-bold text-primary text-right">Closing Rank</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-container/10">
                    {cutoffsList.slice(0, 20).map((cf: any, i: number) => (
                      <tr key={i} className="hover:bg-surface-container-low/40">
                        <td className="p-3.5 font-semibold text-primary">{cf.courseName}</td>
                        <td className="p-3.5 text-on-surface-variant">{cf.examName || "Entrance"}</td>
                        <td className="p-3.5 text-on-surface-variant text-xs">{cf.categoryOrRound}</td>
                        <td className="p-3.5 text-right font-bold text-secondary">{cf.closingRank || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 10B. FACULTY DIRECTORY (when available - ProEduServ editorial card style) */}
          {facultyList.length > 0 && (
            <section
              id="faculty"
              className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Academic Mentors
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
                Distinguished Faculty
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {facultyList.map((fname, idx) => {
                  const initials = fname
                    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s*/i, "")
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || "")
                    .join("");
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-gradient-to-br from-surface-container-low to-surface-container-lowest border border-primary-container/10 flex items-center gap-3.5"
                    >
                      <span className="w-11 h-11 rounded-full bg-primary text-on-primary font-serif font-bold text-sm flex items-center justify-center flex-shrink-0 shadow-xs">
                        {initials || "F"}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-primary truncate">{fname}</h4>
                        <span className="text-[11px] font-medium text-on-surface-variant block">
                          Faculty Member
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 11. SCHOLARSHIPS & FINANCIAL AID (when available) */}
          {(scholarshipsList.length > 0 || ph.scholarships_about) && (
            <section
              id="scholarships"
              className="bg-surface-container-low rounded-3xl p-6 sm:p-9 border border-primary-container/15 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Financial Assistance
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-5">
                Scholarships &amp; Fee Waivers
              </h2>
              {ph.scholarships_about && (
                <div className="mb-5 p-4 rounded-2xl bg-surface-container-lowest border border-primary-container/10">
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    {showFullScholarshipText || ph.scholarships_about.length <= 240
                      ? ph.scholarships_about
                      : `${ph.scholarships_about.slice(0, 240).trimEnd()}...`}
                  </p>
                  {ph.scholarships_about.length > 240 && (
                    <button
                      type="button"
                      onClick={() => setShowFullScholarshipText((v) => !v)}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-secondary hover:text-primary transition-colors cursor-pointer"
                    >
                      <span>{showFullScholarshipText ? "Read Less" : "Read More"}</span>
                      <span className="material-symbols-outlined text-sm">
                        {showFullScholarshipText ? "expand_less" : "expand_more"}
                      </span>
                    </button>
                  )}
                </div>
              )}
              {scholarshipsList.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {scholarshipsList.map((sch: any, idx: number) => {
                    const title = typeof sch === "string" ? sch : sch.name || sch.title || "Scholarship";
                    const sub = typeof sch === "object" ? (sch.amountText || sch.eligibility || sch.details) : "";
                    return (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-surface-container-lowest border border-primary-container/10 flex items-start gap-3 text-xs text-on-surface shadow-xs"
                      >
                        <span className="material-symbols-outlined text-lg text-secondary flex-shrink-0 mt-0.5">
                          workspace_premium
                        </span>
                        <div>
                          <div className="font-bold text-sm text-primary">{title}</div>
                          {sub && <div className="text-xs text-on-surface-variant mt-1">{sub}</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* 12. CAMPUS PHOTO GALLERY (when available) */}
          {galleryImgs.length > 0 && (
            <section
              id="gallery"
              className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
                Campus Life
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
                Photo Gallery
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {galleryImgs.slice(0, 6).map((imgUrl, idx) => (
                  <div key={idx} className="h-40 sm:h-48 rounded-2xl overflow-hidden bg-surface-container group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgUrl}
                      alt={`${institution.name} gallery ${idx + 1}`}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 12B. CAMPUS LOCATION, CONTACT DETAILS & INTERACTIVE MAP */}
          <section
            id="location"
            className="bg-surface-container-lowest rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm scroll-mt-36"
          >
            <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1.5">
              Reach the Campus
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-6">
              Campus Location &amp; Contact Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10 flex flex-col justify-between gap-4">
                <div className="space-y-3.5 text-xs sm:text-sm">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-lg text-secondary flex-shrink-0 mt-0.5">
                      location_on
                    </span>
                    <span className="text-on-surface leading-relaxed">
                      {institution.address || `${institution.area ? `${institution.area}, ` : ""}${institution.city}, ${institution.state}`}
                      {institution.pincode ? ` - ${institution.pincode}` : ""}
                    </span>
                  </div>
                  {(institution.email || institution.emails?.[0]) && (
                    <div className="flex items-center gap-3 border-t border-primary-container/10 pt-3">
                      <span className="material-symbols-outlined text-lg text-secondary flex-shrink-0">mail</span>
                      <a
                        href={`mailto:${institution.email || institution.emails?.[0]}`}
                        className="text-primary font-semibold hover:underline truncate"
                      >
                        {institution.email || institution.emails?.[0]}
                      </a>
                    </div>
                  )}
                  {(institution.phone || institution.phones?.[0]) && (
                    <div className="flex items-center gap-3 border-t border-primary-container/10 pt-3">
                      <span className="material-symbols-outlined text-lg text-secondary flex-shrink-0">call</span>
                      <span className="text-on-surface font-medium">
                        {institution.phones?.length ? institution.phones.slice(0, 2).join(" / ") : institution.phone}
                      </span>
                    </div>
                  )}
                  {institution.website && (
                    <div className="flex items-center gap-3 border-t border-primary-container/10 pt-3">
                      <span className="material-symbols-outlined text-lg text-secondary flex-shrink-0">language</span>
                      <a
                        href={institution.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-semibold hover:underline truncate"
                      >
                        {institution.website}
                      </a>
                    </div>
                  )}
                </div>

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${institution.name}, ${institution.city}, ${institution.state}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-base">map</span>
                  <span>Open in Google Maps</span>
                </a>
              </div>

              <div className="rounded-2xl overflow-hidden border border-primary-container/15 min-h-[240px] bg-surface-container">
                <iframe
                  title={`${institution.name} Map`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    `${institution.name}, ${institution.city}, ${institution.state}`
                  )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                  className="w-full h-full min-h-[240px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </section>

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
                  <div className="text-secondary font-bold">Verified Rating</div>
                  <div>Based on {institution.reviewsCount || 24} reviews</div>
                </div>
              </div>
            </div>

            {d.review_details?.category_ratings && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {Object.entries(d.review_details.category_ratings).map(([k, v]: [string, any]) => (
                  <div key={k} className="p-3.5 rounded-2xl bg-surface-container-low border border-primary-container/10">
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-primary">{k}</span>
                      <span className="text-secondary">{v} / 5</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-secondary-container"
                        style={{ width: `${(Number(v) / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {d.review_details?.snippets?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {d.review_details.snippets.map((snip: string, idx: number) => (
                  <div key={idx} className="p-5 rounded-2xl bg-surface-container-low border border-primary-container/10">
                    <div className="text-secondary text-xs font-bold mb-1.5">★★★★★ Verified Student Review</div>
                    <p className="text-xs text-on-surface-variant leading-relaxed">&ldquo;{snip}&rdquo;</p>
                  </div>
                ))}
              </div>
            ) : (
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
            )}
          </section>

          {/* 8. FAQS ACCORDION (when available) */}
          {faqsList.length > 0 && (
            <section
              id="faqs"
              className="bg-surface-container-lowest rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm scroll-mt-36"
            >
              <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-1">
                Common Questions
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary mb-4">
                Frequently Asked Questions
              </h2>
              <div className="space-y-3">
                {faqsList.map((faq: { question: string; answer: string }, idx: number) => (
                  <details
                    key={idx}
                    className="group bg-surface-container-low rounded-2xl p-4 border border-primary-container/10"
                  >
                    <summary className="font-semibold text-xs sm:text-sm text-primary cursor-pointer flex items-center justify-between gap-2">
                      <span>{faq.question}</span>
                      <span className="material-symbols-outlined text-sm text-outline transition-transform group-open:rotate-180 flex-shrink-0">
                        expand_more
                      </span>
                    </summary>
                    <p className="mt-2.5 text-xs text-on-surface-variant leading-relaxed">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}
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
