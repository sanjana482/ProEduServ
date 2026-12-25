import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { AqBoardingSchoolProfileClient } from "../../components/AqBoardingSchoolProfileClient";
import JsonLd from "../../components/JsonLd";
import { API_URL } from "../../lib/api";
import { buildBoardingSchoolFaqs } from "../../lib/richFaqHelpers";
import { LEGACY_SITE_URL, findLegacyVendorBySlugOrName } from "../../data/legacySeoData";
import { buildBoardingDetailPath, buildInstitutionDetailSlug, slugifyUrlPart } from "../../lib/urlHelpers";

async function fetchSchoolAndReviews(slug: string) {
  try {
    const bsRes = await fetch(`${API_URL}/boarding-schools/${encodeURIComponent(slug)}/`, { next: { revalidate: 60 } });
    const school = bsRes.ok ? await bsRes.json() : null;
    const reviewSlug = school?.slug || slug;
    const revRes = await fetch(`${API_URL}/portal/reviews/?slug=${encodeURIComponent(reviewSlug)}`, { next: { revalidate: 60 } });
    const revJson = revRes.ok ? await revRes.json() : null;
    return { school, approvedReviews: Array.isArray(revJson?.results) ? revJson.results : [] };
  } catch {
    return { school: null, approvedReviews: [] };
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  try {
    const res = await fetch(`${API_URL}/boarding-schools/${encodeURIComponent(params.slug)}/`, {
      cache: "no-store",
    });
    if (res.ok) {
      const s = await res.json();
      if (s?.name) {
        const loc = [s.city, s.state].filter(Boolean).join(", ");
        const leg = findLegacyVendorBySlugOrName(s.slug || params.slug, s.name);
        const title = s.seo_title || leg?.title || `${s.name}${loc ? `, ${loc}` : ""} – Boarding Fees, Admission & Facilities | ProEduServ`;
        const description =
          s.seo_description ||
          leg?.description ||
          (s.description && String(s.description).slice(0, 155)) ||
          `Explore ${s.name}${loc ? ` in ${loc}` : ""}: curriculum boards, grades, hostel facilities, annual boarding fees, and admissions.`;
        const canonical = `${LEGACY_SITE_URL}${buildBoardingDetailPath(s)}`;
        return {
          title,
          description,
          alternates: { canonical },
          openGraph: { title, description, url: canonical, type: "website" },
        };
      }
    }
  } catch {
    // fallback
  }
  const readable = params.slug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
  return { title: `${readable} – Boarding School Fees & Admissions | ProEduServ` };
}

export default async function BoardingSchoolProfilePage({ params }: { params: { slug: string } }) {
  const { school, approvedReviews } = await fetchSchoolAndReviews(params.slug);

  if (school?.name) {
    const expectedSlug = buildInstitutionDetailSlug(school);
    if (params.slug !== expectedSlug) {
      permanentRedirect(`/boarding-school/${expectedSlug}`);
    }
  }

  const canonicalPath = school?.name ? buildBoardingDetailPath(school) : `/boarding-school/${params.slug}`;

  const faqs = school?.name ? buildBoardingSchoolFaqs(school) : [];
  const lowFee = Number(school?.annual_fee_min_inr || 0) || 150000;
  const highFee = Number(school?.annual_fee_max_inr || 0) || Math.max(lowFee, 500000);
  const schoolRating = Number(school?.effective_rating ?? school?.manual_rating ?? school?.rating ?? 4.5) || 4.5;
  const loc = [school?.city, school?.state].filter(Boolean).join(", ");
  const schoolDesc = school?.description
    ? String(school.description).slice(0, 250)
    : `Explore ${school?.name || "this boarding school"}${loc ? ` in ${loc}` : ""}: curriculum boards, grades, hostel facilities, annual boarding fees, and admissions.`;

  return (
    <>
      {school?.name && (
        <JsonLd
          pageSchema={{
            type: "WebPage",
            name: `${school.name}${loc ? `, ${loc}` : ""} – Boarding Fees, Admission & Facilities`,
            url: canonicalPath,
            description: schoolDesc,
          }}
          place={{
            name: `${school.name}${loc ? `, ${loc}` : ""} Campus`,
            url: canonicalPath,
            description: schoolDesc,
            image: school.cover_image_url || school.logo_url || undefined,
            streetAddress: school.address || [school.city, school.state, "India"].filter(Boolean).join(", "),
            addressLocality: school.city || "",
            addressRegion: school.state || "",
            postalCode: school.pincode || undefined,
            hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([school.name, school.city, school.state].filter(Boolean).join(", "))}`,
          }}
          breadcrumbs={[
            { name: "Home", url: "/" },
            { name: "Boarding Schools", url: "/boarding-schools" },
            ...(school.state ? [{ name: school.state, url: `/boarding-school-in-${slugifyUrlPart(school.state)}` }] : []),
            { name: school.name, url: canonicalPath },
          ]}
          organization={{
            type: "School",
            name: school.name,
            url: canonicalPath,
            description: schoolDesc,
            image: school.cover_image_url || school.logo_url || undefined,
            streetAddress: school.address || undefined,
            addressLocality: school.city || "",
            addressRegion: school.state || "",
            postalCode: school.pincode || undefined,
            lowPrice: lowFee,
            highPrice: highFee,
            priceRange: `₹${lowFee.toLocaleString("en-IN")}${highFee !== lowFee ? ` - ₹${highFee.toLocaleString("en-IN")}` : ""}`,
            rating: schoolRating,
            reviewCount: Math.max(Number(school?.reviews_count || 0), approvedReviews.length, 1),
            reviews: approvedReviews.map((r: any) => ({
              author: r.author || r.author_name || "Verified Parent",
              rating: Number(r.rating) || 5,
              comment: r.comment || "",
              datePublished: r.isoDate || r.created_at || undefined,
            })),
          }}
          faqs={faqs}
        />
      )}
      <AqBoardingSchoolProfileClient
        slug={school?.slug || params.slug}
        initialSchool={school}
        initialApprovedReviews={approvedReviews}
      />
    </>
  );
}
