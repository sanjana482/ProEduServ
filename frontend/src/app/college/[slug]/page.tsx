import type { Metadata } from "next";
import { AqCollegeProfileClient } from "../../components/AqCollegeProfileClient";
import { API_URL } from "../../lib/api";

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
        const title = `${c.name}${loc ? `, ${loc}` : ""} – Fees, Courses, Cutoffs & Placements | ProEduServ`;
        const description =
          (c.description && String(c.description).slice(0, 155)) ||
          `Explore ${c.name}${loc ? ` in ${loc}` : ""}: courses, eligibility, annual tuition fees, entrance exams, cutoffs, placements, and campus reviews.`;
        return {
          title,
          description,
          openGraph: { title, description, type: "website" },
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

export default function CollegeProfilePage({
  params,
}: {
  params: { slug: string };
}) {
  return <AqCollegeProfileClient slug={params.slug} />;
}
