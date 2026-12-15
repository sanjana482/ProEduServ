import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StateCategoryListingClient } from "../../components/StateCategoryListingClient";
import { buildListingMetadata } from "../../lib/seo";
import { fetchInitialListingData } from "../../lib/api";
import { getStateMetadata } from "../../data/stateCities";

export const revalidate = 120;

export function generateMetadata({ params }: { params: { state: string } }): Metadata {
  return buildListingMetadata("boarding", params.state);
}

export default async function BoardingStatePage({ params }: { params: { state: string } }) {
  const normState = (params.state || "").trim().toLowerCase();
  if (normState === "india" || normState === "all" || normState === "all-india") {
    redirect("/boarding-schools");
  }
  const stateTitle = getStateMetadata(params.state).title;
  const { items, totalCount, categoryCounts } = await fetchInitialListingData("boarding", stateTitle);
  return (
    <StateCategoryListingClient
      stateSlug={params.state}
      forcedCategory="boarding"
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
    />
  );
}
