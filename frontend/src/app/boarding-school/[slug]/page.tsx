import type { Metadata } from "next";
import { AqBoardingSchoolProfileClient } from "../../components/AqBoardingSchoolProfileClient";
import JsonLd from "../../components/JsonLd";
import { API_URL } from "../../lib/api";

async function fetchSchoolAndReviews(slug: string) {
  try {
    const [bsRes, revRes] = await Promise.all([
      fetch(`${API_URL}/boarding-schools/${encodeURIComponent(slug)}/`, { next: { revalidate: 300 } }),
      fetch(`${API_URL}/portal/reviews/?slug=${encodeURIComponent(slug)}`, { next: { revalidate: 120 } }),
    ]);
    const school = bsRes.ok ? await bsRes.json() : null;
    const revJson = revRes.ok ? await revRes.json() : null;
    return { school, approvedReviews: Array.isArray(revJson?.results) ? revJson.results : [] };
  } catch {
    return { school: null, approvedReviews: [] };
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  try {
    const res = await fetch(`${API_URL}/boarding-schools/${encodeURIComponent(params.slug)}/`, {
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const s = await res.json();
      if (s?.name) {
        const loc = [s.city, s.state].filter(Boolean).join(", ");
        const title = s.seo_title || `${s.name}${loc ? `, ${loc}` : ""} – Boarding Fees, Admission & Facilities | ProEduServ`;
        const description =
          s.seo_description ||
          (s.description && String(s.description).slice(0, 155)) ||
          `Explore ${s.name}${loc ? ` in ${loc}` : ""}: curriculum boards, grades, hostel facilities, annual boarding fees, and admissions.`;
        return {
          title,
          description,
          openGraph: { title, description, type: "website" },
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

  const faqs = Array.isArray(school?.faqs)
    ? school.faqs
        .filter((f: any) => f.question && f.answer)
        .map((f: any) => ({ question: String(f.question), answer: String(f.answer) }))
    : [];

  return (
    <>
      {school?.name && (
        <JsonLd
          breadcrumbs={[
            { name: "Home", url: "/" },
            { name: "Boarding Schools", url: "/boarding-schools" },
            ...(school.state ? [{ name: school.state, url: `/boarding-schools/${encodeURIComponent(String(school.state).toLowerCase().replace(/\s+/g, "-"))}` }] : []),
            { name: school.name, url: `/boarding-school/${params.slug}` },
          ]}
          organization={{
            type: "School",
            name: school.name,
            url: `/boarding-school/${params.slug}`,
            description: school.description ? String(school.description).slice(0, 250) : undefined,
            image: school.cover_image_url || school.logo_url || undefined,
            telephone: school.phone || undefined,
            email: school.email || undefined,
            addressLocality: school.city || "",
            addressRegion: school.state || "",
          }}
          faqs={faqs}
        />
      )}
      <AqBoardingSchoolProfileClient
        slug={params.slug}
        initialSchool={school}
        initialApprovedReviews={approvedReviews}
      />
    </>
  );
}
