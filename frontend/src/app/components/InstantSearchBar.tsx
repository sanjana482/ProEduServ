"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { API_URL } from "../lib/api";
import { buildCollegeDetailPath } from "../lib/urlHelpers";

interface SearchResultItem {
  id: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  kind: "college" | "boarding";
  tag: string;
  href: string;
}

interface InstantSearchBarProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  placeholder?: string;
  rightSlot?: React.ReactNode;
  className?: string;
  stateFilter?: string;
}

export function InstantSearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search school, college or city...",
  rightSlot,
  className = "",
  stateFilter,
}: InstantSearchBarProps) {
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let alive = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const stateQuery = stateFilter ? `&state=${encodeURIComponent(stateFilter)}` : "";
        const [colRes, instRes] = await Promise.allSettled([
          fetch(`${API_URL}/colleges/?search=${encodeURIComponent(q)}&page_size=6${stateQuery}`, {
            cache: "no-store",
          }).then((r) => (r.ok ? r.json() : null)),
          fetch(`${API_URL}/institutions/?search=${encodeURIComponent(q)}${stateQuery}`, {
            cache: "no-store",
          }).then((r) => (r.ok ? r.json() : null)),
        ]);

        if (!alive) return;
        const merged: SearchResultItem[] = [];

        if (colRes.status === "fulfilled" && colRes.value) {
          const list = Array.isArray(colRes.value) ? colRes.value : colRes.value.results || [];
          for (const c of list.slice(0, 6)) {
            const secs: string[] = Array.isArray(c.sections) ? c.sections : [];
            const tag = secs.includes("management") && !secs.includes("engineering")
              ? "Management"
              : secs.includes("engineering")
              ? "Engineering"
              : "College";
            merged.push({
              id: `col-${c.id}`,
              name: c.name,
              slug: c.slug,
              city: c.city || "",
              state: c.state || "",
              kind: "college",
              tag,
              href: buildCollegeDetailPath(c),
            });
          }
        }

        if (instRes.status === "fulfilled" && instRes.value) {
          const list = Array.isArray(instRes.value) ? instRes.value : instRes.value.results || [];
          for (const s of list.slice(0, 4)) {
            merged.push({
              id: `inst-${s.id}`,
              name: s.name,
              slug: s.slug,
              city: s.city || "",
              state: s.state || "",
              kind: "boarding",
              tag: "Boarding School",
              href: `/institution/${s.slug}`,
            });
          }
        }

        setResults(merged);
        setOpen(true);
      } catch {
        if (alive) setResults([]);
      } finally {
        if (alive) setSearching(false);
      }
    }, 220);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [value, stateFilter]);

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <form
        onSubmit={(e) => {
          setOpen(false);
          onSubmit(e);
        }}
        className="w-full bg-surface-container-lowest p-2 md:p-2.5 rounded-2xl shadow-md hover:shadow-xl focus-within:shadow-xl focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-300 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 border border-primary-container/10"
      >
        <div className="flex items-center gap-3 px-3 flex-1 min-w-0">
          <span className="material-symbols-outlined text-secondary-container text-2xl flex-shrink-0">
            search
          </span>
          <input
            className="w-full bg-transparent font-sans text-sm md:text-base text-on-surface placeholder:text-outline focus:outline-none py-2"
            placeholder={placeholder}
            type="text"
            value={value}
            onFocus={() => {
              if (results.length > 0) setOpen(true);
            }}
            onChange={(e) => {
              onChange(e.target.value);
              if (e.target.value.trim().length >= 2) setOpen(true);
            }}
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setResults([]);
                setOpen(false);
              }}
              className="text-outline hover:text-primary text-xs px-1 cursor-pointer"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        {rightSlot}
      </form>

      {/* Live VidyaVista-style Autocomplete Dropdown */}
      {open && value.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-full mt-2 z-50 bg-white rounded-2xl shadow-2xl border border-primary-container/15 overflow-hidden max-h-[380px] overflow-y-auto">
          {searching ? (
            <div className="px-4 py-4 text-xs text-on-surface-variant flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              <span>Searching schools &amp; colleges...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-4 text-xs text-on-surface-variant">
              No schools or colleges found for &ldquo;{value}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {results.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-purple-50/70 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.kind === "boarding"
                          ? "bg-amber-100 text-secondary"
                          : "bg-purple-100 text-primary"
                      }`}
                    >
                      <span className="material-symbols-outlined text-lg">
                        {item.kind === "boarding" ? "school" : "account_balance"}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-primary group-hover:text-secondary truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-on-surface-variant truncate">
                        {[item.city, item.state].filter(Boolean).join(", ")}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                      item.kind === "boarding"
                        ? "bg-orange-50 text-secondary"
                        : "bg-purple-50 text-primary"
                    }`}
                  >
                    {item.tag}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
