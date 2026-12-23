import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { getLegacySeoByPath } from "./data/legacySeoData";

export const revalidate = 120;

const seo = getLegacySeoByPath("/");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  ...(seo.keywords ? { keywords: seo.keywords } : {}),
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.proeduserv.com/" },
  openGraph: {
    title: seo.title,
    description: seo.description,
    url: "https://www.proeduserv.com/",
    siteName: "ProEduServ.com",
    type: "website",
  },
};

export default function HomePage() {
  return <HomeClient />;
}
