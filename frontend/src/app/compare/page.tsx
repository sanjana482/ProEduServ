"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { INSTITUTIONS_DATA, type Institution } from "../data/institutions";

export default function ComparePage() {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([
    INSTITUTIONS_DATA[0]?.slug || "",
    INSTITUTIONS_DATA[1]?.slug || "",
  ]);

  const selectedInstitutions = useMemo(() => {
    return selectedSlugs
      .map((slug) => INSTITUTIONS_DATA.find((i) => i.slug === slug))
      .filter((i): i is Institution => Boolean(i));
  }, [selectedSlugs]);

  const updateSlot = (index: number, slug: string) => {
    const next = [...selectedSlugs];
    next[index] = slug;
    setSelectedSlugs(next);
  };

  const addSlot = () => {
    if (selectedSlugs.length < 3) {
      const unused = INSTITUTIONS_DATA.find((i) => !selectedSlugs.includes(i.slug));
      setSelectedSlugs([...selectedSlugs, unused?.slug || ""]);
    }
  };

  const removeSlot = (index: number) => {
    if (selectedSlugs.length > 2) {
      setSelectedSlugs(selectedSlugs.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
        <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
          <span className="material-symbols-outlined text-sm">home</span>
          <span>Home</span>
        </Link>
        <span className="material-symbols-outlined text-xs text-outline/50">chevron_right</span>
        <span className="text-primary font-bold">Compare Institutes</span>
      </nav>

      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-secondary/15 text-secondary">
            Side-by-Side Comparison
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-primary mt-3">
            Compare Schools &amp; Colleges
          </h1>
          <p className="text-sm text-on-surface-variant mt-1.5 max-w-2xl">
            Evaluate Ownership, Institute Type, Annual Fees, Entrance Cutoffs, Average CTC Placements, and Accreditations side by side.
          </p>
        </div>
        {selectedSlugs.length < 3 && (
          <button
            type="button"
            onClick={addSlot}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-primary text-on-primary hover:bg-primary-container transition-all self-start cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Add 3rd Institute</span>
          </button>
        )}
      </div>

      {/* Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {selectedSlugs.map((slug, idx) => (
          <div
            key={idx}
            className="bg-surface-container-lowest rounded-2xl p-4 border border-primary-container/15 shadow-sm flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-secondary">
                Institute #{idx + 1}
              </span>
              {selectedSlugs.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeSlot(idx)}
                  className="text-xs text-outline hover:text-primary"
                >
                  Remove
                </button>
              )}
            </div>
            <select
              value={slug}
              onChange={(e) => updateSlot(idx, e.target.value)}
              className="w-full p-2.5 rounded-xl bg-surface-container-low border border-primary-container/15 text-sm font-semibold text-primary focus:outline-none"
            >
              <option value="">-- Select an institute --</option>
              {INSTITUTIONS_DATA.map((inst) => (
                <option key={inst.slug} value={inst.slug}>
                  {inst.name} ({inst.city})
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>

      {/* Comparison Table */}
      {selectedInstitutions.length > 0 && (
        <div className="bg-surface-container-lowest rounded-3xl border border-primary-container/15 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-primary-container/10 bg-surface-container-low/60">
                <th className="p-5 text-xs font-bold uppercase tracking-wider text-outline w-48">
                  Parameter
                </th>
                {selectedInstitutions.map((inst) => (
                  <th key={inst.id} className="p-5 align-top">
                    <Link
                      href={`/institution/${inst.slug}`}
                      className="font-serif text-lg font-bold text-primary hover:text-secondary transition-colors block"
                    >
                      {inst.name}
                    </Link>
                    <span className="text-xs font-medium text-on-surface-variant">
                      {inst.city}, {inst.state}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-container/10 text-sm">
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Category</td>
                {selectedInstitutions.map((inst) => (
                  <td key={inst.id} className="p-5 capitalize font-semibold text-on-surface">
                    {inst.category}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Ownership</td>
                {selectedInstitutions.map((inst) => (
                  <td key={inst.id} className="p-5 text-on-surface">
                    {inst.ownership}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Institute Type</td>
                {selectedInstitutions.map((inst) => (
                  <td key={inst.id} className="p-5 text-on-surface">
                    {inst.instituteType}
                    {inst.isAutonomous ? " (Autonomous)" : ""}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Rating &amp; Reviews</td>
                {selectedInstitutions.map((inst) => (
                  <td key={inst.id} className="p-5 font-bold text-secondary">
                    ★ {inst.rating.toFixed(1)} ({inst.reviewsCount} reviews)
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Annual Tuition Fee</td>
                {selectedInstitutions.map((inst) => {
                  const fee = inst.courses[0]?.annualFee;
                  return (
                    <td key={inst.id} className="p-5 font-bold text-primary">
                      {fee ? `₹${(fee / 100000).toFixed(2)} Lakhs / yr` : "N/A"}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Avg Placement CTC</td>
                {selectedInstitutions.map((inst) => {
                  const avg = Math.max(...inst.courses.map((c) => c.avgPackage || 0));
                  return (
                    <td key={inst.id} className="p-5 font-bold text-secondary">
                      {avg > 0 ? `₹${avg.toFixed(2)} LPA` : "—"}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Entrance Exams</td>
                {selectedInstitutions.map((inst) => (
                  <td key={inst.id} className="p-5 text-xs text-on-surface-variant">
                    {Array.from(new Set(inst.courses.flatMap((c) => c.examsAccepted))).join(", ")}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-bold text-primary text-xs uppercase">Accreditations</td>
                {selectedInstitutions.map((inst) => (
                  <td key={inst.id} className="p-5">
                    <div className="flex flex-wrap gap-1.5">
                      {inst.accreditations.map((a) => (
                        <span
                          key={a}
                          className="px-2 py-0.5 rounded bg-surface-container text-xs font-medium text-primary"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
