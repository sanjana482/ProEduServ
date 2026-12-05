import type { Metadata } from "next";
import { getStateMetadata } from "../data/stateCities";

const CAT_LABELS: Record<"boarding" | "engineering" | "management", string> = {
  boarding: "Boarding Schools",
  engineering: "Engineering Colleges",
  management: "Management Colleges",
};

export function buildListingMetadata(
  category: "boarding" | "engineering" | "management",
  stateSlug: string,
  citySlug?: string
): Metadata {
  const meta = getStateMetadata(stateSlug);
  const stateTitle = meta.title;
  const cityTitle = citySlug
    ? meta.cities.find((c) => c.slug.toLowerCase() === citySlug.toLowerCase())?.name ||
      citySlug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase())
    : "";
  const location = cityTitle ? `${cityTitle}, ${stateTitle}` : stateTitle;
  const catLabel = CAT_LABELS[category];

  const title = `Best ${catLabel} in ${location} 2026 | Fees, Cutoffs & Placements – ProEduServ`;
  const description = `Compare top verified ${catLabel.toLowerCase()} in ${location}. Check annual fees (${meta.feeRange}), admission dates, entrance exams, cutoffs, and placement reviews on ProEduServ.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
  };
}
