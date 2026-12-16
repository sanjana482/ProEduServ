import type { Metadata } from "next";
import { getStateMetadata } from "../data/stateCities";
import { LEGACY_SITE_URL, getCanonicalForModernListing, renderLegacyPatternSeo } from "../data/legacySeoData";

export function buildListingMetadata(
  category: "boarding" | "engineering" | "management",
  stateSlug: string,
  citySlug?: string
): Metadata {
  const legacyHit = getCanonicalForModernListing(category, stateSlug, citySlug);
  const meta = getStateMetadata(stateSlug);
  const stateTitle = meta.title;
  const cityTitle = citySlug
    ? meta.cities.find((c) => c.slug.toLowerCase() === citySlug.toLowerCase())?.name ||
      citySlug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase())
    : "";
  const location = cityTitle || stateTitle;
  const code = category === "boarding" ? (citySlug ? "bc" : "bs") : category === "engineering" ? (citySlug ? "ec" : "es") : (citySlug ? "mc" : "ms");
  const fallbackSeo = renderLegacyPatternSeo(code, location);

  const title = legacyHit ? legacyHit.title : fallbackSeo.title;
  const description = legacyHit ? legacyHit.description : fallbackSeo.description;
  const catRoute = category === "boarding" ? "boarding-schools" : category === "engineering" ? "engineering-colleges" : "management-colleges";
  const selfPath = citySlug ? `/${catRoute}/${stateSlug}/${citySlug}` : `/${catRoute}/${stateSlug}`;
  const canonical = legacyHit ? `${LEGACY_SITE_URL}${legacyHit.path}` : `${LEGACY_SITE_URL}${selfPath}`;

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
