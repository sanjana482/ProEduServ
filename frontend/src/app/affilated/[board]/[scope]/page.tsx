import type { Metadata } from "next";
import AffiliatedDirectoryClient, {
  type AffiliatedDirectoryItem,
} from "../../../components/AffiliatedDirectoryClient";
import { API_URL } from "../../../lib/api";
import { getLegacySeoByPath } from "../../../data/legacySeoData";

export const revalidate = 120;

const BOARD_DISPLAY_MAP: Record<string, string> = {
  cbse: "CBSE",
  icse: "ICSE",
  igcse: "IGCSE",
  ib: "IB",
  "state-board": "State Board",
};

const ALL_INDIA_STATES: string[] = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi NCR",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const FALLBACK_BOARDING_CITIES: string[] = [
  "Ajmer",
  "Bangalore",
  "Bhopal",
  "Bhubaneswar",
  "Chandigarh",
  "Chennai",
  "Coimbatore",
  "Dalhousie",
  "Darjeeling",
  "Dehradun",
  "Delhi",
  "Dharamshala",
  "Guwahati",
  "Gwalior",
  "Hyderabad",
  "Indore",
  "Jaipur",
  "Jalgaon",
  "Kasauli",
  "Kochi",
  "Kodaikanal",
  "Kolkata",
  "Lucknow",
  "Mount Abu",
  "Mumbai",
  "Mussoorie",
  "Mysore",
  "Nainital",
  "Nashik",
  "Ooty",
  "Panchgani",
  "Patiala",
  "Pune",
  "Raipur",
  "Rajkot",
  "Ranchi",
  "Shimla",
  "Siliguri",
  "Solan",
  "Sonipat",
  "Surat",
  "Vadodara",
  "Varanasi",
  "Visakhapatnam",
];

function slugifyLoc(name: string): string {
  return (name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function fetchBoardingFacets(): Promise<{ states: string[]; cities: string[] }> {
  try {
    const res = await fetch(`${API_URL}/boarding-schools/facets/`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return { states: [], cities: [] };
    const data = await res.json();
    const states = Array.isArray(data?.states) ? data.states.map(String) : [];
    const cities = Array.isArray(data?.cities) ? data.cities.map(String) : [];
    return { states, cities };
  } catch {
    return { states: [], cities: [] };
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

  const facets = await fetchBoardingFacets();

  let rawList: string[] = [];
  if (scope === "state") {
    const seen = new Map<string, string>();
    for (const s of [...ALL_INDIA_STATES, ...facets.states]) {
      const clean = (s || "").trim();
      if (!clean || clean.toLowerCase() === "india") continue;
      const normalized = clean.toLowerCase() === "delhi" || clean.toLowerCase() === "new delhi" ? "Delhi NCR" : clean;
      const k = slugifyLoc(normalized);
      if (k && !seen.has(k)) seen.set(k, normalized);
    }
    rawList = Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  } else {
    const seen = new Map<string, string>();
    const sourceCities = facets.cities.length > 0 ? facets.cities : FALLBACK_BOARDING_CITIES;
    for (const c of sourceCities) {
      const clean = (c || "").trim();
      if (!clean || clean.length < 2) continue;
      const k = slugifyLoc(clean);
      if (k && !seen.has(k)) seen.set(k, clean);
    }
    rawList = Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
  }

  const items: AffiliatedDirectoryItem[] = rawList.map((name) => ({
    name,
    slug: slugifyLoc(name),
  }));

  return (
    <AffiliatedDirectoryClient
      boardSlug={boardKey}
      boardLabel={boardLabel}
      scope={scope}
      items={items}
    />
  );
}
