import { MetadataRoute } from "next";
import { ALL_LEGACY_SITEMAP_PATHS, LEGACY_CSV_PATHS, LEGACY_SITE_URL } from "./data/legacySeoData";
import { API_URL } from "./lib/api";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || LEGACY_SITE_URL).replace(/\/+$/, "");
  const now = new Date();
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  const pushUrl = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly") => {
    const raw = path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}`;
    const [rawPath, rawQuery] = raw.split("?");
    const safePath =
      rawPath === "/"
        ? "/"
        : rawPath
            .split("/")
            .map((seg) => {
              if (!seg) return "";
              try {
                return encodeURIComponent(decodeURIComponent(seg));
              } catch {
                return encodeURIComponent(seg);
              }
            })
            .join("/");
    const safeQuery = rawQuery ? `?${rawQuery.replace(/&/g, "&amp;")}` : "";
    const full = safePath === "/" ? `${baseUrl}/${safeQuery}` : `${baseUrl}${safePath}${safeQuery}`;
    if (seen.has(full)) return;
    seen.add(full);
    entries.push({ url: full, lastModified: now, changeFrequency, priority });
  };

  for (const rawPath of [...LEGACY_CSV_PATHS, ...ALL_LEGACY_SITEMAP_PATHS]) {
    const p = rawPath.replace("-available-in-", "-in-");
    const pri =
      p === "/"
        ? 1.0
        : p.includes("-in-") || p.startsWith("/explore/")
        ? 0.9
        : p.startsWith("/vendor-details/")
        ? 0.85
        : 0.8;
    pushUrl(p, pri, p === "/" ? "daily" : "weekly");
  }

  // PES_AFFILIATED_SITEMAP_V13
  const affiliatedHubs: string[] = [];
  for (const b of ["cbse", "ib", "icse", "igcse", "state-board"]) {
    affiliatedHubs.push(`/affilated/${b}/state`, `/affilated/${b}/city`);
  }
  for (const hub of ["/boarding-schools", "/engineering-colleges", "/management-colleges", "/blog", "/states", ...affiliatedHubs]) {
    pushUrl(hub, 0.9, "daily");
  }

  try {
    const res = await fetch(`${API_URL}/blogs/`, { next: { revalidate: 300 } });
    if (res.ok) {
      const data = await res.json();
      for (const b of data.results || []) {
        if (b?.slug) pushUrl(`/blog/${b.slug}`, 0.75, "weekly");
      }
    }
  } catch {}

  return entries;
}
