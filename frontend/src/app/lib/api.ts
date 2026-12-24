import { INSTITUTIONS_DATA, type CourseInfo, type Institution } from "../data/institutions";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://proeduserv.onrender.com/api"
).replace(/\/+$/, "");

export function resolveMediaOriginUrl(u?: string | null): string {
  if (!u) return "";
  const s = String(u).trim();
  if (!s || s === "null" || s === "undefined") return "";
  if (s.includes("photo-1523050854058-8df90110c9f1")) {
    return "/images/hero/hero.jpg";
  }
  if (
    s.startsWith("https://d3bat55ebwjhsf.cloudfront.net/") ||
    s.startsWith("https://images.unsplash.com/")
  ) {
    return `/_next/image?url=${encodeURIComponent(s)}&w=640&q=75`;
  }
  if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:")) return s;
  if (s.startsWith("//")) return `https:${s}`;
  const mediaBase =
    process.env.NEXT_PUBLIC_MEDIA_URL !== undefined
      ? process.env.NEXT_PUBLIC_MEDIA_URL.replace(/\/+$/, "")
      : API_URL.replace(/\/api\/?$/, "");
  return `${mediaBase}${s.startsWith("/") ? s : `/${s}`}`;
}

function normalizeOwnership(raw: string | undefined): Institution["ownership"] {
  const s = (raw || "").toLowerCase();
  if (s.includes("central")) return "Government (Central)";
  if (s.includes("aided")) return "Government-Aided";
  if (s.includes("public-private") || s.includes("ppp")) return "Public-Private";
  if (s.includes("gov") || s.includes("public")) return "Government (State)";
  return "Private";
}

export function mapCollegeToInstitution(
  c: any,
  preferredCategory?: "engineering" | "management"
): Institution {
  const sections: string[] = Array.isArray(c.sections)
    ? c.sections.map((s: any) => String(s).toLowerCase())
    : [];
  const category: "engineering" | "management" =
    preferredCategory ||
    (sections.includes("engineering")
      ? "engineering"
      : sections.includes("management")
      ? "management"
      : "engineering");

  const exams = Array.isArray(c.exams) ? c.exams.filter(Boolean).map(String) : [];
  const annualFee = Number(c.min_fee_inr) || 0;
  const avgPkg = c.average_package_lpa ? Number(c.average_package_lpa) : 0;
  const highPkg = c.highest_package_lpa ? Number(c.highest_package_lpa) : 0;
  const topCourses: string[] = Array.isArray(c.top_courses)
    ? c.top_courses.filter(Boolean).map(String)
    : [];

  const courses: CourseInfo[] =
    topCourses.length > 0
      ? topCourses.map((deg) => ({
          degree: deg,
          branchOrSpecialization: deg,
          duration: "Full Time",
          annualFee,
          examsAccepted: exams,
          avgPackage: avgPkg || undefined,
          highestPackage: highPkg || undefined,
        }))
      : [
          {
            degree: category === "management" ? "MBA / PGDM" : "B.E. / B.Tech",
            branchOrSpecialization:
              (Array.isArray(c.streams) && c.streams[0]) || "General",
            duration: "Full Time",
            annualFee,
            examsAccepted: exams,
            avgPackage: avgPkg || undefined,
            highestPackage: highPkg || undefined,
          },
        ];

  const rankNum =
    c.best_rank?.agency &&
    String(c.best_rank.agency).toUpperCase().includes("NIRF") &&
    c.best_rank.rank
      ? Number(c.best_rank.rank)
      : undefined;

  return {
    id: `college-${c.id}`,
    slug: c.slug,
    name: c.name,
    category,
    streams: [...new Set([...sections, ...(Array.isArray(c.streams) ? c.streams : [])])],
    shortDescription: c.short_description || "",
    state: c.state || "",
    city: c.city || "",
    area: c.locality || "",
    establishedYear: Number(c.established_year) || 0,
    rating: Number(c.effective_rating ?? c.manual_rating ?? c.rating) || 4.5,
    reviewsCount: Number(c.effective_reviews_count ?? c.extra_reviews ?? 0) || 0,
    viewsCount: Number(c.effective_views ?? c.view_count ?? 0) || 0,
    featured: Boolean(c.is_verified),
    image: resolveMediaOriginUrl(c.cover_image_url) || resolveMediaOriginUrl(c.logo_url) || "/images/school-placeholder.svg",
    logoUrl: resolveMediaOriginUrl(c.logo_url) || undefined,
    ownership: normalizeOwnership(c.ownership),
    instituteType: c.institution_type || "College",
    isAutonomous: String(c.institution_type || "").toLowerCase().includes("autonomous"),
    accreditations: Array.isArray(c.accreditation) ? c.accreditation : [],
    nirfRank: rankNum,
    facilities: [],
    courses,
  };
}

