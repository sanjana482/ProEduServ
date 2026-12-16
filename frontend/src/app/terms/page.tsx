import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
import { getLegacySeoByPath } from "../data/legacySeoData";

const seo = getLegacySeoByPath("/terms-and-conditions");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  alternates: { canonical: "https://www.proeduserv.com/terms-and-conditions" },
};

export default function TermsPage() {
  return <InfoPageView slug="terms" />;
}
