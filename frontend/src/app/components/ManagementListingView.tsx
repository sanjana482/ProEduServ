"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ListingSeoAndTopBlock } from "./ListingSeoAndTopBlock";
import { Institution } from "../data/institutions";
import JsonLd from "./JsonLd";
import { readPreference, savePreference } from "../lib/preferences";
import { buildCollegeDetailPath } from "../lib/urlHelpers";

interface ManagementListingViewProps {
  initialInstitutions: Institution[];
}

export default function ManagementListingView({ initialInstitutions }: ManagementListingViewProps) {
  // Faceted Filters
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedOwnership, setSelectedOwnership] = useState<string[]>([]);
  const [selectedInstituteTypes, setSelectedInstituteTypes] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>([]);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [minFee, setMinFee] = useState<string>("");
  const [maxFee, setMaxFee] = useState<string>("");
  const [minCtc, setMinCtc] = useState<string>("");
  const [selectedAccreditations, setSelectedAccreditations] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const qParam = sp.get("q") || "";
    const courseParam = sp.get("course") || "";
    const examParam = sp.get("exam") || "";
    const minF = sp.get("minFee") || "";
    const maxF = sp.get("maxFee") || "";
    if (qParam) setSearchQuery(qParam);
    if (courseParam) setSelectedSpecializations([courseParam]);
    if (examParam) setSelectedExams([examParam]);
    if (minF) setMinFee(minF);
    if (maxF) setMaxFee(maxF);
  }, []);
  const PAGE_SIZE = 20;

  // Accordion Group state
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    state: true,
    course: true,
    specialization: true,
    exam: true,
    ownership: true,
    instituteType: true,
    package: true,
    fees: true,
    accreditation: false,
  });

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Master facet options
  const OWNERSHIPS = ["Government (Central)", "Government (State)", "Private"];
  const INSTITUTE_TYPES = ["IIM", "Central University", "State University", "Deemed University", "Private Autonomous B-School"];
  const COURSES = ["MBA", "PGDM", "Executive MBA", "BBA", "Online MBA"];
  const SPECIALIZATIONS = [
    "Finance",
    "Marketing",
    "Human Resources (HR)",
    "Business Analytics",
    "Operations",
  ];
  const EXAMS = ["CAT", "XAT", "SNAP", "CMAT", "NMAT", "MAH-MBA CET", "GMAT"];
  const ACCREDITATIONS = ["AACSB", "AMBA", "EQUIS", "NAAC A++", "EFMD"];

  const uniqueStates = useMemo(() => {
    return Array.from(new Set(initialInstitutions.map((i) => i.state))).sort();
  }, [initialInstitutions]);

  useEffect(() => {
    const pref = readPreference();
    if (!pref?.location) return;
    if (uniqueStates.includes(pref.location)) {
      setSelectedStates([pref.location]);
    } else if (initialInstitutions.some((i) => i.city === pref.location)) {
      setSelectedCities([pref.location]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStateToggle = (st: string) => {
    const next = selectedStates.includes(st)
      ? selectedStates.filter((x) => x !== st)
      : [...selectedStates, st];
    setSelectedStates(next);
    savePreference({
      category: "Management (MBA)",
      location: next[0] || selectedCities[0] || "",
      kind: next[0] ? "state" : selectedCities[0] ? "city" : undefined,
    });
  };

  const uniqueCities = useMemo(() => {
    const list = selectedStates.length > 0
      ? initialInstitutions.filter((i) => selectedStates.includes(i.state))
      : initialInstitutions;
    return Array.from(new Set(list.map((i) => i.city))).sort();
  }, [initialInstitutions, selectedStates]);

  const toggleSelection = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    if (list.includes(val)) {
      setList(list.filter((x) => x !== val));
    } else {
      setList([...list, val]);
    }
  };

  const activeFiltersCount =
    selectedStates.length +
    selectedCities.length +
    selectedOwnership.length +
    selectedInstituteTypes.length +
    selectedCourses.length +
    selectedSpecializations.length +
    selectedExams.length +
    selectedAccreditations.length +
    (minFee || maxFee ? 1 : 0) +
    (minCtc ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedStates([]);
    setSelectedCities([]);
    setSelectedOwnership([]);
    setSelectedInstituteTypes([]);
    setSelectedCourses([]);
    setSelectedSpecializations([]);
    setSelectedExams([]);
    setSelectedAccreditations([]);
    setMinFee("");
    setMaxFee("");
    setMinCtc("");
    setSearchQuery("");
  };

  // Filtered Management colleges
  const filteredColleges = useMemo(() => {
    return initialInstitutions.filter((inst) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = inst.name.toLowerCase().includes(q);
        const matchesCity = inst.city.toLowerCase().includes(q);
        const matchesSpec = inst.courses.some((c) => c.branchOrSpecialization.toLowerCase().includes(q));
        if (!matchesName && !matchesCity && !matchesSpec) return false;
      }

      // Location
      if (selectedStates.length > 0 && !selectedStates.includes(inst.state)) return false;
      if (selectedCities.length > 0 && !selectedCities.includes(inst.city)) return false;

      // Ownership
      if (selectedOwnership.length > 0 && !selectedOwnership.includes(inst.ownership)) return false;

      // Institute Type
      if (selectedInstituteTypes.length > 0 && !selectedInstituteTypes.includes(inst.instituteType)) return false;

      // Course (MBA vs PGDM)
      if (selectedCourses.length > 0) {
        const hasCourse = inst.courses.some((c) => selectedCourses.includes(c.degree));
        if (!hasCourse) return false;
      }

      // Specialization
      if (selectedSpecializations.length > 0) {
        const hasSpec = inst.courses.some((c) =>
          selectedSpecializations.some((s) => c.branchOrSpecialization.toLowerCase().includes(s.toLowerCase()))
        );
        if (!hasSpec) return false;
      }

      // Exam
      if (selectedExams.length > 0) {
        const hasExam = inst.courses.some((c) =>
          selectedExams.some((e) => c.examsAccepted.includes(e))
        );
        if (!hasExam) return false;
      }

      // Accreditations (AACSB, AMBA, etc.)
      if (selectedAccreditations.length > 0) {
        const hasAcc = selectedAccreditations.some((acc) =>
          inst.accreditations.some((a) => a.includes(acc))
        );
        if (!hasAcc) return false;
      }

      // Fee
      const minCourseFee = Math.min(...inst.courses.map((c) => c.totalFee || c.annualFee * 2));
      if (minFee && minCourseFee < parseInt(minFee)) return false;
      if (maxFee && minCourseFee > parseInt(maxFee)) return false;

      // CTC Package
      if (minCtc) {
        const bestPkg = Math.max(...inst.courses.map((c) => c.avgPackage || 0));
        if (bestPkg < parseFloat(minCtc)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "placement") {
        const maxA = Math.max(...a.courses.map((c) => c.avgPackage || 0));
        const maxB = Math.max(...b.courses.map((c) => c.avgPackage || 0));
        return maxB - maxA;
      }
      if (sortBy === "fee-low") {
        const minA = Math.min(...a.courses.map((c) => c.totalFee || c.annualFee * 2));
        const minB = Math.min(...b.courses.map((c) => c.totalFee || c.annualFee * 2));
        return minA - minB;
      }
      return b.rating - a.rating || (a.nirfRank || 999) - (b.nirfRank || 999);
    });
  }, [
    initialInstitutions,
    searchQuery,
    selectedStates,
    selectedCities,
    selectedOwnership,
    selectedInstituteTypes,
    selectedCourses,
    selectedSpecializations,
    selectedExams,
    selectedAccreditations,
    minFee,
    maxFee,
    minCtc,
    sortBy,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedStates,
    selectedCities,
    selectedOwnership,
    selectedInstituteTypes,
    selectedCourses,
    selectedSpecializations,
    selectedExams,
    selectedAccreditations,
    minFee,
    maxFee,
    minCtc,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredColleges.length / PAGE_SIZE));
  const paginatedColleges = useMemo(
    () => filteredColleges.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredColleges, currentPage]
  );

  // SEO Breadcrumb & ItemList Schema
  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Management Colleges", url: "/management-colleges" },
  ];

  const schemaItems = filteredColleges.map((i) => ({
    name: i.name,
    url: buildCollegeDetailPath({ ...i, category: "management" }),
    description: i.shortDescription,
    image: i.image,
    rating: i.rating,
    reviewCount: i.reviewsCount,
    addressLocality: i.city,
    addressRegion: i.state,
  }));

  const faqs = [
    {
      question: "Which are the best MBA / PGDM colleges in India for 2027-2028?",
      answer:
        "India's premier management colleges include IIM Ahmedabad, IIM Bangalore, SIBM Pune, SPJIMR Mumbai, and JBIMS Mumbai. They are renowned for audited average placement packages surpassing ₹25 LPA to ₹33 LPA and stellar corporate alumni networks.",
    },
    {
      question: "What is the difference between an MBA and a PGDM degree?",
      answer:
        "An MBA (Master of Business Administration) is an academic degree awarded by universities or their affiliated colleges (e.g. SIBM, JBIMS). A PGDM (Post Graduate Diploma in Management) is a diploma offered by autonomous B-schools approved by AICTE (e.g. SPJIMR, XLRI). Both hold equivalent industry value.",
    },
    {
      question: "Which entrance exams are accepted for top B-School admissions?",
      answer:
        "The major entrance exams are CAT (accepted by IIMs and most premier B-Schools), XAT (XLRI and partner institutes), SNAP (Symbiosis International University colleges including SIBM Pune), NMAT (NMIMS), and MAH-MBA CET (for Maharashtra colleges like JBIMS).",
    },
    {
      question: "Which B-Schools offer the highest Return on Investment (RoI)?",
      answer:
        "Government and state-aided institutions such as Jamnalal Bajaj Institute of Management Studies (JBIMS Mumbai) and FMS Delhi offer total course fees under ₹2 Lakh to ₹6 Lakhs while providing average placement packages of ₹28+ LPA, delivering unmatched RoI.",
    },
    {
      question: "What MBA specialisations have the highest corporate demand in 2027-28?",
      answer:
        "Finance, Strategy & Consulting, Product Management, Business Analytics, and Supply Chain Operations command strong corporate hiring across tier-1 and tier-2 B-Schools.",
    },
    {
      question: "How can MBA aspirants get free shortlisting guidance on ProEduServ?",
      answer:
        "Use ProEduServ's free MBA Advisory Desk to match your CAT, XAT, SNAP, or MAH-CET percentile with verified B-Schools and scholarship options.",
    },
    {
      question: "What is the average fee range for top MBA and PGDM colleges in India?",
      answer:
        "State university B-Schools cost ₹1.5 Lakhs to ₹6 Lakhs total, while premier private PGDM institutes and IIMs range from ₹12 Lakhs to ₹26 Lakhs for the full 2-year programme.",
    },
    {
      question: "What is the typical selection process after CAT/XAT/CMAT scores?",
      answer:
        "Shortlisted candidates go through Written Ability Test (WAT) or Group Discussion (GD) followed by Personal Interview (PI) rounds evaluating communication and work experience.",
    },
    {
      question: "Is work experience mandatory for MBA or PGDM admissions?",
      answer:
        "No, fresh graduates are eligible for almost all 2-year full-time MBA/PGDM programmes, though 1–3 years of work experience is required for Executive MBA programmes.",
    },
    {
      question: "Are education loans and merit scholarships available at top B-Schools?",
      answer:
        "Yes, AICTE/UGC-approved B-Schools offer collateral-free bank education loans and merit-cum-means scholarships for high-percentile entrance scorers.",
    },
  ];

  return (
    <>
      <JsonLd breadcrumbs={breadcrumbs} items={schemaItems} faqs={faqs} />

      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* SEO Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-sm">home</span>
            <span>Home</span>
          </Link>
          <span className="material-symbols-outlined text-xs text-outline/50">chevron_right</span>
          <span className="text-primary font-bold">Top Management Colleges in India</span>
        </nav>

        {/* SEO Header */}
        <div className="mb-8 bg-surface-container-low rounded-3xl p-6 sm:p-8 border border-primary-container/10 relative overflow-hidden">
          <div className="max-w-4xl relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary/15 text-secondary">
                Sector 02 • Business Leadership
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                <span className="material-symbols-outlined text-sm text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                Verified Placement Reports (2025-26)
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary tracking-tight leading-tight">
              Top Management Colleges in India (MBA / PGDM)
            </h1>
            <p className="mt-3 text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Compare accredited premier business schools across Mumbai, Pune, Bengaluru, and Delhi NCR. Filter by MBA/PGDM degrees, CAT/SNAP cutoffs, Finance &amp; Marketing specializations, and audited average CTC packages.
            </p>

            {/* Quick SEO Pills */}
            <div className="mt-5 flex flex-wrap gap-2 pt-2">
              <span className="text-xs font-bold text-on-surface-variant self-center mr-1">Popular:</span>
              <button
                onClick={() => setSelectedSpecializations(["Finance"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Top MBA Finance Colleges
              </button>
              <button
                onClick={() => setSelectedExams(["SNAP"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                SNAP Accepted (SIBM)
              </button>
              <button
                onClick={() => setMinCtc("25")}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Average CTC &gt; ₹25 LPA
              </button>
              <button
                onClick={() => setSelectedAccreditations(["AACSB", "AMBA"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Globally Accredited (AACSB/AMBA)
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] gap-8">
          {/* ========================================================= */}
          {/* DESKTOP FILTER SIDEBAR                                    */}
          {/* ========================================================= */}
          <aside className="hidden lg:block space-y-4">
            <div className="bg-surface-container-lowest rounded-2xl p-5 border border-primary-container/15 shadow-sm sticky top-24 max-h-[calc(100vh-120px)] overflow-y-auto no-scrollbar">
              <div className="flex items-center justify-between pb-4 border-b border-primary-container/10 mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-xl">tune</span>
                  <span className="font-bold text-sm text-primary uppercase tracking-wider">Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-secondary text-on-secondary">
                      {activeFiltersCount}
                    </span>
                  )}
                </div>
                {activeFiltersCount > 0 && (
                  <button onClick={clearAllFilters} className="text-xs font-semibold text-secondary hover:underline">
                    Clear All
                  </button>
                )}
              </div>

              {/* Keyword Search */}
              <div className="mb-4">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search MBA college, city..."
                    className="w-full text-xs bg-surface-container-low rounded-xl px-3 py-2 pl-8 border border-primary-container/15 focus:outline-none focus:border-primary text-on-surface"
                  />
                  <span className="material-symbols-outlined absolute left-2 top-2 text-sm text-outline">search</span>
                </div>
              </div>

              {/* Location (State) */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("state")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>State / Hub</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.state ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.state && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {uniqueStates.map((st) => (
                      <label key={st} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedStates.includes(st)}
                          onChange={() => handleStateToggle(st)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{st}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Specialization */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("specialization")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>MBA Specialization</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.specialization ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.specialization && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {SPECIALIZATIONS.map((sp) => (
                      <label key={sp} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedSpecializations.includes(sp)}
                          onChange={() => toggleSelection(selectedSpecializations, setSelectedSpecializations, sp)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{sp}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Entrance Exams */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("exam")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Entrance Exams</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.exam ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.exam && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {EXAMS.map((ex) => (
                      <label key={ex} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedExams.includes(ex)}
                          onChange={() => toggleSelection(selectedExams, setSelectedExams, ex)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{ex}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Course Type (MBA vs PGDM) */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("course")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Degree Type</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.course ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.course && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {COURSES.map((c) => (
                      <label key={c} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedCourses.includes(c)}
                          onChange={() => toggleSelection(selectedCourses, setSelectedCourses, c)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{c}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Institute Type */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("instituteType")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Institute Type</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.instituteType ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.instituteType && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {INSTITUTE_TYPES.map((t) => (
                      <label key={t} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedInstituteTypes.includes(t)}
                          onChange={() => toggleSelection(selectedInstituteTypes, setSelectedInstituteTypes, t)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{t}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Ownership */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("ownership")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Ownership</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.ownership ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.ownership && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {OWNERSHIPS.map((own) => (
                      <label key={own} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedOwnership.includes(own)}
                          onChange={() => toggleSelection(selectedOwnership, setSelectedOwnership, own)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{own}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Placement CTC */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("package")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Average CTC Package</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.package ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.package && (
                  <div className="mt-2.5 space-y-1 text-xs">
                    {[
                      { label: "Any Package", value: "" },
                      { label: "> ₹18 LPA", value: "18" },
                      { label: "> ₹25 LPA", value: "25" },
                      { label: "> ₹30 LPA", value: "30" },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setMinCtc(opt.value)}
                        className={`w-full text-left px-2 py-1.5 rounded transition-colors ${
                          minCtc === opt.value
                            ? "bg-primary text-on-primary font-bold"
                            : "hover:bg-primary-container/10 text-on-surface-variant"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Course Fee Range */}
              <div className="py-3">
                <button
                  onClick={() => toggleGroup("fees")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Course Fee (₹)</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.fees ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.fees && (
                  <div className="mt-2.5 space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        placeholder="Min ₹"
                        value={minFee}
                        onChange={(e) => setMinFee(e.target.value)}
                        className="w-full p-2 rounded-lg bg-surface-container-low border border-primary-container/15 text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Max ₹"
                        value={maxFee}
                        onChange={(e) => setMaxFee(e.target.value)}
                        className="w-full p-2 rounded-lg bg-surface-container-low border border-primary-container/15 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RESULTS COLUMN                                            */}
          {/* ========================================================= */}
          <main className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-2xl border border-primary-container/10">
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-bold text-primary">
                  {filteredColleges.length} Management Colleges Found
                </span>
                {activeFiltersCount > 0 && (
                  <span className="text-xs text-on-surface-variant">({activeFiltersCount} filters active)</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsMobileFilterOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary"
                >
                  <span className="material-symbols-outlined text-base">tune</span>
                  <span>Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}</span>
                </button>

                <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                  <span className="font-semibold">Sort:</span>
                  <select
                    aria-label="Sort management colleges"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-surface-container-low px-3 py-1.5 rounded-xl border border-primary-container/15 font-semibold text-primary focus:outline-none"
                  >
                    <option value="recommended">NIRF Rank &amp; Rating</option>
                    <option value="placement">Average CTC Package</option>
                    <option value="fee-low">Course Fee: Low to High</option>
                    <option value="rating">Student Rating</option>
                  </select>
                </div>
              </div>
            </div>

            {filteredColleges.length === 0 ? (
              <div className="text-center py-16 bg-surface-container-lowest rounded-3xl border border-dashed border-primary-container/20 p-8">
                <span className="material-symbols-outlined text-5xl text-outline mb-2">business_center</span>
                <h3 className="font-serif text-xl font-bold text-primary">No Management Colleges Match Filters</h3>
                <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
                  Try clearing some filters (e.g. exams or package range) to view more premier B-Schools.
                </p>
                <button
                  onClick={clearAllFilters}
                  className="mt-4 px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-on-primary hover:bg-primary-container transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {paginatedColleges.map((college) => {
                  const bestCourse = college.courses[0];
                  const highestCtc = college.courses.length ? Math.max(...college.courses.map((c) => c.highestPackage || 0)) : 0;
                  const avgCtc = college.courses.length ? Math.max(...college.courses.map((c) => c.avgPackage || 0)) : 0;
                  const totalFee = bestCourse ? (bestCourse.totalFee || bestCourse.annualFee * 2) : 0;

                  return (
                    <article
                      key={college.id}
                      className="bg-surface-container-lowest rounded-3xl border border-primary-container/10 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all hover-lift flex flex-col md:flex-row gap-6"
                    >
                      {/* Image & Rank */}
                      <div className="md:w-72 h-52 md:h-auto rounded-2xl overflow-hidden relative flex-shrink-0 bg-surface-container">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={college.image}
                          alt={`${college.name} campus, ${college.city}`}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        {college.nirfRank && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-secondary text-on-secondary shadow-sm">
                            NIRF #{college.nirfRank}
                          </span>
                        )}
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-surface-container-lowest/95 text-xs font-bold text-on-surface flex items-center gap-1 shadow-sm">
                          <span className="material-symbols-outlined text-xs text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                            star
                          </span>
                          {college.rating.toFixed(1)} ({college.reviewsCount})
                        </span>
                      </div>

                      {/* Content */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          {/* Facet Badges: Ownership, Structure, Accreditations */}
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-primary-container/10 text-primary">
                              {college.ownership}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-surface-container text-on-surface-variant">
                              {college.instituteType}
                            </span>
                            {college.accreditations.map((acc) => (
                              <span key={acc} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-surface-container text-outline">
                                {acc}
                              </span>
                            ))}
                          </div>

                          {/* Title & Location */}
                          <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary hover:text-secondary transition-colors">
                            <Link href={buildCollegeDetailPath({ ...college, category: "management" })}>{college.name}</Link>
                          </h2>
                          <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-1">
                            <span className="material-symbols-outlined text-xs text-secondary">location_on</span>
                            <span>{college.area}, {college.city}, {college.state}</span>
                            <span className="mx-1">•</span>
                            <span>Est. {college.establishedYear}</span>
                          </p>

                          <p className="text-xs text-on-surface-variant mt-2.5 line-clamp-2 leading-relaxed">
                            {college.shortDescription}
                          </p>

                          {/* Placement & Tuition Stats */}
                          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-surface-container-low p-3 rounded-xl border border-primary-container/10">
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Average CTC</span>
                              <span className="font-bold text-secondary text-sm">₹{avgCtc.toFixed(2)} LPA</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Highest Package</span>
                              <span className="font-bold text-primary text-sm">₹{highestCtc.toFixed(1)} LPA</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Total Course Fee</span>
                              <span className="font-bold text-on-surface text-sm">₹{(totalFee / 100000).toFixed(2)}L</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Exams Accepted</span>
                              <span className="font-semibold text-primary truncate block">{bestCourse?.examsAccepted?.join(", ") || "N/A"}</span>
                            </div>
                          </div>

                          {/* Specializations Offered */}
                          <div className="mt-3 flex flex-wrap gap-1.5 items-center">
                            <span className="text-[10px] font-bold text-outline uppercase mr-1">Specializations:</span>
                            {college.courses.map((c) => (
                              <span key={c.branchOrSpecialization} className="text-[11px] px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                                {c.branchOrSpecialization} ({c.degree})
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* CTA Buttons */}
                        <div className="mt-5 pt-4 border-t border-primary-container/10 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                            <span className="material-symbols-outlined text-sm text-secondary">verified_user</span>
                            <span>Audited Corporate Placement Report</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={buildCollegeDetailPath({ ...college, category: "management" })}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-primary bg-primary-container/15 hover:bg-primary hover:text-on-primary transition-all"
                            >
                              Cutoffs &amp; Fees
                            </Link>
                            <Link
                              href={`${buildCollegeDetailPath({ ...college, category: "management" })}#enquiry`}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-on-secondary bg-secondary hover:bg-secondary/90 transition-all shadow-sm"
                            >
                              Apply / Enquire
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-primary-container/10">
                    <span className="text-xs text-on-surface-variant font-medium">
                      Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredColleges.length)} of{" "}
                      {filteredColleges.length} colleges
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() => {
                          setCurrentPage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold border border-primary-container/20 text-primary disabled:opacity-40 hover:bg-primary-container/10 transition-colors"
                      >
                        Previous
                      </button>
                      <span className="text-xs font-bold text-primary px-2">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() => {
                          setCurrentPage((p) => Math.min(totalPages, p + 1));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary disabled:opacity-40 hover:bg-primary-container transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Comparison Table */}
            {filteredColleges.length > 0 && (
              <section className="mt-10 bg-white rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-4">
                <h2 className="border-l-4 border-[#fc6a1f] pl-3.5 font-serif text-xl sm:text-2xl font-bold text-primary">
                  Top MBA &amp; Management Colleges in India — Quick Comparison
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-purple-100">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#430d6e] text-white text-[11px] uppercase tracking-wider">
                        <th className="py-3 px-4">B-School Name</th>
                        <th className="py-3 px-4">City, State</th>
                        <th className="py-3 px-4">Degree / Type</th>
                        <th className="py-3 px-4 text-right">Indicative Fee</th>
                        <th className="py-3 px-4 text-center">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-100 bg-white">
                      {filteredColleges.slice(0, 6).map((inst) => (
                        <tr key={`mtbl-${inst.id}`} className="hover:bg-purple-50/40">
                          <td className="py-3 px-4 font-bold text-[#35115c]">
                            <Link href={inst.slug ? buildCollegeDetailPath({ ...inst, category: "management" }) : "/management-colleges"} className="hover:text-[#fc6a1f] hover:underline">
                              {inst.name}
                            </Link>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{[inst.city, inst.state].filter(Boolean).join(", ")}</td>
                          <td className="py-3 px-4 text-slate-700">{inst.instituteType || "MBA / PGDM"}</td>
                          <td className="py-3 px-4 text-right font-semibold text-[#35115c]">
                            {inst.courses?.[0]?.annualFee ? `₹${Number(inst.courses[0].annualFee).toLocaleString("en-IN")}/yr` : "On Request"}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#fc6a1f]">{Number(inst.rating || 4.5).toFixed(1)} ★</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* SEO Content & FAQ Section */}
            <section className="mt-12 bg-surface-container-low rounded-3xl p-6 sm:p-8 border border-primary-container/10">
              <h2 className="font-serif text-2xl font-bold text-primary mb-3">
                Top B-Schools in India: Selection, Placements &amp; RoI Analysis (2027-28)
              </h2>
              <div className="text-xs sm:text-sm text-on-surface-variant space-y-3 leading-relaxed">
                <p>
                  Management aspirants face crucial decisions between traditional <strong>MBA degrees</strong> (awarded by universities like SIBM under SIU or JBIMS under Mumbai University) and industry-focused <strong>PGDM programs</strong> (conferred by premier autonomous institutions like SPJIMR).
                </p>
                <p>
                  <strong>Global Accreditations:</strong> International accreditation agencies like <em>AACSB (USA)</em>, <em>AMBA (UK)</em>, and <em>EQUIS (EU)</em> signify global pedagogy standards, facilitating international student exchange programs and cross-border leadership placements.
                </p>
              </div>

              {/* FAQs Accordion */}
              <div className="mt-6 pt-6 border-t border-primary-container/10">
                <h3 className="font-serif text-lg font-bold text-primary mb-4">
                  Frequently Asked Questions (Management Admissions 2027-28)
                </h3>
                <div className="space-y-3">
                  {faqs.map((faq, idx) => (
                    <details key={idx} className="group bg-surface-container-lowest rounded-2xl p-4 border border-primary-container/10">
                      <summary className="font-semibold text-xs sm:text-sm text-primary cursor-pointer flex items-center justify-between">
                        <span>{faq.question}</span>
                        <span className="material-symbols-outlined text-sm text-outline transition-transform group-open:rotate-180">
                          expand_more
                        </span>
                      </summary>
                      <p className="mt-2.5 text-xs text-on-surface-variant leading-relaxed pl-1">
                        {faq.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm lg:hidden">
          <div className="bg-surface-container-lowest rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-primary-container/10">
              <span className="font-bold text-base text-primary">Filters ({activeFiltersCount})</span>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-primary"
              >
                ✕
              </button>
            </div>
            <div>
              <span className="font-bold text-xs uppercase text-primary block mb-2">Specializations</span>
              <div className="flex flex-wrap gap-1.5">
                {SPECIALIZATIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => toggleSelection(selectedSpecializations, setSelectedSpecializations, s)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      selectedSpecializations.includes(s)
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-3 border-t border-primary-container/10 flex gap-2">
              <button
                onClick={clearAllFilters}
                className="flex-1 py-3 rounded-xl text-xs font-bold text-primary bg-primary-container/15"
              >
                Clear
              </button>
              <button
                onClick={() => setIsMobileFilterOpen(false)}
                className="flex-[2] py-3 rounded-xl text-xs font-bold text-on-primary bg-primary"
              >
                Show {filteredColleges.length} Colleges
              </button>
            </div>
          </div>
        </div>
      )}
      <ListingSeoAndTopBlock
        category="Management Colleges"
        kind="management"
        state={selectedStates[0] || ""}
        city={selectedCities[0] || ""}
        count={filteredColleges.length}
      />
    </>
  );
}
