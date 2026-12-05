import { MetadataRoute } from "next";
import { INSTITUTIONS_DATA } from "./data/institutions";
import { API_URL } from "./lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://proeduserv.com";

  // Static high-priority pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/boarding-schools`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/engineering-colleges`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/management-colleges`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/blog`, lastModified: new Date(), changeFrequency: "daily", priority: 0.85 },
    { url: `${baseUrl}/states`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
  ];

  // Dynamic institution profiles
  const institutionPages: MetadataRoute.Sitemap = INSTITUTIONS_DATA.map((item) => ({
    url: `${baseUrl}/institution/${item.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  // Dynamic published blogs from Django DB
  let blogPages: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/blogs/`, { next: { revalidate: 300 } });
    if (res.ok) {
      const data = await res.json();
      blogPages = (data.results || []).map((b: any) => ({
        url: `${baseUrl}/blog/${b.slug}`,
        lastModified: new Date(b.created_at || Date.now()),
        changeFrequency: "weekly" as const,
        priority: 0.75,
      }));
    }
  } catch {}

  return [...staticPages, ...institutionPages, ...blogPages];
}
