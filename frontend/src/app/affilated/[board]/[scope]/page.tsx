import type { Metadata } from "next";
import AffiliatedDirectoryClient, {
  type AffiliatedDirectoryItem,
} from "../../../components/AffiliatedDirectoryClient";
import { API_URL } from "../../../lib/api";
import { getLegacySeoByPath } from "../../../data/legacySeoData";
import { STATE_DATA_MAP } from "../../../data/stateCities";

export const revalidate = 120;

const BOARD_DISPLAY_MAP: Record<string, string> = {
  cbse: "CBSE",
  icse: "ICSE",
  igcse: "IGCSE",
  ib: "IB",
  "state-board": "State Board",
};

const ALL_INDIA_STATES: string[] = [
  "Maharashtra",
  "Karnataka",
  "Delhi NCR",
  "Tamil Nadu",
  "Uttarakhand",
  "Uttar Pradesh",
  "Telangana",
  "West Bengal",
  "Rajasthan",
  "Gujarat",
  "Madhya Pradesh",
  "Kerala",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Sikkim",
  "Tripura",
];

const FALLBACK_BOARDING_CITIES: Array<{ name: string; state: string }> = [
  { name: "Dehradun", state: "Uttarakhand" },
  { name: "Mussoorie", state: "Uttarakhand" },
  { name: "Nainital", state: "Uttarakhand" },
  { name: "Panchgani", state: "Maharashtra" },
  { name: "Pune", state: "Maharashtra" },
  { name: "Mumbai", state: "Maharashtra" },
  { name: "Bangalore", state: "Karnataka" },
  { name: "Mysore", state: "Karnataka" },
  { name: "Ooty", state: "Tamil Nadu" },
  { name: "Kodaikanal", state: "Tamil Nadu" },
  { name: "Coimbatore", state: "Tamil Nadu" },
  { name: "Chennai", state: "Tamil Nadu" },
  { name: "Ajmer", state: "Rajasthan" },
  { name: "Jaipur", state: "Rajasthan" },
  { name: "Jodhpur", state: "Rajasthan" },
  { name: "Pilani", state: "Rajasthan" },
  { name: "Mount Abu", state: "Rajasthan" },
  { name: "Shimla", state: "Himachal Pradesh" },
  { name: "Dalhousie", state: "Himachal Pradesh" },
  { name: "Dharamshala", state: "Himachal Pradesh" },
  { name: "Kasauli", state: "Himachal Pradesh" },
  { name: "Solan", state: "Himachal Pradesh" },
  { name: "Darjeeling", state: "West Bengal" },
  { name: "Kalimpong", state: "West Bengal" },
  { name: "Kolkata", state: "West Bengal" },
  { name: "Sonipat", state: "Haryana" },
  { name: "Gurgaon", state: "Haryana" },
  { name: "Hyderabad", state: "Telangana" },
  { name: "Indore", state: "Madhya Pradesh" },
  { name: "Bhopal", state: "Madhya Pradesh" },
  { name: "Gwalior", state: "Madhya Pradesh" },
  { name: "Ranchi", state: "Jharkhand" },
  { name: "Bhubaneswar", state: "Odisha" },
  { name: "Guwahati", state: "Assam" },
  { name: "Vadodara", state: "Gujarat" },
  { name: "Patiala", state: "Punjab" },
];