export async function fetchCollegesFromApi(
  query: string,
  preferredCategory?: "engineering" | "management",
  maxPages = 6
): Promise<Institution[]> {
  const items: Institution[] = [];
  let nextUrl: string | null = `${API_URL}/colleges/?${query}&page_size=1000`;
  let page = 0;

  while (nextUrl && page < maxPages) {
    page += 1;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    const res: Response = await fetch(nextUrl, { cache: "no-store", signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data: any = await res.json();
    const results = Array.isArray(data) ? data : data.results || [];
    for (const row of results) {
      items.push(mapCollegeToInstitution(row, preferredCategory));
    }
    nextUrl = data && typeof data === "object" && !Array.isArray(data) ? data.next : null;
  }

  return items;
}

export function mapBoardingSchoolToInstitution(b: any): Institution {
  const boardsArr = Array.isArray(b.boards) && b.boards.length ? b.boards.map(String) : ["CBSE"];
  const annualFee = Number(b.annual_fee_min_inr || b.annual_fee_max_inr || 0);
  const resolvedLogo = resolveMediaOriginUrl(b.logo_url || b.logo);
  const resolvedCover = resolveMediaOriginUrl(b.cover_image_url || b.cover_image);
  const resolvedViews =
    b.effective_views !== undefined && b.effective_views !== null
      ? Number(b.effective_views)
      : Number(b.view_count || 0) + Number(b.extra_views || 0);
  const resolvedReviews =
    b.effective_reviews_count !== undefined && b.effective_reviews_count !== null
      ? Number(b.effective_reviews_count)
      : Number(b.extra_reviews ?? b.reviews_count ?? 0);

  return {
    id: `bs-${b.id}`,
    slug: b.slug,
    name: b.name,
    category: "boarding",
    streams: ["Boarding"],
    shortDescription: b.short_description || b.description || "",
    state: b.state || "",
    city: b.city || "",
    area: b.locality || "",
    establishedYear: Number(b.established_year) || 0,
    rating: Number(b.effective_rating ?? b.manual_rating ?? b.rating) || 4.5,
    reviewsCount: Number.isFinite(resolvedReviews) ? resolvedReviews : 0,
    viewsCount: Number.isFinite(resolvedViews) ? resolvedViews : 0,
    featured: Boolean(b.is_verified),
    image: resolvedCover || resolvedLogo || "/images/school-placeholder.svg",
    logoUrl: resolvedLogo || undefined,
    ownership: normalizeOwnership(b.ownership),
    // PES_BOARDING_LABEL_V16
    instituteType: /^full\s*(residential|boarding)$|^residential$/i.test(String(b.boarding_type || "").trim()) || !String(b.boarding_type || "").trim() ? "Boarding School" : String(b.boarding_type).trim(),
    isAutonomous: false,
    accreditations: [],
    boardingDetails: {
      board: (boardsArr.join(" / ") || "CBSE") as any,
      gender: (b.gender_type || "Co-ed") as any,
      boardingType: (/^full\s*(residential|boarding)$|^residential$/i.test(String(b.boarding_type || "").trim()) || !String(b.boarding_type || "").trim() ? "Boarding School" : String(b.boarding_type).trim()) as any,
      classRange: b.grades_offered || "Class 1 - Class 12",
      campusAcreage: Number(b.campus_area_acres) || 0,
      studentTeacherRatio: b.student_teacher_ratio || "",
    },
    facilities: Array.isArray(b.facilities_list) ? b.facilities_list : [],
    courses: annualFee > 0
      ? [
          {
            degree: `${boardsArr[0]} Boarding`,
            branchOrSpecialization: b.grades_offered || "Class 1 - Class 12",
            duration: "Annual",
            annualFee,
            examsAccepted: [],
          },
        ]
      : [],
  } as Institution;
}

export async function fetchBoardingSchoolsFromApi(
  query = "",
  maxPages = 6
): Promise<Institution[]> {
  const bsRows: any[] = [];
  const qs = query ? `${query}&page_size=1000` : "page_size=1000";
  let nextBsUrl: string | null = `${API_URL}/boarding-schools/?${qs}`;
  let bsPage = 0;

  while (nextBsUrl && bsPage < maxPages) {
    bsPage += 1;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    const bsRes: Response = await fetch(nextBsUrl, { cache: "no-store", signal: controller.signal });
    clearTimeout(timeoutId);
    if (!bsRes.ok) break;
    const bsData: any = await bsRes.json();
    const chunk = Array.isArray(bsData) ? bsData : bsData.results || [];
    bsRows.push(...chunk);
    nextBsUrl = bsData && typeof bsData === "object" && !Array.isArray(bsData) ? bsData.next : null;
  }

  return bsRows.map(mapBoardingSchoolToInstitution);
}

export async function fetchInstitutionsByCategory(
  category: "boarding" | "engineering" | "management"
): Promise<Institution[]> {
  const res = await fetchPagedInstitutions({ category, page: 1, pageSize: 24 });
  if (res.ok && res.items.length > 0) return res.items;
  return INSTITUTIONS_DATA.filter((i) => i.category === category);
}

// --- ProEduServ Fast Listing API v9 ---
export interface CategoryCounts {
  boarding: number;
  management: number;
  engineering: number;
}

export interface PagedInstitutionsResult {
  items: Institution[];
  totalCount: number;
  ok: boolean;
}

export interface ListingFacets {
  states: Array<{ name: string; count: number }>;
  cities: Array<{ name: string; count: number }>;
  ownerships: Array<{ label: string; count: number }>;
  instituteTypes: Array<{ label: string; count: number }>;
  boards: Array<{ label: string; count: number }>;
  genders: Array<{ label: string; count: number }>;
  boardingTypes: Array<{ label: string; count: number }>;
  exams: Array<{ label: string; count: number }>;
}

export function isAllIndiaStateName(state?: string | null): boolean {
  const s = String(state || "").trim().toLowerCase();
  return !s || s === "india" || s === "all" || s === "all-india" || s === "all india";
}

async function fetchJsonWithRetry(url: string, timeoutMs = 15000, retries = 1): Promise<any> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { cache: "no-store", signal: controller.signal });
      clearTimeout(tid);
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      return await res.json();
    } catch (err) {
      clearTimeout(tid);
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600));
      }
    }
  }
  throw lastErr || new Error("Request failed");
}

