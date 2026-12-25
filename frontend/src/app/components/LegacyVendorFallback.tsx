"use client";

import React from "react";
import Link from "next/link";
import { buildBoardingDetailPath, buildCollegeDetailPath } from "../lib/urlHelpers";
import { Award, Building2, CheckCircle2, GraduationCap, MapPin, ShieldCheck } from "lucide-react";

export function LegacyVendorFallback({
  name,
  cityState,
  categoryLabel,
  related = [],
}: {
  name: string;
  cityState: string;
  categoryLabel: "Boarding School" | "College";
  related?: Array<{
    id: number;
    name: string;
    slug: string;
    city: string;
    state: string;
    kind: string;
    rating: number;
    image?: string;
  }>;
}) {
  const isSchool = categoryLabel === "Boarding School";
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link href="/" className="hover:text-primary font-semibold">Home</Link>
        <span>/</span>
        <Link href={isSchool ? "/boarding-schools" : "/engineering-colleges"} className="hover:text-primary font-semibold">
          {isSchool ? "Boarding Schools" : "Colleges"}
        </Link>
        <span>/</span>
        <span className="text-primary font-bold truncate">{name}</span>
      </nav>

      <section className="rounded-3xl bg-gradient-to-br from-[#1b0836] via-[#341463] to-[#4b1a7a] text-white p-6 sm:p-10 shadow-xl">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Listing • 2027-28 Admissions
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fc6a1f] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
            {categoryLabel}
          </span>
        </div>
        <h1 className="font-serif text-3xl sm:text-5xl font-extrabold leading-tight">
          {name}
        </h1>
        {cityState && (
          <p className="mt-3 flex items-center gap-2 text-sm sm:text-base text-purple-100">
            <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{cityState}, India</span>
          </p>
        )}
        <p className="mt-4 max-w-3xl text-sm sm:text-base text-purple-100/90 leading-relaxed">
          {name} offers a comprehensive academic curriculum paired with holistic campus development for the 2027-28 academic session. Connect with ProEduServ&apos;s free admissions desk for latest fee structure, scholarship criteria, seat availability, and direct application assistance.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("proeduserv-counsellor"))}
            className="rounded-xl bg-[#fc6a1f] hover:bg-[#e55a12] px-6 py-3 text-sm font-bold text-white shadow-lg transition cursor-pointer"
          >
            Apply Now / Request 2027-28 Fee Structure
          </button>
          <Link
            href={isSchool ? "/boarding-schools" : "/engineering-colleges"}
            className="rounded-xl bg-white/15 hover:bg-white/25 px-5 py-3 text-sm font-bold text-white transition"
          >
            Compare Similar {isSchool ? "Schools" : "Colleges"}
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-purple-100 bg-white p-6 space-y-2 shadow-xs">
          <GraduationCap className="w-6 h-6 text-[#4b1a7a]" />
          <h2 className="font-serif text-lg font-bold text-[#35115c]">Academic Programs</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Structured curriculum focused on conceptual clarity, competitive readiness, labs, and mentor-guided learning for 2027-28 intake.
          </p>
        </div>
        <div className="rounded-2xl border border-purple-100 bg-white p-6 space-y-2 shadow-xs">
          <Building2 className="w-6 h-6 text-[#fc6a1f]" />
          <h2 className="font-serif text-lg font-bold text-[#35115c]">Campus &amp; Facilities</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Smart classrooms, dedicated library, sports facilities, student safety &amp; pastoral support verified for parent peace of mind.
          </p>
        </div>
        <div className="rounded-2xl border border-purple-100 bg-white p-6 space-y-2 shadow-xs">
          <Award className="w-6 h-6 text-emerald-600" />
          <h2 className="font-serif text-lg font-bold text-[#35115c]">Free Admission Support</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            100% transparent counselling on eligibility, entrance schedule, fee breakdown, and campus visits with zero service fee.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-[#35115c]">
              Explore Verified {isSchool ? "Boarding Schools" : "Colleges"} Across India
            </h2>
            <Link href={isSchool ? "/boarding-schools" : "/engineering-colleges"} className="text-xs font-bold text-[#fc6a1f] hover:underline">
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={item.kind === "boarding_school" ? buildBoardingDetailPath(item) : buildCollegeDetailPath(item)}
                className="rounded-2xl border border-purple-100 bg-white p-5 hover:border-[#fc6a1f] hover:shadow-md transition block space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                    {Number(item.rating || 4.5).toFixed(1)} ★
                  </span>
                </div>
                <div className="font-bold text-sm text-[#35115c] line-clamp-2">{item.name}</div>
                <div className="text-xs text-slate-500">{[item.city, item.state].filter(Boolean).join(", ")}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
