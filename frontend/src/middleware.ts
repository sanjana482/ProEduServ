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

export function middleware(req: NextRequest) {
  const rawPathname = req.nextUrl.pathname || "/";
  const p = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, "") : rawPathname;
  const pl = p.toLowerCase();

  // Board x State / City boarding school listings (e.g. /cbse/boarding-school-available-in-arunachal-pradesh)
  const boardMatch = pl.match(/^\/(cbse|ib|icse|igcse|state-board)\/(boarding-school-available-in-|boarding-school-in-)(.+)$/);
  if (boardMatch) {
    const boardSlug = boardMatch[1];
    const prefix = boardMatch[2];
    const slugPart = p.slice(1 + boardSlug.length + 1 + prefix.length);
    if (slugPart) {
      const scope = prefix === "boarding-school-available-in-" ? "state" : "city";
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
