import type { Metadata } from "next";
import { StateCategoryListingClient } from "../../components/StateCategoryListingClient";
import { buildListingMetadata } from "../../lib/seo";

export function generateMetadata({ params }: { params: { state: string } }): Metadata {
  return buildListingMetadata("management", params.state);
}

export default function ManagementStatePage({ params }: { params: { state: string } }) {
  return <StateCategoryListingClient stateSlug={params.state} forcedCategory="management" />;
}
