"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, GraduationCap, Lock, Phone, ShieldCheck, Star } from "lucide-react";
import { API_URL, resolveMediaOriginUrl } from "../lib/api";
import { toTelHref } from "../lib/editorialPlaceholders";
import { useHomepageCms } from "../lib/useHomepageCms";
import { resolveProfileAdvisory } from "../lib/homepageCms";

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
  const { cms } = useHomepageCms();
  const isSchool = kind === "boarding_school" || category === "boarding";
  const resolvedCategory: "boarding" | "engineering" | "management" = category
    ? category
    : isSchool
    ? "boarding"
    : "engineering";

  const advisory = useMemo(
    () => resolveProfileAdvisory(cms, resolvedCategory, state),
    [cms, resolvedCategory, state]
  );

  if (cms.profileAdvisory?.enabled === false) {
    return null;
  }

  return (
    <ProfileCounsellorBannerInner
      isSchool={isSchool}
      resolvedCategory={resolvedCategory}
      advisory={advisory}
      instituteName={instituteName}
      instituteId={instituteId}
      city={city}
      state={state}
      helplinePhone={advisory.helplinePhone || helplinePhone}
      options={options}
      defaultOption={defaultOption}
    />
  );
}

function ProfileCounsellorBannerInner({
  isSchool,
  resolvedCategory,
  advisory,
  instituteName,
  instituteId,
  city,
  state,
  helplinePhone,
  options,
  defaultOption,
}: {
  isSchool: boolean;
  resolvedCategory: "boarding" | "engineering" | "management";
  advisory: ReturnType<typeof resolveProfileAdvisory>;
  instituteName: string;
  instituteId?: number | string | null;
  city: string;
  state: string;
  helplinePhone: string;
  options?: string[];
  defaultOption: string;
}) {
  const categoryTitle =
    resolvedCategory === "boarding"
      ? "Boarding School"
      : resolvedCategory === "management"
      ? "Management College"
      : "Engineering College";

  const selectOptions =
    options && options.length > 0
      ? options
      : advisory.selectOptions;

  const [parentName, setParentName] = useState("");
  const [phone, setPhone] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [selectedLevel, setSelectedLevel] = useState(defaultOption);
  const [photoError, setPhotoError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const telHref = toTelHref(helplinePhone);
  const initials = (advisory.counsellorName || "PE")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = parentName.trim();
    const digits = phone.replace(/\D/g, "");
    const cleanCity = cityInput.trim() || [city, state].filter(Boolean).join(", ");
    if (!cleanName || digits.length < 10) {
      setError("Please enter your full name and a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const interestText = `${categoryTitle}: ${instituteName}${selectedLevel ? ` (${selectedLevel})` : ""}`.slice(0, 98);
      const cityPref = (cleanCity || [city, state].filter(Boolean).join(", ")).slice(0, 98);
      const noteText = [
        `Profile Advisory Callback (${instituteName})`,
        `Category: ${categoryTitle}`,
        state ? `State: ${state}` : "",
        advisory.counsellorName ? `Advisor: ${advisory.counsellorName}` : "",
        instituteId ? `ID: ${instituteId}` : "",
        selectedLevel ? `${isSchool ? "Class" : "Course"}: ${selectedLevel}` : "",
        cityPref ? `City / Locality: ${cityPref}` : "",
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

  const resolvedPhoto = resolveMediaOriginUrl(advisory.counsellorPhoto);

  useEffect(() => {
    setPhotoError(false);
  }, [resolvedPhoto]);

  return (
    <section
      id="sec-counsellor-expert"
      aria-label="Free Admission Guidance Advisory"
      className="scroll-mt-36 rounded-3xl overflow-hidden border border-purple-200/80 shadow-md bg-white grid grid-cols-1 lg:grid-cols-12"
    >
      {/* Left Dark Purple Counsellor Card (Image 4 Design) */}
      <div className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-[#350d60] via-[#430d6e] to-[#5d1a91] text-white p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div className="pointer-events-none absolute -bottom-16 -right-14 w-56 h-56 rounded-full bg-white/10 blur-xl" />
        <div className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-purple-300/10 blur-xl" />

        {/* Brand Tag */}
        <div className="relative flex items-center gap-2 text-xs sm:text-sm font-semibold text-white/95">
          <GraduationCap className="w-4 h-4 text-[#ff9a55] shrink-0" />
          <span>{advisory.brandTag || "ProEduServ | Advisory"}</span>
        </div>

        {/* Circular Photo + Name + Role + Online Badge */}
        <div className="relative flex flex-col items-center text-center space-y-2.5">
          <div className="w-24 h-24 rounded-full p-1 bg-white/90 shadow-lg overflow-hidden flex items-center justify-center">
            {resolvedPhoto && !photoError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedPhoto}
                alt={advisory.counsellorName}
                onError={() => setPhotoError(true)}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-gradient-to-br from-[#fc6a1f] to-[#5b2a86] text-white font-serif font-extrabold text-2xl flex items-center justify-center">
                {initials}
              </div>
            )}
          </div>

          <div>
            <h3 className="font-sans text-lg sm:text-xl font-extrabold text-white leading-tight">
              {advisory.counsellorName}
            </h3>
            <p className="text-xs sm:text-sm text-purple-100/90 mt-0.5">{advisory.counsellorRole}</p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#19b963] px-3 py-1 text-[11px] font-bold text-white shadow-xs">
            {advisory.showOnlineDot !== false && (
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            )}
            <span>{advisory.onlineStatus || "Online Now"}</span>
          </span>
        </div>

        {/* 2 Stat Boxes */}
        <div className="relative grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5 text-center backdrop-blur-xs">
            <div className="text-base sm:text-lg font-extrabold text-white leading-none">
              {advisory.stat1Value}
            </div>
            <div className="text-[11px] text-purple-100/85 mt-1">{advisory.stat1Label}</div>
          </div>
          <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2.5 text-center backdrop-blur-xs">
            <div className="inline-flex items-center justify-center gap-1 text-base sm:text-lg font-extrabold text-white leading-none">
              <span>{advisory.stat2Value}</span>
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            </div>
            <div className="text-[11px] text-purple-100/85 mt-1">{advisory.stat2Label}</div>
          </div>
        </div>

        {/* 3 Checkmarks */}
        <ul className="relative space-y-1.5 text-xs sm:text-[13px] text-purple-50">
          {(advisory.bullets || []).slice(0, 4).map((b, i) => (
            <li key={i} className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-[#ff9a55] shrink-0" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Right White Quick Guidance Form (Image 4 Design) */}
      <div className="lg:col-span-7 bg-white p-6 sm:p-8 flex flex-col justify-center">
        <div className="text-center mb-5">
          <h2 className="font-sans text-xl sm:text-2xl lg:text-[26px] font-extrabold text-[#2b0952] leading-tight">
            {advisory.formTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">{advisory.formSubtitle}</p>
        </div>

        {submitted ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 space-y-3">
            <div className="flex items-start gap-2.5 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold">
                  Your request has been sent to the ProEduServ Counselling Team!
                </p>
                <p className="text-xs text-emerald-800 mt-1">
                  {advisory.counsellorName} or a {categoryTitle} expert will reach out shortly. Direct {categoryTitle} Helpline:
                </p>
              </div>
            </div>
            <a
              href={telHref}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#430d6e] hover:bg-[#35115c] text-white font-bold text-sm px-4 py-3 shadow-md transition"
            >
              <Phone className="w-4 h-4 text-[#ff9a55]" />
              <span>Call {categoryTitle} Helpline: {helplinePhone}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setParentName("");
                setPhone("");
                setCityInput("");
              }}
              className="text-xs font-semibold text-[#5b2a86] hover:underline cursor-pointer"
            >
              Submit another enquiry
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#2b0952] mb-1">
                  {advisory.nameLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder={isSchool ? "Enter parent's name" : "Enter student's name"}
                  className="w-full h-10 px-3.5 text-sm text-[#2b0952] bg-white border border-purple-200/90 rounded-xl outline-none focus:border-[#430d6e]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b0952] mb-1">
                  {advisory.mobileLabel} <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center h-10 rounded-xl border border-purple-200/90 bg-white overflow-hidden focus-within:border-[#430d6e]">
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
                  {advisory.cityLabel} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder={advisory.cityPlaceholder || (city ? `e.g., ${city}` : "e.g., Bangalore, Dehradun")}
                  className="w-full h-10 px-3.5 text-sm text-[#2b0952] bg-white border border-purple-200/90 rounded-xl outline-none focus:border-[#430d6e]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2b0952] mb-1">
                  {advisory.levelLabel} <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm text-[#2b0952] bg-white border border-purple-200/90 rounded-xl outline-none focus:border-[#430d6e]"
                >
                  <option value="">{isSchool ? "Select Class" : "Select Course"}</option>
                  {selectOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && <div className="text-xs font-semibold text-red-600">{error}</div>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#fc6a1f] hover:bg-[#e55a12] text-white font-bold text-sm px-4 py-3 flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-60"
            >
              <Phone className="w-4 h-4" />
              <span>{busy ? "Submitting..." : advisory.ctaText || "Request Free Callback"}</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                {advisory.privacyText || "Your details are 100% confidential. By submitting you agree to the"}{" "}
                <Link href="/privacy-policy" className="text-[#430d6e] font-semibold hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
