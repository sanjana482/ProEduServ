"use client";

import React from "react";
import { Info } from "lucide-react";
import { useHomepageCms } from "../lib/useHomepageCms";
import { DEFAULT_PROFILE_ADVISORY } from "../lib/homepageCms";

/**
 * Renders the dynamic institution profile disclaimer controlled from Super Admin Section 19.
 */
export function ProfileDisclaimer() {
  const { cms } = useHomepageCms();
  const text = (
    cms?.profileAdvisory?.profileDisclaimer ||
    DEFAULT_PROFILE_ADVISORY.profileDisclaimer ||
    cms?.footer?.disclaimer ||
    ""
  ).trim();

  if (!text) return null;

  return (
    <section
      aria-label="Profile Disclaimer"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8"
    >
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/90 px-4 py-3.5 sm:px-5 sm:py-4 flex items-start gap-3 text-xs text-slate-600 leading-relaxed">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p>{text}</p>
      </div>
    </section>
  );
}
