import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
import { getLegacySeoByPath } from "../data/legacySeoData";

const seo = getLegacySeoByPath("/about-us");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.proeduserv.com/about-us" },
  openGraph: {
    title: seo.title,
    description: seo.description,
    url: "https://www.proeduserv.com/about-us",
    siteName: "ProEduServ.com",
    type: "website",
  },
};

export default function AboutUsPage() {
  return <InfoPageView slug="about" />;
}
