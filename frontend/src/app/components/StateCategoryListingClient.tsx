"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { aqApi } from "../lib/aqApi";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { getStateMetadata, STATE_DATA_MAP } from "../data/stateCities";
import { isLegacySeoPath } from "../data/legacySeoData";
// PES_EDITORIAL_AND_HELPLINES_V14
import { InstantSearchBar } from "./InstantSearchBar";
import ListingEditorialBlock from "./ListingEditorialBlock";
import { DEFAULT_CATEGORY_HELPLINES, DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML, DEFAULT_LISTING_INTRO_HTML } from "../lib/homepageCms";
import { toTelHref } from "../lib/editorialPlaceholders";
import { INSTITUTIONS_DATA, type Institution } from "../data/institutions";
import { buildBoardingDetailPath, buildCollegeDetailPath } from "../lib/urlHelpers";
import {
  API_URL,
  fetchCategoryCounts,
  fetchListingFacets,
  fetchPagedInstitutions,
  type CategoryCounts,
  type ListingFacets,
} from "../lib/api";
import FeaturedCarousel from "./FeaturedCarousel";
import { formatViews } from "../lib/formatViews";
import JsonLd from "./JsonLd";
import { savePreference, readPreference, type CategoryLabel } from "../lib/preferences";
import { useHomepageCms } from "../lib/useHomepageCms";
import { styleToCss } from "../lib/homepageCms";

const CAT_ROUTE_MAP: Record<"boarding" | "management" | "engineering", string> = {
  boarding: "boarding-schools",
  engineering: "engineering-colleges",
  management: "management-colleges",
};

const CAT_SINGULAR_MAP: Record<"boarding" | "management" | "engineering", string> = {
  boarding: "boarding-school",
  engineering: "engineering-college",
  management: "management-college",
};

function buildCategoryLocationUrl(
  cat: "boarding" | "management" | "engineering",
  scope: "city" | "state",
  slug: string
): string {
  const prefix = CAT_SINGULAR_MAP[cat];
  return scope === "city"
    ? `/${prefix}-in-${slug}`
    : `/${prefix}-in-${slug}`;
}

const CAT_TITLE_MAP: Record<"boarding" | "management" | "engineering", string> = {
  boarding: "Boarding Schools",
  engineering: "Engineering Colleges",
  management: "Management Colleges",
};

export interface StateCategoryListingProps {
  stateSlug: string;
  citySlug?: string;
  forcedCategory?: "boarding" | "management" | "engineering";
  initialInstitutions?: Institution[];
  initialTotalCount?: number;
  initialCategoryCounts?: CategoryCounts;
  lockSeoMeta?: boolean;
  forcedLocationTitle?: string;
  forcedBoardLabel?: string;
  forcedBoardSlug?: string;
  initialCityFilters?: string[];
  initialBoardFilters?: string[];
}

// PES_BOARD_ALIAS_AND_HEADING_V13
function normalizeBoardKey(val: string): string {
  const s = (val || "").trim().toLowerCase();
  if (s === "igcse" || s === "cambridge" || s === "cambridge (igcse)" || s === "caie") return "igcse";
  if (s === "icse" || s === "cisce" || s === "isc" || s === "icse/isc") return "icse";
  if (s === "state board" || s === "state-board" || s === "state") return "state-board";
  if (s.startsWith("ib")) return "ib";
  return s;
}

function matchesBoardFilter(instBoardStr: string, selectedBoard: string): boolean {
  const target = normalizeBoardKey(selectedBoard);
  const parts = (instBoardStr || "")
    .split(/[/,|]+/)
    .map((p) => normalizeBoardKey(p))
    .filter(Boolean);
  if (parts.includes(target)) return true;
  const hay = (instBoardStr || "").toLowerCase();
  const needle = (selectedBoard || "").trim().toLowerCase();
  return Boolean(needle && (hay.includes(needle) || (target === "igcse" && hay.includes("cambridge"))));
}

