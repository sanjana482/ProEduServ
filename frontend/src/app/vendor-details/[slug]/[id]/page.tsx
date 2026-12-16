import type { Metadata } from "next";
import { AqBoardingSchoolProfileClient } from "../../../components/AqBoardingSchoolProfileClient";
import { AqCollegeProfileClient } from "../../../components/AqCollegeProfileClient";
import { LegacyVendorFallback } from "../../../components/LegacyVendorFallback";
import JsonLd from "../../../components/JsonLd";
import { API_URL } from "../../../lib/api";
import { getLegacySeoByPath } from "../../../data/legacySeoData";

export const revalidate = 180;

type Params = { slug: string; id: string };

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s || "");
  } catch {
    return s || "";
  }
}

export function generateMetadata({ params }: { params: Params }): Metadata {
  const path = `/vendor-details/${safeDecode(params.slug)}/${safeDecode(params.id)}`;
  const seo = getLegacySeoByPath(path);
  return {
    title: seo.title,
    description: seo.description,
    ...(seo.keywords ? { keywords: seo.keywords } : {}),
    robots: { index: true, follow: true },
    alternates: { canonical: seo.canonical },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonical,
      siteName: "ProEduServ.com",
      type: "website",
    },
  };
}

export default async function LegacyVendorDetailsPage({ params }: { params: Params }) {
  const decodedSlug = safeDecode(params.slug);
  const legacyPath = `/vendor-details/${decodedSlug}/${safeDecode(params.id)}`;
  const seo = getLegacySeoByPath(legacyPath);

  let resolved: any = null;
  try {
    const url = `${API_URL}/legacy-vendor/?slug=${encodeURIComponent(decodedSlug)}&name=${encodeURIComponent(seo.label || "")}`;
    const res = await fetch(url, { next: { revalidate: 180 } });
    if (res.ok) {
      resolved = await res.json();
    }
  } catch {
    resolved = null;
  }

  if (resolved?.matched && resolved?.item) {
    if (resolved.kind === "boarding_school") {
      const s = resolved.item;
      return (
        <>
          <JsonLd
            breadcrumbs={[
              { name: "Home", url: "/" },
              { name: "Boarding Schools", url: "/boarding-schools" },
              { name: s.name || seo.label, url: legacyPath },
            ]}
            organization={{
              type: "School",
              name: s.name || seo.label,
              url: legacyPath,
              description: seo.description,
              image: s.cover_image_url || s.logo_url || undefined,
              addressLocality: s.city || "",
              addressRegion: s.state || "",
            }}
          />
          <AqBoardingSchoolProfileClient
            slug={s.slug || decodedSlug}
            initialSchool={s}
            initialApprovedReviews={Array.isArray(resolved.approved_reviews) ? resolved.approved_reviews : []}
            lockSeoMeta={true}
          />
        </>
      );
    }
    const c = resolved.item;
    return (
      <>
        <JsonLd
          breadcrumbs={[
            { name: "Home", url: "/" },
            { name: "Colleges", url: "/engineering-colleges" },
            { name: c.name || seo.label, url: legacyPath },
          ]}
          organization={{
            type: "CollegeOrUniversity",
            name: c.name || seo.label,
            url: legacyPath,
            description: seo.description,
            image: c.cover_image_url || c.logo_url || undefined,
            addressLocality: c.city || "",
            addressRegion: c.state || "",
          }}
        />
        <AqCollegeProfileClient
          slug={c.slug || decodedSlug}
          initialData={c}
          lockSeoMeta={true}
        />
      </>
    );
  }

  const label = seo.label || decodedSlug.replace(/-/g, " ");
  const parts = label.split(",").map((x) => x.trim()).filter(Boolean);
  const displayName = parts[0] || label;
  const cityState = parts.slice(1).join(", ");
  const isCollege = /college|engineering|technology|management|institute|mba|pgdm|polytechnic/i.test(label);

  return (
    <LegacyVendorFallback
      name={displayName}
      cityState={cityState}
      categoryLabel={isCollege ? "College" : "Boarding School"}
      related={Array.isArray(resolved?.related) ? resolved.related : []}
    />
  );
}
