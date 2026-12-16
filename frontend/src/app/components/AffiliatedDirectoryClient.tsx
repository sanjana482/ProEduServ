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
  count: number;
  subtitle: string;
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
    return items.filter(
      (it) => it.name.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q)
    );
  }, [items, query]);

  const titlePrefix = scope === "city" ? "City Wise" : "State Wise";

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 md:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-on-surface-variant mb-4">
        <Link href="/" className="hover:text-primary transition-colors">Home</Link>
        <span>/</span>
        <Link href="/boarding-schools" className="hover:text-primary transition-colors">Boarding Schools</Link>
        <span>/</span>
        <span className="text-primary font-bold">
          {titlePrefix} {boardLabel} Boarding Schools
        </span>
      </nav>

      {/* Header + Scope Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div>
          <span className="text-xs font-bold text-secondary uppercase tracking-wider block mb-2">
            Boarding Schools Geography • {boardLabel}
          </span>
          <h1 className="font-serif text-3xl md:text-5xl text-primary font-bold tracking-tight">
            {titlePrefix} {boardLabel} Boarding Schools
          </h1>
          <p className="text-sm md:text-base text-on-surface-variant mt-2 max-w-2xl">
            Explore verified {boardLabel} affiliated residential and day-cum-boarding schools across India by {scope === "city" ? "city" : "state"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/affilated/${boardSlug}/state`}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
              scope === "state"
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white text-primary border-primary-container/20 hover:border-primary/50"
            }`}
          >
            State Wise
          </Link>
          <Link
            href={`/affilated/${boardSlug}/city`}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
              scope === "city"
                ? "bg-primary text-white border-primary shadow-sm"
                : "bg-white text-primary border-primary-container/20 hover:border-primary/50"
            }`}
          >
            City Wise
          </Link>
        </div>
      </div>

      {/* Board Filter Pills + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 pb-5 border-b border-primary-container/10">
        <div className="flex flex-wrap items-center gap-2">
          {ALL_BOARDS.map((b) => {
            const active = b.slug === boardSlug;
            return (
              <Link
                key={b.slug}
                href={`/affilated/${b.slug}/${scope}`}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "bg-surface-container-lowest text-primary border border-primary-container/15 hover:border-secondary/50 hover:text-secondary"
                }`}
              >
                {b.label} Schools
              </Link>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <span className="material-symbols-outlined text-base text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${scope === "city" ? "city or state" : "state or hub"}...`}
            className="w-full rounded-xl border border-primary-container/15 bg-white pl-9 pr-3 py-2 text-xs text-primary placeholder:text-on-surface-variant/70 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      {/* 4-Column ProEduServ Card Grid matching /states */}
      {filtered.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-[22px] border border-primary-container/10 p-10 text-center shadow-sm">
          <p className="text-sm font-semibold text-on-surface-variant">
            No {scope === "city" ? "cities" : "states"} matched &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-3 text-xs font-bold text-secondary hover:underline cursor-pointer"
          >
            Show all {items.length} {scope === "city" ? "cities" : "states"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filtered.map((it) => {
            const targetUrl =
              scope === "state"
                ? `/${boardSlug}/boarding-school-available-in-${it.slug}`
                : `/${boardSlug}/boarding-school-in-${it.slug}`;
            return (
              <Link
                key={`${it.slug}-${it.name}`}
                href={targetUrl}
                className="group bg-surface-container-lowest p-6 rounded-[22px] shadow-sm hover:shadow-lg transition-all border border-primary-container/10 flex flex-col justify-between h-48 hover:-translate-y-1"
              >
                <div className="flex justify-between items-start gap-2">
                  <h2 className="font-serif text-xl font-bold text-primary group-hover:text-secondary transition-colors line-clamp-2">
                    {it.name}
                  </h2>
                  <span className="material-symbols-outlined text-secondary text-lg shrink-0 group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
                <div>
                  <span className="inline-block px-3 py-1 bg-surface-container rounded-lg text-primary text-xs font-bold">
                    {it.count > 0
                      ? `${it.count} ${boardLabel} ${it.count === 1 ? "School" : "Schools"}`
                      : `${boardLabel} Boarding`}
                  </span>
                  <p className="text-xs text-on-surface-variant mt-2 font-medium line-clamp-1">
                    {it.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
