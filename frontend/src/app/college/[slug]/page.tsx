import type { Metadata } from "next";
import { AqCollegeProfileClient } from "../../components/AqCollegeProfileClient";
import JsonLd from "../../components/JsonLd";
import { API_URL } from "../../lib/api";
import { LEGACY_SITE_URL, findLegacyVendorBySlugOrName } from "../../data/legacySeoData";
import { buildCollegeFaqs } from "../../lib/richFaqHelpers";

async function fetchProfileAndReviews(slug: string) {
  try {
    const [colRes, revRes] = await Promise.all([
      fetch(`${API_URL}/colleges/${encodeURIComponent(slug)}/`, { next: { revalidate: 300 } }),
      fetch(`${API_URL}/portal/reviews/?slug=${encodeURIComponent(slug)}`, { next: { revalidate: 120 } }),
    ]);
    const college = colRes.ok ? await colRes.json() : null;
    const revJson = revRes.ok ? await revRes.json() : null;
    return { college, approvedReviews: Array.isArray(revJson?.results) ? revJson.results : [] };
  } catch {
    return { college: null, approvedReviews: [] };
  }
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  try {
    const res = await fetch(`${API_URL}/colleges/${encodeURIComponent(params.slug)}/`, {
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const c = await res.json();
      if (c?.name) {
        const loc = [c.city, c.state].filter(Boolean).join(", ");
        const leg = findLegacyVendorBySlugOrName(params.slug, c.name);
        const title = c.seo_title || leg?.title || `${c.name}${loc ? `, ${loc}` : ""} – Fees, Courses, Cutoffs & Placements | ProEduServ`;
        const description =
          c.seo_description ||
          leg?.description ||
          (c.description && String(c.description).slice(0, 155)) ||
          `Explore ${c.name}${loc ? ` in ${loc}` : ""}: courses, eligibility, annual tuition fees, entrance exams, cutoffs, placements, and campus reviews.`;
        const canonical = leg?.canonical || `${LEGACY_SITE_URL}/college/${params.slug}`;
        return {
          title,
          description,
          alternates: { canonical },
          openGraph: { title, description, url: canonical, type: "website" },
        };
      }
    }
  } catch {
    // fallback below
  }
  const readable = params.slug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
  return {
    title: `${readable} – Courses, Fees & Admissions | ProEduServ`,
  };
}

export default async function CollegeProfilePage({
  params,
}: {
  params: { slug: string };
}) {
  const { college, approvedReviews } = await fetchProfileAndReviews(params.slug);

  const feesArr = Array.isArray(college?.fees) ? college.fees : [];
  const numericFees = feesArr
    .map((f: any) => Number(f.annual_fee_inr || f.total_fee_inr || 0))
    .filter((n: number) => n > 0);
  const lowFee = numericFees.length ? Math.min(...numericFees) : Number(college?.min_fee_inr || 0) || undefined;
  const highFee = numericFees.length ? Math.max(...numericFees) : Number(college?.max_fee_inr || 0) || undefined;

  const faqs = college?.name ? buildCollegeFaqs(college) : [];
  const schemaCourses = Array.isArray(college?.courses)
    ? college.courses
        .filter((c: any) => c?.display_name || c?.degree || c?.name)
        .slice(0, 12)
        .map((c: any) => ({
          name: String(c.display_name || c.degree || c.name),
          providerName: college?.name || undefined,
          timeRequired: c.duration ? String(c.duration) : undefined,
          feeInr: Number(c.annual_fee_inr || 0) || undefined,
        }))
    : [];

  return (
    <>
      {college?.name && (
        <JsonLd
          breadcrumbs={[
            { name: "Home", url: "/" },
            ...(college.state ? [{ name: college.state, url: `/states/${encodeURIComponent(String(college.state).toLowerCase().replace(/\s+/g, "-"))}` }] : []),
            { name: college.name, url: `/college/${params.slug}` },
          ]}
          organization={{
            type: "CollegeOrUniversity",
            name: college.name,
            url: `/college/${params.slug}`,
            description: college.description ? String(college.description).slice(0, 250) : undefined,
            image: college.cover_image_url || college.logo_url || undefined,
            telephone: college.phone || undefined,
            email: college.email || undefined,
            addressLocality: college.city || "",
            addressRegion: college.state || "",
            postalCode: college.pincode || undefined,
            lowPrice: lowFee,
            highPrice: highFee,
            priceRange: lowFee ? `₹${lowFee.toLocaleString("en-IN")}${highFee && highFee !== lowFee ? ` - ₹${highFee.toLocaleString("en-IN")}` : ""}` : undefined,
            rating: Number(college.rating) || 4.5,
            reviewCount: Math.max(Number(college.reviews_count || 0), approvedReviews.length, 1),
            reviews: approvedReviews.map((r: any) => ({
              author: r.author || "Verified Parent",
              rating: Number(r.rating) || 5,
              comment: r.comment || "",
              datePublished: r.isoDate || undefined,
            })),
          }}
          courses={schemaCourses}
          faqs={faqs}
        />
      )}
      <AqCollegeProfileClient slug={params.slug} initialData={college} />
    </>
  );
}
