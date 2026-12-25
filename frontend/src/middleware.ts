import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const INDIAN_STATE_SLUGS = new Set([
  "andhra-pradesh", "arunachal-pradesh", "assam", "bihar", "chandigarh",
  "chhattisgarh", "dadra-and-nagar-haveli", "daman-and-diu", "delhi", "delhi-ncr",
  "goa", "gujarat", "haryana", "himachal-pradesh", "jammu-and-kashmir",
  "jharkhand", "karnataka", "kerala", "ladakh", "lakshadweep",
  "madhya-pradesh", "maharashtra", "manipur", "meghalaya", "mizoram",
  "nagaland", "odisha", "puducherry", "punjab", "rajasthan",
  "sikkim", "tamil-nadu", "telangana", "tripura", "uttar-pradesh",
  "uttarakhand", "west-bengal",
]);

const LEGACY_PREFIXES: Array<[string, "boarding" | "engineering" | "management", "city" | "state"]> = [
  ["/boarding-school-in-", "boarding", "city"],
  ["/engineering-college-in-", "engineering", "city"],
  ["/management-college-in-", "management", "city"],
  ["/boarding-school-available-in-", "boarding", "state"],
  ["/engineering-college-available-in-", "engineering", "state"],
  ["/management-college-available-in-", "management", "state"],
];

const REDIRECT_CACHE_TTL_MS = 30_000;
let cachedRedirects: { rules: Array<{ source_path: string; target_url: string; status_code?: number }>; ts: number } | null = null;

async function getDynamicRedirects() {
  const now = Date.now();
  if (cachedRedirects && now - cachedRedirects.ts < REDIRECT_CACHE_TTL_MS) {
    return cachedRedirects.rules;
  }
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8003/api").replace(/\/+$/, "");
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch(`${apiBase}/redirects/`, { cache: "no-store", signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const rules = Array.isArray(data?.results) ? data.results : [];
      cachedRedirects = { rules, ts: now };
      return rules;
    }
  } catch {
    // ignore timeout/network error and keep serving site
  }
  return cachedRedirects?.rules || [];
}

export async function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase().split(":")[0];
  if (host === "proeduserv.com") {
    const target = `https://www.proeduserv.com${req.nextUrl.pathname}${req.nextUrl.search}`;
    return NextResponse.redirect(target, 301);
  }

  const rawPathname = req.nextUrl.pathname || "/";
  const p = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, "") : rawPathname;
  const pl = p.toLowerCase();
  const fullWithQuery = `${pl}${req.nextUrl.search || ""}`.toLowerCase();

  // Execute Super Admin 301/302 Redirect Rules (excluding admin/login pages)
  if (!pl.startsWith("/super-admin") && !pl.startsWith("/login")) {
    const rules = await getDynamicRedirects();
    for (const r of rules) {
      const src = String(r.source_path || "").trim().toLowerCase();
      if (!src) continue;
      const srcNoTrail = src.length > 1 ? src.replace(/\/+$/, "") : src;
      if (fullWithQuery === src || fullWithQuery === srcNoTrail || pl === srcNoTrail) {
        const dest = String(r.target_url || "/").trim() || "/";
        const code = r.status_code === 302 ? 302 : 301;
        return NextResponse.redirect(new URL(dest, req.url), code);
      }
    }
  }

  // Board x State / City boarding school listings (e.g. /cbse/boarding-school-in-arunachal-pradesh)
  const boardMatch = pl.match(/^\/(cbse|ib|icse|igcse|state-board)\/(boarding-school-available-in-|boarding-school-in-)(.+)$/);
  if (boardMatch) {
    const boardSlug = boardMatch[1];
    const prefix = boardMatch[2];
    const slugPart = p.slice(1 + boardSlug.length + 1 + prefix.length);
    if (slugPart) {
      if (prefix === "boarding-school-available-in-") {
        return NextResponse.redirect(
          new URL(`/${boardSlug}/boarding-school-in-${slugPart}${req.nextUrl.search || ""}`, req.url),
          301
        );
      }
      const scope = INDIAN_STATE_SLUGS.has(slugPart.toLowerCase()) ? "state" : "city";
      const url = req.nextUrl.clone();
      url.pathname = `/legacy-listing/boarding/${scope}/${encodeURIComponent(slugPart)}`;
      url.searchParams.set("board", boardSlug);
      url.searchParams.set("legacyPath", p);
      return NextResponse.rewrite(url);
    }
  }

  for (const [prefix, category, defaultScope] of LEGACY_PREFIXES) {
    if (pl.startsWith(prefix) && p.length > prefix.length) {
      const slugPart = p.slice(prefix.length);
      if (prefix.endsWith("-available-in-")) {
        const cleanPrefix = prefix.replace("-available-in-", "-in-");
        return NextResponse.redirect(
          new URL(`${cleanPrefix}${slugPart}${req.nextUrl.search || ""}`, req.url),
          301
        );
      }
      const slugLower = slugPart.toLowerCase();
      const scope =
        defaultScope === "city" && INDIAN_STATE_SLUGS.has(slugLower)
          ? "state"
          : defaultScope;
      const url = req.nextUrl.clone();
      url.pathname = `/legacy-listing/${category}/${scope}/${encodeURIComponent(slugPart)}`;
      url.searchParams.set("legacyPath", p);
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|favicon|icon|images/|assets/|robots.txt|sitemap.xml).*)",
  ],
};