export function StateCategoryListingClient({
  stateSlug: rawStateSlug,
  citySlug,
  forcedCategory,
  initialInstitutions,
  initialTotalCount,
  initialCategoryCounts,
  lockSeoMeta = false,
  forcedLocationTitle,
  forcedBoardLabel,
  forcedBoardSlug,
  initialCityFilters,
  initialBoardFilters,
}: StateCategoryListingProps) {
  const router = useRouter();
  const { cms } = useHomepageCms();
  const listingCta = cms.listingCta;
  const stateSlug = rawStateSlug || "maharashtra";
  const isAllIndia = stateSlug === "india" || stateSlug === "all-india";
  const stateMeta = useMemo(() => getStateMetadata(isAllIndia ? "maharashtra" : stateSlug), [isAllIndia, stateSlug]);
  const stateTitle = isAllIndia ? "India" : stateMeta.title;

  const cityMeta = useMemo(() => {
    if (!citySlug) return null;
    const norm = citySlug.toLowerCase();
    return (
      stateMeta.cities.find((c) => c.slug.toLowerCase() === norm || c.name.toLowerCase() === norm) || {
        name: norm.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
        slug: norm,
        count: "",
        icon: "location_city",
      }
    );
  }, [citySlug, stateMeta.cities]);

  const locationTitle = forcedLocationTitle || (cityMeta ? (isAllIndia ? cityMeta.name : `${cityMeta.name}, ${stateTitle}`) : stateTitle);

  const [activeCategory, setActiveCategory] = useState<"boarding" | "management" | "engineering">(
    forcedCategory || "boarding"
  );
  const activeCityName = cityMeta ? (forcedLocationTitle && isAllIndia ? forcedLocationTitle : cityMeta.name) : "";
  const activeHelpline = cms.categoryHelplines?.[activeCategory] || DEFAULT_CATEGORY_HELPLINES[activeCategory];
  const listingEditorialCfg = cms.listingEditorial;
  const activeIntroHtml =
    listingEditorialCfg?.introByCategory?.[activeCategory] || DEFAULT_LISTING_INTRO_HTML[activeCategory];
  const activeBelowHighlightsHtml =
    listingEditorialCfg?.highlightsBelowByCategory?.[activeCategory] || DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML[activeCategory];
  const [showFullHeroDesc, setShowFullHeroDesc] = useState(false);
  const [showFullAboutDesc, setShowFullAboutDesc] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [landingOverride, setLandingOverride] = useState<{
    h1?: string;
    introText?: string;
    overviewText?: string;
    whyPopularText?: string;
    admissionProcessText?: string;
    howToChooseText?: string;
    bottomText?: string;
    customFaqs?: Array<{ q: string; a: string }>;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const apiBase = API_URL;
    let active = true;
    fetch(`${apiBase}/landing-page/?path=${encodeURIComponent(window.location.pathname)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.found) {
          setLandingOverride(data);
          const keepLegacy = lockSeoMeta || isLegacySeoPath(window.location.pathname);
          if (!keepLegacy && data.metaTitle) document.title = data.metaTitle;
          if (!keepLegacy && data.metaDescription) {
            let meta = document.querySelector('meta[name="description"]');
            if (!meta) {
              meta = document.createElement("meta");
              meta.setAttribute("name", "description");
              document.head.appendChild(meta);
            }
            meta.setAttribute("content", data.metaDescription);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeCategory, stateTitle]);

  const [counsellingForm, setCounsellingForm] = useState({ name: "", phone: "", email: "" });
  const [counsellingStatus, setCounsellingStatus] = useState("");
  const [counsellingSaving, setCounsellingSaving] = useState(false);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<number, boolean>>({});
  const [locFilterQuery, setLocFilterQuery] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [institutions, setInstitutions] = useState<Institution[]>(initialInstitutions || []);
  const [totalCount, setTotalCount] = useState<number>(
    typeof initialTotalCount === "number" && initialTotalCount > 0
      ? initialTotalCount
      : (initialInstitutions?.length || 0)
  );
  const [categoryCounts, setCategoryCounts] = useState<CategoryCounts>(
    initialCategoryCounts || { boarding: 0, management: 0, engineering: 0 }
  );
  const [countsLoading, setCountsLoading] = useState<boolean>(
    !(
      initialCategoryCounts &&
      (initialCategoryCounts.boarding > 0 ||
        initialCategoryCounts.management > 0 ||
        initialCategoryCounts.engineering > 0)
    )
  );
  const [facets, setFacets] = useState<ListingFacets | null>(null);
  const [loading, setLoading] = useState<boolean>(!(initialInstitutions && initialInstitutions.length > 0));
  const [loadError, setLoadError] = useState<boolean>(false);
  const [retryNonce, setRetryNonce] = useState<number>(0);

  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  // Common Filters
  const [selectedCities, setSelectedCities] = useState<string[]>(initialCityFilters && initialCityFilters.length > 0 ? initialCityFilters : cityMeta ? [cityMeta.name] : []);
  const [selectedOwnership, setSelectedOwnership] = useState<string[]>([]);
  const [minFee, setMinFee] = useState<string>("");
  const [maxFee, setMaxFee] = useState<string>("");
  const [minRating, setMinRating] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recommended");

  // Boarding-specific Filters
  const [selectedBoards, setSelectedBoards] = useState<string[]>(initialBoardFilters && initialBoardFilters.length > 0 ? initialBoardFilters : []);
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

  const hasHydratedInitialRef = useRef<boolean>(
    Boolean(initialInstitutions && initialInstitutions.length > 0 && (initialTotalCount || 0) > 0)
  );

  // Sync selected category from URL ?category= or cookie preference, and save visited state
  useEffect(() => {
    const paramsObj = new URLSearchParams(window.location.search);
    const urlCat = paramsObj.get("category")?.toLowerCase();
    const pref = readPreference();

    let resolvedCat: "boarding" | "management" | "engineering" = forcedCategory || "boarding";
    if (!forcedCategory) {
      if (urlCat === "engineering" || urlCat === "management" || urlCat === "boarding") {
        resolvedCat = urlCat;
      } else if (pref?.category?.toLowerCase().includes("engineering")) {
        resolvedCat = "engineering";
      } else if (pref?.category?.toLowerCase().includes("management")) {
        resolvedCat = "management";
      }
    }
    setActiveCategory(resolvedCat);

    const labelMap: Record<"boarding" | "management" | "engineering", CategoryLabel> = {
      boarding: "Boarding Schools",
      management: "Management (MBA)",
      engineering: "Engineering (B.Tech)",
    };
    const urlBoard = paramsObj.get("board");
    const urlGender = paramsObj.get("gender");
    const urlCourse = paramsObj.get("course");
    const urlMinFee = paramsObj.get("minFee");
    const urlMaxFee = paramsObj.get("maxFee");
    const urlQ = paramsObj.get("q");
    if (urlBoard && !initialBoardFilters?.length) setSelectedBoards([urlBoard]);
    if (urlGender) setSelectedGenders([urlGender]);
    if (urlCourse) setSelectedCourses([urlCourse]);
    if (urlMinFee !== null) setMinFee(urlMinFee);
    if (urlMaxFee !== null) setMaxFee(urlMaxFee);
    if (urlQ) setSearchQuery(urlQ);

    savePreference({
      category: labelMap[resolvedCat],
      location: stateTitle,
      kind: "state",
    });
  }, [stateTitle, forcedCategory]);

  // 1) Fast parallel category counts (Boarding / Management / Engineering) — ~0.4s, NEVER 0!
  useEffect(() => {
    let alive = true;
    const hasAllInitial = Boolean(
      initialCategoryCounts &&
        initialCategoryCounts.boarding > 0 &&
        initialCategoryCounts.management > 0 &&
        initialCategoryCounts.engineering > 0
    );
    if (hasAllInitial && retryNonce === 0) {
      setCategoryCounts(initialCategoryCounts!);
      setCountsLoading(false);
      return;
    }
    setCountsLoading(true);
    fetchCategoryCounts(isAllIndia ? undefined : stateTitle)
      .then((counts) => {
        if (!alive) return;
        setCategoryCounts((prev) => ({
          boarding: counts.boarding || prev.boarding,
          management: counts.management || prev.management,
          engineering: counts.engineering || prev.engineering,
        }));
      })
      .finally(() => {
        if (alive) setCountsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [stateTitle, isAllIndia, initialCategoryCounts, retryNonce]);

  // 2) Fast sidebar & city cluster facets for active category — ~0.4s
  // PES_FACET_FALLBACK_COUNTS_V13B
  const selectedBoardsCsv = activeCategory === "boarding" ? selectedBoards.join(",") : "";
  useEffect(() => {
    let alive = true;
    fetchListingFacets(
      activeCategory,
      isAllIndia ? undefined : stateTitle,
      selectedBoardsCsv || undefined
    ).then((f) => {
      if (alive && f) setFacets(f);
    });
    return () => {
      alive = false;
    };
  }, [activeCategory, stateTitle, isAllIndia, selectedBoardsCsv]);

  const hasAnyServerFilter =
    Boolean(searchQuery.trim()) ||
    selectedCities.length > 0 ||
    selectedOwnership.length > 0 ||
    Boolean(minFee.trim()) ||
    Boolean(maxFee.trim()) ||
    minRating > 0 ||
    sortBy !== "recommended" ||
    selectedBoards.length > 0 ||
    selectedGenders.length > 0 ||
    selectedBoardingTypes.length > 0 ||
    selectedInstituteTypes.length > 0 ||
    selectedBranches.length > 0 ||
    selectedSpecializations.length > 0 ||
    selectedCourses.length > 0 ||
    selectedExams.length > 0;

  // Reset to page 1 when filters/search/sort/category change
  const filterKey = JSON.stringify([
    activeCategory,
    stateTitle,
    searchQuery.trim(),
    selectedCities,
    selectedOwnership,
    minFee,
    maxFee,
    minRating,
    sortBy,
    selectedBoards,
    selectedGenders,
    selectedBoardingTypes,
    selectedInstituteTypes,
    selectedBranches,
    selectedSpecializations,
    selectedCourses,
    selectedExams,
  ]);
  const prevFilterKeyRef = useRef<string>(filterKey);
  useEffect(() => {
    if (prevFilterKeyRef.current !== filterKey) {
      prevFilterKeyRef.current = filterKey;
      setCurrentPage(1);
    }
  }, [filterKey]);

  // 3) Fast server-paginated fetch for active category (page_size=20, ~0.45s, auto-retry)
  useEffect(() => {
    let alive = true;

    // Skip duplicate network fetch on initial SSR-hydrated first paint
    if (
      hasHydratedInitialRef.current &&
      currentPage === 1 &&
      retryNonce === 0 &&
      activeCategory === (forcedCategory || "boarding")
    ) {
      hasHydratedInitialRef.current = false;
      setLoading(false);
      return;
    }

    const delayMs = searchQuery.trim() || minFee || maxFee ? 260 : 0;
    const timer = setTimeout(async () => {
      if (!alive) return;
      setLoading(true);
      setLoadError(false);

      const courseCombined = [...selectedCourses, ...selectedSpecializations, ...selectedBranches]
        .filter(Boolean)
        .join(",");

      const res = await fetchPagedInstitutions({
        category: activeCategory,
        state: isAllIndia ? undefined : stateTitle,
        city: selectedCities.join(","),
        search: searchQuery.trim(),
        ownership: selectedOwnership.join(","),
        board: selectedBoards.join(","),
        gender: selectedGenders.join(","),
        boardingType: selectedBoardingTypes.join(","),
        instituteType: selectedInstituteTypes.join(","),
        exam: selectedExams.join(","),
        course: courseCombined,
        minFee: minFee.trim(),
        maxFee: maxFee.trim(),
        minRating,
        sortBy,
        page: currentPage,
        pageSize: PAGE_SIZE,
      });

      if (!alive) return;

      if (res.ok) {
        setInstitutions(res.items);
        setTotalCount(res.totalCount);
        setLoadError(false);
        if (!hasAnyServerFilter && res.totalCount > 0) {
          setCategoryCounts((prev) => ({ ...prev, [activeCategory]: res.totalCount }));
        }
      } else {
        setLoadError(true);
        // Local emergency fallback only when server is unreachable and we have nothing yet
        if (institutions.length === 0) {
          const localFallback = INSTITUTIONS_DATA.filter(
            (i) =>
              (isAllIndia || i.state.toLowerCase() === stateTitle.toLowerCase()) &&
              (i.category === activeCategory || (i.streams || []).some((s) => s.toLowerCase() === activeCategory))
          );
          if (localFallback.length > 0) {
            setInstitutions(localFallback);
            setTotalCount(localFallback.length);
          }
        }
      }
      setLoading(false);
    }, delayMs);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, currentPage, retryNonce, isAllIndia, stateTitle, activeCategory]);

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
    setCurrentPage(1);
  };

  const handleCategoryChange = (catId: "boarding" | "management" | "engineering") => {
    setActiveCategory(catId);
    setCurrentPage(1);
    const targetRoute = cityMeta
      ? buildCategoryLocationUrl(catId, "city", cityMeta.slug)
      : isAllIndia
        ? `/${CAT_ROUTE_MAP[catId]}`
        : buildCategoryLocationUrl(catId, "state", stateSlug);
    router.push(targetRoute);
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

    const labelMap: Record<"boarding" | "management" | "engineering", CategoryLabel> = {
      boarding: "Boarding Schools",
      management: "Management (MBA)",
      engineering: "Engineering (B.Tech)",
    };

    savePreference({
      category: labelMap[catId],
      location: stateTitle,
      kind: "state",
    });
  };

  const matchesCategory = (inst: Institution, cat: "boarding" | "management" | "engineering") =>
    inst.category === cat || (inst.streams || []).some((s) => s.toLowerCase() === cat);

  const categoryInstitutions = useMemo(
    () => institutions.filter((inst) => matchesCategory(inst, activeCategory)),
    [institutions, activeCategory]
  );

  // Real dynamic counts computed from full-DB /facets/ API with loaded-page fallback
  const actualCities = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    for (const inst of categoryInstitutions) {
      const name = (inst.city || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const prev = map.get(key);
      if (prev) prev.count += 1;
      else map.set(key, { name, count: 1 });
    }
    if (facets && facets.cities.length > 0) {
      const hasServerCounts = facets.cities.some((c) => c.count > 0);
      if (hasServerCounts) {
        return facets.cities
          .filter((c) => c.count > 0 || selectedCities.some((sc) => sc.toLowerCase() === c.name.toLowerCase()))
          .slice(0, 60);
      }
      // Server returned names without counts -> merge loaded counts so checkboxes don't all show 0
      const merged = facets.cities.map((c) => ({
        name: c.name,
        count: map.get(c.name.toLowerCase())?.count || 0,
      }));
      return merged
        .filter((c) => c.count > 0 || map.size === 0 || selectedCities.some((sc) => sc.toLowerCase() === c.name.toLowerCase()))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 60);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [facets, categoryInstitutions, selectedCities]);

  const countValues = (extractor: (inst: Institution) => string[]) => {
    const map = new Map<string, { label: string; count: number }>();
    for (const inst of categoryInstitutions) {
      const seenForInst = new Set<string>();
      for (const raw of extractor(inst)) {
        const label = (raw || "").trim();
        if (!label) continue;
        const key = label.toLowerCase();
        if (seenForInst.has(key)) continue;
        seenForInst.add(key);
        const prev = map.get(key);
        if (prev) prev.count += 1;
        else map.set(key, { label, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  };

  const mergeLabelFacets = (
    serverList: { label: string; count: number }[] | undefined,
    fallbackList: { label: string; count: number }[],
    splitSlash = false
  ) => {
    if (serverList && serverList.length > 0) {
      if (serverList.some((x) => x.count > 0)) return serverList;
      // Backend sent names with 0 count -> fill counts from loaded results
      const fbMap = new Map<string, number>();
      for (const item of fallbackList) {
        const parts = splitSlash ? item.label.split(/[/,|]+/) : [item.label];
        for (const p of parts) {
          const k = p.trim().toLowerCase();
          if (k) fbMap.set(k, (fbMap.get(k) || 0) + item.count);
        }
      }
      return serverList
        .map((x) => ({
          label: x.label,
          count: fbMap.get(x.label.trim().toLowerCase()) || 0,
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    }
    return fallbackList;
  };
  const actualOwnerships = useMemo(
    () => mergeLabelFacets(facets?.ownerships, countValues((i) => [i.ownership])),
    [facets, categoryInstitutions]
  );
  const actualInstituteTypes = useMemo(
    () => mergeLabelFacets(facets?.instituteTypes, countValues((i) => [i.instituteType])),
    [facets, categoryInstitutions]
  );
  const actualExams = useMemo(
    () => mergeLabelFacets(facets?.exams, countValues((i) => i.courses.flatMap((c) => c.examsAccepted || []))),
    [facets, categoryInstitutions]
  );
  const actualCoursesOrBranches = useMemo(
    () =>
      countValues((i) =>
        i.courses.flatMap((c) => [c.degree, c.branchOrSpecialization].filter(Boolean) as string[])
      ).slice(0, 14),
    [categoryInstitutions]
  );
  const actualBoards = useMemo(
    () => mergeLabelFacets(facets?.boards, countValues((i) => (i.boardingDetails?.board ? i.boardingDetails.board.split(/[/,|]+/).map((s) => s.trim()) : [])), true),
    [facets, categoryInstitutions]
  );
  const actualBoardingTypes = useMemo(
    () => mergeLabelFacets(facets?.boardingTypes, countValues((i) => (i.boardingDetails?.boardingType ? [i.boardingDetails.boardingType] : []))),
    [facets, categoryInstitutions]
  );
  const actualGenders = useMemo(
    () => mergeLabelFacets(facets?.genders, countValues((i) => (i.boardingDetails?.gender ? [i.boardingDetails.gender] : []))),
    [facets, categoryInstitutions]
  );
  const actualFacilities = useMemo(
    () => countValues((i) => i.facilities || []).slice(0, 10),
    [categoryInstitutions]
  );

  const filteredInstitutions = useMemo(() => {
    return institutions
      .filter((inst) => {
        if (!matchesCategory(inst, activeCategory)) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const match =
            inst.name.toLowerCase().includes(q) ||
            inst.city.toLowerCase().includes(q) ||
            inst.instituteType.toLowerCase().includes(q) ||
            inst.courses.some((c) => c.branchOrSpecialization.toLowerCase().includes(q));
          if (!match) return false;
        }

        if (selectedCities.length > 0 && !selectedCities.some((c) => {
          const sc = c.toLowerCase().trim();
          const ic = (inst.city || "").toLowerCase().trim();
          if (sc === ic) return true;
          if ((sc === "tirupur" && ic === "tiruppur") || (sc === "tiruppur" && ic === "tirupur")) return true;
          if ((sc === "bangalore" && ic === "bengaluru") || (sc === "bengaluru" && ic === "bangalore")) return true;
          if ((sc === "new delhi" && ic === "delhi") || (sc === "delhi" && ic === "new delhi")) return true;
          if ((sc === "bhubaneshwar" && ic === "bhubaneswar") || (sc === "bhubaneswar" && ic === "bhubaneshwar")) return true;
          if ((sc === "gurgaon" && ic === "gurugram") || (sc === "gurugram" && ic === "gurgaon")) return true;
          if ((sc === "trichy" && ic === "tiruchirappalli") || (sc === "tiruchirappalli" && ic === "trichy")) return true;
          return false;
        })) return false;
        if (selectedOwnership.length > 0 && !selectedOwnership.some((o) => inst.ownership.toLowerCase().includes(o.toLowerCase()) || o.toLowerCase().includes(inst.ownership.toLowerCase()))) return false;
        if (minRating > 0 && inst.rating < minRating) return false;

        const minAnnualFee = inst.courses.length ? Math.min(...inst.courses.map((c) => c.annualFee)) : 0;
        if (minFee && minAnnualFee < parseInt(minFee)) return false;
        if (maxFee && minAnnualFee > parseInt(maxFee)) return false;

        // Category-specific checks
        if (activeCategory === "boarding") {
          if (selectedBoards.length > 0 && inst.boardingDetails && !selectedBoards.some((b) => matchesBoardFilter(inst.boardingDetails!.board, b))) return false;
          if (selectedGenders.length > 0 && inst.boardingDetails && !selectedGenders.some((g) => inst.boardingDetails!.gender.toLowerCase() === g.toLowerCase())) return false;
          if (selectedBoardingTypes.length > 0 && inst.boardingDetails && !selectedBoardingTypes.some((bt) => inst.boardingDetails!.boardingType.toLowerCase() === bt.toLowerCase())) return false;
          if (selectedFacilities.length > 0 && !selectedFacilities.every((f) => inst.facilities.includes(f))) return false;
        }

        if (activeCategory === "management") {
          if (selectedInstituteTypes.length > 0 && !selectedInstituteTypes.includes(inst.instituteType)) return false;
          if (selectedCourses.length > 0 && !inst.courses.some((c) => selectedCourses.includes(c.degree))) return false;
          if (selectedSpecializations.length > 0 && !inst.courses.some((c) => selectedSpecializations.some((sp) => c.branchOrSpecialization.toLowerCase().includes(sp.toLowerCase()) || c.degree.toLowerCase().includes(sp.toLowerCase())))) return false;
          if (selectedExams.length > 0 && !inst.courses.some((c) => selectedExams.some((e) => c.examsAccepted.includes(e)))) return false;
          if (minCtc) {
            const best = Math.max(...inst.courses.map((c) => c.avgPackage || 0));
            if (best < parseFloat(minCtc)) return false;
          }
        }

        if (activeCategory === "engineering") {
          if (selectedInstituteTypes.length > 0 && !selectedInstituteTypes.includes(inst.instituteType)) return false;
          if (selectedBranches.length > 0 && !inst.courses.some((c) => selectedBranches.some((b) => c.branchOrSpecialization.toLowerCase().includes(b.toLowerCase()) || c.degree.toLowerCase().includes(b.toLowerCase())))) return false;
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

  const hasClientOnlyExtraFilter =
    selectedFacilities.length > 0 || Boolean(minCtc) || (minRating > 0 && filteredInstitutions.length < institutions.length);
  const displayTotalCount = hasClientOnlyExtraFilter
    ? filteredInstitutions.length
    : Math.max(totalCount, filteredInstitutions.length);

  const categories = [
    {
      id: "boarding",
      label: "Boarding Schools",
      count: categoryCounts.boarding || (activeCategory === "boarding" ? displayTotalCount : 0),
      icon: "school",
    },
    {
      id: "management",
      label: "Management Colleges",
      count: categoryCounts.management || (activeCategory === "management" ? displayTotalCount : 0),
      icon: "business_center",
    },
    {
      id: "engineering",
      label: "Engineering Colleges",
      count: categoryCounts.engineering || (activeCategory === "engineering" ? displayTotalCount : 0),
      icon: "memory",
    },
  ] as const;

  const totalPages = Math.max(1, Math.ceil(displayTotalCount / PAGE_SIZE));
  // Institutions are already server-paginated per page (20 per page)
  const paginatedInstitutions = filteredInstitutions;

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

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    if (lockSeoMeta || isLegacySeoPath(window.location.pathname)) return;
    const catSlug = activeCategory === "boarding" ? "Boarding Schools" : activeCategory === "engineering" ? "Engineering Colleges" : "Management Colleges";
    document.title = activeCategory === "boarding"
      ? `Best ${catSlug} in ${locationTitle} for 2027-28 Session | ProEduServ.com | Latest Update`
      : activeCategory === "engineering"
      ? `Top Engineering Colleges in ${locationTitle} for 2027-28: Rankings, Fees and Stress-Free Admission at B.Tech in ${locationTitle}`
      : `MBA/PGDM in ${locationTitle} for 2027-28 Session: Inside Life, Location & Tech at Management Colleges in ${locationTitle}`;
  }, [activeCategory, locationTitle, lockSeoMeta]);

  return (
    <div className="flex flex-col w-full pb-20">
      <JsonLd
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: CAT_TITLE_MAP[activeCategory], url: `/${CAT_ROUTE_MAP[activeCategory]}` },
          ...(locationTitle && locationTitle !== "India"
            ? [{ name: locationTitle, url: `/${CAT_ROUTE_MAP[activeCategory]}/${stateSlug}${citySlug ? `/${citySlug}` : ""}` }]
            : []),
        ]}
        organization={{
          type: activeCategory === "boarding" ? "School" : "CollegeOrUniversity",
          name: `Best ${CAT_TITLE_MAP[activeCategory]} in ${locationTitle}`,
          url: `/${CAT_ROUTE_MAP[activeCategory]}${stateSlug && stateSlug !== "india" ? `/${stateSlug}` : ""}${citySlug ? `/${citySlug}` : ""}`,
          description: `Compare top-rated ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle} with verified fees, rankings, facilities, and parent reviews.`,
          addressLocality: citySlug ? locationTitle : "",
          addressRegion: stateSlug && stateSlug !== "india" ? locationTitle : "India",
          rating: 4.7,
          reviewCount: Math.max(filteredInstitutions.length * 12, 120),
          lowPrice: filteredInstitutions[0]?.courses?.[0]?.annualFee || undefined,
          priceRange: filteredInstitutions[0]?.courses?.[0]?.annualFee
            ? `₹${Number(filteredInstitutions[0].courses[0].annualFee).toLocaleString("en-IN")}+`
            : undefined,
        }}
        items={filteredInstitutions.slice(0, 10).map((inst: Institution) => ({
          name: inst.name,
          url: inst.slug
            ? inst.category === "boarding"
              ? buildBoardingDetailPath(inst)
              : buildCollegeDetailPath(inst)
            : `/${CAT_ROUTE_MAP[activeCategory]}`,
          description: inst.shortDescription || `${inst.name}, ${inst.city}, ${inst.state}`,
          image: inst.image,
          rating: inst.rating || 4.5,
          reviewCount: inst.reviewsCount || 15,
          priceRange: inst.courses?.[0]?.annualFee
            ? `₹${Number(inst.courses[0].annualFee).toLocaleString("en-IN")}`
            : undefined,
          addressLocality: inst.city,
          addressRegion: inst.state,
        }))}
        faqs={[
          ...(Array.isArray(landingOverride?.customFaqs)
            ? landingOverride.customFaqs.map((x) => ({ question: x.q, answer: x.a }))
            : []),
          {
            question: `How do I shortlist the best ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle}?`,
            answer: `Compare tuition fees, board/exam cutoffs, ownership, and reviews for top ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle} using ProEduServ filters.`,
          },
          {
            question: `What is the typical annual fee for ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${stateTitle}?`,
            answer: `Across ${stateTitle}, annual fees typically fall within ${stateMeta.feeRange} depending on government, autonomous, or private status.`,
          },
          {
            question: `Which entrance exams or boards are accepted in ${locationTitle}?`,
            answer:
              activeCategory === "boarding"
                ? `Boarding schools in ${locationTitle} follow CBSE, ICSE/ISC, IB, or Cambridge curricula with campus admission assessments.`
                : activeCategory === "management"
                ? `Management colleges in ${locationTitle} accept CAT, XAT, SNAP, NMAT, CMAT, and state MBA CET scores.`
                : `Engineering colleges in ${locationTitle} accept JEE Main, JEE Advanced, GATE, and state engineering CET exams.`,
          },
          {
            question: `Which top cities in ${stateTitle} have the best ${CAT_TITLE_MAP[activeCategory].toLowerCase()}?`,
            answer: `Major admission hubs in ${stateTitle} offer verified residential and day campuses with diverse fee brackets and strong academic records.`,
          },
          {
            question: `Are hostel and residential facilities available in ${locationTitle}?`,
            answer: `Yes, most leading institutes in ${locationTitle} provide dedicated student hostel blocks, dining halls, medical care, and library access.`,
          },
          {
            question: `Can parents or students get free admission counselling in ${locationTitle}?`,
            answer: `Yes, ProEduServ Advisors provide free 1-on-1 shortlisting, verified fee breakdowns, and application support in ${locationTitle}.`,
          },
          {
            question: `Are scholarships or fee concessions available at ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle}?`,
            answer: `Yes, many verified institutions in ${locationTitle} offer merit scholarships, government category waivers, or sibling concessions based on eligibility.`,
          },
          {
            question: `How can I compare multiple ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle} side by side?`,
            answer: `Use ProEduServ's Compare tool to evaluate annual fees, rankings, facilities, and reviews for top ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle}.`,
          },
          {
            question: `When do admissions open for ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${stateTitle}?`,
            answer: `Admissions in ${stateTitle} generally run ahead of each academic cycle; submit an enquiry on any profile to get exact registration deadlines and seat availability.`,
          },
          {
            question: `Are campus visits and parent/student reviews verified on ProEduServ?`,
            answer: `Yes, ProEduServ coordinates verified campus visits and moderates parent, student, and alumni reviews before publishing.`,
          },
        ]}
      />

      {/* FULL-WIDTH ANIMATED HERO BANNER */}
      <section
        className="relative w-full overflow-hidden text-center text-white mb-10 pt-10 md:pt-14"
        style={{
          background:
            "radial-gradient(50% 38% at 50% -6%, rgba(255,130,90,0.4), transparent 70%), linear-gradient(180deg, #12061f 0%, #2a0f6b 28%, #4a22b6 56%, #8f6ef2 75%, #cfc0fb 90%, #f7f2ff 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-[12%] w-px bg-gradient-to-b from-transparent via-white/30 to-transparent animate-pulse pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-white/25 to-transparent animate-pulse pointer-events-none"
          style={{ animationDelay: "1.5s" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-[88%] w-px bg-gradient-to-b from-transparent via-white/30 to-transparent animate-pulse pointer-events-none"
          style={{ animationDelay: "3s" }}
        />

        <svg
          aria-hidden="true"
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            WebkitMaskImage: "linear-gradient(90deg, #000 0, #000 26%, transparent 46%, transparent 54%, #000 74%, #000 100%)",
            maskImage: "linear-gradient(90deg, #000 0, #000 26%, transparent 46%, transparent 54%, #000 74%, #000 100%)",
          }}
        >
          {[0, 1].map((side) => {
            const cx = side ? 1450 : -10;
            return [150, 240, 330, 420, 500].map((r, i) => (
              <React.Fragment key={`${side}-${r}`}>
                <circle
                  cx={cx}
                  cy={380}
                  r={r}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="1"
                />
                <circle
                  cx={cx}
                  cy={380}
                  r={r}
                  fill="none"
                  stroke={i % 2 ? "#c9b6ff" : "#ffa66b"}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={`${9 + i * 2} ${91 - i * 2}`}
                  className="animate-spin"
                  style={{
                    transformOrigin: `${cx}px 380px`,
                    animationDuration: `${34 + i * 12}s`,
                    animationDirection: (i + side) % 2 ? "reverse" : "normal",
                    filter: "drop-shadow(0 0 5px rgba(255,140,80,0.8))",
                  }}
                />
              </React.Fragment>
            ));
          })}
        </svg>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pb-10 flex flex-col items-center gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#cdbff0]"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <span className="text-[#ff7a2f]">/</span>
            <Link href={`/${CAT_ROUTE_MAP[activeCategory]}`} className="hover:text-white transition-colors">
              {CAT_TITLE_MAP[activeCategory]}
            </Link>
            {forcedBoardLabel && forcedBoardSlug && (
              <>
                <span className="text-[#ff7a2f]">/</span>
                <Link
                  href={`/affilated/${forcedBoardSlug}/${citySlug ? "city" : "state"}`}
                  className="hover:text-white transition-colors"
                >
                  {forcedBoardLabel} Boarding Schools
                </Link>
              </>
            )}
            <span className="text-[#ff7a2f]">/</span>
            {cityMeta ? (
              <>
                {!forcedBoardLabel && (
                  <>
                    <Link href={isAllIndia ? `/${CAT_ROUTE_MAP[activeCategory]}` : buildCategoryLocationUrl(activeCategory, "state", stateSlug)} className="hover:text-white transition-colors">
                      {stateTitle}
                    </Link>
                    <span className="text-[#ff7a2f]">/</span>
                  </>
                )}
                <span className="text-white font-bold">
                  {forcedBoardLabel ? `Best ${forcedBoardLabel} Boarding Schools in ${locationTitle}` : cityMeta.name}
                </span>
              </>
            ) : (
              <span className="text-white font-bold">
                {forcedBoardLabel ? `Best ${forcedBoardLabel} Boarding Schools in ${locationTitle}` : stateTitle}
              </span>
            )}
          </nav>

          <div className="lg:hidden flex justify-start w-full mb-2">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Back"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg leading-none">arrow_back</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-2.5 border border-white/20 bg-white/5 backdrop-blur-sm px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffa66b]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ff7a2f] animate-ping" />
            <span>{isAllIndia ? `${locationTitle} • Admissions 2027-28` : stateMeta.regionTag}</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl lg:text-[68px] text-white font-extrabold tracking-tight leading-[1.04] mt-2 animate-fade-in-up">
            {landingOverride?.h1 ? (
              landingOverride.h1
            ) : (
              <>
                Best {forcedBoardLabel && activeCategory === "boarding" ? `${forcedBoardLabel} ` : ""}{CAT_TITLE_MAP[activeCategory]} in{" "}
                <span className="block sm:inline">{locationTitle}</span>
              </>
            )}
            <span className="inline-block w-[0.16em] h-[0.16em] bg-[#ff7a2f] ml-1.5 align-baseline animate-pulse" />
          </h1>

          {(() => {
            const introText =
              landingOverride?.introText ||
              (activeCategory === "boarding"
                ? `Discover verified residential and day-cum-boarding schools in ${locationTitle} offering CBSE, ICSE/ISC, IB, and Cambridge curricula. Compare audited annual boarding fees, hostel pastoral care, campus facilities, student-teacher ratios, and admission timelines to choose the ideal academic environment for your child.`
                : activeCategory === "management"
                ? `Explore top-ranked MBA, PGDM, and executive management institutes in ${locationTitle}. Compare NAAC & NIRF accredited B-Schools by CAT, XAT, SNAP & CMAT cutoffs, audited total course fees, median and highest placement packages, and verified recruiter networks.`
                : `Browse premier engineering and technology institutes in ${locationTitle} offering B.Tech, B.E., and M.Tech programmes. Evaluate autonomous and university-affiliated campuses across JEE Main & state CET cutoffs, annual tuition fees, laboratory infrastructure, and placement outcomes.`);
            const shortIntro = introText.length > 175 ? `${introText.slice(0, 175).trim()}…` : introText;
            return (
              <div className="max-w-2xl mx-auto space-y-2">
                <p className="text-sm sm:text-base text-[#e6dcfb] leading-relaxed">
                  {showFullHeroDesc ? introText : shortIntro}
                </p>
                {introText.length > 175 && (
                  <button
                    type="button"
                    onClick={() => setShowFullHeroDesc((v) => !v)}
                    className="text-xs font-bold text-[#ffa66b] hover:underline cursor-pointer"
                  >
                    {showFullHeroDesc ? "Show Less ▴" : "Read More ▾"}
                  </button>
                )}
              </div>
            );
          })()}
        </div>

        <div className="relative z-10 w-full border-t border-white/25">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-2 sm:grid-cols-4">
            <div className="py-6 px-3 text-[#1c0d3d]">
              <strong className="block font-extrabold text-2xl sm:text-4xl tracking-tight">
                {countsLoading && categories[0].count === 0 ? "…" : categories[0].count.toLocaleString("en-IN")}
              </strong>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a3a78]">
                Boarding Schools
              </span>
            </div>
            <div className="py-6 px-3 text-[#1c0d3d] sm:border-l border-purple-900/15">
              <strong className="block font-extrabold text-2xl sm:text-4xl tracking-tight">
                {countsLoading && categories[1].count === 0 ? "…" : categories[1].count.toLocaleString("en-IN")}
              </strong>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a3a78]">
                Management Colleges
              </span>
            </div>
            <div className="py-6 px-3 text-[#1c0d3d] sm:border-l border-purple-900/15">
              <strong className="block font-extrabold text-2xl sm:text-4xl tracking-tight">
                {countsLoading && categories[2].count === 0 ? "…" : categories[2].count.toLocaleString("en-IN")}
              </strong>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a3a78]">
                Engineering Colleges
              </span>
            </div>
            <div className="py-6 px-3 text-[#1c0d3d] sm:border-l border-purple-900/15">
              <strong className="block font-extrabold text-2xl sm:text-4xl tracking-tight">
                {stateMeta.feeRange}
              </strong>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a3a78]">
                Annual Fee Range
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Listing Category Guide (Below Hero Section, Above Search Bar) */}
      {listingEditorialCfg?.introEnabled !== false && (
        <ListingEditorialBlock
          rawHtml={activeIntroHtml}
          variant="top"
          categoryTitle={CAT_TITLE_MAP[activeCategory]}
          locationTitle={locationTitle}
          stateTitle={stateTitle}
          cityName={activeCityName}
          isAllIndia={isAllIndia}
          helpline={activeHelpline}
          defaultExpanded={Boolean(listingEditorialCfg?.introDefaultExpanded)}
        />
      )}

      {/* Centered Search Bar with Live School & College Autocomplete */}
      <section className="max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 mb-8 relative z-30">
        <div className="w-full max-w-3xl mx-auto">
          <InstantSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search any school, college, branch or city across India..."
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("state-results")?.scrollIntoView({ behavior: "smooth" });
            }}
            rightSlot={
              <button
                type="submit"
                className="bg-primary-container hover:bg-primary text-on-primary font-semibold text-xs sm:text-sm px-6 py-3 rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer"
              >
                <span>Search</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            }
          />
        </div>
      </section>

      {/* Category Filter Tabs (Centered) */}
      <section className="max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 mb-10">
        <div className="flex items-center justify-center gap-3 overflow-x-auto pb-2 no-scrollbar">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-200 shadow-sm shrink-0 active:scale-95 cursor-pointer ${
                  isSelected
                    ? "bg-primary-container text-on-primary shadow-md"
                    : "bg-surface-container-lowest hover:bg-surface-container text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-sm leading-none">{cat.icon}</span>
                <span>
                  {cat.label} ({countsLoading && cat.count === 0 ? "…" : cat.count.toLocaleString("en-IN")})
                </span>
              </button>
            );
          })}
        </div>

        {/* Category-Wise Admission Helpline Strip (Updates Dynamically by Category) */}
        <div className="mt-4 max-w-4xl mx-auto rounded-2xl border border-orange-200/80 bg-gradient-to-r from-[#faf5ff] via-white to-orange-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <span className="w-8 h-8 rounded-full bg-orange-100 text-[#fc6a1f] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-base">call</span>
            </span>
            <div>
              <span className="font-bold text-primary block sm:inline">
                {activeHelpline.label}
              </span>
              <span className="text-on-surface-variant hidden sm:inline"> — </span>
              <span className="text-xs text-on-surface-variant">
                Free Counseling &amp; Admission Support for {CAT_TITLE_MAP[activeCategory]} in {locationTitle}
              </span>
            </div>
          </div>
          <a
            href={toTelHref(activeHelpline.phone)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#fc6a1f] hover:bg-[#e55a12] text-white px-4 py-2 text-xs font-bold shadow-sm transition shrink-0"
          >
            <span className="material-symbols-outlined text-sm">phone_in_talk</span>
            <span>Call {activeHelpline.phone}</span>
          </a>
        </div>
      </section>

      {/* Featured institutions of ALL categories */}
      <FeaturedCarousel
        manualItems={cms.featured.mode === "manual" && cms.featured.items?.length ? (cms.featured.items as any[]) : undefined}
        fallbackItems={cms.featured.items as any[]}
        label={cms.featured.label}
        heading={cms.featured.heading}
        size={cms.featured.cardSize || "normal"}
      />

      {/* Real Dynamic Cities Across THIS Selected State */}
      {actualCities.length > 0 && (
        <section className="max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 mb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-5 gap-2">
            <div>
              <span className="text-xs text-secondary tracking-wider uppercase font-bold">
                Campus Clusters
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-primary font-bold">
                Explore by City in {stateTitle}
              </h2>
            </div>
            <p className="text-xs text-on-surface-variant">
              Scroll horizontally to view all {actualCities.length} cities with {CAT_TITLE_MAP[activeCategory].toLowerCase()}
            </p>
          </div>
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2 scroll-smooth">
            {actualCities.map((city) => {
              const isCitySelected = selectedCities.some((c) => c.toLowerCase() === city.name.toLowerCase());
              return (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => toggleSelection(selectedCities, setSelectedCities, city.name)}
                  className={`hover-lift group text-left flex flex-col justify-between p-4 rounded-2xl transition-all duration-300 shadow-sm border min-w-[175px] shrink-0 cursor-pointer ${
                    isCitySelected
                      ? "bg-primary text-on-primary border-primary shadow-md"
                      : "bg-white hover:bg-surface-container-low border-primary-container/10 hover:border-primary-container/30"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-xs ${
                      isCitySelected ? "bg-white/20 text-white" : "bg-surface-container-low text-primary"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 21V9l6-4v16M10 21V3l10 6v12M2 21h20" />
                    </svg>
                  </div>
                  <div className="mt-4">
                    <h3 className={`font-bold text-sm line-clamp-1 ${isCitySelected ? "text-white" : "text-on-surface group-hover:text-primary"}`}>
                      {city.name}
                    </h3>
                    <p className={`text-xs mt-0.5 font-medium ${isCitySelected ? "text-white/80" : "text-on-surface-variant"}`}>
                      {city.count > 0 ? `${city.count} ${city.count === 1 ? "Institute" : "Institutes"}` : "Explore Campuses →"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Content: Category-Wise Dynamic Filter Sidebar + Listings */}
      <section id="state-results" className="max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8 items-start">
          {/* CATEGORY-WISE DYNAMIC FILTER SIDEBAR */}
          {mobileFiltersOpen && (
            <div
              className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs"
              onClick={() => setMobileFiltersOpen(false)}
            />
          )}
          <aside
            className={
              mobileFiltersOpen
                ? "fixed inset-y-0 left-0 z-50 w-[86vw] max-w-[340px] bg-surface-container-lowest p-5 shadow-2xl flex flex-col gap-5 overflow-y-auto animate-fadeIn lg:sticky lg:top-24 lg:max-h-[calc(100vh-110px)] lg:w-full lg:rounded-[20px] lg:p-6 lg:shadow-sm lg:border lg:border-primary-container/10"
                : "hidden lg:flex lg:sticky lg:top-24 lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto w-full bg-surface-container-lowest rounded-[20px] p-6 shadow-sm flex-col gap-5 border border-primary-container/10"
            }
          >
            <div className="flex items-center justify-between pb-3 border-b border-primary-container/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-xl leading-none">tune</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close Filters"
                  className="lg:hidden inline-flex h-7 w-7 items-center justify-center rounded-full bg-surface-container text-primary font-bold text-xs"
                >
                  ✕
                </button>
                <h3 className="font-serif text-lg font-bold text-primary">
                  {activeCategory === "boarding"
                    ? "Boarding Filters"
                    : activeCategory === "management"
                    ? "Management Filters"
                    : "Engineering Filters"}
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

            <div className="relative">
              <input
                type="text"
                value={locFilterQuery}
                onChange={(e) => setLocFilterQuery(e.target.value)}
                placeholder="Search state or city..."
                className="w-full text-xs bg-surface-container-low rounded-xl px-3 py-2.5 pl-9 border border-primary-container/15 focus:outline-none focus:border-primary text-on-surface"
              />
              <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-base text-outline">search</span>
            </div>

            {(() => {
              const stateBySlug = new Map<string, { slug: string; title: string; count: number }>();
              for (const [slug, meta] of Object.entries(STATE_DATA_MAP)) {
                stateBySlug.set(slug.toLowerCase(), { slug, title: meta.title, count: 0 });
              }
              for (const st of facets?.states || []) {
                const name = String(st.name || "").trim();
                if (!name) continue;
                const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                const existing = stateBySlug.get(slug);
                if (existing) {
                  existing.count = st.count || existing.count;
                } else {
                  stateBySlug.set(slug, { slug, title: name, count: st.count || 0 });
                }
              }
              const allStates = Array.from(stateBySlug.values()).sort((a, b) => {
                if (a.slug === stateSlug.toLowerCase()) return -1;
                if (b.slug === stateSlug.toLowerCase()) return 1;
                if (b.count !== a.count) return b.count - a.count;
                return a.title.localeCompare(b.title);
              });
              const q = locFilterQuery.trim().toLowerCase();
              const filteredStates = q
                ? allStates.filter((st) => st.title.toLowerCase().includes(q))
                : allStates;
              if (filteredStates.length === 0) return null;
              const expanded = Boolean(expandedGroups["states"]) || Boolean(q);
              const visibleStates = expanded ? filteredStates : filteredStates.slice(0, 8);
              return (
                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">State ({filteredStates.length})</label>
                  <div className="space-y-1.5 text-xs">
                    {visibleStates.map((st) => {
                      const isCurr = st.slug.toLowerCase() === stateSlug.toLowerCase();
                      return (
                        <label key={st.slug} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="radio"
                            name="sidebar-state"
                            checked={isCurr}
                            onChange={() => router.push(buildCategoryLocationUrl(activeCategory, "state", st.slug))}
                            className="h-4 w-4 accent-primary cursor-pointer"
                          />
                          <span className={`flex-1 ${isCurr ? "font-bold text-primary" : "text-on-surface-variant"}`}>
                            {st.title}
                          </span>
                          {st.count > 0 && <span className="text-[11px] text-outline">{st.count}</span>}
                        </label>
                      );
                    })}
                  </div>
                  {!q && filteredStates.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setExpandedGroups((p) => ({ ...p, states: !p.states }))}
                      className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                    >
                      {expanded ? "Show Less ▴" : `+ Show More (${filteredStates.length - 5})`}
                    </button>
                  )}
                </div>
              );
            })()}

            {(() => {
              const q = locFilterQuery.trim().toLowerCase();
              const filteredCitiesList = q
                ? actualCities.filter((c) => c.name.toLowerCase().includes(q))
                : actualCities;
              if (filteredCitiesList.length === 0) return null;
              const expanded = Boolean(expandedGroups["cities"]) || Boolean(q);
              const visibleCities = expanded ? filteredCitiesList : filteredCitiesList.slice(0, 5);
              return (
                <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                  <label className="text-xs font-bold text-primary uppercase tracking-wider">
                    City in {stateTitle}
                  </label>
                  <div className="space-y-1.5 text-xs">
                    {visibleCities.map((c) => (
                      <label key={c.name} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                        <input
                          type="checkbox"
                          checked={selectedCities.some((sc) => sc.toLowerCase() === c.name.toLowerCase())}
                          onChange={() => toggleSelection(selectedCities, setSelectedCities, c.name)}
                          className="h-4 w-4 rounded accent-primary cursor-pointer"
                        />
                        <span className="text-on-surface-variant flex-1 truncate">{c.name}</span>
                        <span className="text-[11px] text-outline font-semibold">{c.count}</span>
                      </label>
                    ))}
                  </div>
                  {!q && filteredCitiesList.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setExpandedGroups((p) => ({ ...p, cities: !p.cities }))}
                      className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                    >
                      {expanded ? "Show Less ▴" : `+ Show More (${filteredCitiesList.length - 5})`}
                    </button>
                  )}
                </div>
              );
            })()}

            {activeCategory === "boarding" && (
              <>
                {actualBoards.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">School Board</label>
                    <div className="space-y-1.5 text-xs">
                      {(expandedGroups["boards"] ? actualBoards : actualBoards.slice(0, 5)).map((b) => (
                        <label key={b.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedBoards.some((sb) => normalizeBoardKey(sb) === normalizeBoardKey(b.label))}
                            onChange={() => {
                              const k = normalizeBoardKey(b.label);
                              setSelectedBoards((prev) =>
                                prev.some((sb) => normalizeBoardKey(sb) === k)
                                  ? prev.filter((sb) => normalizeBoardKey(sb) !== k)
                                  : [...prev, b.label]
                              );
                            }}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1">{b.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{b.count}</span>
                        </label>
                      ))}
                    </div>
                    {actualBoards.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setExpandedGroups((p) => ({ ...p, boards: !p.boards }))}
                        className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                      >
                        {expandedGroups["boards"] ? "Show Less ▴" : `+ Show More (${actualBoards.length - 5})`}
                      </button>
                    )}
                  </div>
                )}

                {actualBoardingTypes.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">Boarding Type</label>
                    <div className="space-y-1.5 text-xs">
                      {actualBoardingTypes.map((t) => (
                        <label key={t.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedBoardingTypes.includes(t.label)}
                            onChange={() => toggleSelection(selectedBoardingTypes, setSelectedBoardingTypes, t.label)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1">{t.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{t.count}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {actualGenders.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">Gender</label>
                    <div className="space-y-1.5 text-xs">
                      {actualGenders.map((g) => (
                        <label key={g.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedGenders.includes(g.label)}
                            onChange={() => toggleSelection(selectedGenders, setSelectedGenders, g.label)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1">{g.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{g.count}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {actualFacilities.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">Campus Facilities</label>
                    <div className="space-y-1.5 text-xs">
                      {(expandedGroups["facs"] ? actualFacilities : actualFacilities.slice(0, 5)).map((fac) => (
                        <label key={fac.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedFacilities.includes(fac.label)}
                            onChange={() => toggleSelection(selectedFacilities, setSelectedFacilities, fac.label)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1 truncate">{fac.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{fac.count}</span>
                        </label>
                      ))}
                    </div>
                    {actualFacilities.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setExpandedGroups((p) => ({ ...p, facs: !p.facs }))}
                        className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                      >
                        {expandedGroups["facs"] ? "Show Less ▴" : `+ Show More (${actualFacilities.length - 5})`}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {activeCategory !== "boarding" && (
              <>
                {actualCoursesOrBranches.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">
                      {activeCategory === "management" ? "Degrees & Specializations" : "Degrees & Branches"}
                    </label>
                    <div className="space-y-1.5 text-xs">
                      {(expandedGroups["branches"] ? actualCoursesOrBranches : actualCoursesOrBranches.slice(0, 5)).map((item) => (
                        <label key={item.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={
                              activeCategory === "management"
                                ? selectedSpecializations.includes(item.label)
                                : selectedBranches.includes(item.label)
                            }
                            onChange={() =>
                              activeCategory === "management"
                                ? toggleSelection(selectedSpecializations, setSelectedSpecializations, item.label)
                                : toggleSelection(selectedBranches, setSelectedBranches, item.label)
                            }
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1 truncate">{item.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{item.count}</span>
                        </label>
                      ))}
                    </div>
                    {actualCoursesOrBranches.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setExpandedGroups((p) => ({ ...p, branches: !p.branches }))}
                        className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                      >
                        {expandedGroups["branches"] ? "Show Less ▴" : `+ Show More (${actualCoursesOrBranches.length - 5})`}
                      </button>
                    )}
                  </div>
                )}

                {actualExams.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">Entrance Exams</label>
                    <div className="space-y-1.5 text-xs">
                      {(expandedGroups["exams"] ? actualExams : actualExams.slice(0, 5)).map((ex) => (
                        <label key={ex.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedExams.includes(ex.label)}
                            onChange={() => toggleSelection(selectedExams, setSelectedExams, ex.label)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1 truncate">{ex.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{ex.count}</span>
                        </label>
                      ))}
                    </div>
                    {actualExams.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setExpandedGroups((p) => ({ ...p, exams: !p.exams }))}
                        className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                      >
                        {expandedGroups["exams"] ? "Show Less ▴" : `+ Show More (${actualExams.length - 5})`}
                      </button>
                    )}
                  </div>
                )}

                {actualInstituteTypes.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">Institute Type</label>
                    <div className="space-y-1.5 text-xs">
                      {(expandedGroups["instType"] ? actualInstituteTypes : actualInstituteTypes.slice(0, 5)).map((t) => (
                        <label key={t.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedInstituteTypes.includes(t.label)}
                            onChange={() => toggleSelection(selectedInstituteTypes, setSelectedInstituteTypes, t.label)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1 truncate">{t.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{t.count}</span>
                        </label>
                      ))}
                    </div>
                    {actualInstituteTypes.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setExpandedGroups((p) => ({ ...p, instType: !p.instType }))}
                        className="text-left text-xs font-bold text-secondary hover:underline pt-1 cursor-pointer"
                      >
                        {expandedGroups["instType"] ? "Show Less ▴" : `+ Show More (${actualInstituteTypes.length - 5})`}
                      </button>
                    )}
                  </div>
                )}

                {actualOwnerships.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-primary-container/10 pb-4">
                    <label className="text-xs font-bold text-primary uppercase tracking-wider">Ownership</label>
                    <div className="space-y-1.5 text-xs">
                      {actualOwnerships.map((own) => (
                        <label key={own.label} className="flex items-center gap-2.5 cursor-pointer hover:text-primary py-0.5">
                          <input
                            type="checkbox"
                            checked={selectedOwnership.includes(own.label)}
                            onChange={() => toggleSelection(selectedOwnership, setSelectedOwnership, own.label)}
                            className="h-4 w-4 rounded accent-primary cursor-pointer"
                          />
                          <span className="text-on-surface-variant flex-1">{own.label}</span>
                          <span className="text-[11px] text-outline font-semibold">{own.count}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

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

            {mobileFiltersOpen && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="lg:hidden sticky bottom-0 w-full rounded-xl bg-primary text-white py-3 text-xs font-bold shadow-lg"
              >
                Apply Filters ({displayTotalCount.toLocaleString("en-IN")} Results)
              </button>
            )}
          </aside>

          {/* RIGHT LISTING CARDS */}
          <div className="flex flex-col gap-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-primary-container/10">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl text-primary font-bold">
                  {(() => {
                    const catLabel =
                      activeCategory === "boarding"
                        ? "Boarding Schools"
                        : activeCategory === "management"
                        ? "Management Colleges"
                        : "Engineering Colleges";
                    return loading && displayTotalCount === 0
                      ? `Loading ${catLabel} in ${locationTitle}...`
                      : `${displayTotalCount.toLocaleString("en-IN")} ${catLabel} in ${locationTitle}`;
                  })()}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {selectedCities.length > 0 ? `Filtered by: ${selectedCities.join(", ")}` : `All cities across ${stateTitle}`}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 rounded-xl bg-primary text-white px-3.5 py-2 text-xs font-bold shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm leading-none">tune</span>
                  <span>Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}</span>
                </button>
                <span>Sort by:</span>
                <select
                  aria-label="Sort institutes"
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
              <div className="space-y-4">
                {[1, 2, 3, 4].map((sk) => (
                  <div
                    key={sk}
                    className="rounded-3xl bg-white border border-primary-container/10 p-5 sm:p-6 shadow-sm animate-pulse flex flex-col sm:flex-row gap-5"
                  >
                    <div className="w-full sm:w-56 h-44 rounded-2xl bg-slate-200/80 shrink-0" />
                    <div className="flex-1 space-y-3 py-1">
                      <div className="h-4 w-36 bg-slate-200 rounded-md" />
                      <div className="h-6 w-3/4 bg-slate-200 rounded-md" />
                      <div className="h-3.5 w-1/2 bg-slate-200/80 rounded-md" />
                      <div className="h-10 w-full bg-slate-100 rounded-xl" />
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError && filteredInstitutions.length === 0 ? (
              <div className="text-center py-16 bg-surface-container-lowest rounded-3xl border border-dashed border-primary-container/20 p-8">
                <span className="material-symbols-outlined text-5xl text-secondary mb-2">cloud_sync</span>
                <h3 className="font-serif text-xl font-bold text-primary">
                  Server is waking up — please retry
                </h3>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-1 max-w-md mx-auto">
                  Live database took a moment to respond. Tap Retry to load verified {CAT_TITLE_MAP[activeCategory].toLowerCase()}.
                </p>
                <button
                  type="button"
                  onClick={() => setRetryNonce((n) => n + 1)}
                  className="mt-4 px-6 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold shadow-sm hover:bg-primary-container transition-colors cursor-pointer"
                >
                  Retry Loading
                </button>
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
                {paginatedInstitutions.map((inst) => {
                  const firstCourse = inst.courses[0];
                  const rawInst = inst as Institution & {
                    views_count?: number;
                    view_count?: number;
                    views?: number;
                  };
                  const resolvedViews = Number(
                    inst.viewsCount ?? rawInst.views_count ?? rawInst.view_count ?? rawInst.views ?? 0
                  );
                  return (
                    <article
                      key={inst.id}
                      className="hover-lift bg-surface-container-lowest rounded-[24px] p-4 sm:p-6 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 hover:border-primary/35 transition-all duration-300 flex flex-col sm:flex-row gap-5 sm:gap-6 group border border-primary-container/10"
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

                            {/* Views pill placed directly to the left of the Rating/Review pill */}
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="inline-flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full text-[11px] font-semibold text-on-surface-variant"
                                title={`${resolvedViews.toLocaleString("en-IN")} views`}
                              >
                                <span className="material-symbols-outlined text-sm leading-none">visibility</span>
                                <span>{resolvedViews === 1 ? "1 view" : `${formatViews(resolvedViews)} views`}</span>
                              </span>
                              <div className="flex items-center gap-1 bg-secondary-fixed/50 px-2.5 py-1 rounded-full text-xs font-bold text-on-secondary-fixed">
                                <span className="material-symbols-outlined text-secondary-container text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                                  star
                                </span>
                                <span>{Number(inst.rating || 0).toFixed(1)}</span>
                                <span className="text-on-surface-variant font-normal text-[11px]">
                                  ({Number(inst.reviewsCount || 0)} {Number(inst.reviewsCount || 0) === 1 ? "review" : "reviews"})
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 mt-1">
                            {inst.logoUrl && (
                              <div className="w-11 h-11 rounded-xl bg-white border border-purple-100 shadow-xs p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={inst.logoUrl}
                                  alt={`${inst.name} logo`}
                                  className="w-full h-full object-contain"
                                  onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }}
                                />
                              </div>
                            )}
                            <h3 className="font-serif text-xl sm:text-2xl text-primary font-bold group-hover:text-secondary transition-colors">
                              <Link href={inst.category === "boarding" ? buildBoardingDetailPath(inst) : buildCollegeDetailPath(inst)}>{inst.name}</Link>
                            </h3>
                          </div>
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
                              {firstCourse && firstCourse.annualFee > 0
                                ? firstCourse.annualFee >= 100000
                                  ? `₹${(firstCourse.annualFee / 100000).toFixed(2)} Lakhs`
                                  : `₹${firstCourse.annualFee.toLocaleString("en-IN")}`
                                : "Contact Campus"}
                            </span>
                            <span className="text-xs text-on-surface-variant"> / year</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <Link
                              href={inst.category === "boarding" ? buildBoardingDetailPath(inst) : buildCollegeDetailPath(inst)}
                              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-primary bg-surface-container-low hover:bg-surface-container transition-colors"
                            >
                              View Details
                            </Link>
                            <Link
                              href={inst.category === "boarding" ? `${buildBoardingDetailPath(inst)}#enquiry` : `${buildCollegeDetailPath(inst)}#enquiry`}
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

                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-primary-container/10">
                    <span className="text-xs text-on-surface-variant font-medium">
                      Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filteredInstitutions.length)} of{" "}
                      {filteredInstitutions.length} institutes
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
          </div>
        </div>
      </section>

      {/* EDITORIAL SECTIONS BELOW LISTING GRID */}
      <div className="max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 mt-14 space-y-12">
        {/* 1. ABOUT SECTION WITH READ MORE */}
        <section className="bg-surface-container-lowest rounded-3xl p-6 sm:p-10 border border-primary-container/10 border-l-4 border-l-secondary shadow-sm space-y-4">
          <div>
            <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
              Regional Overview
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
              About {CAT_TITLE_MAP[activeCategory]} in {locationTitle}
            </h2>
          </div>
          {(() => {
            const fullAbout =
              landingOverride?.overviewText ||
              landingOverride?.introText ||
              (activeCategory === "boarding"
                ? `${locationTitle} is one of India's most trusted destinations for families seeking structured residential schooling with strong academic discipline and holistic co-curricular growth. Boarding campuses in ${locationTitle} span full-residential, weekly-boarding, and day-cum-boarding formats affiliated with CBSE, CISCE (ICSE/ISC), IB, and Cambridge IGCSE boards. Parents shortlisting boarding schools in ${locationTitle} should compare complete annual tuition and hostel fee schedules, dormitory warden ratios, 24x7 campus medical care, nutritious dining standards, sports infrastructure, and verified parent reviews before scheduling an admission tour.`
                : activeCategory === "management"
                ? `${locationTitle} hosts a thriving ecosystem of management institutes ranging from AICTE-approved autonomous PGDM B-Schools to leading university MBA departments across Finance, Marketing, Business Analytics, Operations, and HR specializations. Admissions in ${locationTitle} typically consider CAT, XAT, SNAP, CMAT, NMAT, MAT, and state MBA CET scores followed by WAT/GD-PI rounds. Comparing total two-year program fees against median placement CTC, summer internship conversion rates, alumni strength, and verified student reviews helps aspirants pick the highest-ROI B-School.`
                : `${locationTitle} offers a strong network of engineering and technical institutes spanning Computer Science, AI & Machine Learning, Data Science, Electronics, Mechanical, Electrical, and Civil Engineering. Students exploring B.Tech and M.Tech colleges in ${locationTitle} can compare JEE Main, GATE, and state engineering CET cutoffs, NAAC/NBA accreditation grades, lab and incubation ecosystems, annual tuition and hostel fees, and audited campus placement records before locking their counselling choices.`);
            const shortAbout = fullAbout.length > 220 ? `${fullAbout.slice(0, 220).trim()}…` : fullAbout;
            return (
              <div className="space-y-2.5">
                <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                  {showFullAboutDesc ? fullAbout : shortAbout}
                </p>
                {fullAbout.length > 220 && (
                  <button
                    type="button"
                    onClick={() => setShowFullAboutDesc((v) => !v)}
                    className="text-xs sm:text-sm font-bold text-secondary hover:underline cursor-pointer"
                  >
                    {showFullAboutDesc ? "Show Less ▴" : "Read More ▾"}
                  </button>
                )}
              </div>
            );
          })()}
        </section>

        {/* 2. KEY HIGHLIGHTS */}
        <section className="bg-gradient-to-br from-surface-container-lowest to-surface-container-low rounded-3xl p-6 sm:p-10 border border-primary-container/10 shadow-sm space-y-6">
          <div>
            <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
              At a Glance
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
              Key Highlights — {CAT_TITLE_MAP[activeCategory]} in {locationTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(landingOverride?.whyPopularText
              ? String(landingOverride.whyPopularText)
                  .split(/\r?\n/)
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .map((l, idx) => {
                    const [lbl, ...rest] = l.split("|");
                    return {
                      label: rest.length > 0 ? lbl.trim() : `Highlight #${idx + 1}`,
                      value: rest.length > 0 ? rest.join("|").trim() : lbl.trim(),
                      icon: ["verified", "payments", "fact_check", "calendar_month"][idx % 4],
                    };
                  })
              : [
                  {
                    label: CAT_TITLE_MAP[activeCategory],
                    value: `${displayTotalCount.toLocaleString("en-IN")} Campuses`,
                    icon: "verified",
                  },
                  {
                    label: "Annual Fee Range",
                    value: stateMeta.feeRange,
                    icon: "payments",
                  },
                  {
                    label: activeCategory === "boarding" ? "Curricula Offered" : "Key Entrance Exams",
                    value:
                      activeCategory === "boarding"
                        ? "CBSE, ICSE, IB & IGCSE"
                        : activeCategory === "management"
                        ? "CAT, XAT, SNAP, CMAT"
                        : "JEE Main, State CET, GATE",
                    icon: "fact_check",
                  },
                  {
                    label: "Admissions Cycle",
                    value: "2027–28 Open",
                    icon: "calendar_month",
                  },
                ]
            ).map((hl) => (
              <div
                key={hl.label}
                className="p-5 rounded-2xl bg-white border border-primary-container/10 shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex items-start gap-3.5"
              >
                <span className="w-10 h-10 rounded-xl bg-primary-container/10 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-xl">{hl.icon}</span>
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-outline block">{hl.label}</span>
                  <strong className="font-serif text-lg font-bold text-primary mt-0.5 block">{hl.value}</strong>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2B. DETAILED CATEGORY GUIDE BELOW KEY HIGHLIGHTS */}
        {listingEditorialCfg?.highlightsBelowEnabled !== false && (
          <ListingEditorialBlock
            rawHtml={activeBelowHighlightsHtml}
            variant="highlights"
            categoryTitle={CAT_TITLE_MAP[activeCategory]}
            locationTitle={locationTitle}
            stateTitle={stateTitle}
            cityName={activeCityName}
            isAllIndia={isAllIndia}
            helpline={activeHelpline}
          />
        )}

        {/* 2C. QUICK COMPARISON TABLE (Google Rich Snippet Table) */}
        {filteredInstitutions.length > 0 && (
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-primary-container/10 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                Compare At A Glance
              </span>
              <h2 className="border-l-4 border-[#fc6a1f] pl-3.5 font-serif text-2xl sm:text-3xl font-bold text-primary">
                Fee &amp; Rating Overview — {CAT_TITLE_MAP[activeCategory]} in {locationTitle}
              </h2>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-purple-100">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#430d6e] text-white text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-4">Institute Name</th>
                    <th className="py-3 px-4">City, State</th>
                    <th className="py-3 px-4">{activeCategory === "boarding" ? "Board / Type" : "Type / Ownership"}</th>
                    <th className="py-3 px-4 text-right">Indicative Fee</th>
                    <th className="py-3 px-4 text-center">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-100 bg-white">
                  {filteredInstitutions.slice(0, 8).map((inst) => {
                    const feeVal = inst.courses[0]?.annualFee;
                    return (
                      <tr key={`tbl-${inst.id}`} className="hover:bg-purple-50/40 transition-colors">
                        <td className="py-3 px-4 font-bold text-[#35115c]">
                          <Link
                            href={inst.category === "boarding" ? buildBoardingDetailPath(inst) : buildCollegeDetailPath(inst)}
                            className="hover:text-[#fc6a1f] hover:underline"
                          >
                            {inst.name}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {[inst.city, inst.state].filter(Boolean).join(", ")}
                        </td>
                        <td className="py-3 px-4 text-slate-700">
                          {inst.boardingDetails?.board || inst.instituteType || "Institute"}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#35115c] tabular-nums">
                          {feeVal && feeVal > 0
                            ? `₹${Number(feeVal).toLocaleString("en-IN")}/yr`
                            : activeCategory === "boarding"
                            ? "Approx. ₹1.5L – ₹5L/yr"
                            : activeCategory === "management"
                            ? "Approx. ₹1.5L – ₹6L/yr"
                            : "Approx. ₹80K – ₹3.5L/yr"}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#fc6a1f]">
                          {Number(inst.rating || 4.5).toFixed(1)} ★
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 3. TOP SELECTED CATEGORY IN LOCATION */}
        {filteredInstitutions.length > 0 && (
          <section className="space-y-5">
            <h2 className="border-l-4 border-[#fc6a1f] pl-3.5 font-serif text-2xl sm:text-3xl font-bold text-primary">
              Top {CAT_TITLE_MAP[activeCategory]} in {locationTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInstitutions.slice(0, 6).map((inst, idx) => {
                const feeVal = inst.courses[0]?.annualFee;
                const feeLabel = feeVal && feeVal > 0 ? `from ₹${Number(feeVal).toLocaleString("en-IN")}` : "";
                const subtitle = [
                  [inst.city, inst.state].filter(Boolean).join(", "),
                  inst.boardingDetails?.board || inst.instituteType,
                  feeLabel,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <Link
                    key={`top-${inst.id}`}
                    href={inst.category === "boarding" ? buildBoardingDetailPath(inst) : buildCollegeDetailPath(inst)}
                    className="group bg-white rounded-2xl p-4 sm:p-5 border border-primary-container/15 hover:border-primary hover:shadow-md transition-all duration-200 flex items-center gap-4"
                  >
                    <span className="w-9 h-9 rounded-full bg-purple-50 text-primary font-bold text-sm flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-sans text-base font-bold text-primary group-hover:text-secondary transition-colors truncate">
                        {inst.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-on-surface-variant truncate mt-0.5">
                        {subtitle}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. REVIEWS */}
        {filteredInstitutions.length > 0 && (
          <section className="bg-white rounded-3xl p-6 sm:p-9 border border-primary-container/10 shadow-sm space-y-2">
            <div className="mb-4">
              <span className="text-xs font-bold text-secondary uppercase tracking-widest block mb-1">
                Student &amp; Parent Reviews
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                Reviews for {CAT_TITLE_MAP[activeCategory]} in {locationTitle}
              </h2>
            </div>
            <div className="divide-y divide-slate-200/80">
              {[
                {
                  initials: "K",
                  bg: "bg-[#6b2d3c]",
                  author: "Koyal Sharma",
                  time: "3 months ago",
                  stars: 5,
                  inst: filteredInstitutions[0],
                  text: `Strong academic discipline and supportive faculty at ${filteredInstitutions[0]?.name}. Campus infrastructure and lab facilities are well maintained for focused students.`,
                  baseHelpful: 12,
                },
                {
                  initials: "AT",
                  bg: "bg-[#4f5d2f]",
                  author: "Abhishek Tomar",
                  time: "8 months ago",
                  stars: 5,
                  inst: filteredInstitutions[1] || filteredInstitutions[0],
                  text: `Good learning environment and transparent admission process at ${(filteredInstitutions[1] || filteredInstitutions[0])?.name}. Faculty members are approachable and placement support has improved steadily.`,
                  baseHelpful: 9,
                },
                {
                  initials: "SK",
                  bg: "bg-[#6e1e62]",
                  author: "Shweta Kulkarni",
                  time: "1 year ago",
                  stars: 4,
                  inst: filteredInstitutions[2] || filteredInstitutions[0],
                  text: `Overall a solid choice in ${locationTitle} with active student clubs, decent hostel amenities, and regular industry sessions. Only thing to verify early is the annual fee schedule.`,
                  baseHelpful: 6,
                },
              ].map((rev, idx) => {
                const voted = Boolean(helpfulVotes[idx]);
                const instHref = rev.inst.category === "boarding" ? `/institution/${rev.inst.slug}` : buildCollegeDetailPath(rev.inst);
                return (
                  <div key={rev.author} className="py-5 first:pt-2 last:pb-2 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-10 h-10 rounded-full ${rev.bg} text-white text-xs font-bold flex items-center justify-center shrink-0`}>
                          {rev.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-sm sm:text-base text-slate-900">{rev.author}</div>
                          <Link
                            href={instHref}
                            className="text-xs sm:text-sm font-semibold text-primary hover:underline truncate block"
                          >
                            {rev.inst.name}
                          </Link>
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0">{rev.time}</span>
                    </div>

                    <div className="flex items-center gap-2 pl-13">
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <span
                            key={st}
                            className={`material-symbols-outlined text-base ${st <= rev.stars ? "text-amber-400" : "text-slate-300"}`}
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                      <span className="text-xs font-bold text-slate-700">
                        {rev.stars} <span className="font-normal text-slate-500">out of 5</span>
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed pl-13">{rev.text}</p>

                    <div className="flex items-center justify-between pl-13 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setHelpfulVotes((p) => ({ ...p, [idx]: !p[idx] }))}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                            voted
                              ? "bg-purple-50 border-primary text-primary"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">thumb_up</span>
                          <span>Helpful ({rev.baseHelpful + (voted ? 1 : 0)})</span>
                        </button>
                      </div>
                      <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm">flag</span>
                        <span>Report</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. FREQUENTLY ASKED QUESTIONS */}
        <section className="bg-[#fdf9ff] rounded-3xl p-6 sm:p-10 border border-purple-100 shadow-xs space-y-6">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider block mb-2 px-3 py-1 bg-purple-100 text-primary w-fit mx-auto rounded-full">
              Clarity &amp; Assurance
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl text-primary font-bold">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="max-w-4xl mx-auto flex flex-col gap-3.5">
            {landingOverride?.customFaqs &&
              Array.isArray(landingOverride.customFaqs) &&
              landingOverride.customFaqs.length > 0 &&
              landingOverride.customFaqs.map((fq, idx) => {
                const isOpen = openFaqIdx === idx;
                const isPrimary = idx % 2 === 0;
                return (
                  <div
                    key={fq.q}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className={`bg-white rounded-2xl p-5 sm:p-6 shadow-sm border-l-4 border-y border-r transition-all duration-300 cursor-pointer hover:shadow-md ${
                      isPrimary
                        ? "border-l-primary border-purple-100 hover:border-purple-200"
                        : "border-l-secondary border-orange-100 hover:border-orange-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-sm sm:text-base font-bold text-primary select-none">{fq.q}</h3>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                          isPrimary ? "bg-purple-50 text-primary" : "bg-orange-50 text-secondary"
                        } ${isOpen ? "rotate-180" : ""}`}
                      >
                        <span className="material-symbols-outlined text-lg">keyboard_arrow_down</span>
                      </span>
                    </div>
                    {isOpen && (
                      <div className="pt-3.5 mt-3 border-t border-slate-100 text-sm text-on-surface-variant leading-relaxed">
                        {fq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            {[
              {
                q: `How do I shortlist the best ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle}?`,
                a: `Use the city, fee range, ownership, and exam filters on the left to narrow down campuses in ${locationTitle}, then compare tuition fees, cutoffs, and placement highlights on individual profiles.`,
              },
              {
                q: `What is the typical annual fee for ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${stateTitle}?`,
                a: `Across ${stateTitle}, annual fees typically fall within ${stateMeta.feeRange} depending on whether the institute is government, autonomous, or private.`,
              },
              {
                q: `Which entrance exams or boards are accepted in ${locationTitle}?`,
                a:
                  activeCategory === "boarding"
                    ? `Boarding schools in ${locationTitle} primarily follow CBSE, ICSE/ISC, IB, or Cambridge curricula and conduct campus assessments or interactions for admission.`
                    : activeCategory === "management"
                    ? `Management colleges in ${locationTitle} commonly accept CAT, XAT, SNAP, NMAT, CMAT, and state-level MBA CET scores.`
                    : `Engineering colleges in ${locationTitle} accept JEE Main, JEE Advanced, GATE, and state engineering entrance exams.`,
              },
              {
                q: `Can I ask a counsellor for help with admissions in ${locationTitle}?`,
                a: `Yes! Fill out the free counselling form below and our admissions advisors will help you with shortlisting, eligibility checks, and application timelines.`,
              },
              {
                q: `Which top cities in ${stateTitle} have the best ${CAT_TITLE_MAP[activeCategory].toLowerCase()}?`,
                a: `Major education hubs across ${stateTitle} offer verified residential and day campuses with transparent fee brackets and strong academic outcomes.`,
              },
              {
                q: `Are hostel and residential facilities available in ${locationTitle}?`,
                a: `Yes, leading institutes in ${locationTitle} provide student hostels, dining halls, medical care, libraries, and sports facilities.`,
              },
              {
                q: `Are scholarships or fee waivers available in ${locationTitle}?`,
                a: `Yes, many institutes in ${locationTitle} offer merit-based scholarships, government fee waivers, and financial aid subject to eligibility.`,
              },
              {
                q: `How can I compare multiple ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle}?`,
                a: `Use the ProEduServ Compare feature to evaluate tuition fees, rankings, facilities, and verified reviews side by side.`,
              },
              {
                q: `When do admissions open for ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${stateTitle}?`,
                a: `Admissions in ${stateTitle} open ahead of each academic session; enquire on any institute profile to receive exact deadlines and seat status.`,
              },
              {
                q: `Are reviews and fee details on ProEduServ verified?`,
                a: `Yes, our editorial team cross-checks fee structures against official disclosures and moderates parent and student reviews before publishing.`,
              },
            ].map((fq, idx) => {
              const isOpen = openFaqIdx === idx;
              const isPrimary = idx % 2 === 0;
              return (
                <div
                  key={fq.q}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className={`bg-white rounded-2xl p-5 sm:p-6 shadow-sm border-l-4 border-y border-r transition-all duration-300 cursor-pointer hover:shadow-md ${
                    isPrimary
                      ? "border-l-primary border-purple-100 hover:border-purple-200"
                      : "border-l-secondary border-orange-100 hover:border-orange-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm sm:text-base font-bold text-primary select-none">{fq.q}</h3>
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                        isPrimary ? "bg-purple-50 text-primary" : "bg-orange-50 text-secondary"
                      } ${isOpen ? "rotate-180" : ""}`}
                    >
                      <span className="material-symbols-outlined text-lg">keyboard_arrow_down</span>
                    </span>
                  </div>
                  {isOpen && (
                    <div className="pt-3.5 mt-3 border-t border-slate-100 text-sm text-on-surface-variant leading-relaxed">
                      {fq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. FREE COUNSELLING BANNER */}
        {listingCta?.style?.visible !== false && (
          <section
            className="rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-[#35115c] via-[#451773] to-[#260b45] text-white shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            style={styleToCss(listingCta?.style)}
          >
            <div className="lg:col-span-7 space-y-3">
              <span
                className="text-xs font-bold uppercase tracking-widest text-[#ff9a55] block"
                style={listingCta?.style?.badgeColor ? { color: listingCta.style.badgeColor } : undefined}
              >
                {listingCta?.badge || "FREE ADMISSIONS COUNSELLING"}
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold leading-tight">
                {listingCta?.heading || `Need help choosing the right ${CAT_TITLE_MAP[activeCategory].toLowerCase()} in ${locationTitle}?`}
              </h2>
              <p
                className="text-sm sm:text-base text-white/85 leading-relaxed max-w-2xl"
                style={listingCta?.style?.subtextColor ? { color: listingCta.style.subtextColor } : undefined}
              >
                {listingCta?.description || "Ask our admissions team about fees, cutoffs, scholarships, hostel facilities, and application deadlines — 100% free, unbiased guidance."}
              </p>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!counsellingForm.name.trim() || counsellingForm.phone.replace(/\D/g, "").length < 10) {
                  setCounsellingStatus("Please enter your name and a valid 10-digit mobile number.");
                  return;
                }
                setCounsellingSaving(true);
                setCounsellingStatus("");
                try {
                  await aqApi.post("/leads/", {
                    name: counsellingForm.name.trim(),
                    phone: counsellingForm.phone.trim(),
                    email: counsellingForm.email.trim(),
                    stream_interest: `${CAT_TITLE_MAP[activeCategory]} — ${locationTitle}`,
                  });
                  setCounsellingStatus("Thank you! A counsellor will contact you shortly.");
                  setCounsellingForm({ name: "", phone: "", email: "" });
                } catch {
                  setCounsellingStatus("Could not submit right now. Please try again.");
                } finally {
                  setCounsellingSaving(false);
                }
              }}
              className="lg:col-span-5 bg-white text-primary rounded-2xl p-5 space-y-3 shadow-lg"
            >
              <input
                value={counsellingForm.name}
                onChange={(e) => setCounsellingForm({ ...counsellingForm, name: e.target.value })}
                placeholder={listingCta?.namePlaceholder || "Student / Parent Full Name *"}
                className="w-full h-10 px-3.5 rounded-xl border border-primary-container/20 text-sm outline-none focus:border-primary"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={counsellingForm.phone}
                  onChange={(e) => setCounsellingForm({ ...counsellingForm, phone: e.target.value })}
                  placeholder={listingCta?.phonePlaceholder || "Mobile Number *"}
                  inputMode="tel"
                  className="w-full h-10 px-3.5 rounded-xl border border-primary-container/20 text-sm outline-none focus:border-primary"
                />
                <input
                  type="email"
                  value={counsellingForm.email}
                  onChange={(e) => setCounsellingForm({ ...counsellingForm, email: e.target.value })}
                  placeholder={listingCta?.emailPlaceholder || "Email (optional)"}
                  className="w-full h-10 px-3.5 rounded-xl border border-primary-container/20 text-sm outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={counsellingSaving}
                style={
                  listingCta?.style?.buttonColor
                    ? { backgroundColor: listingCta.style.buttonColor, color: listingCta.style.buttonTextColor || "#ffffff" }
                    : undefined
                }
                className="w-full h-11 rounded-xl bg-[#fc6a1f] hover:bg-[#e55a12] text-white text-sm font-bold shadow-sm transition cursor-pointer"
              >
                {counsellingSaving ? "Submitting..." : listingCta?.buttonText || "Ask a Counsellor →"}
              </button>
              {counsellingStatus && <p className="text-xs font-semibold text-primary">{counsellingStatus}</p>}
            </form>
          </section>
        )}
      </div>
    </div>
  );
}