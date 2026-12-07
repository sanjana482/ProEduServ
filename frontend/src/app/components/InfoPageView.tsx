"use client";

import React from "react";
import Link from "next/link";
import { useHomepageCms } from "../lib/useHomepageCms";

export function InfoPageView({ slug }: { slug: string }) {
  const { cms } = useHomepageCms();
  const page = cms.infoPages?.[slug];

  if (!page) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-primary">Page Not Found</h1>
        <Link href="/" className="inline-block rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white">
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-background py-14 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#2a0f6b] via-[#35115c] to-[#5b2a86] p-8 sm:p-10 text-white shadow-xl space-y-3">
          {page.badge && (
            <span className="inline-block rounded-full bg-[#fc6a1f]/20 border border-[#fc6a1f]/40 px-3.5 py-1 text-xs font-bold text-amber-300">
              {page.badge}
            </span>
          )}
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">{page.title}</h1>
          {page.subtitle && <p className="text-sm sm:text-base text-purple-100/90 max-w-2xl">{page.subtitle}</p>}
        </div>

        {Array.isArray(page.highlights) && page.highlights.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {page.highlights.map((h, i) => (
              <div key={i} className="rounded-2xl bg-white border border-primary-container/15 p-5 shadow-sm">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{h.label}</div>
                <div className="text-base font-extrabold text-primary mt-1">{h.value}</div>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-3xl bg-white border border-primary-container/15 p-6 sm:p-8 shadow-sm space-y-5">
          <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
            {page.body}
          </div>
          {page.ctaText && page.ctaLink && (
            <div className="pt-2">
              <Link
                href={page.ctaLink}
                className="inline-flex items-center gap-2 rounded-xl bg-[#fc6a1f] hover:bg-[#e55910] px-6 py-3 text-sm font-bold text-white transition"
              >
                {page.ctaText} &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
