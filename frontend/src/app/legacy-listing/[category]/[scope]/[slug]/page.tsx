import type { Metadata } from "next";
import { StateCategoryListingClient } from "../../../../components/StateCategoryListingClient";
import { API_URL, fetchInitialListingData } from "../../../../lib/api";
import {
  LEGACY_SITE_URL,
  getLegacySeoByPath,
  resolveLegacyCityQuery,
  resolveLegacyStateQuery,
} from "../../../../data/legacySeoData";

export const revalidate = 120;

type Params = { category: string; scope: string; slug: string };
type SearchParams = { legacyPath?: string; board?: string };

const BOARD_DISPLAY_MAP: Record<string, string> = {
  cbse: "CBSE",
  ib: "IB",
  icse: "ICSE",
  igcse: "IGCSE",
  "state-board": "State Board",
};

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s || "");
  } catch {
    return s || "";
  }
}

function slugifyLoc(name: string): string {
  return (name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function resolveExactCityFromFacets(
  category: "boarding" | "engineering" | "management",
  decodedSlug: string
): Promise<string | null> {
  const targetSlug = slugifyLoc(decodedSlug);
  if (!targetSlug) return null;
  try {
    const endpoint =
      category === "boarding"
        ? `${API_URL}/boarding-schools/facets/`
        : `${API_URL}/colleges/facets/?section=${category}`;
    const res = await fetch(endpoint, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const rawCities = Array.isArray(data?.cities) ? data.cities : [];
    for (const entry of rawCities) {
      const cityName = typeof entry === "string" ? entry : entry?.name || entry?.label || "";
      if (cityName && slugifyLoc(cityName) === targetSlug) {
        return cityName.trim();
      }
    }
  } catch {}
  return null;
}

function buildOriginalPath(params: Params, searchParams?: SearchParams): string {
  if (searchParams?.legacyPath) return searchParams.legacyPath;
  const cat =
    params.category === "engineering"
      ? "engineering-college"
      : params.category === "management"
      ? "management-college"
      : "boarding-school";
  const mid = params.scope === "state" ? "-available-in-" : "-in-";
  const boardPrefix = searchParams?.board ? `/${searchParams.board.toLowerCase()}` : "";
  return `${boardPrefix}/${cat}${mid}${safeDecode(params.slug)}`;
}

export function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Metadata {
  const origPath = buildOriginalPath(params, searchParams);
  const boardSlug = (searchParams?.board || "").toLowerCase();
  const boardLabel = BOARD_DISPLAY_MAP[boardSlug];

  if (boardLabel) {
    const decodedSlug = safeDecode(params.slug);
    const locLabel =
      params.scope === "state"
        ? resolveLegacyStateQuery(decodedSlug).displayName
        : resolveLegacyCityQuery(decodedSlug).displayName;
    const title = `Best ${boardLabel} Boarding Schools in ${locLabel} | ProEduServ.com`;
    const description = `Compare verified ${boardLabel} affiliated boarding schools in ${locLabel}. Check audited annual fees, facilities, ratings, and admission details for FREE on ProEduServ.com.`;
    const canonicalPath = `/${boardSlug}/${params.scope === "state" ? "boarding-school-available-in-" : "boarding-school-in-"}${decodedSlug}`;
    const canonical = `${LEGACY_SITE_URL}${canonicalPath}`;
    return {
      title,
      description,
      robots: { index: true, follow: true },
      alternates: { canonical },
      openGraph: {
        title,
        description,
        url: canonical,
        siteName: "ProEduServ.com",
        type: "website",
      },
    };
  }

  const seo = getLegacySeoByPath(origPath);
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

export default async function LegacyListingPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const category: "boarding" | "engineering" | "management" =
    params.category === "engineering"
      ? "engineering"
      : params.category === "management"
      ? "management"
      : "boarding";
  const decodedSlug = safeDecode(params.slug);
  const origPath = buildOriginalPath(params, searchParams);
  const seo = getLegacySeoByPath(origPath);
  const boardSlug = (searchParams?.board || "").toLowerCase();
  const boardLabel = BOARD_DISPLAY_MAP[boardSlug];

  if (params.scope === "state") {
    const st = resolveLegacyStateQuery(decodedSlug, boardLabel ? undefined : seo.label);
    const { items, totalCount, categoryCounts } = await fetchInitialListingData(
      category,
      st.filterParam,
      undefined,
      boardLabel
    );
    return (
      <StateCategoryListingClient
        stateSlug={decodedSlug}
        forcedCategory={category}
        forcedLocationTitle={st.displayName}
        forcedBoardLabel={boardLabel}
        forcedBoardSlug={boardLabel ? boardSlug : undefined}
        initialBoardFilters={boardLabel ? [boardLabel] : undefined}
        initialInstitutions={items}
        initialTotalCount={totalCount}
        initialCategoryCounts={categoryCounts}
        lockSeoMeta={true}
      />
    );
  }

  const exactFacetCity = await resolveExactCityFromFacets(category, decodedSlug);
  const ct = resolveLegacyCityQuery(
    decodedSlug,
    exactFacetCity || (boardLabel ? undefined : seo.label)
  );
  const cityVariants = Array.from(
    new Set([...(exactFacetCity ? [exactFacetCity] : []), ...ct.variants].filter(Boolean))
  );
  const { items, totalCount, categoryCounts } = await fetchInitialListingData(
    category,
    undefined,
    cityVariants.join(","),
    boardLabel
  );
  return (
    <StateCategoryListingClient
      stateSlug="india"
      citySlug={decodedSlug.split(",")[0]}
      forcedCategory={category}
      forcedLocationTitle={exactFacetCity || ct.displayName}
      forcedBoardLabel={boardLabel}
      forcedBoardSlug={boardLabel ? boardSlug : undefined}
      initialCityFilters={cityVariants}
      initialBoardFilters={boardLabel ? [boardLabel] : undefined}
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
      lockSeoMeta={true}
    />
  );
}
