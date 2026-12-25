import { MetadataRoute } from "next";
import { ALL_LEGACY_SITEMAP_PATHS, LEGACY_CSV_PATHS, LEGACY_SITE_URL } from "./data/legacySeoData";
import { API_URL } from "./lib/api";
import {
  buildBoardingDetailPath,
  buildCollegeDetailPath,
  getCollegeCategoryPrefix,
  slugifyUrlPart,
} from "./lib/urlHelpers";

export const dynamic = "force-dynamic";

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

  // Dynamic colleges, boarding schools, and blogs from backend DB
  const [colRes, bsRes, blogRes] = await Promise.allSettled([
    fetch(`${API_URL}/colleges/sitemap-items/`, { cache: "no-store" }),
    fetch(`${API_URL}/boarding-schools/sitemap-items/`, { cache: "no-store" }),
    fetch(`${API_URL}/blogs/`, { cache: "no-store" }),
  ]);

  if (colRes.status === "fulfilled" && colRes.value.ok) {
    try {
      const colleges = await colRes.value.json();
      if (Array.isArray(colleges)) {
        for (const c of colleges) {
          if (!c?.slug && !c?.name) continue;
          pushUrl(buildCollegeDetailPath(c), 0.85, "weekly");
          const prefix = getCollegeCategoryPrefix(c);
          const stSlug = slugifyUrlPart(c.state);
          const ctSlug = slugifyUrlPart(c.city);
          if (stSlug) pushUrl(`/${prefix}-in-${stSlug}`, 0.9, "weekly");
          if (ctSlug) pushUrl(`/${prefix}-in-${ctSlug}`, 0.85, "weekly");
        }
      }
    } catch {}
  }

  if (bsRes.status === "fulfilled" && bsRes.value.ok) {
    try {
      const schools = await bsRes.value.json();
      if (Array.isArray(schools)) {
        for (const s of schools) {
          if (!s?.slug && !s?.name) continue;
          pushUrl(buildBoardingDetailPath(s), 0.85, "weekly");
          const stSlug = slugifyUrlPart(s.state);
          const ctSlug = slugifyUrlPart(s.city);
          if (stSlug) pushUrl(`/boarding-school-in-${stSlug}`, 0.9, "weekly");
          if (ctSlug) pushUrl(`/boarding-school-in-${ctSlug}`, 0.85, "weekly");
        }
      }
    } catch {}
  }

  if (blogRes.status === "fulfilled" && blogRes.value.ok) {
    try {
      const data = await blogRes.value.json();
      for (const b of data?.results || []) {
        if (b?.slug) pushUrl(`/blog/${b.slug}`, 0.75, "weekly");
      }
    } catch {}
  }

  return entries;
}
