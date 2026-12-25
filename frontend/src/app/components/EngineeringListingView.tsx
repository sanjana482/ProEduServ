"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ListingSeoAndTopBlock } from "./ListingSeoAndTopBlock";
import { Institution } from "../data/institutions";
import JsonLd from "./JsonLd";
import { readPreference, savePreference } from "../lib/preferences";
import { buildCollegeDetailPath } from "../lib/urlHelpers";

interface EngineeringListingViewProps {
  initialInstitutions: Institution[];
}

export default function EngineeringListingView({ initialInstitutions }: EngineeringListingViewProps) {
  // Faceted Filters
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedOwnership, setSelectedOwnership] = useState<string[]>([]);
  const [selectedInstituteTypes, setSelectedInstituteTypes] = useState<string[]>([]);
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [selectedDegrees, setSelectedDegrees] = useState<string[]>([]);
  const [minFee, setMinFee] = useState<string>("");
  const [maxFee, setMaxFee] = useState<string>("");
  const [minCtc, setMinCtc] = useState<string>("");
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
    if (courseParam) setSelectedBranches([courseParam]);
    if (examParam) setSelectedExams([examParam]);
    if (minF) setMinFee(minF);
    if (maxF) setMaxFee(maxF);
  }, []);
  const PAGE_SIZE = 20;

  // Accordion Group state
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    state: true,
    ownership: true,
    instituteType: true,
    branch: true,
    exam: true,
    degree: false,
    fees: true,
    package: true,
  });

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Master facet options
  const OWNERSHIPS = ["Government (Central)", "Government (State)", "Government-Aided", "Private"];
  const INSTITUTE_TYPES = ["IIT", "NIT", "State Unitary University", "State University", "Deemed University", "Autonomous"];
  const BRANCHES = [
    "Computer Science & Engineering",
    "AI & Data Science",
    "Electronics & Communication (ECE)",
    "Information Technology (IT)",
    "Mechanical Engineering",
  ];
  const EXAMS = ["JEE Main", "JEE Advanced", "MHT-CET", "BITSAT", "GATE"];
  const DEGREES = ["B.Tech", "M.Tech", "Diploma"];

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
      category: "Engineering (B.Tech)",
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
    selectedBranches.length +
    selectedExams.length +
    selectedDegrees.length +
    (minFee || maxFee ? 1 : 0) +
    (minCtc ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedStates([]);
    setSelectedCities([]);
    setSelectedOwnership([]);
    setSelectedInstituteTypes([]);
    setSelectedBranches([]);
    setSelectedExams([]);
    setSelectedDegrees([]);
    setMinFee("");
    setMaxFee("");
    setMinCtc("");
    setSearchQuery("");
  };

  // Filter logic adhering to Course-level & College-level facet distinction
  const filteredColleges = useMemo(() => {
    return initialInstitutions.filter((inst) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = inst.name.toLowerCase().includes(q);
        const matchesCity = inst.city.toLowerCase().includes(q);
        const matchesType = inst.instituteType.toLowerCase().includes(q);
        const matchesBranch = inst.courses.some((c) => c.branchOrSpecialization.toLowerCase().includes(q));
        if (!matchesName && !matchesCity && !matchesType && !matchesBranch) return false;
      }

      // Location
      if (selectedStates.length > 0 && !selectedStates.includes(inst.state)) return false;
      if (selectedCities.length > 0 && !selectedCities.includes(inst.city)) return false;

      // Ownership
      if (selectedOwnership.length > 0 && !selectedOwnership.includes(inst.ownership)) return false;

      // Institute Type
      if (selectedInstituteTypes.length > 0 && !selectedInstituteTypes.includes(inst.instituteType)) return false;

      // Degree
      if (selectedDegrees.length > 0) {
        const hasDegree = inst.courses.some((c) => selectedDegrees.includes(c.degree));
        if (!hasDegree) return false;
      }

      // Branch
      if (selectedBranches.length > 0) {
        const hasBranch = inst.courses.some((c) =>
          selectedBranches.some((b) => c.branchOrSpecialization.toLowerCase().includes(b.toLowerCase()))
        );
        if (!hasBranch) return false;
      }

      // Exam
      if (selectedExams.length > 0) {
        const hasExam = inst.courses.some((c) =>
          selectedExams.some((e) => c.examsAccepted.includes(e))
        );
        if (!hasExam) return false;
      }

      // Fee
      const minAnnualFee = Math.min(...inst.courses.map((c) => c.annualFee));
      if (minFee && minAnnualFee < parseInt(minFee)) return false;
      if (maxFee && minAnnualFee > parseInt(maxFee)) return false;

      // CTC Package
      if (minCtc) {
        const bestPkg = Math.max(...inst.courses.map((c) => c.avgPackage || 0));
        if (bestPkg < parseFloat(minCtc)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "placement") {
        const maxA = Math.max(...a.courses.map((c) => c.highestPackage || 0));
        const maxB = Math.max(...b.courses.map((c) => c.highestPackage || 0));
        return maxB - maxA;
      }
      if (sortBy === "fee-low") {
        const minA = Math.min(...a.courses.map((c) => c.annualFee));
        const minB = Math.min(...b.courses.map((c) => c.annualFee));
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
    selectedDegrees,
    selectedBranches,
    selectedExams,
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
    selectedDegrees,
    selectedBranches,
    selectedExams,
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

  // SEO Breadcrumb & ItemList Schema data
  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Engineering Colleges", url: "/engineering-colleges" },
  ];

  const schemaItems = filteredColleges.map((i) => ({
    name: i.name,
    url: buildCollegeDetailPath({ ...i, category: "engineering" }),
    description: i.shortDescription,
    image: i.image,
    rating: i.rating,
    reviewCount: i.reviewsCount,
    addressLocality: i.city,
    addressRegion: i.state,
  }));

  const faqs = [
    {
      question: "Which are the top autonomous and government engineering colleges in India?",
      answer:
        "Top government and autonomous institutions include IIT Bombay, NITK Surathkal, COEP Technological University (Pune), VJTI (Mumbai), and PICT (Pune). They consistently achieve the highest placement statistics and industry research credentials.",
    },
    {
      question: "What is the difference between Ownership and Institute Type?",
      answer:
        "Ownership specifies who finances and governs the campus (e.g. Government Central, Government State, or Private). Institute Type defines its regulatory structure (e.g. IIT, NIT, State Unitary University, or Autonomous status). Autonomous is a status tag granted for academic freedom.",
    },
    {
      question: "What are the common entrance exams for B.Tech admission in India?",
      answer:
        "The primary exams are JEE Main (for NITs, IIITs, and State Quotas), JEE Advanced (for IITs), MHT-CET (for Maharashtra state universities like COEP & VJTI), BITSAT (for BITS campuses), and VITEEE.",
    },
    {
      question: "What is the average placement CTC for top engineering branches like CSE & AI?",
      answer:
        "Graduates from premier Tier-1/Tier-2 engineering colleges in CSE and AI & Data Science secure average packages ranging from ₹15 LPA to ₹24 LPA, with highest international packages crossing ₹50 LPA to ₹60+ LPA.",
    },
    {
      question: "Which Indian cities are leading hubs for B.Tech engineering colleges?",
      answer:
        "Bengaluru, Pune, Chennai, Hyderabad, Delhi NCR, and Mumbai offer dense clusters of IITs, NITs, autonomous institutes, and tech-park recruiters.",
    },
    {
      question: "How can students compare NIRF rankings, tuition fees, and cutoffs on ProEduServ?",
      answer:
        "Filter by state, exam (JEE Main / MHT-CET / KCET), fee range, and ownership on ProEduServ to compare verified B.Tech fees and placement packages free.",
    },
    {
      question: "What is the typical annual tuition fee for B.Tech colleges in India?",
      answer:
        "Government colleges like NITs and state universities charge ₹80,000 to ₹2.2 Lakhs/year, while private and deemed engineering universities range from ₹1.5 Lakhs to ₹5+ Lakhs/year.",
    },
    {
      question: "How important are NAAC and NBA accreditations for engineering colleges?",
      answer:
        "NBA accreditation validates the quality of specific B.Tech branches (labs, faculty, outcomes), while NAAC grades evaluate overall institutional governance and infrastructure.",
    },
    {
      question: "Are hostel, mess, and central library facilities available in B.Tech campuses?",
      answer:
        "Yes, most residential and autonomous engineering campuses provide separate boys' and girls' hostels, high-speed Wi-Fi, 24/7 digital libraries, and innovation labs.",
    },
    {
      question: "What scholarships or fee waivers are available for B.Tech students?",
      answer:
        "Students can avail AICTE Tuition Fee Waiver (TFW), state government EBC/OBC/SC/ST scholarships, and institutional merit scholarships based on JEE/CET ranks.",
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
          <span className="text-primary font-bold">Top Engineering Colleges in India</span>
        </nav>

        {/* SEO Header */}
        <div className="mb-8 bg-surface-container-low rounded-3xl p-6 sm:p-8 border border-primary-container/10 relative overflow-hidden">
          <div className="max-w-4xl relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary/15 text-secondary">
                Sector 03 • Engineering &amp; Technology
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                <span className="material-symbols-outlined text-sm text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                Verified Placement &amp; Cutoff Data (2027-28)
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary tracking-tight leading-tight">
              Top Engineering Colleges in India (B.Tech / M.Tech)
            </h1>
            <p className="mt-3 text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Explore premier AICTE &amp; NBA accredited engineering faculties, IITs, NITs, and Autonomous state institutions. Compare by B.Tech branch cutoffs, JEE Main/MHT-CET exams, average salary packages, and verified tuition fees.
            </p>

            {/* Quick SEO Filter Pills */}
            <div className="mt-5 flex flex-wrap gap-2 pt-2">
              <span className="text-xs font-bold text-on-surface-variant self-center mr-1">Popular:</span>
              <button
                onClick={() => setSelectedBranches(["Computer Science & Engineering"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Computer Science (CSE)
              </button>
              <button
                onClick={() => setSelectedOwnership(["Government (State)", "Government (Central)"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Top Government Engineering
              </button>
              <button
                onClick={() => setSelectedExams(["MHT-CET"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                MHT-CET Accepted Colleges
              </button>
              <button
                onClick={() => setMinCtc("15")}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Average CTC &gt; ₹15 LPA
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
                    placeholder="Search college, branch..."
                    className="w-full text-xs bg-surface-container-low rounded-xl px-3 py-2 pl-8 border border-primary-container/15 focus:outline-none focus:border-primary text-on-surface"
                  />
                  <span className="material-symbols-outlined absolute left-2 top-2 text-sm text-outline">search</span>
                </div>
              </div>

              {/* State */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("state")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>State / Location</span>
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

              {/* Branch / Specialization */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("branch")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Branch / Specialization</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.branch ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.branch && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {BRANCHES.map((br) => (
                      <label key={br} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedBranches.includes(br)}
                          onChange={() => toggleSelection(selectedBranches, setSelectedBranches, br)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{br}</span>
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

              {/* Ownership (Separated from Institute Type) */}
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

              {/* Institute Type (Structure: IIT, NIT, Autonomous, Deemed) */}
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
                    {INSTITUTE_TYPES.map((type) => (
                      <label key={type} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedInstituteTypes.includes(type)}
                          onChange={() => toggleSelection(selectedInstituteTypes, setSelectedInstituteTypes, type)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{type}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Package CTC */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("package")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Avg Placement (LPA)</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.package ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.package && (
                  <div className="mt-2.5 space-y-1 text-xs">
                    {[
                      { label: "Any Package", value: "" },
                      { label: "> ₹12 LPA", value: "12" },
                      { label: "> ₹15 LPA", value: "15" },
                      { label: "> ₹20 LPA", value: "20" },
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

              {/* Annual Tuition Fee */}
              <div className="py-3">
                <button
                  onClick={() => toggleGroup("fees")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Annual Fee (₹)</span>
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
                  {filteredColleges.length} Engineering Colleges Found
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
                    aria-label="Sort engineering colleges"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-surface-container-low px-3 py-1.5 rounded-xl border border-primary-container/15 font-semibold text-primary focus:outline-none"
                  >
                    <option value="recommended">NIRF Rank &amp; Rating</option>
                    <option value="placement">Highest Package (CTC)</option>
                    <option value="fee-low">Annual Fees: Low to High</option>
                    <option value="rating">Student Reviews</option>
                  </select>
                </div>
              </div>
            </div>

            {filteredColleges.length === 0 ? (
              <div className="text-center py-16 bg-surface-container-lowest rounded-3xl border border-dashed border-primary-container/20 p-8">
                <span className="material-symbols-outlined text-5xl text-outline mb-2">engineering</span>
                <h3 className="font-serif text-xl font-bold text-primary">No Engineering Colleges Found</h3>
                <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
                  Try clearing branch or exam filters to view more top engineering faculties.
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
                            {college.isAutonomous && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-secondary/15 text-secondary">
                                Autonomous
                              </span>
                            )}
                            {college.accreditations.slice(0, 2).map((acc) => (
                              <span key={acc} className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-surface-container text-outline">
                                {acc}
                              </span>
                            ))}
                          </div>

                          {/* Title & Location */}
                          <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary hover:text-secondary transition-colors">
                            <Link href={buildCollegeDetailPath({ ...college, category: "engineering" })}>{college.name}</Link>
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
                              <span className="text-[10px] text-outline uppercase font-bold block">Avg CTC</span>
                              <span className="font-bold text-secondary text-sm">₹{avgCtc.toFixed(1)} LPA</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Peak CTC</span>
                              <span className="font-bold text-primary text-sm">₹{highestCtc.toFixed(1)} LPA</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Annual Tuition</span>
                              <span className="font-bold text-on-surface text-sm">₹{(bestCourse.annualFee / 100000).toFixed(2)}L</span>
                            </div>
                            <div>
                              <span className="text-[10px] text-outline uppercase font-bold block">Exams</span>
                              <span className="font-semibold text-primary truncate block">{bestCourse.examsAccepted.join(", ")}</span>
                            </div>
                          </div>

                          {/* Branches Offered */}
                          <div className="mt-3 flex flex-wrap gap-1.5 items-center">
                            <span className="text-[10px] font-bold text-outline uppercase mr-1">Branches:</span>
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
                            <span>2026 Cutoff Ranks Published</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              href={buildCollegeDetailPath({ ...college, category: "engineering" })}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-primary bg-primary-container/15 hover:bg-primary hover:text-on-primary transition-all"
                            >
                              Cutoffs &amp; Placements
                            </Link>
                            <Link
                              href={`${buildCollegeDetailPath({ ...college, category: "engineering" })}#enquiry`}
                              className="px-4 py-2 rounded-xl text-xs font-bold text-on-secondary bg-secondary hover:bg-secondary/90 transition-all shadow-sm"
                            >
                              Apply / Counselling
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
                  Top Engineering Colleges in India — Quick Comparison
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-purple-100">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#430d6e] text-white text-[11px] uppercase tracking-wider">
                        <th className="py-3 px-4">College Name</th>
                        <th className="py-3 px-4">City, State</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4 text-right">Indicative Fee</th>
                        <th className="py-3 px-4 text-center">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-100 bg-white">
                      {filteredColleges.slice(0, 6).map((inst) => (
                        <tr key={`etbl-${inst.id}`} className="hover:bg-purple-50/40">
                          <td className="py-3 px-4 font-bold text-[#35115c]">
                            <Link href={inst.slug ? buildCollegeDetailPath({ ...inst, category: "engineering" }) : "/engineering-colleges"} className="hover:text-[#fc6a1f] hover:underline">
                              {inst.name}
                            </Link>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{[inst.city, inst.state].filter(Boolean).join(", ")}</td>
                          <td className="py-3 px-4 text-slate-700">{inst.instituteType || "Engineering"}</td>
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
                Engineering Admissions Guide 2027-2028: Branches, Exams &amp; Cutoffs
              </h2>
              <div className="text-xs sm:text-sm text-on-surface-variant space-y-3 leading-relaxed">
                <p>
                  Choosing the right engineering college requires separating <strong>Ownership</strong> (Central Govt, State Govt, or Private) from <strong>Institute Type</strong> (IIT, NIT, State Unitary University, or Autonomous B-School). While IITs and NITs command nationwide brand equity, leading autonomous colleges like <em>COEP Tech (Pune)</em> and <em>VJTI (Mumbai)</em> offer comparable coding culture and Return on Investment (RoI).
                </p>
                <p>
                  <strong>Emerging Disciplines:</strong> In addition to traditional Computer Science (CSE), specializations in <em>Artificial Intelligence &amp; Data Science (AI &amp; DS)</em>, <em>Cybersecurity</em>, and <em>VLSI Design</em> are witnessing massive corporate hiring from multinational tech conglomerates.
                </p>
              </div>

              {/* FAQs Accordion */}
              <div className="mt-6 pt-6 border-t border-primary-container/10">
                <h3 className="font-serif text-lg font-bold text-primary mb-4">
                  Frequently Asked Questions (Engineering 2027-28)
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
              <span className="font-bold text-xs uppercase text-primary block mb-2">Branches</span>
              <div className="flex flex-wrap gap-1.5">
                {BRANCHES.map((b) => (
                  <button
                    key={b}
                    onClick={() => toggleSelection(selectedBranches, setSelectedBranches, b)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      selectedBranches.includes(b)
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {b}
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
        category="Engineering Colleges"
        kind="engineering"
        state={selectedStates[0] || ""}
        city={selectedCities[0] || ""}
        count={filteredColleges.length}
      />
    </>
  );
}
