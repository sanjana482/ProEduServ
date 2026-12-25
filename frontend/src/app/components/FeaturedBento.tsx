"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatViews } from "../lib/formatViews";
import { resolveMediaOriginUrl } from "../lib/api";
import { buildBoardingDetailPath, buildCollegeDetailPath } from "../lib/urlHelpers";

/**
 * Homepage "Featured" section – Bento Spotlight layout.
 * Left: one big spotlight card. Right: the other featured campuses.
 * Clicking a card on the right moves it into the spotlight.
 *
 * Accepts items from BOTH sources:
 *  - /featured-showcase/ (Auto mode – Showcase Manager)
 *  - homepage CMS manual picks (Manual mode – Homepage Control)
 */

export interface BentoSource {
  id?: number | string;
  kind?: "college" | "boarding_school";
  name: string;
  slug?: string;
  city?: string;
  state?: string;
  rating?: number;
  reviews?: number;
  views?: number;
  badge?: string;
  category?: string;
  image?: string;
  logo?: string;
  description?: string;
  established?: number | null;
  boards?: string[];
  boardingType?: string;
  boarding_type?: string;
  gender?: string;
  gender_type?: string;
  fee_min?: number | null;
  feeMin?: number | null;
  metric1Label?: string;
  metric1Value?: string;
  metric2Label?: string;
  metric2Value?: string;
  link?: string;
}

export interface BentoItem {
  key: string;
  kind: "college" | "boarding_school";
  name: string;
  city: string;
  state: string;
  rating: number;
  reviews: number;
  views: number;
  badge: string;
  image: string;
  logo: string;
  description: string;
  established: number | null;
  tag: string; // small orange label on the compact card, e.g. "CISCE / ICSE"
  chips: string[];
  feeText: string;
  href: string;
}

const GENERIC_BADGES = new Set(["", "featured", "featured campus", "live featured placement"]);

export function formatFee(n?: number | null): string {
  if (!n || n <= 0) return "";
  if (n >= 100000) {
    const lakhs = n / 100000;
    const txt = lakhs >= 10 ? lakhs.toFixed(1) : lakhs.toFixed(2);
    return `From ₹${txt.replace(/\.?0+$/, "")} Lakhs/yr`;
  }
  return `From ₹${n.toLocaleString("en-IN")}/yr`;
}

export function normalize(src: BentoSource, fallbackCategory: string): BentoItem {
  const kind: "college" | "boarding_school" =
    src.kind || (src.category && /boarding/i.test(src.category) ? "boarding_school" : "college");
  const slug = src.slug || "";

  // Older manual picks stored "/college/<slug>" even for boarding schools.
  let href =
    src.link ||
    (kind === "boarding_school"
      ? buildBoardingDetailPath({ ...src, slug })
      : buildCollegeDetailPath({ ...src, slug, category: src.category || fallbackCategory }));
  if (kind === "boarding_school" && href.startsWith("/college/")) {
    href = buildBoardingDetailPath({ ...src, slug: href.replace("/college/", "") });
  }

  const boards = (src.boards || []).filter(Boolean);
  // PES_BOARDING_LABEL_V16
  const rawBtype = src.boardingType || src.boarding_type || "";
  const btype = /^full\s*(residential|boarding)$|^residential$/i.test(rawBtype.trim()) ? "Boarding School" : rawBtype;
  const gender = src.gender || src.gender_type || "";
  const fee = formatFee(src.fee_min ?? src.feeMin);

  let feeText = fee;
  if (!feeText && src.metric1Value && /fee/i.test(src.metric1Label || "")) {
    feeText = /on request|check/i.test(src.metric1Value) ? src.metric1Value : `From ${src.metric1Value}/yr`;
  }

  const chips: string[] = [];
  if (boards.length) chips.push(boards.join(" & "));
  if (kind === "boarding_school") {
    if (gender) chips.push(/boarding/i.test(gender) ? gender : `${gender} Boarding`);
    else if (btype) chips.push(btype);
  }
  if (!chips.length && src.badge && !GENERIC_BADGES.has(src.badge.trim().toLowerCase())) chips.push(src.badge);
  if (src.metric2Value && !chips.length) chips.push(`${src.metric2Label ? src.metric2Label + ": " : ""}${src.metric2Value}`);
  if (feeText) chips.push(feeText);

  const rawBadge = (src.badge || "").trim();
  const badge = GENERIC_BADGES.has(rawBadge.toLowerCase())
    ? kind === "boarding_school"
      ? "Boarding School"
      : src.category || fallbackCategory || "Featured"
    : rawBadge;

  return {
    key: `${kind}-${src.id ?? slug ?? src.name}`,
    kind,
    name: src.name,
    city: src.city || "",
    state: src.state || "",
    rating: Number(src.rating || 4.6),
    reviews: Number(src.reviews || 0),
    views: Number(src.views || 0),
    badge,
    image: resolveMediaOriginUrl(src.image || ""),
    logo: resolveMediaOriginUrl(src.logo || ""),
    description:
      src.description ||
      `Featured ${kind === "boarding_school" ? "residential campus" : "higher education institution"} in ${[src.city, src.state].filter(Boolean).join(", ")} with verified admissions, fees and direct enquiry support.`,
    established: src.established || null,
    tag: boards.join(" / ") || btype || (kind === "boarding_school" ? "Boarding School" : src.category || fallbackCategory),
    chips,
    feeText,
    href,
  };
}

