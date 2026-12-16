"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { aqApi } from "../lib/aqApi";
import { useHomepageCms } from "../lib/useHomepageCms";
import { isLegacySeoPath } from "../data/legacySeoData";

export function ListingSeoAndTopBlock({
  category,
  state = "",
  city = "",
  count = 0,
  kind,
}: {
  category: string;
  state?: string;
  city?: string;
  count?: number;
  kind: "boarding_school" | "engineering" | "management";
}) {
  const { cms } = useHomepageCms();
  const [seo, setSeo] = useState<any>(null);
  const [topItems, setTopItems] = useState<any[]>([]);
  const [featuredList, setFeaturedList] = useState<any[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    let alive = true;
    const path = typeof window !== "undefined" ? window.location.pathname : "/";
    aqApi
      .get("/listing-seo/", {
        params: { path, category, state, city, count: count || 100 },
      })
      .then((res) => {
        if (!alive || !res.data?.ok) return;
        setSeo(res.data);
        const keepLegacy = typeof window !== 'undefined' && isLegacySeoPath(window.location.pathname);
        if (!keepLegacy && res.data.seoTitle) document.title = res.data.seoTitle;
        if (!keepLegacy && res.data.seoDescription) {
          let meta = document.querySelector('meta[name="description"]');
          if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "description");
            document.head.appendChild(meta);
          }
          meta.setAttribute("content", res.data.seoDescription);
        }
      })
      .catch(() => {});

    const ep = kind === "boarding_school" ? "/boarding-schools/" : "/colleges/";
    const params: any = { ordering: "-effective_rating,-extra_reviews", page_size: 6 };
    if (kind !== "boarding_school") params.section = kind;
    if (state) params.state = state;
    if (city) params.city = city;
    aqApi
      .get(ep, { params })
      .then((res) => {
        if (!alive) return;
        const rows = res.data?.results || res.data || [];
        const sorted = [...rows].sort((a: any, b: any) => {
          const ra = Number(a.effective_rating ?? a.manual_rating ?? a.rating ?? 0);
          const rb = Number(b.effective_rating ?? b.manual_rating ?? b.rating ?? 0);
          if (rb !== ra) return rb - ra;
          return Number(b.extra_reviews || 0) - Number(a.extra_reviews || 0);
        });
        setTopItems(sorted.slice(0, 50));
      })
      .catch(() => {});

    const normListingFeat = (row: any) => {
      const isSchool = Boolean(row?.boarding_school_data || row?.boarding_school);
      const obj = isSchool ? row?.boarding_school_data : row?.college_data;
      if (!obj) return null;
      const slug = obj.slug || "";
      return {
        id: obj.id,
        name: obj.name,
        slug,
        city: obj.city || "",
        state: obj.state || "",
        rating: Number(obj.effective_rating ?? obj.manual_rating ?? obj.rating ?? 4.5),
        badge: row.badge || "Featured",
        section: row.section || (isSchool ? "boarding_school" : "management"),
        link: isSchool ? `/boarding-school/${slug}` : `/college/${slug}`,
      };
    };
    const cmsPicked = (cms?.featured?.items || []).filter((it: any) => {
      const catText = `${it.category || ""} ${it.badge || ""} ${it.link || ""}`.toLowerCase();
      if (kind === "boarding_school") return catText.includes("boarding") || catText.includes("school");
      if (kind === "management") return catText.includes("management") || catText.includes("mba");
      return catText.includes("engineering") || catText.includes("b.tech") || catText.includes("college");
    });
    aqApi
      .get("/featured-showcase/", { params: { section: kind } })
      .then((res) => {
        if (!alive) return;
        const apiFeat = Array.isArray(res.data?.featured) ? res.data.featured : [];
        const merged = cmsPicked.length > 0 ? cmsPicked : apiFeat;
        if (merged.length > 0) {
          setFeaturedList(merged.slice(0, 6));
          return;
        }
        throw new Error("empty");
      })
      .catch(() => {
        aqApi
          .get("/sections/featured/")
          .then((r2) => {
            if (!alive) return;
            const rows = Array.isArray(r2.data?.results) ? r2.data.results : Array.isArray(r2.data) ? r2.data : [];
            const secRows = rows.filter((x: any) => x?.is_active !== false && (!x?.section || x.section === kind));
            const norm = (secRows.length > 0 ? secRows : rows.filter((x: any) => x?.is_active !== false))
              .map(normListingFeat)
              .filter(Boolean);
            setFeaturedList((cmsPicked.length > 0 ? cmsPicked : norm).slice(0, 6));
          })
          .catch(() => {
            if (alive && cmsPicked.length > 0) setFeaturedList(cmsPicked.slice(0, 6));
          });
      });

    return () => {
      alive = false;
    };
  }, [category, state, city, count, kind, cms?.featured?.items]);

  const vis = seo?.visibility || { showTop: true, showAbout: true, showHighlights: true, showFaqs: true };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 space-y-8">
      {/* FEATURED INSTITUTIONS / SCHOOLS FOR THIS CATEGORY */}
      {featuredList.length > 0 && (
        <section className="rounded-2xl border border-orange-200 bg-gradient-to-br from-[#faf6fe] to-orange-50/40 p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-serif text-lg md:text-xl font-bold text-[#35115c]">
              Featured {category}
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-[#fc6a1f] text-white text-[11px] font-bold uppercase">
              Featured Partners
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredList.map((item: any, idx: number) => {
              const href = item.link || (kind === "boarding_school" ? `/boarding-school/${item.slug}` : `/college/${item.slug}`);
              const rating = Number(item.rating ?? 4.5).toFixed(1);
              return (
                <Link
                  key={item.slug || item.id || idx}
                  href={href}
                  className="rounded-xl border border-purple-100 bg-white p-4 hover:border-[#fc6a1f] hover:shadow-md transition block"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-[#4b1a7a] font-bold">
                      {item.badge || category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                      {rating} ★
                    </span>
                  </div>
                  <div className="mt-2 font-bold text-sm text-[#35115c] line-clamp-2">{item.name}</div>
                  <div className="text-xs text-slate-500 mt-1">{[item.city, item.state].filter(Boolean).join(", ")}</div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ABOUT */}
      {vis.showAbout !== false && seo?.aboutBody && (
        <section className="rounded-2xl border border-purple-100 bg-white p-6 shadow-xs">
          <h2 className="font-serif text-xl md:text-2xl font-bold text-[#35115c]">{seo.aboutHeading}</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">{seo.aboutBody}</p>
        </section>
      )}

      {/* HIGHLIGHTS */}
      {vis.showHighlights !== false && Array.isArray(seo?.highlights) && seo.highlights.length > 0 && (
        <section className="rounded-2xl border border-purple-100 bg-[#faf7fc] p-6">
          <h3 className="font-serif text-lg md:text-xl font-bold text-[#35115c]">{seo.highlightsHeading}</h3>
          <ul className="mt-3 grid sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
            {seo.highlights.map((h: string, i: number) => (
              <li key={i} className="flex items-start gap-2 rounded-xl bg-white border border-purple-100 px-3.5 py-2.5">
                <span className="text-[#fc6a1f] font-black">✓</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* TOP RANKED BY REVIEWS & RATING (BELOW HIGHLIGHTS) */}
      {vis.showTop !== false && topItems.length > 0 && (
        <section className="rounded-2xl border border-purple-100 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="font-serif text-lg md:text-xl font-bold text-[#35115c]">
              Top {Math.min(topItems.length, Number(seo?.topCount || 10))} {category} {[city, state].filter(Boolean).length ? `in ${[city, state].filter(Boolean).join(", ")}` : "in India"} (By Ratings &amp; Reviews)
            </h3>
            <span className="text-[11px] font-bold uppercase text-[#fc6a1f]">Verified Ranking</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {topItems.slice(0, Number(seo?.topCount || 10)).map((item: any, idx: number) => {
              const rating = Number(item.effective_rating ?? item.manual_rating ?? item.rating ?? 4.5).toFixed(1);
              const revs = Number(item.effective_reviews_count ?? item.extra_reviews ?? 0);
              const href = kind === "boarding_school" ? `/boarding-school/${item.slug}` : `/college/${item.slug}`;
              return (
                <Link
                  key={item.slug || idx}
                  href={href}
                  className="rounded-xl border border-purple-100 bg-[#faf7fc] p-4 hover:border-[#fc6a1f] transition block"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#4b1a7a]">#{idx + 1}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                      {rating} ★ {revs > 0 ? `(${revs} reviews)` : ""}
                    </span>
                  </div>
                  <div className="mt-2 font-bold text-sm text-[#35115c] line-clamp-2">{item.name}</div>
                  <div className="text-xs text-slate-500 mt-1">{[item.city, item.state].filter(Boolean).join(", ")}</div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* FAQS */}
      {vis.showFaqs !== false && Array.isArray(seo?.faqs) && seo.faqs.length > 0 && (
        <section className="rounded-2xl border border-purple-100 bg-white p-6 shadow-xs">
          <h3 className="font-serif text-lg md:text-xl font-bold text-[#35115c] mb-3">{seo.faqHeading}</h3>
          <div className="space-y-2">
            {seo.faqs.map((fq: any, i: number) => (
              <div key={i} className="rounded-xl border border-purple-100 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full text-left px-4 py-3 text-sm font-bold text-[#35115c] bg-[#faf7fc] flex justify-between items-center cursor-pointer"
                >
                  <span>{fq.q}</span>
                  <span>{openFaq === i ? "−" : "+"}</span>
                </button>
                {openFaq === i && <div className="px-4 py-3 text-xs sm:text-sm text-slate-600 bg-white">{fq.a}</div>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