function slugifyLoc(name: string): string {
  return (name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function fetchBoardingBoardFacets(boardLabel: string): Promise<{
  states: string[];
  stateCounts: Record<string, number>;
  stateCityMap: Record<string, string[]>;
  cityCounts: Array<{ name: string; count: number }>;
  cityStateMap: Record<string, string>;
}> {
  try {
    const res = await fetch(
      `${API_URL}/boarding-schools/facets/?board=${encodeURIComponent(boardLabel)}`,
      { next: { revalidate: 120 } }
    );
    if (!res.ok) {
      return { states: [], stateCounts: {}, stateCityMap: {}, cityCounts: [], cityStateMap: {} };
    }
    const data = await res.json();
    const states = Array.isArray(data?.states) ? data.states.map(String) : [];
    const stateCounts: Record<string, number> = {};
    if (Array.isArray(data?.state_counts)) {
      for (const sc of data.state_counts) {
        if (sc?.name) stateCounts[String(sc.name).toLowerCase()] = Number(sc.count || 0);
      }
    }
    const stateCityMap: Record<string, string[]> = {};
    if (data?.state_city_map && typeof data.state_city_map === "object") {
      for (const [k, v] of Object.entries(data.state_city_map)) {
        if (Array.isArray(v)) stateCityMap[k.toLowerCase()] = v.map(String);
      }
    }
    const cityCounts: Array<{ name: string; count: number }> =
      Array.isArray(data?.city_counts) && data.city_counts.length > 0
        ? data.city_counts.map((c: any) => ({ name: String(c.name || ""), count: Number(c.count || 0) }))
        : Array.isArray(data?.cities)
          ? data.cities.map((c: any) => ({ name: String(c || ""), count: 0 }))
          : [];
    const cityStateMap: Record<string, string> = {};
    if (data?.city_state_map && typeof data.city_state_map === "object") {
      for (const [k, v] of Object.entries(data.city_state_map)) {
        cityStateMap[k.toLowerCase()] = String(v || "");
      }
    }
    return { states, stateCounts, stateCityMap, cityCounts, cityStateMap };
  } catch {
    return { states: [], stateCounts: {}, stateCityMap: {}, cityCounts: [], cityStateMap: {} };
  }
}

export function generateMetadata({
  params,
}: {
  params: { board: string; scope: string };
}): Metadata {
  const path = `/affilated/${params.board}/${params.scope}`;
  const seo = getLegacySeoByPath(path);
  return {
    title: seo.title,
    description: seo.description,
    ...(seo.keywords ? { keywords: seo.keywords } : {}),
    robots: { index: true, follow: true },
    alternates: { canonical: seo.canonical },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonical,
      siteName: "ProEduServ.com",
      type: "website",
    },
  };
}

export default async function AffiliatedBoardPage({
  params,
}: {
  params: { board: string; scope: string };
}) {
  const rawBoard = (params.board || "cbse").toLowerCase();
  const boardKey = BOARD_DISPLAY_MAP[rawBoard] ? rawBoard : "cbse";
  const boardLabel = BOARD_DISPLAY_MAP[boardKey] || "CBSE";
  const scope: "state" | "city" = (params.scope || "").toLowerCase() === "city" ? "city" : "state";

  const facets = await fetchBoardingBoardFacets(boardLabel);
  let items: AffiliatedDirectoryItem[] = [];

  if (scope === "state") {
    const seen = new Map<string, string>();
    for (const s of [...ALL_INDIA_STATES, ...facets.states]) {
      const clean = (s || "").trim();
      if (!clean || clean.toLowerCase() === "india") continue;
      const normalized =
        clean.toLowerCase() === "delhi" || clean.toLowerCase() === "new delhi" ? "Delhi NCR" : clean;
      const k = slugifyLoc(normalized);
      if (k && !seen.has(k)) seen.set(k, normalized);
    }

    items = Array.from(seen.entries())
      .map(([slug, name]) => {
        const count =
          facets.stateCounts[name.toLowerCase()] ??
          (name === "Delhi NCR" ? facets.stateCounts["delhi"] ?? 0 : 0);
        const dbHubs = facets.stateCityMap[name.toLowerCase()] || [];
        const metaHubs = (STATE_DATA_MAP[slug]?.cities || []).slice(0, 3).map((c) => c.name);
        const subtitle =
          dbHubs.length > 0
            ? dbHubs.slice(0, 3).join(", ")
            : metaHubs.length > 0
              ? metaHubs.join(", ")
              : `${boardLabel} Boarding Schools`;
        return { name, slug, count, subtitle };
      })
      .sort((a, b) => {
        if ((a.count > 0) !== (b.count > 0)) return b.count - a.count;
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name);
      });
  } else {
    const seen = new Map<string, AffiliatedDirectoryItem>();
    const sourceCities =
      facets.cityCounts.length > 0
        ? facets.cityCounts
        : FALLBACK_BOARDING_CITIES.map((c) => ({ name: c.name, count: 0 }));

    for (const c of sourceCities) {
      const clean = (c.name || "").trim();
      if (!clean || clean.length < 2) continue;
      const slug = slugifyLoc(clean);
      if (!slug || seen.has(slug)) continue;
      const fallbackState = FALLBACK_BOARDING_CITIES.find((fc) => fc.name.toLowerCase() === clean.toLowerCase())?.state;
      const stateName = facets.cityStateMap[clean.toLowerCase()] || fallbackState || "India";
      seen.set(slug, {
        name: clean,
        slug,
        count: c.count || 0,
        subtitle: `${stateName} • Verified ${boardLabel} Campuses`,
      });
    }

    items = Array.from(seen.values()).sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });
  }

  return (
    <AffiliatedDirectoryClient
      boardSlug={boardKey}
      boardLabel={boardLabel}
      scope={scope}
      items={items}
    />
  );
}
