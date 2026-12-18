"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, ClipboardList, Layers, Lock, Phone, ReceiptText, Star, Zap } from "lucide-react";
import { API_URL } from "../lib/api";
import { toTelHref } from "../lib/editorialPlaceholders";

interface ProfileCounsellorBannerProps {
  kind: "boarding_school" | "college";
  category?: "boarding" | "engineering" | "management";
  instituteName: string;
  instituteId?: number | string | null;
  city?: string;
  state?: string;
  helplinePhone: string;
  options?: string[];
  defaultOption?: string;
}

const DEFAULT_SCHOOL_CLASSES = [
  "Nursery / KG",
  "Class 1 - Class 3",
  "Class 4 - Class 5",
  "Class 6 - Class 8",
  "Class 9 - Class 10",
  "Class 11 - Class 12",
];

const DEFAULT_ENGINEERING_COURSES = [
  "B.Tech / B.E.",
  "M.Tech / M.E.",
  "Diploma / Polytechnic",
  "BCA / MCA",
  "B.Sc / M.Sc",
  "Other Degree / Program",
];

const DEFAULT_MANAGEMENT_COURSES = [
  "MBA / PGDM",
  "Executive MBA",
  "BBA / BMS",
  "B.Com / M.Com",
  "Other Management Program",
];

const DEFAULT_COLLEGE_COURSES = [
  "B.Tech / B.E.",
  "M.Tech / M.E.",
  "MBA / PGDM",
  "BBA / B.Com",
  "BCA / MCA",
  "Other Degree / Diploma",
];

