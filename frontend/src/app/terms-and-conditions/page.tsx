import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
import { getLegacySeoByPath } from "../data/legacySeoData";

const seo = getLegacySeoByPath("/terms-and-conditions");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.proeduserv.com/terms-and-conditions" },
  openGraph: {
    title: seo.title,
    description: seo.description,
    url: "https://www.proeduserv.com/terms-and-conditions",
    siteName: "ProEduServ.com",
    type: "website",
  },
};

export default function TermsAndConditionsPage() {
  return <InfoPageView slug="terms" />;
}
