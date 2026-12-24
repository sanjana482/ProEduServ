"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Phone } from "lucide-react";
import { renderLocationEditorialHtml, toTelHref } from "../lib/editorialPlaceholders";

interface HelplineInfo {
  label: string;
  phone: string;
  callButtonText?: string;
}

export default function ListingEditorialBlock({
  rawHtml,
  variant,
  categoryTitle,
  locationTitle,
  stateTitle,
  cityName,
  isAllIndia,
  helpline,
  defaultExpanded = false,
}: {
  rawHtml: string;
  variant: "top" | "highlights";
  categoryTitle: string;
  locationTitle: string;
  stateTitle?: string;
  cityName?: string;
  isAllIndia?: boolean;
  helpline?: HelplineInfo;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  let renderedHtml = useMemo(
    () =>
      renderLocationEditorialHtml(rawHtml, {
        locationTitle,
        stateTitle,
        cityName,
        isAllIndia,
        phone: helpline?.phone || "+91 88289 12891",
      }),
    [rawHtml, locationTitle, stateTitle, cityName, isAllIndia, helpline?.phone]
  );

  // PES_NO_DUP_H1_V16
  renderedHtml = renderedHtml.replace(/<h1(\b[^>]*)>/gi, "<h2$1>").replace(/<\/h1>/gi, "</h2>");
  if (!renderedHtml.trim()) return null;

  const phoneDisplay = (helpline?.phone || "+91 88289 12891").trim();
  const telHref = toTelHref(phoneDisplay);
  const helplineLabel = helpline?.label || `${categoryTitle} Admission Helpline`;

  return (
    <div
      className={
        variant === "top"
          ? "max-w-[1720px] mx-auto w-full px-4 sm:px-6 lg:px-8 mt-5 mb-6"
          : "w-full"
      }
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .pes-ed-scope h1 {
          font-family: var(--font-eb-garamond), Georgia, serif;
          font-size: clamp(22px, 3vw, 32px);
          line-height: 1.22;
          font-weight: 700;
          color: #1e0b4b;
          margin: 0 0 12px;
        }
        .pes-ed-scope h2 {
          font-family: var(--font-eb-garamond), Georgia, serif;
          font-size: clamp(20px, 2.4vw, 28px);
          line-height: 1.26;
          font-weight: 700;
          color: #2a0f6b;
          margin: 0 0 12px;
        }
        .pes-ed-scope h3 {
          font-size: 17px;
          line-height: 1.38;
          font-weight: 700;
          color: #5b21b6;
          margin: 22px 0 8px;
        }
        .pes-ed-scope p {
          margin: 0 0 11px;
          color: #3f3858;
          font-size: 14.5px;
          line-height: 1.72;
        }
        .pes-ed-scope ul,
        .pes-ed-scope ul.af-chk {
          list-style: none;
          padding: 0;
          margin: 12px 0 14px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 10px 20px;
        }
        .pes-ed-scope ul li,
        .pes-ed-scope ul.af-chk li {
          position: relative;
          padding-left: 22px;
          color: #362e52;
          font-size: 14px;
          line-height: 1.6;
        }
        .pes-ed-scope ul li::before,
        .pes-ed-scope ul.af-chk li::before {
          content: "";
          position: absolute;
          left: 3px;
          top: 8px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: linear-gradient(135deg, #7c3aed, #fc6a1f);
        }
        .pes-ed-scope ol {
          padding-left: 22px;
          margin: 12px 0 14px;
          color: #362e52;
          font-size: 14px;
          line-height: 1.65;
        }
        .pes-ed-scope .af-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 14px;
          margin: 14px 0 16px;
        }
        .pes-ed-scope .af-box {
          background: #faf7ff;
          border: 1px solid #e9ddff;
          border-radius: 16px;
          padding: 16px;
        }
        .pes-ed-scope .af-box h3 {
          margin: 0 0 6px;
          color: #1e0b4b;
          font-size: 16px;
        }
        .pes-ed-scope .af-box p {
          margin: 0;
          font-size: 13.5px;
          line-height: 1.6;
        }
        .pes-ed-scope .af-closing {
          margin-top: 22px;
          padding: 22px;
          border-radius: 18px;
          background: linear-gradient(135deg, #1d0c46 0%, #31127a 55%, #4a1fb8 100%);
          border: 1px solid rgba(167, 139, 250, 0.35);
          color: #ffffff;
        }
        .pes-ed-scope .af-closing h2,
        .pes-ed-scope .af-closing h3 {
          color: #ffffff;
          margin-top: 0;
        }
        .pes-ed-scope .af-closing p {
          color: #ede9fe;
        }
        .pes-ed-scope .af-closing strong {
          color: #fbbf24;
        }
        .pes-ed-scope .pes-phone-link {
          display: inline-flex;
          align-items: center;
          font-weight: 800;
          color: #fc6a1f;
          text-decoration: underline;
        }
        .pes-ed-scope blockquote {
          border-left: 4px solid #7c3aed;
          padding-left: 14px;
          font-style: italic;
          color: #4b4466;
          margin: 12px 0;
        }
        .pes-ed-scope table {
          width: 100%;
          border-collapse: collapse;
          margin: 14px 0;
        }
        .pes-ed-scope th {
          background: #35115c;
          color: #ffffff;
          padding: 8px 12px;
          text-align: left;
          font-size: 13px;
        }
        .pes-ed-scope td {
          border: 1px solid #e9ddff;
          padding: 8px 12px;
          font-size: 13.5px;
        }
      `
        }}
      />

      <section
        className={
          variant === "top"
            ? "max-w-5xl mx-auto rounded-2xl bg-white border border-purple-200/80 shadow-sm overflow-hidden"
            : "rounded-3xl bg-white border border-primary-container/10 p-6 sm:p-10 shadow-sm"
        }
      >
        {variant === "top" && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-[#faf5ff] to-orange-50/60 border-b border-purple-100 px-5 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider">
                {categoryTitle} Guide • {locationTitle}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#fc6a1f] hover:bg-[#e55a12] text-white px-3.5 py-1.5 text-xs font-bold shadow-xs transition"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{helplineLabel}: {phoneDisplay}</span>
              </a>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-white border border-purple-200 px-3 py-1.5 text-xs font-bold text-primary hover:bg-purple-50 transition cursor-pointer"
              >
                {expanded ? (
                  <>
                    Show Less <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    Read Full Guide <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        <div className={variant === "top" ? "p-5 sm:p-6 relative" : ""}>
          <div
            className={
              variant === "top" && !expanded
                ? "pes-ed-scope max-h-[210px] overflow-hidden relative"
                : "pes-ed-scope"
            }
          >
            <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
            {variant === "top" && !expanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
            )}
          </div>

          {variant === "top" && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-purple-100/70">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline cursor-pointer"
              >
                {expanded ? "Collapse Complete Guide ▴" : "Read Complete Guide ▾"}
              </button>
              <a
                href={telHref}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-secondary transition"
              >
                <Phone className="w-3.5 h-3.5 text-[#fc6a1f]" /> Admission Desk: {phoneDisplay}
              </a>
            </div>
          )}

          {variant === "highlights" && (
            <div className="mt-6 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50/70 via-white to-purple-50/70 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  {helplineLabel}
                </div>
                <div className="font-serif text-lg sm:text-xl font-bold text-primary mt-0.5">
                  Need Admission Guidance for {categoryTitle} in {locationTitle}?
                </div>
              </div>
              <a
                href={telHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#fc6a1f] hover:bg-[#e55a12] text-white px-5 py-2.5 text-sm font-bold shadow-md transition shrink-0"
              >
                <Phone className="w-4 h-4" /> Call {phoneDisplay}
              </a>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