export function ProfileCounsellorBanner({
  kind,
  category,
  instituteName,
  instituteId,
  city = "",
  state = "",
  helplinePhone,
  options,
  defaultOption = "",
}: ProfileCounsellorBannerProps) {
  const isSchool = kind === "boarding_school" || category === "boarding";
  const resolvedCategory: "boarding" | "engineering" | "management" = category
    ? category
    : isSchool
    ? "boarding"
    : "engineering";

  const categoryTitle =
    resolvedCategory === "boarding"
      ? "Boarding School"
      : resolvedCategory === "management"
      ? "Management College"
      : "Engineering College";

  const selectOptions =
    options && options.length > 0
      ? options
      : resolvedCategory === "boarding"
      ? DEFAULT_SCHOOL_CLASSES
      : resolvedCategory === "management"
      ? DEFAULT_MANAGEMENT_COURSES
      : kind === "college" && !category
      ? DEFAULT_COLLEGE_COURSES
      : DEFAULT_ENGINEERING_COURSES;

  const [parentName, setParentName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedLevel, setSelectedLevel] = useState(defaultOption);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const telHref = toTelHref(helplinePhone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = parentName.trim();
    const digits = phone.replace(/\D/g, "");
    if (!cleanName || digits.length < 10) {
      setError("Please enter your full name and a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const interestText = `${categoryTitle}: ${instituteName}${selectedLevel ? ` (${selectedLevel})` : ""}`.slice(0, 98);
      const cityPref = [city, state].filter(Boolean).join(", ").slice(0, 98);
      const noteText = [
        `Profile Quick Enquiry (${instituteName})`,
        `Category: ${categoryTitle}`,
        instituteId ? `ID: ${instituteId}` : "",
        selectedLevel ? `${isSchool ? "Class" : "Course"}: ${selectedLevel}` : "",
        cityPref ? `Location: ${cityPref}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const payload = {
        name: cleanName,
        phone: digits.length === 10 ? `+91 ${digits}` : phone.trim(),
        email: "",
        stream_interest: interestText,
        city_preference: cityPref,
        message: noteText,
      };

      const res = await fetch(`${API_URL}/leads/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "omit",
        cache: "no-store",
      });

      if (!res.ok) {
        let msg = `Request failed (${res.status})`;
        try {
          const errJson = await res.json();
          msg = errJson?.detail || errJson?.error || msg;
        } catch {
          // ignore
        }
        throw new Error(msg);
      }

      setSubmitted(true);
    } catch {
      setError("Could not submit right now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      id="sec-counsellor-expert"
      aria-label="Talk to a ProEduServ Expert"
      className="scroll-mt-36 rounded-3xl bg-gradient-to-br from-[#f6f1fc] via-[#f9f6fe] to-[#f3edfa] border border-purple-200/80 p-5 sm:p-8 shadow-sm"
    >
      {/* Top Banner Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl sm:text-2xl lg:text-[28px] font-bold text-[#2b0952] leading-snug">
            Confused between {isSchool ? "schools" : "colleges"}?
            <span className="block">Talk to a ProEduServ Expert — Free</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* 3 Counselor Avatars */}
          <div className="flex -space-x-2.5">
            {[
              { bg: "from-rose-400 to-purple-700", label: "A" },
              { bg: "from-amber-400 to-orange-600", label: "R" },
              { bg: "from-indigo-500 to-purple-800", label: "S" },
            ].map((av, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className={`w-10 h-10 rounded-full border-2 border-white bg-gradient-to-br ${av.bg} text-white font-bold text-xs flex items-center justify-center shadow-sm`}
              >
                {av.label}
              </div>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fc6a1f] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs">
            <Zap className="w-3.5 h-3.5 fill-current" />
            Replies in 5 mins
          </span>
        </div>
      </div>

      {/* Two-Column White Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
        {/* Left Card: HOW WE HELP */}
        <div className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b2a86] mb-4">
              HOW WE HELP
            </span>
            <div className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#fff1e8] text-[#fc6a1f] flex items-center justify-center shrink-0">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#2b0952]">
                    Best-Fit {isSchool ? "School" : "College"} Shortlist
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Curated options based on your budget, {isSchool ? "board" : "stream"} &amp; location
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#fff1e8] text-[#fc6a1f] flex items-center justify-center shrink-0">
                  <ReceiptText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#2b0952]">Transparent Fee Breakdown</h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Detailed cost comparison with zero hidden charges
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-[#fff1e8] text-[#fc6a1f] flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#2b0952]">
                    One-Click Multi-{isSchool ? "School" : "College"} Apply
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Apply to multiple {isSchool ? "schools" : "colleges"} with a single form
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#fff8ee] border border-amber-200/80 px-4 py-2.5 flex items-center gap-3 text-xs sm:text-sm font-bold text-[#2b0952]">
            <span className="inline-flex items-center gap-1 text-[#fc6a1f]">
              <Star className="w-4 h-4 fill-[#f59e0b] text-[#f59e0b]" />
              <span>4.8</span>
            </span>
            <span className="h-4 w-px bg-amber-300/80" />
            <span>Trusted by 2,500+ {isSchool ? "Parents" : "Students & Parents"}</span>
          </div>
        </div>

        {/* Right Card: QUICK ENQUIRY */}
        <div className="bg-white rounded-2xl border border-purple-100 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#5b2a86]">
              QUICK ENQUIRY
            </span>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#2b0952] mt-1 mb-4">
              Connect with a Counsellor
            </h3>

            {submitted ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 space-y-3">
                <div className="flex items-start gap-2.5 text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold">
                      Your request has been sent to the ProEduServ Counselling Team!
                    </p>
                    <p className="text-xs text-emerald-800 mt-1">
                      Our {categoryTitle} expert will call you shortly. You can also reach our {categoryTitle} Helpline directly below:
                    </p>
                  </div>
                </div>
                <a
                  href={telHref}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#430d6e] hover:bg-[#35115c] text-white font-bold text-sm px-4 py-3 shadow-md transition"
                >
                  <Phone className="w-4 h-4 text-[#ff9a55]" />
                  <span>Call {categoryTitle} Counsellor: {helplinePhone}</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setParentName("");
                    setPhone("");
                  }}
                  className="text-xs font-semibold text-[#5b2a86] hover:underline cursor-pointer"
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#2b0952] mb-1">
                    {isSchool ? "Parent Name" : "Student / Parent Name"}
                  </label>
                  <input
                    type="text"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full h-10 px-3.5 text-sm text-[#2b0952] bg-white border border-purple-200 rounded-xl outline-none focus:border-[#430d6e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2b0952] mb-1">Mobile Number</label>
                  <div className="flex items-center h-10 rounded-xl border border-purple-200 bg-white overflow-hidden focus-within:border-[#430d6e]">
                    <span className="inline-flex items-center gap-1.5 px-3 h-full bg-slate-50 border-r border-purple-100 text-xs font-bold text-[#2b0952] shrink-0">
                      <svg aria-hidden="true" viewBox="0 0 24 16" className="w-4 h-3 rounded-[2px] border border-slate-200">
                        <rect width="24" height="5.33" fill="#FF9933" />
                        <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
                        <rect y="10.67" width="24" height="5.33" fill="#138808" />
                        <circle cx="12" cy="8" r="1.7" fill="#000080" />
                      </svg>
                      <span>+91</span>
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full h-full px-3 text-sm text-[#2b0952] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2b0952] mb-1">
                    {isSchool ? "Select Class" : "Select Course"}
                  </label>
                  <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    className="w-full h-10 px-3.5 text-sm text-[#2b0952] bg-white border border-purple-200 rounded-xl outline-none focus:border-[#430d6e]"
                  >
                    <option value="">{isSchool ? "Select Class" : "Select Course"}</option>
                    {selectOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                {error && <div className="text-xs font-semibold text-red-600">{error}</div>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-[#430d6e] hover:bg-[#35115c] text-white font-bold text-sm px-4 py-3 flex items-center justify-between shadow-md transition cursor-pointer disabled:opacity-60"
                >
                  <span>{busy ? "Submitting..." : "Get Counsellor Number"}</span>
                  <span className="w-7 h-7 rounded-full bg-[#fc6a1f] text-white flex items-center justify-center">
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
              </form>
            )}
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <Lock className="w-3 h-3 text-slate-400" />
            <span>Secure &amp; confidential • Your data is 100% safe</span>
          </div>
        </div>
      </div>
    </section>
  );
}