export interface FetchPagedOptions {
  category: "boarding" | "management" | "engineering";
  state?: string;
  city?: string;
  search?: string;
  ownership?: string;
  board?: string;
  gender?: string;
  boardingType?: string;
  instituteType?: string;
  exam?: string;
  course?: string;
  minFee?: string;
  maxFee?: string;
  minRating?: number;
  sortBy?: string;
  page?: number;
  pageSize?: number;
}

export async function fetchPagedInstitutions(opts: FetchPagedOptions): Promise<PagedInstitutionsResult> {
  const params = new URLSearchParams();
  const page = Math.max(1, opts.page || 1);
  const pageSize = Math.min(Math.max(1, opts.pageSize || 20), 60);
  params.set("page", String(page));
  params.set("page_size", String(pageSize));

  if (opts.state && !isAllIndiaStateName(opts.state)) {
    params.set("state", opts.state.trim());
  }
  if (opts.city && opts.city.trim()) params.set("city", opts.city.trim());
  if (opts.search && opts.search.trim()) params.set("search", opts.search.trim());
  if (opts.ownership && opts.ownership.trim()) params.set("ownership", opts.ownership.trim());
  if (opts.minFee && String(opts.minFee).trim()) params.set("min_fee", String(opts.minFee).trim());
  if (opts.maxFee && String(opts.maxFee).trim()) params.set("max_fee", String(opts.maxFee).trim());
  if (opts.minRating && opts.minRating > 0) params.set("min_rating", String(opts.minRating));

  if (opts.sortBy === "rating") {
    params.set("ordering", "-effective_rating");
  } else if (opts.sortBy === "fee-low" && opts.category === "boarding") {
    params.set("ordering", "annual_fee_min_inr");
  }

  let endpoint = "";
  if (opts.category === "boarding") {
    if (opts.board && opts.board.trim()) params.set("board", opts.board.trim());
    if (opts.gender && opts.gender.trim()) params.set("gender_type", opts.gender.trim());
    if (opts.boardingType && opts.boardingType.trim()) params.set("boarding_type", opts.boardingType.trim());
    endpoint = `${API_URL}/boarding-schools/?${params.toString()}`;
  } else {
    params.set("section", opts.category);
    if (opts.instituteType && opts.instituteType.trim()) params.set("institution_type", opts.instituteType.trim());
    if (opts.exam && opts.exam.trim()) params.set("exam", opts.exam.trim());
    if (opts.course && opts.course.trim()) params.set("course", opts.course.trim());
    endpoint = `${API_URL}/colleges/?${params.toString()}`;
  }

  try {
    const data = await fetchJsonWithRetry(endpoint, 15000, 1);
    const rawList = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
    const totalCount =
      typeof data?.count === "number" && Number.isFinite(data.count) ? data.count : rawList.length;
    const items: Institution[] =
      opts.category === "boarding"
        ? rawList.map(mapBoardingSchoolToInstitution)
        : rawList.map((row: any) => mapCollegeToInstitution(row, opts.category as "engineering" | "management"));
    return { items, totalCount, ok: true };
  } catch {
    return { items: [], totalCount: 0, ok: false };
  }
}

