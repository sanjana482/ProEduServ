import type { Metadata } from "next";
import { ContactPageClient } from "../components/ContactPageClient";
import { getLegacySeoByPath } from "../data/legacySeoData";

const seo = getLegacySeoByPath("/contact-us");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  alternates: { canonical: "https://www.proeduserv.com/contact-us" },
};

export default function ContactPage() {
  return <ContactPageClient />;
}
