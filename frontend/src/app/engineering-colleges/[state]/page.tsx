import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StateCategoryListingClient } from "../../components/StateCategoryListingClient";
import { buildListingMetadata } from "../../lib/seo";
import { fetchInitialListingData } from "../../lib/api";
import { getStateMetadata } from "../../data/stateCities";

export const revalidate = 120;

export function generateMetadata({ params }: { params: { state: string } }): Metadata {
  return buildListingMetadata("engineering", params.state);
}

export default async function EngineeringStatePage({ params }: { params: { state: string } }) {
  const normState = (params.state || "").trim().toLowerCase();
  if (normState === "india" || normState === "all" || normState === "all-india") {
    redirect("/engineering-colleges");
  }
  const stateTitle = getStateMetadata(params.state).title;
  const { items, totalCount, categoryCounts } = await fetchInitialListingData("engineering", stateTitle);
  return (
    <StateCategoryListingClient
      stateSlug={params.state}
      forcedCategory="engineering"
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
    />
  );
}
