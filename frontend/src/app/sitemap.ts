import { MetadataRoute } from "next";
import { INSTITUTIONS_DATA } from "./data/institutions";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://proeduserv.com";

  // Static high-priority pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/boarding-schools`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/engineering-colleges`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/management-colleges`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/states`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  // Dynamic institution profiles
  const institutionPages: MetadataRoute.Sitemap = INSTITUTIONS_DATA.map((item) => ({
    url: `${baseUrl}/institution/${item.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  return [...staticPages, ...institutionPages];
}
