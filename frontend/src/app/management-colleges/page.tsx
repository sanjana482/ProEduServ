import type { Metadata } from "next";

export const revalidate = 120;
import { fetchInitialListingData } from "../lib/api";
import { StateCategoryListingClient } from "../components/StateCategoryListingClient";

export const metadata: Metadata = {
  title: "Top Management Colleges in India (2027–2028) - MBA / PGDM Fees & Placements",
  description:
    "Explore top MBA & PGDM colleges in India. Compare IIMs, premier Autonomous B-Schools, CAT/SNAP cutoffs, Finance & Marketing specializations, and audited placement CTC reports.",
  keywords: [
    "Top MBA Colleges in India",
    "Best PGDM Colleges in Mumbai Pune",
    "IIM CAT Cutoffs 2026",
    "SNAP Accepted MBA Colleges",
    "Highest Placement MBA Colleges",
    "AACSB Accredited B-Schools India",
    "MBA in Finance Colleges",
  ],
  alternates: {
    canonical: "https://www.proeduserv.com/management-colleges",
  },
  openGraph: {
    title: "Top Management Colleges in India (MBA / PGDM) | ProEduServ",
    description:
      "Find top-ranked business schools in India. Compare CAT cutoffs, average packages up to ₹33+ LPA, course fees, and global accreditations.",
    url: "https://www.proeduserv.com/management-colleges",
    siteName: "ProEduServ",
    type: "website",
  },
};

export default async function ManagementCollegesPage() {
  const { items, totalCount, categoryCounts } = await fetchInitialListingData("management");
  return (
    <StateCategoryListingClient
      stateSlug="india"
      forcedCategory="management"
      initialInstitutions={items}
      initialTotalCount={totalCount}
      initialCategoryCounts={categoryCounts}
    />
  );
}
