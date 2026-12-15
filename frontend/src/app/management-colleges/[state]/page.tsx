import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StateCategoryListingClient } from "../../components/StateCategoryListingClient";
import { buildListingMetadata } from "../../lib/seo";
import { fetchInitialListingData } from "../../lib/api";
import { getStateMetadata } from "../../data/stateCities";

export const revalidate = 120;

export function generateMetadata({ params }: { params: { state: string } }): Metadata {
  return buildListingMetadata("management", params.state);
}

export default async function ManagementStatePage({ params }: { params: { state: string } }) {
  const normState = (params.state || "").trim().toLowerCase();
  if (normState === "india" || normState === "all" || normState === "all-india") {
    redirect("/management-colleges");
  }
  const stateTitle = getStateMetadata(params.state).title;
  const { items, totalCount, categoryCounts } = await fetchInitialListingData("management", stateTitle);
  return (
    <StateCategoryListingClient
      stateSlug={params.state}
      forcedCategory="management"
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
    />
  );
}
