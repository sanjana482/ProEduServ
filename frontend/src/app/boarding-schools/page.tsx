import type { Metadata } from "next";

export const revalidate = 120;
import { fetchInitialListingData } from "../lib/api";
import { StateCategoryListingClient } from "../components/StateCategoryListingClient";

export const metadata: Metadata = {
  title: "Top Boarding Schools in India (2026–2027) - Fees, Rankings & Admissions",
  description:
    "Explore premier boarding schools in India across Dehradun, Mussoorie, Ajmer, Ooty, Pune, and Shimla. Compare CBSE, ICSE, IB, Cambridge boards, fees, and entrance cutoffs.",
  keywords: [
    "Boarding Schools in India",
    "Best Residential Schools India",
    "Top IB World Boarding Schools",
    "Boarding Schools in Dehradun",
    "Boys Boarding Schools India",
    "Girls Residential Schools",
    "Boarding School Fees India",
  ],
  alternates: {
    canonical: "https://www.proeduserv.com/boarding-schools",
  },
  openGraph: {
    title: "Top Boarding Schools in India (2026–2027) | ProEduServ",
    description:
      "Curated list of premier residential academies in India. Compare fees, verified reviews, pastoral care, and sports infrastructure.",
    url: "https://www.proeduserv.com/boarding-schools",
    siteName: "ProEduServ",
    type: "website",
  },
};

export default async function BoardingSchoolsPage() {
  const { items, totalCount, categoryCounts } = await fetchInitialListingData("boarding");
  return (
    <StateCategoryListingClient
      stateSlug="india"
      forcedCategory="boarding"
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
    />
  );
}
