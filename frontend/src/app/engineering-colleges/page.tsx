import type { Metadata } from "next";

export const revalidate = 120;
import { fetchInitialListingData } from "../lib/api";
import { StateCategoryListingClient } from "../components/StateCategoryListingClient";

export const metadata: Metadata = {
  title: "Top Engineering Colleges in India (2026–2027) - B.Tech Cutoffs, NIRF & Placements",
  description:
    "Compare top engineering colleges in India including IITs, NITs, and premier Autonomous institutions. Filter by CSE, AI & Data Science branches, JEE Main cutoffs, and verified placement packages.",
  keywords: [
    "Top Engineering Colleges in India",
    "B.Tech Colleges Cutoff 2026",
    "Engineering Colleges in Pune",
    "Autonomous Engineering Colleges",
    "Government Engineering Colleges",
    "Highest Placement B.Tech Colleges",
    "MHT CET Engineering Colleges",
  ],
  alternates: {
    canonical: "https://www.proeduserv.com/engineering-colleges",
  },
  openGraph: {
    title: "Top Engineering Colleges in India (B.Tech / M.Tech) | ProEduServ",
    description:
      "Find premier engineering faculties across India. Audited placement CTC, JEE Main cutoffs, NAAC accreditations, and annual tuition fees.",
    url: "https://www.proeduserv.com/engineering-colleges",
    siteName: "ProEduServ",
    type: "website",
  },
};

export default async function EngineeringCollegesPage() {
  const { items, totalCount, categoryCounts } = await fetchInitialListingData("engineering");
  return (
    <StateCategoryListingClient
      stateSlug="india"
      forcedCategory="engineering"
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
    />
  );
}