function Thumb({ item, className }: { item: BentoItem; className: string }) {
  return (
    <div className={`${className} relative overflow-hidden bg-gradient-to-br from-[#065f46] via-[#0f766e] to-[#064e3b] flex items-center justify-center text-white`}>
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt={item.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <span className="material-symbols-outlined text-3xl opacity-90">
          {item.kind === "boarding_school" ? "school" : "account_balance"}
        </span>
      )}
    </div>
  );
}

const BENTO_CSS = `
@keyframes fb-fade-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fb-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes fb-slide-in { from { opacity: 0; transform: translateX(-22px); } to { opacity: 1; transform: translateX(0); } }
@keyframes fb-zoom { from { transform: scale(1.12); } to { transform: scale(1.0); } }
@keyframes fb-pop { 0% { transform: scale(.85); opacity: 0; } 60% { transform: scale(1.06); opacity: 1; } 100% { transform: scale(1); } }
@keyframes fb-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.fb-img { animation: fb-fade-in .7s ease both, fb-zoom 7s ease-out both; }
.fb-pop { animation: fb-pop .5s cubic-bezier(.2,.9,.3,1.2) both; }
.fb-slide { animation: fb-slide-in .6s cubic-bezier(.2,.8,.2,1) both; }
.fb-rise { animation: fb-fade-up .6s cubic-bezier(.2,.8,.2,1) both; }
.fb-bar { transform-origin: left; animation: fb-progress linear both; }
@media (prefers-reduced-motion: reduce) {
  .fb-img, .fb-pop, .fb-slide, .fb-rise, .fb-bar { animation: none !important; }
}
`;

const AUTOPLAY_MS = 7000;

