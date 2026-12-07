"use client";

import React from "react";
import Link from "next/link";
import Logo from "./Logo";
import { useHomepageCms } from "../lib/useHomepageCms";
import { styleToCss } from "../lib/homepageCms";

export default function Footer() {
  const { cms, contact } = useHomepageCms();
  const f = cms.footer;
  if (f?.style?.visible === false) return null;

  const supportPhone = contact?.support_phone || f.helpline || "1800-202-EDU";
  const supportEmail = contact?.support_email || f.email || "counselor@proeduserv.com";
  const currentYear = new Date().getFullYear();
  const copyrightText = (f.copyright || `© ${currentYear} ProEduServ.com. All rights reserved.`).replace(/2025/g, String(currentYear));

  return (
    <footer
      className="w-full bg-[#0d091b] text-slate-200 border-t border-purple-900/40 relative"
      style={styleToCss(f.style)}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 mb-16">
          {/* Left Brand Info Dark Card */}
          <div className="lg:col-span-4 pr-0 lg:pr-8 flex flex-col items-start">
            <div className="w-full bg-slate-900/90 border border-purple-950 p-6 rounded-2xl shadow-xl mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Link href="/" className="flex items-center gap-3 group">
                  <Logo animated={false} isDark={true} className="h-10 md:h-11 w-auto" />
                </Link>
              </div>
              <p className="text-sm text-slate-300 mb-5 leading-relaxed" style={f.style?.subtextColor ? { color: f.style.subtextColor } : undefined}>
                {f.description}
              </p>
              <div className="flex flex-col gap-2.5 w-full">
                <div className="flex items-center gap-3 text-slate-200 text-xs font-semibold bg-purple-950/40 px-3.5 py-2.5 rounded-xl border border-purple-800/40">
                  <span className="material-symbols-outlined text-amber-400 text-lg leading-none">call</span>
                  <span>
                    Helpline: <strong className="text-white font-bold tracking-wide">{supportPhone}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-3 text-slate-200 text-xs font-semibold bg-purple-950/40 px-3.5 py-2.5 rounded-xl border border-purple-800/40">
                  <span className="material-symbols-outlined text-amber-400 text-lg leading-none">mail</span>
                  <span>
                    Admissions: <strong className="text-white font-bold tracking-wide">{supportEmail}</strong>
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 font-medium px-2">
              {f.badges.map((b, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-amber-400">{b.icon || "verified"}</span> {b.text}
                </span>
              ))}
            </div>
          </div>

          {/* Right Dynamic Column Navigation Grid */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 pt-2">
            {f.columns.map((col, cIdx) => (
              <div key={cIdx} className="flex flex-col gap-2.5">
                <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                  {col.title}
                </h4>
                <ul className="space-y-2 text-xs text-slate-300">
                  {col.links.map((lk, lIdx) => (
                    <li key={lIdx} className="hover:text-amber-400 hover:translate-x-1 transition-all">
                      <Link href={lk.url || "/"}>{lk.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Bottom Compliance Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400 text-center md:text-left">
          <div className="flex flex-col gap-1">
            <p>{copyrightText}</p>
            <p className="text-slate-500">{f.disclaimer}</p>
          </div>
          <div className="flex items-center gap-5 text-xs flex-shrink-0">
            {f.bottomBadges.map((bb, i) => (
              <span key={i} className="flex items-center gap-1.5 font-semibold text-slate-300">
                <span className="material-symbols-outlined text-sm text-amber-400 leading-none">{bb.icon || "verified_user"}</span> {bb.text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
