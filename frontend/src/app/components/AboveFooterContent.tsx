"use client";
import React from "react";
import { usePathname } from "next/navigation";
import { useHomepageCms } from "../lib/useHomepageCms";
import { DEFAULT_ABOVE_FOOTER_HTML, styleToCss } from "../lib/homepageCms";

export default function AboveFooterContent() {
  const pathname = usePathname();
  const { cms } = useHomepageCms();
  const af = cms.aboveFooter;

  if (!af || af.visible === false || af.style?.visible === false) return null;

  const placement = af.placement || "homepage";
  if (placement === "homepage" && pathname !== "/") return null;

  // PES_NO_DUP_H1_V16
  const html = ((af.htmlContent || "").trim() || DEFAULT_ABOVE_FOOTER_HTML).replace(/<h1(\b[^>]*)>/gi, "<h2$1>").replace(/<\/h1>/gi, "</h2>");

  return (
    <section
      aria-label="About ProEduServ Education Finder"
      className="w-full bg-gradient-to-b from-[#fdf9ff] via-[#faf5ff] to-[#f3ecff] border-t border-purple-200/60 py-14 md:py-20"
      style={styleToCss(af.style)}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .pes-af-scope .af-wrap {
          max-width: 1140px;
          margin: 0 auto;
          padding: 0 20px;
        }
        .pes-af-scope .af-hero-title,
        .pes-af-scope h1 {
          font-family: var(--font-eb-garamond), Georgia, serif;
          font-size: clamp(26px, 3.8vw, 40px);
          line-height: 1.18;
          font-weight: 700;
          color: #1e0b4b;
          margin: 0 0 16px;
        }
        .pes-af-scope h2 {
          font-family: var(--font-eb-garamond), Georgia, serif;
          font-size: clamp(22px, 2.8vw, 30px);
          line-height: 1.25;
          font-weight: 700;
          color: #2a0f6b;
          margin: 40px 0 10px;
        }
        .pes-af-scope h3,
        .pes-af-scope .af-subhead {
          font-size: 17px;
          line-height: 1.35;
          font-weight: 700;
          color: #6b21a8;
          margin: 18px 0 10px;
        }
        .pes-af-scope p {
          margin: 0 0 13px;
          color: #3f3858;
          font-size: 15.5px;
          line-height: 1.7;
          max-width: 78ch;
        }
        .pes-af-scope .af-lead,
        .pes-af-scope .lead {
          font-size: 17.5px;
          color: #241845;
          font-weight: 500;
        }
        .pes-af-scope .af-grid,
        .pes-af-scope .grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(235px, 1fr));
          gap: 16px;
          margin: 18px 0 8px;
        }
        .pes-af-scope .af-steps,
        .pes-af-scope .steps {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(225px, 1fr));
          gap: 16px;
          margin: 18px 0;
        }
        .pes-af-scope .af-box,
        .pes-af-scope .box {
          background: #ffffff;
          border: 1px solid #e9ddff;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 4px 16px rgba(42, 15, 107, 0.05);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .pes-af-scope .af-box:hover,
        .pes-af-scope .box:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(42, 15, 107, 0.09);
        }
        .pes-af-scope .af-steps .af-box,
        .pes-af-scope .steps .box {
          border-left: 4px solid #7c3aed;
        }
        .pes-af-scope .af-box h3,
        .pes-af-scope .box h3 {
          color: #1e0b4b;
          margin: 0 0 8px;
          font-size: 17px;
        }
        .pes-af-scope .af-box p,
        .pes-af-scope .box p {
          margin: 0;
          font-size: 14.5px;
          line-height: 1.62;
          color: #4b4466;
        }
        .pes-af-scope ul.af-chk,
        .pes-af-scope ul.chk {
          list-style: none;
          padding: 0;
          margin: 14px 0 16px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
          gap: 10px 24px;
        }
        .pes-af-scope ul.af-chk li,
        .pes-af-scope ul.chk li {
          position: relative;
          padding-left: 26px;
          color: #362e52;
          font-size: 15px;
          font-weight: 500;
          line-height: 1.55;
        }
        .pes-af-scope ul.af-chk li::before,
        .pes-af-scope ul.chk li::before {
          content: "";
          position: absolute;
          left: 4px;
          top: 8px;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: linear-gradient(135deg, #7c3aed, #fc6a1f);
        }
        .pes-af-scope .af-closing,
        .pes-af-scope .closing {
          margin-top: 38px;
          padding: 28px 26px;
          border-radius: 20px;
          background: linear-gradient(135deg, #1d0c46 0%, #31127a 55%, #4a1fb8 100%);
          border: 1px solid rgba(167, 139, 250, 0.35);
          box-shadow: 0 14px 32px rgba(29, 12, 70, 0.16);
        }
        .pes-af-scope .af-closing h2,
        .pes-af-scope .closing h2 {
          color: #ffffff;
          margin-top: 0;
          margin-bottom: 10px;
        }
        .pes-af-scope .af-closing p,
        .pes-af-scope .closing p {
          color: #e4dcf8;
          max-width: none;
        }
        .pes-af-scope .af-closing strong,
        .pes-af-scope .closing strong {
          color: #fbbf24;
        }
        /* PES_AF_WORD_STYLES_V14 */
        .pes-af-scope ul:not(.af-chk):not(.chk) {
          list-style: disc;
          padding-left: 24px;
          margin: 12px 0;
          color: #362e52;
        }
        .pes-af-scope ol {
          list-style: decimal;
          padding-left: 24px;
          margin: 12px 0;
          color: #362e52;
        }
        .pes-af-scope blockquote {
          border-left: 4px solid #7c3aed;
          padding-left: 14px;
          font-style: italic;
          color: #4b4466;
          margin: 14px 0;
        }
        .pes-af-scope table {
          width: 100%;
          border-collapse: collapse;
          margin: 14px 0;
        }
        .pes-af-scope th {
          background: #2a0f6b;
          color: #ffffff;
          padding: 8px 12px;
          text-align: left;
        }
        .pes-af-scope td {
          border: 1px solid #e9ddff;
          padding: 8px 12px;
        }
        .pes-af-scope img {
          max-width: 100%;
          border-radius: 14px;
          margin: 12px 0;
        }
      `
        }}
      />
      <div
        className="pes-af-scope"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </section>
  );
}
