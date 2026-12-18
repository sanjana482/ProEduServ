import type { Metadata } from "next";
import { ContactPageClient } from "../components/ContactPageClient";
import { getLegacySeoByPath } from "../data/legacySeoData";
import JsonLd from "../components/JsonLd";

const seo = getLegacySeoByPath("/contact-us");

export const metadata: Metadata = {
  title: seo.title,
  description: seo.description,
  robots: { index: true, follow: true },
  alternates: { canonical: "https://www.proeduserv.com/contact-us" },
  openGraph: {
    title: seo.title,
    description: seo.description,
    url: "https://www.proeduserv.com/contact-us",
    siteName: "ProEduServ.com",
    type: "website",
  },
};

export default function ContactUsPage() {
  return (
    <>
      <JsonLd
        pageSchema={{
          type: "ContactPage",
          name: seo.title,
          url: "/contact-us",
          description: seo.description,
        }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Contact Us", url: "/contact-us" },
        ]}
      />
      <ContactPageClient />
    </>
  );
}
