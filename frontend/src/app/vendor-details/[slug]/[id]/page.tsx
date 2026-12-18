import type { Metadata } from "next";
import { AqBoardingSchoolProfileClient } from "../../../components/AqBoardingSchoolProfileClient";
import { AqCollegeProfileClient } from "../../../components/AqCollegeProfileClient";
import { LegacyVendorFallback } from "../../../components/LegacyVendorFallback";
import JsonLd from "../../../components/JsonLd";
import { API_URL } from "../../../lib/api";
import { getLegacySeoByPath } from "../../../data/legacySeoData";
import { buildBoardingSchoolFaqs, buildCollegeFaqs } from "../../../lib/richFaqHelpers";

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
      const bsFaqs = buildBoardingSchoolFaqs(s);
      const bsLow = Number(s.annual_fee_min_inr || 0) || undefined;
      const bsHigh = Number(s.annual_fee_max_inr || 0) || undefined;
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
              lowPrice: bsLow,
              highPrice: bsHigh,
              priceRange: bsLow ? `₹${bsLow.toLocaleString("en-IN")}${bsHigh && bsHigh !== bsLow ? ` - ₹${bsHigh.toLocaleString("en-IN")}` : ""}` : undefined,
              rating: Number(s.effective_rating ?? s.manual_rating ?? s.rating ?? 4.5) || 4.5,
              reviewCount: Math.max(Number(s.reviews_count || 0), 1),
            }}
            faqs={bsFaqs}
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
    const cFaqs = buildCollegeFaqs(c);
    const cCourses = Array.isArray(c.courses)
      ? c.courses.slice(0, 10).map((cr: any) => ({
          name: String(cr.display_name || cr.degree || cr.name || "Programme"),
          providerName: c.name || seo.label,
          timeRequired: cr.duration ? String(cr.duration) : undefined,
          feeInr: Number(cr.annual_fee_inr || 0) || undefined,
        }))
      : [];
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
            rating: Number(c.rating) || 4.5,
            reviewCount: Math.max(Number(c.reviews_count || 0), 1),
          }}
          courses={cCourses}
          faqs={cFaqs}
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
