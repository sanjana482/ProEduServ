"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";

const ALL_BOARDS = [
  { slug: "cbse", label: "CBSE" },
  { slug: "ib", label: "IB" },
  { slug: "icse", label: "ICSE" },
  { slug: "igcse", label: "IGCSE" },
  { slug: "state-board", label: "State Board" },
];

export interface AffiliatedDirectoryItem {
  name: string;
  slug: string;
}

export default function AffiliatedDirectoryClient({
  boardSlug,
  boardLabel,
  scope,
  items,
}: {
  boardSlug: string;
  boardLabel: string;
  scope: "state" | "city";
  items: AffiliatedDirectoryItem[];
}) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => it.name.toLowerCase().includes(q));
  }, [items, query]);

  const titlePrefix = scope === "city" ? "City Wise" : "State Wise";

  return (
    <div className="min-h-[65vh] w-full bg-[#faf8fc] py-8 md:py-12">
      <div className="max-w-6xl mx-auto px-4 md:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 mb-4">
          <Link href="/" className="hover:text-primary transition-colors">Home</Link>
          <span>/</span>
          <Link href="/boarding-schools" className="hover:text-primary transition-colors">Boarding Schools</Link>
          <span>/</span>
          <span className="text-primary font-bold">
            {titlePrefix} {boardLabel} Boarding Schools
          </span>
        </nav>

        {/* Header + Board / Scope Quick Switchers */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-[#1d0c46] tracking-tight">
              {titlePrefix} {boardLabel} Boarding Schools in India
            </h1>
            <p className="text-sm text-slate-600 mt-1.5">
              Select a {scope === "city" ? "city" : "state"} below to view verified {boardLabel} affiliated residential and boarding schools with fees, facilities &amp; admissions info.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/affilated/${boardSlug}/state`}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                scope === "state"
                  ? "bg-[#1d0c46] text-white border-[#1d0c46]"
                  : "bg-white text-slate-700 border-slate-200 hover:border-primary/40"
              }`}
            >
              State Wise
            </Link>
            <Link
              href={`/affilated/${boardSlug}/city`}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                scope === "city"
                  ? "bg-[#1d0c46] text-white border-[#1d0c46]"
                  : "bg-white text-slate-700 border-slate-200 hover:border-primary/40"
              }`}
            >
              City Wise
            </Link>
          </div>
        </div>

        {/* Board Quick Tabs + Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7 pb-4 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            {ALL_BOARDS.map((b) => {
              const active = b.slug === boardSlug;
              return (
                <Link
                  key={b.slug}
                  href={`/affilated/${b.slug}/${scope}`}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    active
                      ? "bg-[#e51919] text-white shadow-sm"
                      : "bg-white text-slate-700 border border-slate-200 hover:border-red-300 hover:text-red-600"
                  }`}
                >
                  {b.label} Schools
                </Link>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <span className="material-symbols-outlined text-base text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${scope === "city" ? "city" : "state"}...`}
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
            />
          </div>
        </div>

        {/* 3-Column Crimson/Red Selector Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
            <p className="text-sm font-semibold text-slate-600">
              No {scope === "city" ? "cities" : "states"} matched &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 text-xs font-bold text-[#e51919] hover:underline cursor-pointer"
            >
              Show all {items.length} {scope === "city" ? "cities" : "states"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((it) => {
              const targetUrl =
                scope === "state"
                  ? `/${boardSlug}/boarding-school-available-in-${it.slug}`
                  : `/${boardSlug}/boarding-school-in-${it.slug}`;
              return (
                <Link
                  key={`${it.slug}-${it.name}`}
                  href={targetUrl}
                  className="block w-full rounded-md bg-[#e51919] hover:bg-[#c81212] active:scale-[0.99] text-white font-semibold text-sm sm:text-[15px] text-center py-3 px-4 shadow-sm hover:shadow-md transition-all"
                >
                  {it.name}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
