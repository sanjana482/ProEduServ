"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { API_URL } from "../lib/api";
import { normalize, type BentoItem, type BentoSource } from "./FeaturedBento";
import { formatViews } from "../lib/formatViews";

/**
 * Listing-page "Featured Institutions" strip.
 *  - shows EVERY featured institution (boarding + management + engineering, mixed)
 *  - scrolls by itself, pauses on hover / touch, and can be scrolled by hand
 *    (mouse wheel / trackpad / swipe / arrow buttons)
 *  - loops endlessly
 */

const SPEED_PX_PER_SEC = 45;

const CATEGORY_STYLE: Record<string, string> = {
  "Boarding School": "bg-[#fc6a1f]",
  Management: "bg-[#430d6e]",
  Engineering: "bg-[#0f766e]",
};

function Card({ item, compact }: { item: BentoItem; compact: boolean }) {
  const catLabel = item.badge;
  return (
    <Link
      href={item.href}
      draggable={false}
      className={`group relative shrink-0 rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col ${
        compact ? "w-[210px] sm:w-[230px]" : "w-[290px] sm:w-[320px]"
      }`}
    >
      <div className="relative">
        <div className={`relative overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#065f46] via-[#0f766e] to-[#064e3b] ${compact ? "h-24" : "h-40"}`}>
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.image} alt={item.name} draggable={false} loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/90">
              <span className={`material-symbols-outlined ${compact ? "text-3xl" : "text-5xl"}`}>{item.kind === "boarding_school" ? "school" : "account_balance"}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
          <span className={`absolute top-2 left-2 rounded-full font-bold text-white shadow ${compact ? "px-2 py-0.5 text-[10px]" : "top-3 left-3 px-3 py-1 text-[11px]"} ${CATEGORY_STYLE[catLabel] || "bg-[#fc6a1f]"}`}>
            {catLabel}
          </span>
          <span className={`absolute rounded-full bg-black/55 backdrop-blur font-bold text-white ${compact ? "top-2 right-2 px-2 py-0.5 text-[10px]" : "top-3 right-3 px-2.5 py-1 text-[11px]"}`}>
            <span className="text-amber-400">★</span> {item.rating.toFixed(1)}
          </span>
          {item.views > 0 && (
            <span
              title={`${item.views.toLocaleString("en-IN")} views`}
              className={`absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur font-semibold text-white ${compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]"}`}
            >
              <span className="material-symbols-outlined leading-none" style={{ fontSize: compact ? 11 : 13 }}>visibility</span>
              {formatViews(item.views)}
            </span>
          )}
        </div>

        {/* logo chip overlapping the image edge */}
        <div className={`absolute bg-white border border-slate-200 shadow-md overflow-hidden flex items-center justify-center ${compact ? "-bottom-4 left-3 w-8 h-8 rounded-lg" : "-bottom-5 left-4 w-11 h-11 rounded-xl"}`}>
          {item.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.logo} alt="" draggable={false} loading="lazy" className="w-full h-full object-contain p-1" />
          ) : (
            <span className={`material-symbols-outlined text-[#430d6e] ${compact ? "text-base" : "text-2xl"}`}>school</span>
          )}
        </div>
      </div>

      <div className={`flex flex-col gap-1 flex-1 ${compact ? "p-3 pt-6" : "p-4 pt-7"}`}>
        <h3 className={`font-serif font-bold text-[#430d6e] leading-snug line-clamp-2 ${compact ? "text-sm min-h-[2.3rem]" : "text-lg min-h-[3.1rem]"}`}>{item.name}</h3>
        <p className={`text-slate-500 truncate ${compact ? "text-[11px]" : "text-xs"}`}>{[item.city, item.state].filter(Boolean).join(", ")}</p>
        <div className={`mt-1.5 flex items-center justify-between gap-2 ${compact ? "text-[11px]" : "text-xs"}`}>
          <span className="font-semibold text-slate-800 truncate">{item.feeText || item.tag || "Fees on request"}</span>
          <span className="font-bold text-[#fc6a1f] shrink-0 transition-transform group-hover:translate-x-1">View →</span>
        </div>
      </div>
    </Link>
  );
}

