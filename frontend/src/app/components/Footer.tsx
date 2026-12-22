"use client";

import React, { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import { useHomepageCms } from "../lib/useHomepageCms";
import { BOARDING_EXPLORER_FOOTER_COLUMN, DEFAULT_CATEGORY_HELPLINES, styleToCss } from "../lib/homepageCms";
import { toTelHref } from "../lib/editorialPlaceholders";

const FOOTER_ALL_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh",
  "Chhattisgarh", "Delhi NCR", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal",
];

const FOOTER_TOP_CITIES = [
  "Dehradun", "Mussoorie", "Ooty", "Shimla", "Ajmer", "Panchgani", "Nainital", "Mount Abu",
  "Mumbai", "Pune", "Bangalore", "Delhi", "Chennai", "Hyderabad", "Kolkata", "Ahmedabad",
  "Jaipur", "Chandigarh", "Lucknow", "Indore", "Bhopal", "Nagpur", "Coimbatore", "Kochi",
  "Noida", "Gurugram", "Patna", "Bhubaneswar", "Guwahati", "Visakhapatnam",
];

function slugifyLoc(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export default function Footer() {
  const { cms, contact } = useHomepageCms();
  const f = cms.footer;
  const [openRows, setOpenRows] = useState<Record<number, boolean>>({});
  const [moreModalCat, setMoreModalCat] = useState<null | { key: "boarding" | "engineering" | "management"; title: string }>(null);
  const [moreScope, setMoreScope] = useState<"state" | "city">("state");
  const [moreSearch, setMoreSearch] = useState("");

  if (f?.style?.visible === false) return null;

  /* PES_FOOTER_3_CATEGORY_HELPLINES_V15 */
  const boardingPhone =
    cms.categoryHelplines?.boarding?.phone || contact?.boarding_phone || f.helpline || DEFAULT_CATEGORY_HELPLINES.boarding.phone;
  const engineeringPhone =
    cms.categoryHelplines?.engineering?.phone || contact?.engineering_phone || f.helpline || DEFAULT_CATEGORY_HELPLINES.engineering.phone;
  const managementPhone =
    cms.categoryHelplines?.management?.phone || contact?.management_phone || f.helpline || DEFAULT_CATEGORY_HELPLINES.management.phone;
  const supportEmail = contact?.support_email || f.email || "counselor@proeduserv.com";
  const currentYear = new Date().getFullYear();
  const copyrightText = (f.bottomBar?.copyright || f.copyright || `© ${currentYear} ProEduServ.com. All rights reserved.`).replace(
    /2025/g,
    String(currentYear)
  );

  const masterLocs = (cms.locations || []).filter((l) => l.active && (l.showOn || []).includes("footer"));

  const getGroupItems = (grp: any, rowTitle: string) => {
    if (grp.source === "manual") {
      return (grp.items || []).filter((it: any) => it.visible !== false);
    }
    const catKey = rowTitle.toLowerCase().includes("management") ? "management" : rowTitle.toLowerCase().includes("engineering") ? "engineering" : "boarding";
    const singularPrefix = catKey === "management" ? "management-college" : catKey === "engineering" ? "engineering-college" : "boarding-school";

    if (grp.autoKind === "state") {
      const uniqueStates = Array.from(new Set(masterLocs.filter((l) => (l.showIn || []).includes(catKey)).map((l) => l.state).filter(Boolean)));
      return uniqueStates.slice(0, 12).map((st) => {
        const slug = st.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        return {
          name: (grp.pattern || "{item}").replace("{item}", st).replace("{category}", rowTitle.split(" ")[0]),
          slug: `/${singularPrefix}-available-in-${slug}`,
        };
      });
    }

    return masterLocs
      .filter((l) => (l.showIn || []).includes(catKey))
      .slice(0, 12)
      .map((l) => ({
        name: (grp.pattern || "{item}").replace("{item}", l.city).replace("{category}", rowTitle.split(" ")[0]),
        slug: `/${singularPrefix}-in-${l.slug}`,
      }));
  };

  return (
    <footer
      className="w-full bg-[#0d091b] text-slate-200 border-t border-purple-900/40 relative"
      style={styleToCss(f.style)}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-12 pb-12">
        {/* Option A: Unlimited Expandable Directory Rows */}
        {Array.isArray(f.rows) && f.rows.some((r) => r.visible !== false) && (
          <div className="mb-12 rounded-2xl border border-purple-800/40 bg-slate-900/60 divide-y divide-purple-900/40 overflow-hidden">
            {f.rows
              .filter((r) => r.visible !== false)
              .map((row, idx) => {
                const isOpen = openRows[idx] ?? row.defaultOpen;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenRows((prev) => ({ ...prev, [idx]: !isOpen }))}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-purple-950/30 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-purple-950/70 border border-purple-700/40 text-amber-400 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-lg">{row.icon || "school"}</span>
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{row.title}</div>
                          {row.subtitle && <div className="text-xs text-slate-400 truncate">{row.subtitle}</div>}
                        </div>
                      </div>
                      <span className={`material-symbols-outlined text-slate-300 transition-transform ${isOpen ? "rotate-180" : ""}`}>
                        expand_more
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 pt-2 grid grid-cols-1 md:grid-cols-3 gap-5 bg-[#0a0616]/70">
                        {row.groups
                          .filter((g) => g.visible !== false)
                          .map((grp, gIdx) => {
                            const items = getGroupItems(grp, row.title);
                            return (
                              <div key={gIdx} className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">{grp.label}</span>
                                  {grp.tag && (
                                    <span className="rounded-full bg-purple-900/70 px-2 py-0.5 text-[10px] font-bold text-purple-200">
                                      {grp.tag}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {items.map((it: any, iIdx: number) => (
                                    <Link
                                      key={iIdx}
                                      href={it.slug || "/"}
                                      className="rounded-lg bg-slate-800/80 hover:bg-purple-900/70 border border-purple-900/40 px-2.5 py-1 text-[11px] text-slate-200 hover:text-amber-300 transition"
                                    >
                                      {it.name}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 mb-14">
          {/* Left Brand Info Dark Card */}
          <div className="lg:col-span-4 pr-0 lg:pr-8 flex flex-col items-start">
            <div className="w-full bg-slate-900/90 border border-purple-950 p-6 rounded-2xl shadow-xl mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Link href="/" className="flex items-center gap-3 group">
                  <Logo animated={false} isDark={true} className="h-10 md:h-11 w-auto" />
                </Link>
              </div>
              <p className="text-sm text-slate-300 mb-5 leading-relaxed" style={f.style?.subtextColor ? { color: f.style.subtextColor } : undefined}>
                {f.description}
              </p>
              <div className="flex flex-col gap-2 w-full">
                <div className="bg-purple-950/40 px-3.5 py-3 rounded-xl border border-purple-800/40 space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    <span className="material-symbols-outlined text-base leading-none">call</span>
                    <span>Category-Wise Admission Helplines</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2 text-slate-300">
                      <span>Boarding Schools:</span>
                      <a href={toTelHref(boardingPhone)} className="text-white hover:text-amber-300 font-bold tracking-wide transition">
                        {boardingPhone}
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-slate-300">
                      <span>Engineering Colleges:</span>
                      <a href={toTelHref(engineeringPhone)} className="text-white hover:text-amber-300 font-bold tracking-wide transition">
                        {engineeringPhone}
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-slate-300">
                      <span>Management / MBA:</span>
                      <a href={toTelHref(managementPhone)} className="text-white hover:text-amber-300 font-bold tracking-wide transition">
                        {managementPhone}
                      </a>
                    </div>
                  </div>
                </div>
                <a
                  href={`mailto:${supportEmail}`}
                  className="flex items-center gap-3 text-slate-200 hover:text-amber-300 text-xs font-semibold bg-purple-950/40 px-3.5 py-2.5 rounded-xl border border-purple-800/40 transition"
                >
                  <span className="material-symbols-outlined text-amber-400 text-lg leading-none">mail</span>
                  <span className="truncate">
                    Admissions: <strong className="text-white font-bold tracking-wide">{supportEmail}</strong>
                  </span>
                </a>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 font-medium px-2">
              {f.badges.map((b, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-amber-400">{b.icon || "verified"}</span> {b.text}
                </span>
              ))}
            </div>
          </div>

          {/* Right Dynamic Column Navigation Grid */}
          {(() => {
            /* PES_FOOTER_BOARDING_EXPLORER_V13 */
            const rawCols = (Array.isArray(f.columns) ? f.columns : []).filter(
              (c) => (c?.title || "").trim().toLowerCase() !== "student tools"
            );
            const hasBoardingExplore = rawCols.some(
              (c) => (c?.title || "").toLowerCase().includes("explore boarding")
            );
            const displayCols = hasBoardingExplore
              ? rawCols
              : [BOARDING_EXPLORER_FOOTER_COLUMN, ...rawCols];
            const lgColsClass = displayCols.length >= 6 ? "lg:grid-cols-6" : "lg:grid-cols-5";
            return (
          <div className={`lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 ${lgColsClass} gap-5 pt-2`}>
            {displayCols.map((col, cIdx) => {
              const tLow = (col.title || "").toLowerCase();
              const moreCat: null | { key: "boarding" | "engineering" | "management"; title: string } =
                tLow.includes("state & city")
                  ? tLow.includes("management") || tLow.includes("mba")
                    ? { key: "management", title: col.title }
                    : tLow.includes("engineering")
                    ? { key: "engineering", title: col.title }
                    : { key: "boarding", title: col.title }
                  : null;
              return (
              <div key={cIdx} className="flex flex-col gap-2.5">
                <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                  {col.title}
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {col.links.map((lk, lIdx) => (
                    <li key={lIdx} className="leading-snug hover:text-amber-400 hover:translate-x-0.5 transition-all">
                      <Link href={lk.url || "/"} className="block">{lk.label}</Link>
                    </li>
                  ))}
                  {moreCat && (
                    <li className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreModalCat(moreCat);
                          setMoreScope("state");
                          setMoreSearch("");
                        }}
                        className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold text-xs cursor-pointer transition"
                      >
                        <span>+ More States &amp; Cities</span>
                      </button>
                    </li>
                  )}
                </ul>
              </div>
              );
            })}
          </div>
            );
          })()}
        </div>

        {/* Footer Bottom Compliance Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400 text-center md:text-left">
          <div className="flex flex-col gap-1">
            <p>{copyrightText}</p>
            <p className="text-slate-500">{f.disclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs flex-shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("proeduserv-open-cookie-settings"))}
              className="text-amber-300 hover:text-amber-200 underline font-semibold cursor-pointer"
            >
              {f.bottomBar?.cookieSettingsLabel || "Cookie settings"}
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 font-semibold text-slate-200 cursor-pointer"
            >
              {f.bottomBar?.backToTop || "Back to top"} &uarr;
            </button>
            {f.bottomBadges.map((bb, i) => (
              <span key={i} className="flex items-center gap-1.5 font-semibold text-slate-300">
                <span className="material-symbols-outlined text-sm text-amber-400 leading-none">{bb.icon || "verified_user"}</span> {bb.text}
              </span>
            ))}
          </div>
        </div>
      </div>

      {moreModalCat && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setMoreModalCat(null)}
        >
          <div
            className="bg-white text-slate-900 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-purple-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#2b0952] text-white flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg sm:text-xl font-bold">{moreModalCat.title}</h3>
                <p className="text-xs text-purple-200 mt-0.5">Select any State or City to explore verified listings</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreModalCat(null)}
                aria-label="Close directory"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="px-6 pt-4 pb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMoreScope("state")}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    moreScope === "state"
                      ? "bg-[#fc6a1f] text-white shadow-xs"
                      : "bg-white text-[#2b0952] border border-purple-200 hover:bg-purple-50"
                  }`}
                >
                  All States ({FOOTER_ALL_STATES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMoreScope("city")}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    moreScope === "city"
                      ? "bg-[#fc6a1f] text-white shadow-xs"
                      : "bg-white text-[#2b0952] border border-purple-200 hover:bg-purple-50"
                  }`}
                >
                  Major Cities ({FOOTER_TOP_CITIES.length})
                </button>
              </div>
              <input
                type="text"
                value={moreSearch}
                onChange={(e) => setMoreSearch(e.target.value)}
                placeholder={`Search ${moreScope}...`}
                className="rounded-xl border border-purple-200 bg-white px-3 py-1.5 text-xs w-full sm:w-56 outline-none focus:border-[#430d6e]"
              />
            </div>
            <div className="p-6 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {(moreScope === "state" ? FOOTER_ALL_STATES : FOOTER_TOP_CITIES)
                .filter((name) => name.toLowerCase().includes(moreSearch.trim().toLowerCase()))
                .map((name) => {
                  const slug = slugifyLoc(name);
                  const prefix =
                    moreModalCat.key === "boarding"
                      ? moreScope === "state"
                        ? "/boarding-school-available-in-"
                        : "/boarding-school-in-"
                      : moreModalCat.key === "management"
                      ? moreScope === "state"
                        ? "/management-college-available-in-"
                        : "/management-college-in-"
                      : moreScope === "state"
                      ? "/engineering-college-available-in-"
                      : "/engineering-college-in-";
                  const suffix =
                    moreModalCat.key === "boarding"
                      ? "Boarding Schools"
                      : moreModalCat.key === "management"
                      ? "MBA Colleges"
                      : "Engineering";
                  return (
                    <Link
                      key={name}
                      href={`${prefix}${slug}`}
                      onClick={() => setMoreModalCat(null)}
                      className="rounded-xl border border-purple-100 bg-purple-50/40 hover:bg-[#430d6e] hover:text-white px-3 py-2.5 font-semibold text-[#2b0952] transition truncate"
                      title={`${name} ${suffix}`}
                    >
                      {name} {suffix}
                    </Link>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