export async function fetchCategoryCounts(state?: string): Promise<CategoryCounts> {
  const stateParam = !isAllIndiaStateName(state) ? `&state=${encodeURIComponent(String(state).trim())}` : "";
  const getCount = async (url: string): Promise<number> => {
    try {
      const data = await fetchJsonWithRetry(url, 12000, 1);
      if (typeof data?.count === "number" && Number.isFinite(data.count)) return data.count;
      if (Array.isArray(data)) return data.length;
      if (Array.isArray(data?.results)) return data.results.length;
      return 0;
    } catch {
      return 0;
    }
  };

  const [boarding, management, engineering] = await Promise.all([
    getCount(`${API_URL}/boarding-schools/?page_size=1${stateParam}`),
    getCount(`${API_URL}/colleges/?section=management&page_size=1${stateParam}`),
    getCount(`${API_URL}/colleges/?section=engineering&page_size=1${stateParam}`),
  ]);
  return { boarding, management, engineering };
}

// PES_FACETS_BOARD_PARAM_V13B
export async function fetchListingFacets(
  category: "boarding" | "management" | "engineering",
  state?: string,
  board?: string
): Promise<ListingFacets | null> {
  const params = new URLSearchParams();
  if (category !== "boarding") params.set("section", category);
  if (state && !isAllIndiaStateName(state)) params.set("state", state.trim());
  if (category === "boarding" && board && board.trim()) params.set("board", board.trim());
  const url =
    category === "boarding"
      ? `${API_URL}/boarding-schools/facets/?${params.toString()}`
      : `${API_URL}/colleges/facets/?${params.toString()}`;
  try {
    const data = await fetchJsonWithRetry(url, 12000, 1);
    const states = Array.isArray(data?.state_counts) && data.state_counts.length > 0
      ? data.state_counts.map((s: any) => ({ name: String(s.name || ""), count: Number(s.count || 0) })).filter((s: any) => s.name)
      : Array.isArray(data?.states)
        ? data.states.map((name: any) => ({ name: String(name || ""), count: 0 })).filter((s: any) => s.name)
        : [];
    const cities = Array.isArray(data?.city_counts) && data.city_counts.length > 0
      ? data.city_counts.map((c: any) => ({ name: String(c.name || ""), count: Number(c.count || 0) })).filter((c: any) => c.name)
      : Array.isArray(data?.cities)
        ? data.cities.map((name: any) => ({ name: String(name || ""), count: 0 })).filter((c: any) => c.name)
        : [];
    const mapLabelCounts = (countsArr: any, rawArr: any) => {
      if (Array.isArray(countsArr) && countsArr.length > 0) {
        return countsArr.map((x: any) => ({ label: String(x.label || ""), count: Number(x.count || 0) })).filter((x: any) => x.label);
      }
      if (Array.isArray(rawArr)) {
        return rawArr.map((label: any) => ({ label: String(label || ""), count: 0 })).filter((x: any) => x.label);
      }
      return [];
    };
    return {
      states,
      cities,
      ownerships: mapLabelCounts(data?.ownership_counts, data?.ownerships),
      instituteTypes: mapLabelCounts(data?.institution_type_counts, data?.institution_types),
      boards: mapLabelCounts(data?.board_counts, data?.boards),
      genders: mapLabelCounts(data?.gender_counts, data?.gender_types),
      boardingTypes: (() => {
        const rawBts = mapLabelCounts(data?.boarding_type_counts, data?.boarding_types);
        const merged = new Map<string, number>();
        for (const item of rawBts) {
          const norm = /^full\s*(residential|boarding)$|^residential$/i.test(item.label.trim()) ? "Boarding School" : item.label.trim();
          merged.set(norm, (merged.get(norm) || 0) + item.count);
        }
        return Array.from(merged.entries()).map(([label, count]) => ({ label, count }));
      })(),
      exams: mapLabelCounts(data?.exam_counts, data?.exams),
    };
  } catch {
    return null;
  }
}

// PES_INITIAL_LISTING_BOARD_V13
export async function fetchInitialListingData(
  category: "boarding" | "management" | "engineering",
  state?: string,
  city?: string,
  board?: string
): Promise<{
  items: Institution[];
  totalCount: number;
  categoryCounts: CategoryCounts;
}> {
  const [paged, categoryCounts] = await Promise.all([
    fetchPagedInstitutions({ category, state, city, board, page: 1, pageSize: 20 }),
    fetchCategoryCounts(state),
  ]);
  const mergedCounts: CategoryCounts = {
    boarding: category === "boarding" && !city ? Math.max(categoryCounts.boarding, paged.totalCount) : categoryCounts.boarding,
    management: category === "management" && !city ? Math.max(categoryCounts.management, paged.totalCount) : categoryCounts.management,
    engineering: category === "engineering" && !city ? Math.max(categoryCounts.engineering, paged.totalCount) : categoryCounts.engineering,
  };
  return {
    items: paged.items,
    totalCount: paged.totalCount,
    categoryCounts: mergedCounts,
  };
}
