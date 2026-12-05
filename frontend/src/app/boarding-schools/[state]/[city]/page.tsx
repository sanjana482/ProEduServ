import type { Metadata } from "next";
import { StateCategoryListingClient } from "../../../components/StateCategoryListingClient";
import { buildListingMetadata } from "../../../lib/seo";

export function generateMetadata({ params }: { params: { state: string; city: string } }): Metadata {
  return buildListingMetadata("boarding", params.state, params.city);
}

export default function BoardingCityPage({ params }: { params: { state: string; city: string } }) {
  return <StateCategoryListingClient stateSlug={params.state} citySlug={params.city} forcedCategory="boarding" />;
}
