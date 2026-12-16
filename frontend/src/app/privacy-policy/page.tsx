import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
import { getLegacySeoByPath } from "../data/legacySeoData";

const seo = getLegacySeoByPath("/privacy-policy");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.proeduserv.com/privacy-policy" },
  openGraph: {
    title: seo.title,
    description: seo.description,
    url: "https://www.proeduserv.com/privacy-policy",
    siteName: "ProEduServ.com",
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
  return <InfoPageView slug="privacy-policy" />;
}
