"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import { API_URL } from "../lib/api";

export default function Footer() {
  const [contact, setContact] = useState<{ support_phone?: string; support_email?: string }>({});

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/site-config/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.contact_settings) {
          setContact(data.contact_settings);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const supportPhone = contact.support_phone || "1800-202-EDU";
  const supportEmail = contact.support_email || "counselor@proeduserv.com";
  return (
    <footer className="w-full bg-[#0d091b] text-slate-200 border-t border-purple-900/40 relative">
      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 mb-16">
          {/* Left Brand Info Dark Card */}
          <div className="lg:col-span-4 pr-0 lg:pr-8 flex flex-col items-start">
            <div className="w-full bg-slate-900/90 border border-purple-950 p-6 rounded-2xl shadow-xl mb-6">
              <div className="flex items-center gap-3 mb-4">
                <Link href="/" className="flex items-center gap-3 group">
                  {/* Footer logo: NO animation (animated={false}) and white text for dark theme (isDark={true}) */}
                  <Logo animated={false} isDark={true} className="h-10 md:h-11 w-auto" />
                </Link>
              </div>
              <p className="text-sm text-slate-300 mb-5 leading-relaxed">
                India&apos;s premier academic discovery and institutional verification network. Bridging aspiring students and discerning parents with accredited residential boarding schools, top tier B-Schools, and prestigious engineering faculties.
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
            <div className="flex items-center gap-4 text-xs text-slate-300 font-medium px-2">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-amber-400">workspace_premium</span> ISO 9001:2015
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-amber-400">verified_user</span> AICTE &amp; UGC Audited
              </span>
            </div>
          </div>

          {/* Right 5 Column Navigation Grid */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 pt-2">
            {/* Column 1: Boarding Schools */}
            <div className="flex flex-col gap-2.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                Boarding Schools
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/boarding-schools">All Boarding Schools</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/dehradun">Dehradun Schools</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/mussoorie">Mussoorie Boarding</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/ooty">Ooty &amp; Nilgiris</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/panchgani">Panchgani Academies</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/shimla">Shimla &amp; Kasauli</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/bangalore">Bangalore Residential</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/nainital">Nainital Heritage</Link>
                </li>
              </ul>
            </div>

            {/* Column 2: Management MBA */}
            <div className="flex flex-col gap-2.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                Management MBA
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/management-colleges">Top 50 B-Schools</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/management-colleges?filter=nirf">NIRF Ranked Institutes</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/management-colleges?filter=executive">Executive MBA</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/management-colleges">Average CTC Insights</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/management-colleges?filter=aacsb">AACSB Accredited</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/pune">Pune Management Hub</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/mumbai">Mumbai Tier-1 B-Schools</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/city/delhi">Delhi NCR Institutions</Link>
                </li>
              </ul>
            </div>

            {/* Column 3: State & City Portals */}
            <div className="flex flex-col gap-2.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                State Portals
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/maharashtra">Maharashtra (MHT-CET)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/karnataka">Karnataka (KEA)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/delhi-ncr">Delhi NCR (JAC)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/tamil-nadu">Tamil Nadu (TNEA)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/uttar-pradesh">Uttar Pradesh (UPTAC)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/telangana">Telangana (TS-EAMCET)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/west-bengal">West Bengal (WBJEE)</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/states/uttarakhand">Uttarakhand (UTU)</Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Student Tools */}
            <div className="flex flex-col gap-2.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                Student Tools
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/engineering-colleges">Cutoff Predictor 2025</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/colleges">Fee &amp; ROI Calculator</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/boarding-schools">Hostel Quality Index</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/colleges">Scholarship Finder</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/colleges">Syllabus &amp; Exam Guides</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/colleges">Multi-College Comparison</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Parent Admission Handbook</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Verified Alumni Network</Link>
                </li>
              </ul>
            </div>

            {/* Column 5: Company & Ethics */}
            <div className="flex flex-col gap-2.5">
              <h4 className="text-white font-bold text-xs uppercase tracking-wider mb-2 border-b border-purple-900/60 pb-2">
                Company &amp; Ethics
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">About ProEduServ</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Careers &amp; Mentors</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Press &amp; Media Coverage</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/login">List Your Institute</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Privacy Policy</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Terms of Service</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Student Grievance Cell</Link>
                </li>
                <li className="hover:text-amber-400 hover:translate-x-1 transition-all">
                  <Link href="/contact">Editorial Board Connect</Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer Bottom Compliance Bar */}
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400 text-center md:text-left">
          <div className="flex flex-col gap-1">
            <p>© 2025 ProEduServ.com. All rights reserved. Registered Indian Educational Search &amp; Verification Portal.</p>
            <p className="text-slate-500">
              ProEduServ is an independent educational discovery network. All rankings, seat matrices, and fee data are verified against official AISHE/NIRF and statutory council disclosures.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs flex-shrink-0">
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <span className="material-symbols-outlined text-sm text-amber-400 leading-none">verified_user</span> AISHE Audited Data
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <span className="material-symbols-outlined text-sm text-amber-400 leading-none">security</span> 256-Bit SSL Secured
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
