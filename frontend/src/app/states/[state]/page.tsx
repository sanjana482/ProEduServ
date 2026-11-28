"use client";

import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { getStateMetadata } from "../../data/stateCities";
import { INSTITUTIONS_DATA, type Institution } from "../../data/institutions";
import { API_URL } from "../../lib/api";
import { savePreference, readPreference, type CategoryLabel } from "../../lib/preferences";

export default function StatePage({ params }: { params: { state: string } }) {
  const stateSlug = params.state || "maharashtra";
  const stateMeta = useMemo(() => getStateMetadata(stateSlug), [stateSlug]);
  const stateTitle = stateMeta.title;

  const [activeCategory, setActiveCategory] = useState<"all" | "boarding" | "management" | "engineering">("all");
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);

  // Common Filters
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedOwnership, setSelectedOwnership] = useState<string[]>([]);
  const [minFee, setMinFee] = useState<string>("");
  const [maxFee, setMaxFee] = useState<string>("");
  const [minRating, setMinRating] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");

  // Boarding-specific Filters
  const [selectedBoards, setSelectedBoards] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedBoardingTypes, setSelectedBoardingTypes] = useState<string[]>([]);
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);

  // Management & Engineering shared/specific Filters
  const [selectedInstituteTypes, setSelectedInstituteTypes] = useState<string[]>([]);
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>([]);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedExams, setSelectedExams] = useState<string[]>([]);
  const [minCtc, setMinCtc] = useState<string>("");

  // Save visited state to cookie & read preferred category
  useEffect(() => {
    const pref = readPreference();
    savePreference({
      category: pref?.category || "Boarding Schools",
      location: stateTitle,
      kind: "state",
    });
  }, [stateTitle]);

  // Fetch institutions for this state from Django backend (with local fallback)
  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(`${API_URL}/institutions/?state=${encodeURIComponent(stateTitle)}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        clearTimeout(tid);
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : data.results || [];
          if (alive) {
            setInstitutions(
              list.map((item: any) => ({
                ...item,
                id: String(item.id),
                rating: Number(item.rating) || 4.5,
              }))
            );
            setLoading(false);
            return;
          }
        }
      } catch {
        // fallback below
      }
      if (alive) {
        setInstitutions(
          INSTITUTIONS_DATA.filter((i) => i.state.toLowerCase() === stateTitle.toLowerCase())
        );
        setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [stateTitle]);

  const toggleSelection = (
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>,
    val: string
  ) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const clearAllFilters = () => {
    setSelectedCities([]);
    setSelectedOwnership([]);
    setMinFee("");
    setMaxFee("");
    setMinRating(0);
    setSearchQuery("");
    setSelectedBoards([]);
    setSelectedGenders([]);
    setSelectedBoardingTypes([]);
    setSelectedFacilities([]);
    setSelectedInstituteTypes([]);
    setSelectedBranches([]);
    setSelectedSpecializations([]);
    setSelectedCourses([]);
    setSelectedExams([]);
    setMinCtc("");
  };

  const handleCategoryChange = (catId: "all" | "boarding" | "management" | "engineering") => {
    setActiveCategory(catId);
    // Reset category-specific filters when switching category tabs
    setSelectedBoards([]);
    setSelectedGenders([]);
    setSelectedBoardingTypes([]);
    setSelectedFacilities([]);
    setSelectedInstituteTypes([]);
    setSelectedBranches([]);
    setSelectedSpecializations([]);
    setSelectedCourses([]);
    setSelectedExams([]);
    setMinCtc("");

    if (catId !== "all") {
      const labelMap: Record<string, CategoryLabel> = {
        boarding: "Boarding Schools",
        management: "Management (MBA)",
        engineering: "Engineering (B.Tech)",
      };
      savePreference({
        category: labelMap[catId],
        location: stateTitle,
        kind: "state",
      });
    }
  };

  // Master Filter Options (aligned with /boarding-schools, /management-colleges, /engineering-colleges)
  const OWNERSHIPS = ["Government (Central)", "Government (State)", "Government-Aided", "Private"];
  const BOARDS = ["CBSE", "ICSE/ISC", "IB", "Cambridge IGCSE", "State Board"];
  const GENDERS = ["Co-ed", "Boys", "Girls"];
  const BOARDING_TYPES = ["Full Residential", "Day-cum-Boarding", "Weekly Boarding"];
  const BOARDING_FACILITIES = ["Hostel & Mess", "Olympic Swimming Pool", "Horse Riding", "24/7 Infirmary", "Robotics Lab", "CCTV Security"];

  const MGMT_SPECIALIZATIONS = ["Finance", "Marketing", "Human Resources (HR)", "Business Analytics", "Operations"];
  const MGMT_EXAMS = ["CAT", "XAT", "SNAP", "CMAT", "NMAT", "MAH-MBA CET", "GMAT"];
  const MGMT_COURSES = ["MBA", "PGDM", "Executive MBA", "BBA", "Online MBA"];
  const MGMT_INSTITUTE_TYPES = ["IIM", "Central University", "State University", "Deemed University", "Private Autonomous B-School"];

  const ENG_BRANCHES = ["Computer Science & Engineering", "AI & Data Science", "Electronics & Communication (ECE)", "Information Technology (IT)", "Mechanical Engineering"];
  const ENG_EXAMS = ["JEE Main", "JEE Advanced", "MHT-CET", "BITSAT", "GATE"];
  const ENG_INSTITUTE_TYPES = ["IIT", "NIT", "State Unitary University", "State University", "Deemed University", "Autonomous"];

  const filteredInstitutions = useMemo(() => {
    return institutions
      .filter((inst) => {
        if (activeCategory !== "all" && inst.category !== activeCategory) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            inst.name.toLowerCase().includes(q) ||
            inst.city.toLowerCase().includes(q) ||
            inst.instituteType.toLowerCase().includes(q) ||
            inst.courses.some((c) => c.branchOrSpecialization.toLowerCase().includes(q));
          if (!match) return false;
        }

        if (selectedCities.length > 0 && !selectedCities.includes(inst.city)) return false;
        if (selectedOwnership.length > 0 && !selectedOwnership.includes(inst.ownership)) return false;
        if (minRating > 0 && inst.rating < minRating) return false;

        const minAnnualFee = inst.courses.length ? Math.min(...inst.courses.map((c) => c.annualFee)) : 0;
        if (minFee && minAnnualFee < parseInt(minFee)) return false;
        if (maxFee && minAnnualFee > parseInt(maxFee)) return false;

        // Category-specific checks
        if (activeCategory === "boarding") {
          if (selectedBoards.length > 0 && inst.boardingDetails && !selectedBoards.includes(inst.boardingDetails.board)) return false;
          if (selectedGenders.length > 0 && inst.boardingDetails && !selectedGenders.includes(inst.boardingDetails.gender)) return false;
          if (selectedBoardingTypes.length > 0 && inst.boardingDetails && !selectedBoardingTypes.includes(inst.boardingDetails.boardingType)) return false;
          if (selectedFacilities.length > 0 && !selectedFacilities.every((f) => inst.facilities.includes(f))) return false;
        }

        if (activeCategory === "management") {
          if (selectedInstituteTypes.length > 0 && !selectedInstituteTypes.includes(inst.instituteType)) return false;
          if (selectedCourses.length > 0 && !inst.courses.some((c) => selectedCourses.includes(c.degree))) return false;
          if (selectedSpecializations.length > 0 && !inst.courses.some((c) => selectedSpecializations.some((s) => c.branchOrSpecialization.toLowerCase().includes(s.toLowerCase())))) return false;
          if (selectedExams.length > 0 && !inst.courses.some((c) => selectedExams.some((e) => c.examsAccepted.includes(e)))) return false;
          if (minCtc) {
            const best = Math.max(...inst.courses.map((c) => c.avgPackage || 0));
            if (best < parseFloat(minCtc)) return false;
          }
        }

        if (activeCategory === "engineering") {
          if (selectedInstituteTypes.length > 0 && !selectedInstituteTypes.includes(inst.instituteType)) return false;
          if (selectedBranches.length > 0 && !inst.courses.some((c) => selectedBranches.some((b) => c.branchOrSpecialization.toLowerCase().includes(b.toLowerCase())))) return false;
          if (selectedExams.length > 0 && !inst.courses.some((c) => selectedExams.some((e) => c.examsAccepted.includes(e)))) return false;
          if (minCtc) {
            const best = Math.max(...inst.courses.map((c) => c.avgPackage || 0));
            if (best < parseFloat(minCtc)) return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "fee-low") {
          const minA = a.courses.length ? Math.min(...a.courses.map((c) => c.annualFee)) : 0;
          const minB = b.courses.length ? Math.min(...b.courses.map((c) => c.annualFee)) : 0;
          return minA - minB;
        }
        return b.rating - a.rating || (a.nirfRank || 999) - (b.nirfRank || 999);
      });
  }, [
    institutions,
    activeCategory,
    searchQuery,
    selectedCities,
    selectedOwnership,
    minRating,
    minFee,
    maxFee,
    selectedBoards,
    selectedGenders,
    selectedBoardingTypes,
    selectedFacilities,
    selectedInstituteTypes,
    selectedCourses,
    selectedSpecializations,
    selectedBranches,
    selectedExams,
    minCtc,
    sortBy,
  ]);

  const categories = [
    { id: "all", label: "All Institutes", count: institutions.length, icon: "account_balance" },
    { id: "boarding", label: "Boarding Schools", count: institutions.filter((i) => i.category === "boarding").length, icon: "school" },
    { id: "management", label: "Management Colleges", count: institutions.filter((i) => i.category === "management").length, icon: "business_center" },
    { id: "engineering", label: "Engineering Colleges", count: institutions.filter((i) => i.category === "engineering").length, icon: "memory" },
  ] as const;

  const activeFiltersCount =
    selectedCities.length +
    selectedOwnership.length +
    selectedBoards.length +
    selectedGenders.length +
    selectedBoardingTypes.length +
    selectedFacilities.length +
    selectedInstituteTypes.length +
    selectedBranches.length +
    selectedSpecializations.length +
    selectedCourses.length +
    selectedExams.length +
    (minFee || maxFee ? 1 : 0) +
    (minCtc ? 1 : 0) +
    (minRating > 0 ? 1 : 0);

  return (
    <div className="flex flex-col w-full pb-20">
      {/* Top Breadcrumb */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-6 pt-6 pb-2">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant mb-4">
          <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-sm leading-none">home</span>
            <span>Home</span>
          </Link>
          <span className="material-symbols-outlined text-xs leading-none text-outline-variant">chevron_right</span>
          <Link href="/states" className="hover:text-primary transition-colors">
            States
          </Link>
          <span className="material-symbols-outlined text-xs leading-none text-outline-variant">chevron_right</span>
          <span className="text-primary font-bold">{stateTitle}</span>
        </nav>
      </section>

      {/* State Hero Section */}
      <section className="relative max-w-7xl mx-auto w-full px-4 md:px-6 mb-10">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-surface-container-low via-surface-container to-surface-container-high p-6 md:p-12 shadow-sm border border-primary-container/10">
          <div className="absolute -right-20 -top-20 w-96 h-96 rounded-full bg-primary-fixed/30 blur-3xl pointer-events-none animate-pulse-glow" />
          <div className="relative z-10 max-w-3xl flex flex-col items-start gap-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-lowest/80 backdrop-blur-sm text-secondary text-xs font-bold shadow-sm">
              <span className="material-symbols-outlined text-sm leading-none">explore</span>
              <span>{stateMeta.regionTag}</span>
            </div>
            <h1 className="font-serif text-3xl md:text-5xl text-primary tracking-tight leading-tight animate-fade-in-up">
              Education in {stateTitle}
            </h1>
            <p className="text-sm md:text-base text-on-surface-variant max-w-2xl leading-relaxed">
              {stateMeta.totalInstitutes} Verified Schools, Management B-Schools &amp; Engineering Colleges across {stateTitle}. Explore top NIRF-ranked campuses, NAAC A++ institutions, and premier residential academies.
            </p>

            {/* Quick Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-4 w-full max-w-2xl">
              <div className="hover-lift bg-surface-container-lowest/80 backdrop-blur-sm p-3.5 rounded-2xl shadow-sm border border-primary-container/5">
                <span className="block font-serif text-2xl text-primary font-bold">{stateMeta.boardingCount}</span>
                <span className="text-xs font-semibold text-on-surface-variant">Boarding Schools</span>
              </div>
              <div className="hover-lift bg-surface-container-lowest/80 backdrop-blur-sm p-3.5 rounded-2xl shadow-sm border border-primary-container/5">
                <span className="block font-serif text-2xl text-primary font-bold">{stateMeta.mbaCount}</span>
                <span className="text-xs font-semibold text-on-surface-variant">MBA / PGDM</span>
              </div>
              <div className="hover-lift bg-surface-container-lowest/80 backdrop-blur-sm p-3.5 rounded-2xl shadow-sm border border-primary-container/5">
                <span className="block font-serif text-2xl text-primary font-bold">{stateMeta.engCount}</span>
                <span className="text-xs font-semibold text-on-surface-variant">Engineering B.Tech</span>
              </div>
              <div className="hover-lift bg-surface-container-lowest/80 backdrop-blur-sm p-3.5 rounded-2xl shadow-sm border border-primary-container/5">
                <span className="block font-serif text-2xl text-secondary font-bold">{stateMeta.feeRange}</span>
                <span className="text-xs font-semibold text-on-surface-variant">Annual Fee Range</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search Bar Below State Hero Box */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-6 mb-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            document.getElementById("state-results")?.scrollIntoView({ behavior: "smooth" });
          }}
          className="w-full max-w-3xl bg-surface-container-lowest p-2 rounded-2xl shadow-md focus-within:shadow-lg focus-within:ring-2 focus-within:ring-primary/20 transition-all flex flex-col sm:flex-row items-stretch sm:items-center gap-2 border border-primary-container/10"
        >
          <div className="flex items-center gap-2.5 px-3 flex-1 min-w-0">
            <span className="material-symbols-outlined text-secondary-container text-xl flex-shrink-0">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search school, college, branch or city in ${stateTitle}...`}
              className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none py-2"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-outline hover:text-primary text-xs px-1"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>
          <button
            type="submit"
            className="bg-primary-container hover:bg-primary text-on-primary font-semibold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer"
          >
            <span>Search</span>
            <span className="material-symbols-outlined text-base">arrow_forward</span>
          </button>
        </form>
      </section>

      {/* Category Filter Tabs */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-6 mb-10">
        <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-200 shadow-sm shrink-0 active:scale-95 ${
                  isSelected
                    ? "bg-primary-container text-on-primary shadow-md"
                    : "bg-surface-container-lowest hover:bg-surface-container text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-sm leading-none">{cat.icon}</span>
                <span>
                  {cat.label} ({cat.count})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Key Cities Across THIS Selected State */}
      <section className="max-w-7xl mx-auto w-full px-4 md:px-6 mb-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-2">
          <div>
            <span className="text-xs text-secondary tracking-wider uppercase font-bold">
              Campus Clusters
            </span>
            <h2 className="font-serif text-2xl text-primary font-bold">
              Explore by City in {stateTitle}
            </h2>
          </div>
          <p className="text-xs text-on-surface-variant">
            Tap a city hub in {stateTitle} to filter verified colleges &amp; schools
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {stateMeta.cities.map((city) => {
            const isCitySelected = selectedCities.includes(city.name);
            return (
              <button
                key={city.slug}
                type="button"
                onClick={() => toggleSelection(selectedCities, setSelectedCities, city.name)}
                className={`hover-lift group text-left flex flex-col justify-between p-5 rounded-[20px] transition-all duration-300 shadow-sm border ${
                  isCitySelected
                    ? "bg-primary text-on-primary border-primary shadow-md"
                    : "bg-surface-container-low hover:bg-surface-container-high border-primary-container/5 hover:border-primary-container/20"
                }`}
              >
                <div className="flex items-start justify-between w-full">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs ${
                      isCitySelected ? "bg-white/20 text-white" : "bg-surface-container-lowest text-primary"
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg leading-none">{city.icon}</span>
                  </div>
                </div>
                <div className="mt-6">
                  <h3 className={`font-semibold text-sm line-clamp-1 ${isCitySelected ? "text-white" : "text-on-surface group-hover:text-primary"}`}>
                    {city.name}
                  </h3>
                  <p className={`text-xs mt-0.5 ${isCitySelected ? "text-white/80" : "text-on-surface-variant"}`}>
                    {city.count}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Content: Category-Wise Dynamic Filter Sidebar + Listings */}
      <section id="state-results" className="max-w-7xl mx-auto w-full px-4 md:px-6 scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ========================================================= */}
          {/* CATEGORY-WISE DYNAMIC FILTER SIDEBAR                      */}
          {/* ========================================================= */}
          <aside className="lg:col-span-4 w-full bg-surface-container-lowest rounded-[20px] p-6 shadow-sm flex flex-col gap-5 sticky top-24 max-h-[calc(100vh-110px)] overflow-y-auto no-scrollbar border border-primary-container/10">
            <div className="flex items-center justify-between pb-3 border-b border-primary-container/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-xl leading-none">tune</span>
                <h3 className="font-serif text-lg font-bold text-primary">
                  {activeCategory === "boarding"
                    ? "Boarding Filters"
                    : activeCategory === "management"
                    ? "Management Filters"
                    : activeCategory === "engineering"
                    ? "Engineering Filters"
                    : "Filter Institutes"}
                </h3>
                {activeFiltersCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-secondary text-on-secondary">
                    {activeFiltersCount}
                  </span>
                )}
              </div>
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-secondary hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-xs leading-none">restart_alt</span>
                  <span>Clear All</span>
                </button>
              )}
            </div>

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search in ${stateTitle}...`}
                className="w-full text-xs bg-surface-container-low rounded-xl px-3 py-2.5 pl-9 border border-primary-container/15 focus:outline-none focus:border-primary text-on-surface"
              />
              <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-base text-outline">search</span>
            </div>

            {/* City Filter (Only cities of THIS state!) */}
            <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
              <label className="text-xs font-bold text-primary uppercase tracking-wider">
                City in {stateTitle}
              </label>
              <div className="space-y-1.5 text-xs">
                {stateMeta.cities.map((c) => (
                  <label key={c.slug} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                    <input
                      type="checkbox"
                      checked={selectedCities.includes(c.name)}
                      onChange={() => toggleSelection(selectedCities, setSelectedCities, c.name)}
                      className="h-4 w-4 rounded accent-primary cursor-pointer"
                    />
                    <span className="text-on-surface-variant flex-1">{c.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* ---------------- BOARDING SCHOOL FILTERS ---------------- */}
            {activeCategory === "boarding" && (
              <>
                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">School Board</label>
                  <div className="space-y-1.5 text-xs">
                    {BOARDS.map((b) => (
                      <label key={b} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Boarding Type</label>
                  <div className="space-y-1.5 text-xs">
                    {BOARDING_TYPES.map((t) => (
                      <label key={t} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Gender</label>
                  <div className="space-y-1.5 text-xs">
                    {GENDERS.map((g) => (
                      <label key={g} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Campus Facilities</label>
                  <div className="space-y-1.5 text-xs">
                    {BOARDING_FACILITIES.map((fac) => (
                      <label key={fac} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>
              </>
            )}

            {/* ---------------- MANAGEMENT FILTERS ---------------- */}
            {activeCategory === "management" && (
              <>
                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">MBA Specialization</label>
                  <div className="space-y-1.5 text-xs">
                    {MGMT_SPECIALIZATIONS.map((sp) => (
                      <label key={sp} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Entrance Exams</label>
                  <div className="space-y-1.5 text-xs">
                    {MGMT_EXAMS.map((ex) => (
                      <label key={ex} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Degree Type</label>
                  <div className="space-y-1.5 text-xs">
                    {MGMT_COURSES.map((c) => (
                      <label key={c} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Institute Type</label>
                  <div className="space-y-1.5 text-xs">
                    {MGMT_INSTITUTE_TYPES.map((t) => (
                      <label key={t} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Average CTC Package</label>
                  <div className="space-y-1 text-xs">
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
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                          minCtc === opt.value
                            ? "bg-primary text-on-primary font-bold"
                            : "hover:bg-primary-container/10 text-on-surface-variant"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ---------------- ENGINEERING FILTERS ---------------- */}
            {activeCategory === "engineering" && (
              <>
                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Branch / Specialization</label>
                  <div className="space-y-1.5 text-xs">
                    {ENG_BRANCHES.map((br) => (
                      <label key={br} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Entrance Exams</label>
                  <div className="space-y-1.5 text-xs">
                    {ENG_EXAMS.map((ex) => (
                      <label key={ex} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Institute Type</label>
                  <div className="space-y-1.5 text-xs">
                    {ENG_INSTITUTE_TYPES.map((t) => (
                      <label key={t} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
                </div>

                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">Avg Placement (LPA)</label>
                  <div className="space-y-1 text-xs">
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
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                          minCtc === opt.value
                            ? "bg-primary text-on-primary font-bold"
                            : "hover:bg-primary-container/10 text-on-surface-variant"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Common Ownership Filter (for all except pure boarding, or all) */}
            {activeCategory !== "boarding" && (
              <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                <label className="text-xs font-bold text-primary uppercase tracking-wider">Ownership</label>
                <div className="space-y-1.5 text-xs">
                  {OWNERSHIPS.map((own) => (
                    <label key={own} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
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
              </div>
            )}

            {/* Common Annual Fees */}
            <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
              <label className="text-xs font-bold text-primary uppercase tracking-wider">Annual Fees (₹)</label>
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

            {/* Common Rating */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-primary uppercase tracking-wider">Student &amp; Parent Rating</label>
              <div className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
                {[
                  { label: "All Ratings", val: 0 },
                  { label: "4.5★ & above", val: 4.5 },
                  { label: "4.0★ & above", val: 4.0 },
                ].map((r) => (
                  <label key={r.label} className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-container cursor-pointer">
                    <input
                      type="radio"
                      name="state-rating"
                      checked={minRating === r.val}
                      onChange={() => setMinRating(r.val)}
                      className="accent-primary cursor-pointer"
                    />
                    <span className="text-on-surface">{r.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RIGHT LISTING CARDS                                       */}
          {/* ========================================================= */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-primary-container/10">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl text-primary font-bold">
                  {filteredInstitutions.length} Verified Institutes in {stateTitle}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {selectedCities.length > 0 ? `Filtered by: ${selectedCities.join(", ")}` : `All cities across ${stateTitle}`}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
                <span>Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-surface-container-lowest border border-primary-container/15 rounded-xl px-3 py-1.5 text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="recommended">Featured &amp; NIRF Rank</option>
                  <option value="rating">Highest Rated</option>
                  <option value="fee-low">Fees: Low to High</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="py-16 text-center text-sm text-on-surface-variant">
                Loading verified institutes in {stateTitle}...
              </div>
            ) : filteredInstitutions.length === 0 ? (
              <div className="text-center py-16 bg-surface-container-lowest rounded-3xl border border-dashed border-primary-container/20 p-8">
                <span className="material-symbols-outlined text-5xl text-outline mb-2">domain_disabled</span>
                <h3 className="font-serif text-xl font-bold text-primary">
                  No Institutes Found for Current Filters
                </h3>
                <p className="text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
                  {activeCategory === "boarding"
                    ? `No boarding schools uploaded yet in ${stateTitle}. You can bulk upload them via the Super Admin portal or clear filters.`
                    : `Try clearing some filters or switching category tabs to explore more campuses in ${stateTitle}.`}
                </p>
                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="mt-4 px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-on-primary hover:bg-primary-container transition-colors"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {filteredInstitutions.map((inst) => {
                  const firstCourse = inst.courses[0];
                  return (
                    <article
                      key={inst.id}
                      className="hover-lift bg-surface-container-lowest rounded-[24px] p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row gap-6 group border border-primary-container/10"
                    >
                      <div className="w-full sm:w-56 h-48 sm:h-auto rounded-2xl overflow-hidden bg-surface-container flex-shrink-0 relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          alt={inst.name}
                          src={inst.image || "/images/school-placeholder.svg"}
                        />
                        {inst.nirfRank && (
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-secondary text-on-secondary text-xs font-bold shadow-sm">
                            NIRF #{inst.nirfRank}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              <span className="text-[11px] font-bold text-primary uppercase tracking-wider bg-primary-container/10 px-2.5 py-0.5 rounded-md">
                                {inst.ownership}
                              </span>
                              <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container px-2.5 py-0.5 rounded-md">
                                {inst.instituteType}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 bg-secondary-fixed/50 px-2.5 py-1 rounded-full text-xs font-bold text-on-secondary-fixed">
                              <span className="material-symbols-outlined text-secondary-container text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                                star
                              </span>
                              <span>{inst.rating.toFixed(1)}</span>
                              <span className="text-on-surface-variant font-normal text-[11px]">({inst.reviewsCount})</span>
                            </div>
                          </div>

                          <h3 className="font-serif text-xl sm:text-2xl text-primary font-bold group-hover:text-secondary transition-colors">
                            <Link href={`/institution/${inst.slug}`}>{inst.name}</Link>
                          </h3>
                          <p className="text-xs text-on-surface-variant flex items-center gap-1 mt-1">
                            <span className="material-symbols-outlined text-xs text-secondary">location_on</span>
                            <span>{inst.area ? `${inst.area}, ` : ""}{inst.city}, {inst.state}</span>
                          </p>
                          <p className="text-xs sm:text-sm text-on-surface-variant line-clamp-2 mt-2.5">
                            {inst.shortDescription}
                          </p>

                          {firstCourse && (
                            <div className="flex flex-wrap gap-2 mt-3">
                              <span className="px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface text-xs font-medium">
                                {firstCourse.degree} • {firstCourse.branchOrSpecialization}
                              </span>
                              {firstCourse.avgPackage && (
                                <span className="px-2.5 py-1 rounded-lg bg-surface-container-low text-secondary text-xs font-bold">
                                  Avg CTC: ₹{firstCourse.avgPackage} LPA
                                </span>
                              )}
                              {firstCourse.examsAccepted?.slice(0, 2).map((ex) => (
                                <span key={ex} className="px-2.5 py-1 rounded-lg bg-surface-container-low text-primary text-xs font-semibold">
                                  {ex}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-primary-container/10">
                          <div>
                            <span className="text-[11px] font-bold text-on-surface-variant uppercase block">
                              Annual Fee
                            </span>
                            <span className="font-serif text-lg sm:text-xl font-bold text-primary">
                              {firstCourse ? `₹${(firstCourse.annualFee / 100000).toFixed(2)} Lakhs` : "Contact Campus"}
                            </span>
                            <span className="text-xs text-on-surface-variant"> / year</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <Link
                              href={`/institution/${inst.slug}`}
                              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-primary bg-surface-container-low hover:bg-surface-container transition-colors"
                            >
                              View Details
                            </Link>
                            <Link
                              href={`/institution/${inst.slug}#enquiry`}
                              className="px-5 py-2.5 rounded-xl text-xs font-semibold text-on-primary bg-primary-container hover:bg-primary transition-all shadow-sm"
                            >
                              Apply / Enquire
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
