import { INSTITUTIONS_DATA, type CourseInfo, type Institution } from "../data/institutions";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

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
    image: c.cover_image_url || c.logo_url || "/images/school-placeholder.svg",
    logoUrl: c.logo_url || undefined,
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

export async function fetchInstitutionsByCategory(
  category: "boarding" | "engineering" | "management"
): Promise<Institution[]> {
  try {
    if (category === "engineering" || category === "management") {
      const colleges = await fetchCollegesFromApi(`section=${category}`, category);
      if (colleges.length > 0) return colleges;
    } else {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      const res = await fetch(`${API_URL}/institutions/?category=${category}&all=true`, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        const results = Array.isArray(data) ? data : data.results;
        if (Array.isArray(results) && results.length > 0) {
          return results.map((item: any) => ({
            ...item,
            id: String(item.id),
            rating: Number(item.rating) || 4.5,
          }));
        }
      }
      const bsRes = await fetch(`${API_URL}/boarding-schools/?page_size=1000`, { cache: "no-store" });
      if (bsRes.ok) {
        const bsData = await bsRes.json();
        const bsRows = Array.isArray(bsData) ? bsData : bsData.results || [];
        if (bsRows.length > 0) {
          return bsRows.map((b: any) => ({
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
            reviewsCount: Number(b.effective_reviews_count ?? b.extra_reviews ?? 0) || 0,
            viewsCount: Number(b.effective_views ?? b.view_count ?? 0) || 0,
            featured: Boolean(b.is_verified),
            image: b.cover_image_url || b.logo_url || "/images/school-placeholder.svg",
            ownership: normalizeOwnership(b.ownership),
            instituteType: b.boarding_type || "Boarding School",
            boards: Array.isArray(b.boards) ? b.boards : [],
            facilities: [],
            courses: [],
          }));
        }
      }
    }
  } catch {
    // Fallback to local data when backend is offline or during static build
  }
  return INSTITUTIONS_DATA.filter((i) => i.category === category);
}
