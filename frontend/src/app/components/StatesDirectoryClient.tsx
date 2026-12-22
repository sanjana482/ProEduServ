"use client";

import React, { useState } from "react";
import Link from "next/link";

export interface StateDirItem {
  name: string;
  slug: string;
  count: string;
  hubs: string;
}

export function StatesDirectoryClient({ states }: { states: StateDirItem[] }) {
  const [selectedState, setSelectedState] = useState<StateDirItem | null>(null);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {states.map((st) => (
          <button
            key={st.slug}
            type="button"
            onClick={() => setSelectedState(st)}
            className="text-left group bg-surface-container-lowest p-6 rounded-[22px] shadow-sm hover:shadow-lg transition-all border border-primary-container/10 flex flex-col justify-between h-48 hover:-translate-y-1 cursor-pointer"
          >
            <div className="flex justify-between items-start w-full">
              <h2 className="font-serif text-xl font-bold text-primary group-hover:text-secondary transition-colors">
                {st.name}
              </h2>
              <span className="material-symbols-outlined text-secondary text-lg group-hover:translate-x-1 transition-transform">
                arrow_forward
              </span>
            </div>
            <div>
              <span className="inline-block px-3 py-1 bg-surface-container rounded-lg text-primary text-xs font-bold">
                {st.count}
              </span>
              <p className="text-xs text-on-surface-variant mt-2 font-medium">{st.hubs}</p>
            </div>
          </button>
        ))}
      </div>

      {selectedState && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedState(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-purple-100 space-y-5 text-on-surface"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-secondary block">
                  Select Institute Category
                </span>
                <h3 className="font-serif text-2xl font-bold text-primary mt-0.5">
                  Explore {selectedState.name}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1">
                  Choose which category you want to browse in {selectedState.name}:
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedState(null)}
                aria-label="Close category selector"
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2.5">
              <Link
                href={`/boarding-school-available-in-${selectedState.slug}`}
                onClick={() => setSelectedState(null)}
                className="flex items-center justify-between p-4 rounded-2xl border border-purple-200 bg-purple-50/50 hover:bg-[#430d6e] hover:text-white group transition"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-2xl text-[#fc6a1f]">school</span>
                  <div>
                    <div className="font-bold text-sm">Boarding Schools</div>
                    <div className="text-xs opacity-75">CBSE, ICSE, IB &amp; Residential Schools in {selectedState.name}</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </Link>
              <Link
                href={`/engineering-college-available-in-${selectedState.slug}`}
                onClick={() => setSelectedState(null)}
                className="flex items-center justify-between p-4 rounded-2xl border border-purple-200 bg-purple-50/50 hover:bg-[#430d6e] hover:text-white group transition"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-2xl text-[#fc6a1f]">memory</span>
                  <div>
                    <div className="font-bold text-sm">Engineering Colleges</div>
                    <div className="text-xs opacity-75">B.Tech, B.E. &amp; M.Tech Institutes in {selectedState.name}</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </Link>
              <Link
                href={`/management-college-available-in-${selectedState.slug}`}
                onClick={() => setSelectedState(null)}
                className="flex items-center justify-between p-4 rounded-2xl border border-purple-200 bg-purple-50/50 hover:bg-[#430d6e] hover:text-white group transition"
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-2xl text-[#fc6a1f]">business_center</span>
                  <div>
                    <div className="font-bold text-sm">Management Colleges (MBA / PGDM)</div>
                    <div className="text-xs opacity-75">Top B-Schools &amp; MBA Campuses in {selectedState.name}</div>
                  </div>
                </div>
                <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
