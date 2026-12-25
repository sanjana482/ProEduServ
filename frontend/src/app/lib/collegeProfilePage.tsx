import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { AqCollegeProfileClient } from "../components/AqCollegeProfileClient";
import JsonLd from "../components/JsonLd";
import { API_URL } from "./api";
import { LEGACY_SITE_URL, findLegacyVendorBySlugOrName } from "../data/legacySeoData";
import { buildCollegeFaqs } from "./richFaqHelpers";
import { buildCollegeDetailPath, buildInstitutionDetailSlug, getCollegeCategoryPrefix } from "./urlHelpers";

export async function fetchCollegeProfileAndReviews(slug: string) {
  try {
    const colRes = await fetch(`${API_URL}/colleges/${encodeURIComponent(slug)}/`, { next: { revalidate: 300 } });
    const college = colRes.ok ? await colRes.json() : null;
    const reviewSlug = college?.slug || slug;
    const revRes = await fetch(`${API_URL}/portal/reviews/?slug=${encodeURIComponent(reviewSlug)}`, {
      next: { revalidate: 120 },
    });
    const revJson = revRes.ok ? await revRes.json() : null;
    return { college, approvedReviews: Array.isArray(revJson?.results) ? revJson.results : [] };
  } catch {
    return { college: null, approvedReviews: [] };
  }
}

export async function generateCollegeMetadata(
  slug: string,
  routePrefix?: "engineering-college" | "management-college"
): Promise<Metadata> {
  try {
    const res = await fetch(`${API_URL}/colleges/${encodeURIComponent(slug)}/`, {
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const c = await res.json();
      if (c?.name) {
        const loc = [c.city, c.state].filter(Boolean).join(", ");
        const leg = findLegacyVendorBySlugOrName(c.slug || slug, c.name);
        const title =
          c.seo_title ||
          leg?.title ||
          `${c.name}${loc ? `, ${loc}` : ""} – Fees, Courses, Cutoffs & Placements | ProEduServ`;
        const description =
          c.seo_description ||
          leg?.description ||
          (c.description && String(c.description).slice(0, 155)) ||
          `Explore ${c.name}${loc ? ` in ${loc}` : ""}: courses, eligibility, annual tuition fees, entrance exams, cutoffs, placements, and campus reviews.`;
        const canonicalPath = buildCollegeDetailPath(c);
        const canonical = `${LEGACY_SITE_URL}${routePrefix ? `/${routePrefix}/${buildInstitutionDetailSlug(c)}` : canonicalPath}`;
        return {
          title,
          description,
          alternates: { canonical: `${LEGACY_SITE_URL}${canonicalPath}` },
          openGraph: { title, description, url: canonical, type: "website" },
        };
      }
    }
  } catch {
    // fallback below
  }
  const readable = slug.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
  return {
    title: `${readable} – Courses, Fees & Admissions | ProEduServ`,
  };
}

export async function renderCollegeProfilePage(
  slug: string,
  currentPrefix: "college" | "engineering-college" | "management-college"
) {
  const { college, approvedReviews } = await fetchCollegeProfileAndReviews(slug);

  if (college?.name) {
    const expectedPrefix = getCollegeCategoryPrefix(college);
    const expectedSlug = buildInstitutionDetailSlug(college);
    if (currentPrefix !== expectedPrefix || slug !== expectedSlug) {
      permanentRedirect(`/${expectedPrefix}/${expectedSlug}`);
    }
  }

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

  const collegeLoc = [college?.city, college?.state].filter(Boolean).join(", ");
  const collegeDesc = college?.description
    ? String(college.description).slice(0, 250)
    : `Explore ${college?.name || "this college"}${collegeLoc ? ` in ${collegeLoc}` : ""}: courses, annual fees, cutoffs, placements, and admissions.`;
  const schemaLowFee = lowFee || 100000;
  const schemaHighFee = highFee || Math.max(schemaLowFee, 400000);
  const canonicalPath = college?.name ? buildCollegeDetailPath(college) : `/${currentPrefix}/${slug}`;

  return (
    <>
      {college?.name && (
        <JsonLd
          pageSchema={{
            type: "WebPage",
            name: `${college.name}${collegeLoc ? `, ${collegeLoc}` : ""} – Courses, Fees, Placements & Admissions`,
            url: canonicalPath,
            description: collegeDesc,
          }}
          place={{
            name: `${college.name}${collegeLoc ? `, ${collegeLoc}` : ""} Campus`,
            url: canonicalPath,
            description: collegeDesc,
            image: college.cover_image_url || college.logo_url || undefined,
            telephone: college.phone || undefined,
            streetAddress: college.address || [college.city, college.state, "India"].filter(Boolean).join(", "),
            addressLocality: college.city || "",
            addressRegion: college.state || "",
            postalCode: college.pincode || undefined,
            hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([college.name, college.city, college.state].filter(Boolean).join(", "))}`,
          }}
          breadcrumbs={[
            { name: "Home", url: "/" },
            ...(college.state
              ? [
                  {
                    name: college.state,
                    url: `/${getCollegeCategoryPrefix(college)}-in-${encodeURIComponent(String(college.state).toLowerCase().replace(/\s+/g, "-"))}`,
                  },
                ]
              : []),
            { name: college.name, url: canonicalPath },
          ]}
          organization={{
            type: "CollegeOrUniversity",
            name: college.name,
            url: canonicalPath,
            description: collegeDesc,
            image: college.cover_image_url || college.logo_url || undefined,
            telephone: college.phone || undefined,
            email: college.email || undefined,
            streetAddress: college.address || undefined,
            addressLocality: college.city || "",
            addressRegion: college.state || "",
            postalCode: college.pincode || undefined,
            lowPrice: schemaLowFee,
            highPrice: schemaHighFee,
            priceRange: `₹${schemaLowFee.toLocaleString("en-IN")}${schemaHighFee !== schemaLowFee ? ` - ₹${schemaHighFee.toLocaleString("en-IN")}` : ""}`,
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
      <AqCollegeProfileClient slug={college?.slug || slug} initialData={college} />
    </>
  );
}
