import type { Metadata } from "next";
import { InfoPageView } from "../components/InfoPageView";
import { getLegacySeoByPath } from "../data/legacySeoData";

const seo = getLegacySeoByPath("/about-us");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  alternates: { canonical: "https://www.proeduserv.com/about-us" },
};

export default function AboutPage() {
  return <InfoPageView slug="about" />;
}