export default function FeaturedCarousel({
  manualItems,
  fallbackItems,
  label = "Editorial & Partner Selection",
  heading = "Featured Institutions",
  size = "normal",
}: {
  manualItems?: BentoSource[];
  fallbackItems?: BentoSource[];
  label?: string;
  heading?: string;
  size?: "normal" | "compact";
}) {
  const compact = size === "compact";
  const [fetched, setFetched] = useState<BentoSource[]>([]);
  const useManual = !!manualItems && manualItems.length > 0;

  useEffect(() => {
    if (useManual) return;
    let active = true;
    fetch(`${API_URL}/featured-showcase/?section=all`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) setFetched(Array.isArray(d?.featured) ? d.featured : []);
      })
      .catch(() => active && setFetched([]));
    return () => {
      active = false;
    };
  }, [useManual]);

  const effectiveRaw = useManual ? manualItems! : (fetched.length > 0 ? fetched : (fallbackItems || []));
  const items = useMemo(() => effectiveRaw.map((i) => normalize(i, "Featured")), [effectiveRaw]);

  const scroller = useRef<HTMLDivElement | null>(null);
  const pos = useRef(0);
  const paused = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reduced, setReduced] = useState(false);

  // Loop only when the cards overflow; duplicate the list so the wrap-around is seamless.
  const [overflowing, setOverflowing] = useState(false);
  const loop = overflowing && items.length > 0;
  const rendered = loop ? [...items, ...items] : items;

  useEffect(() => {
    setReduced(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const check = () => {
      // single-copy width ≈ scrollWidth (or half of it once duplicated)
      const single = loop ? el.scrollWidth / 2 : el.scrollWidth;
      setOverflowing(single > el.clientWidth + 8);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [items.length, loop]);

  const pauseFor = useCallback((ms: number) => {
    paused.current = true;
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    if (ms > 0) {
      resumeTimer.current = setTimeout(() => {
        paused.current = false;
      }, ms);
    }
  }, []);

  // Auto-scroll loop
  useEffect(() => {
    const el = scroller.current;
    if (!el || !loop || reduced) return;
    let raf = 0;
    let last = performance.now();
    pos.current = el.scrollLeft;
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      if (!paused.current) {
        pos.current += (SPEED_PX_PER_SEC * dt) / 1000;
        const half = el.scrollWidth / 2;
        if (pos.current >= half) pos.current -= half;
        el.scrollLeft = pos.current;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loop, reduced, items.length]);

  // Keep the seamless loop while the user scrolls by hand
  const onScroll = () => {
    const el = scroller.current;
    if (!el || !loop) return;
    const half = el.scrollWidth / 2;
    if (el.scrollLeft >= half) el.scrollLeft -= half;
    else if (el.scrollLeft <= 0 && paused.current) el.scrollLeft += half;
    if (paused.current) pos.current = el.scrollLeft;
  };

  const nudge = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    pauseFor(4000);
    el.scrollBy({ left: dir * (compact ? 250 : 340), behavior: "smooth" });
  };

  if (items.length === 0) return null;

  return (
    <section className="max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 mb-12">
      <div className="flex items-end justify-between mb-5 gap-3">
        <div>
          <span className="text-xs text-secondary tracking-wider uppercase font-bold">{label}</span>
          <h2 className={`font-serif text-primary font-bold ${compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"}`}>
            {heading} <span className="text-base font-sans font-semibold text-on-surface-variant">({items.length})</span>
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" aria-label="Scroll left" onClick={() => nudge(-1)} className="w-9 h-9 rounded-full border border-primary-container/20 bg-white hover:bg-surface-container-low text-primary flex items-center justify-center active:scale-90 transition cursor-pointer">
            <span className="material-symbols-outlined text-lg">arrow_back</span>
          </button>
          <button type="button" aria-label="Scroll right" onClick={() => nudge(1)} className="w-9 h-9 rounded-full border border-primary-container/20 bg-white hover:bg-surface-container-low text-primary flex items-center justify-center active:scale-90 transition cursor-pointer">
            <span className="material-symbols-outlined text-lg">arrow_forward</span>
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        onScroll={onScroll}
        onMouseEnter={() => pauseFor(0)}
        onMouseLeave={() => pauseFor(600)}
        onTouchStart={() => pauseFor(0)}
        onTouchEnd={() => pauseFor(2500)}
        onWheel={() => pauseFor(2500)}
        onFocus={() => pauseFor(0)}
        onBlur={() => pauseFor(600)}
        className={`flex overflow-x-auto no-scrollbar pb-3 pt-1 ${compact ? "gap-3" : "gap-4"}`}
      >
        {rendered.map((item, idx) => (
          <Card key={`${item.key}-${idx}`} item={item} compact={compact} />
        ))}
      </div>
    </section>
  );
}
