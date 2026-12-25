"use client";

import React, { useState, useMemo, useEffect } from "react";
import { formatViews } from "../lib/formatViews";
import Link from "next/link";
import { Institution } from "../data/institutions";
import { ListingSeoAndTopBlock } from "./ListingSeoAndTopBlock";
import JsonLd from "./JsonLd";
import { readPreference, savePreference } from "../lib/preferences";
import { buildBoardingDetailPath } from "../lib/urlHelpers";

interface BoardingListingViewProps {
  initialInstitutions: Institution[];
}

export default function BoardingListingView({ initialInstitutions }: BoardingListingViewProps) {
  // Filters matching VidyaVista exactly
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedBoards, setSelectedBoards] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedBoardingTypes, setSelectedBoardingTypes] = useState<string[]>([]);
  const [selectedClassRanges, setSelectedClassRanges] = useState<string[]>([]);
  const [minFee, setMinFee] = useState<string>("");
  const [maxFee, setMaxFee] = useState<string>("");
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");
  const [page, setPage] = useState(1);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const qParam = sp.get("q") || sp.get("course") || "";
    const boardParam = sp.get("board") || "";
    const genderParam = sp.get("gender") || "";
    const minF = sp.get("minFee") || "";
    const maxF = sp.get("maxFee") || "";
    if (qParam) setSearchQuery(qParam);
    if (genderParam) setSelectedGenders([genderParam]);
    if (boardParam) {
      const bNorm = boardParam.toLowerCase();
      if (bNorm.includes("cbse")) setSelectedBoards(["CBSE"]);
      else if (bNorm.includes("icse") || bNorm.includes("isc")) setSelectedBoards(["ICSE/ISC"]);
      else if (bNorm.includes("ib")) setSelectedBoards(["IB"]);
      else if (bNorm.includes("igcse") || bNorm.includes("cambridge")) setSelectedBoards(["Cambridge IGCSE"]);
      else if (bNorm.includes("state")) setSelectedBoards(["State Board"]);
      else setSearchQuery(boardParam);
    }
    if (minF) setMinFee(minF);
    if (maxF) setMaxFee(maxF);
  }, []);

  const PAGE_SIZE = 20;

  // Filter Group accordion states
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    state: true,
    city: true,
    board: true,
    gender: true,
    type: true,
    fees: true,
    facilities: false,
  });

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Master options
  const BOARDS = ["CBSE", "ICSE/ISC", "IB", "Cambridge IGCSE", "State Board"];
  const GENDERS = ["Co-ed", "Boys", "Girls"];
  // PES_BOARDING_LABEL_V16
  const BOARDING_TYPES = ["Boarding School", "Day-cum-Boarding", "Weekly Boarding"];
  const ALL_FACILITIES = [
    "Hostel & Mess",
    "Olympic Swimming Pool",
    "Horse Riding",
    "24/7 Infirmary",
    "Robotics Lab",
    "CCTV Security",
    "Sports Grounds",
  ];

  const uniqueStates = useMemo(() => {
    return Array.from(new Set(initialInstitutions.map((i) => i.state))).sort();
  }, [initialInstitutions]);

  const uniqueCities = useMemo(() => {
    const list = selectedStates.length > 0
      ? initialInstitutions.filter((i) => selectedStates.includes(i.state))
      : initialInstitutions;
    return Array.from(new Set(list.map((i) => i.city))).sort();
  }, [initialInstitutions, selectedStates]);

  // Pre-select saved state/city from cookie (like VidyaVista)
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

  // Save state/city selection back to cookie
  const handleStateToggle = (st: string) => {
    const next = selectedStates.includes(st)
      ? selectedStates.filter((x) => x !== st)
      : [...selectedStates, st];
    setSelectedStates(next);
    savePreference({
      category: "Boarding Schools",
      location: next[0] || selectedCities[0] || "",
      kind: next[0] ? "state" : selectedCities[0] ? "city" : undefined,
    });
  };

  const handleCityToggle = (ct: string) => {
    const next = selectedCities.includes(ct)
      ? selectedCities.filter((x) => x !== ct)
      : [...selectedCities, ct];
    setSelectedCities(next);
    savePreference({
      category: "Boarding Schools",
      location: next[0] || selectedStates[0] || "",
      kind: next[0] ? "city" : selectedStates[0] ? "state" : undefined,
    });
  };

  // Toggle multi-select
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
    selectedBoards.length +
    selectedGenders.length +
    selectedBoardingTypes.length +
    selectedFacilities.length +
    (minFee || maxFee ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedStates([]);
    setSelectedCities([]);
    setSelectedBoards([]);
    setSelectedGenders([]);
    setSelectedBoardingTypes([]);
    setSelectedClassRanges([]);
    setMinFee("");
    setMaxFee("");
    setSelectedFacilities([]);
    setSearchQuery("");
  };

  // Filtered & Sorted Institutions
  const filteredInstitutions = useMemo(() => {
    return initialInstitutions.filter((item) => {
      // Query search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesCity = item.city.toLowerCase().includes(q);
        const matchesBoard = item.boardingDetails?.board.toLowerCase().includes(q);
        if (!matchesName && !matchesCity && !matchesBoard) return false;
      }

      // State
      if (selectedStates.length > 0 && !selectedStates.includes(item.state)) return false;

      // City
      if (selectedCities.length > 0 && !selectedCities.includes(item.city)) return false;

      // Board
      if (selectedBoards.length > 0 && item.boardingDetails && !selectedBoards.includes(item.boardingDetails.board))
        return false;

      // Gender
      if (selectedGenders.length > 0 && item.boardingDetails && !selectedGenders.includes(item.boardingDetails.gender))
        return false;

      // Boarding Type
      if (
        selectedBoardingTypes.length > 0 &&
        item.boardingDetails &&
        !selectedBoardingTypes.includes((/^full\s*(residential|boarding)$|^residential$/i.test(item.boardingDetails.boardingType) ? "Boarding School" : item.boardingDetails.boardingType) as any)
      )
        return false;

      // Fee
      const fee = item.courses[0]?.annualFee || 0;
      if (minFee && fee < parseInt(minFee)) return false;
      if (maxFee && fee > parseInt(maxFee)) return false;

      // Facilities
      if (selectedFacilities.length > 0) {
        const hasAll = selectedFacilities.every((fac) => item.facilities.includes(fac));
        if (!hasAll) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "fee-low") return (a.courses[0]?.annualFee || 0) - (b.courses[0]?.annualFee || 0);
      if (sortBy === "fee-high") return (b.courses[0]?.annualFee || 0) - (a.courses[0]?.annualFee || 0);
      return b.rating - a.rating || b.reviewsCount - a.reviewsCount; // recommended
    });
  }, [
    initialInstitutions,
    searchQuery,
    selectedStates,
    selectedCities,
    selectedBoards,
    selectedGenders,
    selectedBoardingTypes,
    minFee,
    maxFee,
    selectedFacilities,
    sortBy,
  ]);

  // SEO Breadcrumb & ItemList Schema data
  const breadcrumbs = [
    { name: "Home", url: "/" },
    { name: "Boarding Schools", url: "/boarding-schools" },
  ];

  const schemaItems = filteredInstitutions.map((i) => ({
    name: i.name,
    url: buildBoardingDetailPath(i),
    description: i.shortDescription,
    image: i.image,
    rating: i.rating,
    reviewCount: i.reviewsCount,
    addressLocality: i.city,
    addressRegion: i.state,
  }));

  const faqs = [
    {
      question: "Which are the best boarding schools in India for 2027-2028 admissions?",
      answer:
        "India's top boarding schools include The Doon School (Dehradun), Mayo College (Ajmer), Woodstock School (Mussoorie), Welham Girls' School (Dehradun), and The Lawrence School (Sanawar). They offer world-class IB, Cambridge IGCSE, and CBSE curricula with extensive sports and pastoral care.",
    },
    {
      question: "What is the average annual fee for boarding schools in India?",
      answer:
        "Annual boarding school fees generally range from ₹3.5 Lakhs to ₹15+ Lakhs depending on curriculum (CBSE, ICSE, or IB), sports amenities (equestrian, golf, indoor heated pools), and boarding format (weekly or boarding school).",
    },
    {
      question: "What is the difference between Boarding School and Day-cum-Boarding schools?",
      answer:
        "Boarding schools require all students to reside in campus dormitories full-time with structured evening prep, whereas Day-cum-Boarding schools permit local day scholars along with residential borders.",
    },
    {
      question: "When do boarding school entrance exams take place in India?",
      answer:
        "Most premier boarding schools conduct their common entrance aptitude exams and personal interviews between September and December for the academic session commencing the following April/July.",
    },
    {
      question: "Which cities in India are top hubs for CBSE, ICSE & IB boarding schools?",
      answer:
        "Dehradun, Mussoorie, Shimla, Sanawar, Ajmer, Ooty, Panchgani, Pune, and Bengaluru host some of India's highest-rated residential campuses.",
    },
    {
      question: "How does ProEduServ help parents choose the right boarding school?",
      answer:
        "ProEduServ offers zero-brokerage 1-on-1 counselling, transparent fee comparisons across 1,300+ schools, and assistance scheduling verified campus visits.",
    },
    {
      question: "Which curricula are available in Indian boarding schools?",
      answer:
        "Parents can choose from CBSE, ICSE/ISC, International Baccalaureate (IB), Cambridge IGCSE, and State Board residential curricula depending on university goals.",
    },
    {
      question: "Are medical care, wardens, and 24/7 security provided on boarding campuses?",
      answer:
        "Yes, verified boarding schools maintain on-campus infirmaries with qualified nurses/doctors, housemasters/wardens per dormitory, and 24/7 CCTV and gated security.",
    },
    {
      question: "Do boarding schools offer scholarships or sibling fee concessions?",
      answer:
        "Many residential schools offer merit-cum-means scholarships, sports scholarships, and sibling concessions ranging from 10% to 50% of annual tuition.",
    },
    {
      question: "What documents are required for boarding school admission?",
      answer:
        "Typical documents include the student's birth certificate, last 2 years' report cards, transfer certificate (TC), passport photos, and a medical fitness certificate.",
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
          <span className="text-primary font-bold">Boarding Schools in India</span>
        </nav>

        {/* SEO Header & Category Hero */}
        <div className="mb-8 bg-surface-container-low rounded-3xl p-6 sm:p-8 border border-primary-container/10 relative overflow-hidden">
          <div className="max-w-4xl relative z-10">
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary/15 text-secondary">
                Sector 01 • Residential Education
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                <span className="material-symbols-outlined text-sm text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                Verified 2027-28 Cutoffs
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary tracking-tight leading-tight">
              Top Boarding Schools in India (2027–2028)
            </h1>
            <p className="mt-3 text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Discover and compare accredited premier residential academies across Dehradun, Mussoorie, Ajmer, Ooty, Pune, and Shimla. Filter by CBSE, ICSE, IB, Cambridge boards, gender exclusivity, and verified boarding fee structures.
            </p>

            {/* Quick SEO Filter Pills */}
            <div className="mt-5 flex flex-wrap gap-2 pt-2">
              <span className="text-xs font-bold text-on-surface-variant self-center mr-1">Popular:</span>
              <button
                onClick={() => { setSelectedBoards(["IB"]); setSelectedBoardingTypes(["Boarding School"]); }}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Top IB World Boarding Schools
              </button>
              <button
                onClick={() => setSelectedStates(["Uttarakhand"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Dehradun &amp; Mussoorie Hub
              </button>
              <button
                onClick={() => setSelectedGenders(["Boys"])}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Premier All-Boys Schools
              </button>
              <button
                onClick={() => setMaxFee("600000")}
                className="px-3 py-1 rounded-full text-xs font-medium bg-surface-container-lowest hover:bg-primary-container/10 border border-primary-container/15 text-primary transition-colors"
              >
                Boarding Under ₹6 Lakh/yr
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Layout: Sidebar + Results */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] gap-8">
          {/* ========================================================= */}
          {/* DESKTOP FILTER SIDEBAR (VidyaVista Formatted)             */}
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
                  <button
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-secondary hover:underline"
                  >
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
                    placeholder="Search school or city..."
                    className="w-full text-xs bg-surface-container-low rounded-xl px-3 py-2 pl-8 border border-primary-container/15 focus:outline-none focus:border-primary text-on-surface"
                  />
                  <span className="material-symbols-outlined absolute left-2 top-2 text-sm text-outline">search</span>
                </div>
              </div>

              {/* Group: State */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("state")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>State ({uniqueStates.length})</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.state ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.state && (
                  <div className="mt-2.5 space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs">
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

              {/* Group: City */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("city")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>City / Hub ({uniqueCities.length})</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.city ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.city && (
                  <div className="mt-2.5 space-y-1.5 max-h-40 overflow-y-auto pr-1 text-xs">
                    {uniqueCities.map((ct) => (
                      <label key={ct} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedCities.includes(ct)}
                          onChange={() => handleCityToggle(ct)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{ct}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Group: Board / Curriculum */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("board")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>School Board</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.board ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.board && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {BOARDS.map((b) => (
                      <label key={b} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedBoards.includes(b)}
                          onChange={() => toggleSelection(selectedBoards, setSelectedBoards, b)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{b}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Group: Boarding Type */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("type")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Boarding Type</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.type ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.type && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {BOARDING_TYPES.map((t) => (
                      <label key={t} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedBoardingTypes.includes(t)}
                          onChange={() => toggleSelection(selectedBoardingTypes, setSelectedBoardingTypes, t)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{t}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Group: Gender */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("gender")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Gender</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.gender ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.gender && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {GENDERS.map((g) => (
                      <label key={g} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedGenders.includes(g)}
                          onChange={() => toggleSelection(selectedGenders, setSelectedGenders, g)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{g}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Group: Annual Fees */}
              <div className="border-b border-primary-container/10 py-3">
                <button
                  onClick={() => toggleGroup("fees")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Annual Fees (₹)</span>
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
                    <div className="space-y-1 pt-1">
                      {[
                        { label: "Below ₹5 Lakhs", max: "500000" },
                        { label: "₹5L – ₹10 Lakhs", min: "500000", max: "1000000" },
                        { label: "Above ₹10 Lakhs", min: "1000000" },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setMinFee(preset.min || "");
                            setMaxFee(preset.max || "");
                          }}
                          className={`w-full text-left px-2 py-1 rounded text-xs transition-colors ${
                            minFee === (preset.min || "") && maxFee === (preset.max || "")
                              ? "bg-primary text-on-primary font-bold"
                              : "hover:bg-primary-container/10 text-on-surface-variant"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Group: Facilities */}
              <div className="py-3">
                <button
                  onClick={() => toggleGroup("facilities")}
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-primary"
                >
                  <span>Campus Facilities</span>
                  <span className={`material-symbols-outlined text-sm transition-transform ${openGroups.facilities ? "" : "-rotate-90"}`}>
                    expand_more
                  </span>
                </button>
                {openGroups.facilities && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {ALL_FACILITIES.map((fac) => (
                      <label key={fac} className="flex items-center gap-2.5 cursor-pointer hover:text-primary transition-colors py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedFacilities.includes(fac)}
                          onChange={() => toggleSelection(selectedFacilities, setSelectedFacilities, fac)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1">{fac}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RESULTS COLUMN                                            */}
          {/* ========================================================= */}
          <main className="space-y-6">
            {/* Top Bar: Results Count + Sort & Mobile Trigger */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-2xl border border-primary-container/10">
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg font-bold text-primary">
                  {filteredInstitutions.length} Boarding Schools Found
                </span>
                {activeFiltersCount > 0 && (
                  <span className="text-xs text-on-surface-variant">({activeFiltersCount} filters active)</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {/* Mobile Filter Trigger */}
                <button
                  onClick={() => setIsMobileFilterOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary"
                >
                  <span className="material-symbols-outlined text-base">tune</span>
                  <span>Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}</span>
                </button>

                {/* Sort dropdown */}
                <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                  <span className="font-semibold">Sort by:</span>
                  <select
                    aria-label="Sort boarding schools"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-surface-container-low px-3 py-1.5 rounded-xl border border-primary-container/15 font-semibold text-primary focus:outline-none"
                  >
                    <option value="recommended">Featured / High Rating</option>
                    <option value="rating">User Rating (High to Low)</option>
                    <option value="fee-low">Annual Fees: Low to High</option>
                    <option value="fee-high">Annual Fees: High to Low</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Institutions Listing Cards */}
            {filteredInstitutions.length === 0 ? (
              <div className="text-center py-16 bg-surface-container-lowest rounded-3xl border border-dashed border-primary-container/20 p-8">
                <span className="material-symbols-outlined text-5xl text-outline mb-2">school</span>
                <h3 className="font-serif text-xl font-bold text-primary">No Boarding Schools Match Your Criteria</h3>
                <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
                  Try clearing some filters (e.g. board, fees, or city) to view more verified residential academies.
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
                {filteredInstitutions
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((school) => (
                  <article
                    key={school.id}
                    className="bg-surface-container-lowest rounded-3xl border border-primary-container/10 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all hover-lift flex flex-col md:flex-row gap-6"
                  >
                    {/* Image & Rank Badge */}
                    <div className="md:w-72 h-52 md:h-auto rounded-2xl overflow-hidden relative flex-shrink-0 bg-surface-container">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={school.image || "/school-placeholder.svg"}
                        alt={`${school.name} campus, ${school.city}`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                      {school.featured && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase bg-secondary text-on-secondary shadow-sm">
                          Premier Choice
                        </span>
                      )}
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-surface-container-lowest/95 text-xs font-bold text-on-surface flex items-center gap-1 shadow-sm">
                        <span className="material-symbols-outlined text-xs text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                          star
                        </span>
                        {school.rating.toFixed(1)} ({school.reviewsCount})
                      </span>
                      <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-white text-[11px] font-semibold flex items-center gap-1" title={`${Number(school.viewsCount || 0).toLocaleString("en-IN")} views`}>
                        <span className="material-symbols-outlined text-xs leading-none">visibility</span>
                        {Number(school.viewsCount || 0) === 1 ? "1 view" : `${formatViews(Number(school.viewsCount || 0))} views`}
                      </span>
                    </div>

                    {/* School Content & Facets */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        {/* Tags: Boarding Type & Affiliation */}
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-primary-container/10 text-primary">
                            {/^full\s*(residential|boarding)$|^residential$/i.test(String(school.boardingDetails?.boardingType || "")) ? "Boarding School" : school.boardingDetails?.boardingType}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-surface-container text-on-surface-variant">
                            Board: {school.boardingDetails?.board}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-surface-container text-on-surface-variant">
                            {school.boardingDetails?.gender}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-surface-container text-on-surface-variant">
                            Ratio {school.boardingDetails?.studentTeacherRatio}
                          </span>
                        </div>

                        {/* Title & Location */}
                        <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary hover:text-secondary transition-colors">
                          <Link href={buildBoardingDetailPath(school)}>{school.name}</Link>
                        </h2>
                        <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-1">
                          <span className="material-symbols-outlined text-xs text-secondary">location_on</span>
                          <span>{school.area}, {school.city}, {school.state}</span>
                          <span className="mx-1">•</span>
                          <span>Est. {school.establishedYear}</span>
                        </p>

                        <p className="text-xs text-on-surface-variant mt-2.5 line-clamp-2 leading-relaxed">
                          {school.shortDescription}
                        </p>

                        {/* Highlighted Facets Grid */}
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs bg-surface-container-low p-3 rounded-xl border border-primary-container/10">
                          <div>
                            <span className="text-[10px] text-outline uppercase font-bold block">Annual Fees</span>
                            <span className="font-bold text-secondary text-sm">
                              ₹{(school.courses[0]?.annualFee / 100000).toFixed(2)} Lakhs/yr
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-outline uppercase font-bold block">Class Grades</span>
                            <span className="font-bold text-primary">{school.boardingDetails?.classRange}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-outline uppercase font-bold block">Campus Size</span>
                            <span className="font-semibold text-on-surface">{school.boardingDetails?.campusAcreage} Acres</span>
                          </div>
                        </div>

                        {/* Facilities chips */}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {school.facilities.slice(0, 4).map((f) => (
                            <span key={f} className="text-[11px] px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                              ✓ {f}
                            </span>
                          ))}
                          {school.facilities.length > 4 && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-surface-container text-outline">
                              +{school.facilities.length - 4} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action CTA Buttons */}
                      <div className="mt-5 pt-4 border-t border-primary-container/10 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                          <span className="material-symbols-outlined text-sm text-secondary">verified_user</span>
                          <span>Official 2026 Prospectus Verified</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={buildBoardingDetailPath(school)}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-primary bg-primary-container/15 hover:bg-primary hover:text-on-primary transition-all"
                          >
                            View Fees &amp; Cutoffs
                          </Link>
                          <Link
                            href={`${buildBoardingDetailPath(school)}#enquiry`}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-on-secondary bg-secondary hover:bg-secondary/90 transition-all shadow-sm"
                          >
                            Apply / Enquire
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}

                {/* Pagination Controls */}
                {filteredInstitutions.length > PAGE_SIZE && (
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 bg-surface-container-lowest p-4 rounded-2xl border border-primary-container/10">
                    <span className="text-xs font-semibold text-on-surface-variant">
                      Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredInstitutions.length)} of {filteredInstitutions.length} schools
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page === 1}
                        onClick={() => {
                          setPage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-surface-container-low text-primary hover:bg-primary hover:text-on-primary disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        Previous
                      </button>
                      <span className="text-xs font-bold text-primary px-2">
                        Page {page} of {Math.ceil(filteredInstitutions.length / PAGE_SIZE)}
                      </span>
                      <button
                        type="button"
                        disabled={page >= Math.ceil(filteredInstitutions.length / PAGE_SIZE)}
                        onClick={() => {
                          setPage((p) => p + 1);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary hover:bg-primary-container disabled:opacity-40 transition-colors cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Comparison Table */}
            {filteredInstitutions.length > 0 && (
              <section className="mt-10 bg-white rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-4">
                <h2 className="border-l-4 border-[#fc6a1f] pl-3.5 font-serif text-xl sm:text-2xl font-bold text-primary">
                  Top Boarding Schools in India — Quick Comparison
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-purple-100">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#430d6e] text-white text-[11px] uppercase tracking-wider">
                        <th className="py-3 px-4">School Name</th>
                        <th className="py-3 px-4">City, State</th>
                        <th className="py-3 px-4">Board</th>
                        <th className="py-3 px-4 text-right">Indicative Fee</th>
                        <th className="py-3 px-4 text-center">Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-100 bg-white">
                      {filteredInstitutions.slice(0, 6).map((inst) => (
                        <tr key={`btbl-${inst.id}`} className="hover:bg-purple-50/40">
                          <td className="py-3 px-4 font-bold text-[#35115c]">
                            <Link href={inst.slug ? buildBoardingDetailPath(inst) : "/boarding-schools"} className="hover:text-[#fc6a1f] hover:underline">
                              {inst.name}
                            </Link>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{[inst.city, inst.state].filter(Boolean).join(", ")}</td>
                          <td className="py-3 px-4 text-slate-700">{inst.boardingDetails?.board || "CBSE / ICSE"}</td>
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
                Complete Guide to Choosing the Best Boarding School in India
              </h2>
              <div className="text-xs sm:text-sm text-on-surface-variant space-y-3 leading-relaxed">
                <p>
                  Sending your child to a boarding school is a foundational milestone. India boasts a rich heritage of residential schools spanning from 19th-century hill station academies in Dehradun, Mussoorie, and Ooty to cutting-edge contemporary IB World schools around Pune and Bangalore.
                </p>
                <p>
                  <strong>Curriculum Choice:</strong> If you plan international higher education in the US or UK, <em>IB (International Baccalaureate)</em> or <em>Cambridge IGCSE / A-Levels</em> offer inquiry-driven learning recognized globally. For national competitive exams like JEE, NEET, and CUET, <em>CBSE</em> and <em>CISCE (ICSE/ISC)</em> provide rigorous foundational mastery.
                </p>
              </div>

              {/* FAQs Accordion */}
              <div className="mt-6 pt-6 border-t border-primary-container/10">
                <h3 className="font-serif text-lg font-bold text-primary mb-4">
                  Frequently Asked Questions (Boarding Admissions 2027-28)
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

      {/* Mobile Filters Portal Drawer */}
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
            {/* Filter controls inside mobile */}
            <div>
              <span className="font-bold text-xs uppercase text-primary block mb-2">School Board</span>
              <div className="flex flex-wrap gap-1.5">
                {BOARDS.map((b) => (
                  <button
                    key={b}
                    onClick={() => toggleSelection(selectedBoards, setSelectedBoards, b)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      selectedBoards.includes(b)
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="font-bold text-xs uppercase text-primary block mb-2">Gender</span>
              <div className="flex flex-wrap gap-1.5">
                {GENDERS.map((g) => (
                  <button
                    key={g}
                    onClick={() => toggleSelection(selectedGenders, setSelectedGenders, g)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      selectedGenders.includes(g)
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {g}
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
                Show {filteredInstitutions.length} Schools
              </button>
            </div>
          </div>
        </div>
      )}
      <ListingSeoAndTopBlock
        category="Boarding Schools"
        kind="boarding_school"
        state={selectedStates[0] || ""}
        city={selectedCities[0] || ""}
        count={filteredInstitutions.length}
      />
    </>
  );
}
