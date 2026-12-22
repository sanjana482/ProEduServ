"use client";

import React from "react";

interface ProfileSectionHeadingProps {
  eyebrow?: string;
  title: string;
  instituteName: string;
  city?: string | null;
  state?: string | null;
  suffix?: string;
  hideName?: boolean;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function ProfileSectionHeading({
  eyebrow,
  title,
  instituteName,
  city,
  state,
  suffix,
  hideName = false,
  rightSlot,
  className = "",
}: ProfileSectionHeadingProps) {
  const cleanCity = String(city || "").trim();
  const cleanState = String(state || "").trim();
  let cleanInstituteName = String(instituteName || "").trim();
  if (cleanCity) {
    const escapedCity = cleanCity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleanInstituteName = cleanInstituteName.replace(new RegExp(`[,\\-–\\s]+${escapedCity}\\s*$`, "i"), "").trim();
  }
  const hasCityInName = cleanCity ? cleanInstituteName.toLowerCase().includes(cleanCity.toLowerCase()) : false;
  const hasStateInName = cleanState ? cleanInstituteName.toLowerCase().includes(cleanState.toLowerCase()) : false;
  const locationParts = [
    hasCityInName ? "" : cleanCity,
    hasStateInName ? "" : cleanState,
  ].filter(Boolean);
  const locationText = locationParts.join(", ");

  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <span className="text-[11px] sm:text-xs font-bold text-[#fc6a1f] uppercase tracking-[0.12em] block mb-1.5">
            {eyebrow}
          </span>
        )}
        <h2 className="border-l-4 border-[#fc6a1f] pl-3.5 font-serif text-2xl sm:text-[28px] lg:text-[30px] font-bold leading-snug tracking-tight text-[#35115c]">
          <span>{title}</span>
          {!hideName && cleanInstituteName && (
            <>
              <span className="text-[#1e1230] font-bold">
                {title.trim().toLowerCase() === "about" ? ` ${cleanInstituteName}` : ` of ${cleanInstituteName}`}
              </span>
              {locationText && (
                <>
                  <span className="text-[#1e1230]">, </span>
                  <span className="inline-block rounded-lg bg-[#fff2ea] border border-[#fc6a1f]/20 text-[#e05812] px-2.5 py-0.5 font-sans text-base sm:text-xl font-bold align-baseline mt-1">
                    {locationText}
                  </span>
                </>
              )}
            </>
          )}
          {suffix && (
            <span className="ml-2 font-sans text-base sm:text-lg font-bold text-[#5b2a86] align-baseline">
              {suffix}
            </span>
          )}
        </h2>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}
