import type { Metadata } from "next";
import Link from "next/link";
import { API_URL } from "../../lib/api";
import { getLegacySeoByPath } from "../../data/legacySeoData";
import { CounsellorCtaButton } from "../../components/CounsellorCtaButton";
import JsonLd from "../../components/JsonLd";

export const revalidate = 300;

const EXPLORE_GUIDES: Record<string, { heading: string; intro: string; sections: Array<{ title: string; body: string }>; links: Array<{ label: string; href: string }> }> = {
  "how-proeduservcom-facilitates-engineering-college-admissions": {
    heading: "How ProEduServ.com Facilitates Engineering College Admissions Across India",
    intro: "Navigating B.Tech and B.E. admissions requires transparent comparison of NIRF & NBA rankings, JEE Main / State CET cutoffs, tuition costs, and verified campus placements.",
    sections: [
      {
        title: "Decode Cutoffs, Accreditations & Return on Investment",
        body: "Parents and aspirants can filter autonomous, government, and private engineering colleges by JEE Main, MHT-CET, KCET, WBJEE, and COMEDK eligibility alongside transparent annual fee ranges.",
      },
      {
        title: "Explore Top Engineering States & Tech Hubs",
        body: "Compare institutes directly across Pune, Bengaluru, Hyderabad, Chennai, Delhi NCR, Jaipur, and other major engineering corridors.",
      },
    ],
    links: [
      { label: "Engineering Colleges in Maharashtra", href: "/engineering-college-available-in-maharashtra" },
      { label: "Engineering Colleges in Karnataka", href: "/engineering-college-available-in-karnataka" },
      { label: "Engineering Colleges in Tamil Nadu", href: "/engineering-college-available-in-tamil-nadu" },
      { label: "Engineering Colleges in Uttar Pradesh", href: "/engineering-college-available-in-uttar-pradesh" },
      { label: "Engineering Colleges in Pune", href: "/engineering-college-in-pune" },
      { label: "Engineering Colleges in Hyderabad", href: "/engineering-college-in-hyderabad" },
    ],
  },
  "how-proeduservcom-simplifies-boarding-school-admissions": {
    heading: "How ProEduServ.com Simplifies Boarding School Admissions in India",
    intro: "Finding the right residential school means comparing curriculum boards (CBSE, ICSE/ISC, IB, Cambridge IGCSE), hostel pastoral care, safety, co-curricular infrastructure, and transparent annual fees.",
    sections: [
      {
        title: "Compare Verified Boarding Campuses Side-by-Side",
        body: "Filter 1,300+ residential and day-cum-boarding academies across Dehradun, Mussoorie, Shimla, Ajmer, Ooty, Panchgani, and Bengaluru with zero brokerage or hidden consultancy charges.",
      },
      {
        title: "Explore Leading Boarding School Destinations",
        body: "Browse dedicated guides for India's heritage hill schools and modern international residential campuses.",
      },
    ],
    links: [
      { label: "Boarding Schools in Uttarakhand", href: "/boarding-school-available-in-uttarakhand" },
      { label: "Boarding Schools in Himachal Pradesh", href: "/boarding-school-available-in-himachal-pradesh" },
      { label: "Boarding Schools in Rajasthan", href: "/boarding-school-available-in-rajasthan" },
      { label: "Boarding Schools in Maharashtra", href: "/boarding-school-available-in-maharashtra" },
      { label: "Boarding Schools in Dehradun", href: "/boarding-school-in-dehradun" },
      { label: "Boarding Schools in Mussoorie", href: "/boarding-school-in-mussoorie" },
    ],
  },
  "proeduservcom-your-ultimate-educational-comparison-platform": {
    heading: "ProEduServ.com — India's Free Educational Comparison & Admissions Discovery Platform",
    intro: "ProEduServ.com empowers families and students to evaluate boarding schools, engineering colleges, and management (MBA/PGDM) institutes with clarity, verified fees, and transparent rankings.",
    sections: [
      {
        title: "One Trusted Platform for Schools, B.Tech & MBA Discovery",
        body: "Search across every Indian state and city to compare verified institutional fees, academic affiliations, entrance test requirements, and parent reviews—completely free of cost.",
      },
      {
        title: "Start Exploring by Category or State",
        body: "Jump directly to top-ranked residential schools, engineering colleges, and management institutes across India.",
      },
    ],
    links: [
      { label: "All Boarding Schools", href: "/boarding-schools" },
      { label: "All Engineering Colleges", href: "/engineering-colleges" },
      { label: "All Management Colleges", href: "/management-colleges" },
      { label: "Management Colleges in Maharashtra", href: "/management-college-available-in-maharashtra" },
      { label: "Boarding Schools in Dehradun", href: "/boarding-school-in-dehradun" },
      { label: "Engineering Colleges in Bengaluru", href: "/engineering-college-in-bangalore" },
    ],
  },
};

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const path = `/explore/${params.slug}`;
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
      type: "article",
    },
  };
}

export default async function ExploreGuidePage({ params }: { params: { slug: string } }) {
  const guide = EXPLORE_GUIDES[params.slug] || EXPLORE_GUIDES["proeduservcom-your-ultimate-educational-comparison-platform"];
  let dbPost: any = null;
  try {
    const res = await fetch(`${API_URL}/blogs/${encodeURIComponent(params.slug)}/`, { next: { revalidate: 300 } });
    if (res.ok) dbPost = await res.json();
  } catch {}

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <JsonLd
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Admission Guides", url: "/blog" },
          { name: dbPost?.title || guide.heading, url: `/explore/${params.slug}` },
        ]}
        pageSchema={{
          type: "WebPage",
          name: dbPost?.title || guide.heading,
          url: `/explore/${params.slug}`,
          description: dbPost?.excerpt || guide.intro,
        }}
      />
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-primary font-semibold">Home</Link>
        <span>/</span>
        <Link href="/blog" className="hover:text-primary font-semibold">Admission Guides</Link>
      </nav>

      <header className="space-y-4">
        <span className="inline-block rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-[#4b1a7a] uppercase tracking-wider">
          ProEduServ Admissions Guide
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#35115c] leading-tight">
          {dbPost?.title || guide.heading}
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          {dbPost?.excerpt || guide.intro}
        </p>
      </header>

      <div className="space-y-6">
        {guide.sections.map((sec, idx) => (
          <section key={idx} className="rounded-2xl border border-purple-100 bg-white p-6 space-y-2 shadow-xs">
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#35115c]">{sec.title}</h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-purple-100 bg-[#faf7fc] p-6 space-y-4">
        <h3 className="font-serif text-lg font-bold text-[#35115c]">Quick Directory Links</h3>
        <div className="flex flex-wrap gap-2.5">
          {guide.links.map((lk) => (
            <Link
              key={lk.href}
              href={lk.href}
              className="rounded-xl border border-purple-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#35115c] hover:border-[#fc6a1f] hover:text-[#fc6a1f] transition"
            >
              {lk.label}
            </Link>
          ))}
        </div>
      </section>

      <div className="rounded-3xl bg-gradient-to-r from-[#2a0f6b] to-[#4b1a7a] p-7 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-serif text-2xl font-bold">Need Personalized 2027-28 Shortlisting?</h3>
          <p className="text-xs sm:text-sm text-purple-100 mt-1">Speak with ProEduServ&apos;s academic counselors for free fee comparisons &amp; admission guidance.</p>
        </div>
        <CounsellorCtaButton />
      </div>
    </article>
  );
}