export default function FeaturedBento({
  items,
  categoryLabel,
}: {
  items: BentoSource[];
  categoryLabel: string;
}) {
  // Show EVERY featured institution that the admin has added (no slice).
  const list = useMemo(() => items.map((i) => normalize(i, categoryLabel)), [items, categoryLabel]);
  const [activeKey, setActiveKey] = useState<string>("");
  const [paused, setPaused] = useState(false);

  // Reset the spotlight whenever the list changes (e.g. category switch).
  const signature = list.map((i) => i.key).join("|");
  useEffect(() => {
    setActiveKey(list[0]?.key || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // Auto-rotate the spotlight (pauses on hover / focus, restarts after a click).
  useEffect(() => {
    if (paused || list.length < 2) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      const idx = Math.max(0, list.findIndex((i) => i.key === activeKey));
      setActiveKey(list[(idx + 1) % list.length].key);
    }, AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [activeKey, paused, list]);

  if (list.length === 0) return null;
  const active = list.find((i) => i.key === activeKey) || list[0];
  const others = list.filter((i) => i.key !== active.key);
  const showBar = list.length > 1 && !paused;

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[1.75fr_1fr] gap-6 items-start"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <style dangerouslySetInnerHTML={{ __html: BENTO_CSS }} />

      {/* ───────── Spotlight card (stays in view while the list scrolls) ───────── */}
      <div className="lg:sticky lg:top-24 relative rounded-[28px] overflow-hidden min-h-[460px] lg:min-h-[530px] shadow-xl bg-gradient-to-br from-[#430d6e] via-[#2b1450] to-[#0f172a] text-white flex">
        {active.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={active.key} src={active.image} alt={active.name} className="fb-img absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1020] via-[#0b1020]/70 to-black/10" />

        <div key={active.key} className="relative z-10 flex flex-col justify-between w-full p-5 md:p-7">
          <div className="flex items-start justify-between gap-3">
            <span className="fb-pop inline-flex items-center rounded-full bg-[#fc6a1f] px-4 py-1.5 text-sm font-bold shadow">
              {active.badge}
            </span>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span
                className="fb-pop inline-flex items-center gap-1 rounded-full bg-black/45 backdrop-blur px-3 py-1.5 text-sm font-semibold"
                style={{ animationDelay: "100ms" }}
                title={`${active.views.toLocaleString("en-IN")} views`}
              >
                <span className="material-symbols-outlined text-base text-amber-300">visibility</span>
                {active.views === 1 ? "1 view" : `${formatViews(active.views)} views`}
              </span>
              <span className="fb-pop inline-flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur px-3.5 py-1.5 text-sm font-semibold" style={{ animationDelay: "120ms" }}>
                <span className="text-amber-400">★</span>
                {active.rating.toFixed(1)}
                {active.reviews > 0 && <span className="font-normal text-white/80">({active.reviews}+ parent reviews)</span>}
              </span>
            </div>
          </div>

          <div>
            <div className="fb-slide flex items-center gap-3 mb-3" style={{ animationDelay: "80ms" }}>
              <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center overflow-hidden shrink-0">
                {active.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={active.logo} alt="" className="w-full h-full object-contain p-1" />
                ) : (
                  <span className="material-symbols-outlined text-[#430d6e] text-2xl">school</span>
                )}
              </div>
              <span className="text-sm font-medium text-white/90 flex items-center gap-1 min-w-0">
                <span className="material-symbols-outlined text-base text-[#fc6a1f]">location_on</span>
                <span className="truncate">
                  {[active.city, active.state].filter(Boolean).join(", ")}
                  {active.established ? ` · Est. ${active.established}` : ""}
                </span>
              </span>
            </div>

            <h3 className="fb-slide font-serif text-3xl md:text-4xl font-bold leading-tight mb-3" style={{ animationDelay: "160ms" }}>
              {active.name}
            </h3>
            <p className="fb-slide text-sm md:text-base text-white/85 max-w-3xl line-clamp-3" style={{ animationDelay: "240ms" }}>
              {active.description}
            </p>

            <div className="fb-rise mt-5 pt-5 border-t border-white/20 flex flex-wrap items-center justify-between gap-3" style={{ animationDelay: "320ms" }}>
              <div className="flex flex-wrap gap-2.5">
                {active.chips.map((c) => (
                  <span key={c} className="rounded-lg border border-white/30 bg-white/10 px-3.5 py-1.5 text-xs md:text-sm font-semibold">
                    {c}
                  </span>
                ))}
              </div>
              <Link
                href={active.href}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] hover:bg-[#e85d12] hover:-translate-y-0.5 hover:shadow-xl active:scale-95 transition-all px-6 py-3 text-sm font-bold shadow-lg"
              >
                View Details <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* auto-play progress bar */}
        {showBar && (
          <div className="absolute left-0 right-0 bottom-0 h-1 bg-white/10 z-20">
            <div key={active.key} className="fb-bar h-full bg-[#fc6a1f]" style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
          </div>
        )}
      </div>

      {/* ───────── All other featured campuses ───────── */}
      <div className="flex flex-col min-w-0">
        <div className="flex items-center justify-between text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-3 px-1">
          <span>More featured campuses ({others.length})</span>
          <span className="hidden sm:inline">Click any card to spotlight</span>
        </div>
        <div className="flex flex-col gap-4">
          {others.length === 0 && (
            <p className="text-sm text-slate-500 px-1">Only one campus is featured right now.</p>
          )}
          {others.map((item, idx) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveKey(item.key)}
              style={{ animationDelay: `${Math.min(idx, 8) * 90}ms` }}
              className="fb-rise group text-left bg-white rounded-2xl border border-slate-200 hover:border-[#fc6a1f]/60 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-4 flex gap-4 cursor-pointer"
            >
              <div className="w-24 h-24 rounded-xl shrink-0 overflow-hidden">
                <Thumb item={item} className="w-full h-full transition-transform duration-500 group-hover:scale-110" />
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#c2410c] truncate">{item.tag}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.views > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-600"
                        title={`${item.views.toLocaleString("en-IN")} views`}
                      >
                        <span className="material-symbols-outlined text-sm text-[#430d6e]">visibility</span>
                        {formatViews(item.views)}
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-700">
                      <span className="text-amber-500">★</span> {item.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
                <div className="min-w-0">
                  <h4 className="font-serif text-lg font-bold text-[#430d6e] leading-snug truncate">{item.name}</h4>
                  <p className="text-xs text-slate-500 truncate">{[item.city, item.state].filter(Boolean).join(", ")}</p>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800 truncate">
                    {item.feeText || (item.kind === "boarding_school" ? "Approx. ₹1.5L – ₹5L/yr" : "Approx. ₹1L – ₹4L/yr")}
                  </span>
                  <span className="font-bold text-[#fc6a1f] shrink-0 transition-transform group-hover:translate-x-1">Spotlight →</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
