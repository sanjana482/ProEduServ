"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Logo from "./Logo";

export default function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileInstitutesOpen, setMobileInstitutesOpen] = useState(false);

  const instituteCategories = [
    {
      label: "Boarding Schools",
      desc: "CBSE, ICSE, IB & Cambridge Residential",
      href: "/boarding-schools",
      icon: "school",
    },
    {
      label: "Engineering Colleges",
      desc: "IITs, NITs, B.Tech & Autonomous",
      href: "/engineering-colleges",
      icon: "memory",
    },
    {
      label: "Management Colleges",
      desc: "IIMs, MBA / PGDM & Top B-Schools",
      href: "/management-colleges",
      icon: "business_center",
    },
  ];

  const isHomeActive = pathname === "/";
  const isInstituteActive =
    pathname?.startsWith("/boarding-schools") ||
    pathname?.startsWith("/engineering-colleges") ||
    pathname?.startsWith("/management-colleges");
  const isCompareActive = pathname?.startsWith("/compare");
  const isStatesActive = pathname?.startsWith("/states");

  const navItemClass = (active: boolean) =>
    `relative px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-primary-container/10 after:content-[''] after:absolute after:bottom-1 after:left-3.5 after:right-3.5 after:h-[2px] after:rounded-full after:bg-gradient-to-r after:from-primary after:to-secondary-container after:transition-transform after:duration-300 after:origin-left ${
      active
        ? "text-primary font-bold bg-primary-container/10 after:scale-x-100"
        : "text-on-surface-variant hover:text-primary after:scale-x-0 hover:after:scale-x-100"
    }`;

  return (
    <header className="fixed top-0 left-0 w-full z-50 shadow-[0_1px_8px_rgba(91,42,134,0.06)] bg-surface-container-lowest/95 backdrop-blur-md border-b border-primary-container/10">
      <div className="h-20 max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
        {/* Left: Logo */}
        <div className="flex items-center flex-shrink-0">
          <Link className="flex items-center focus:outline-none group" href="/">
            <Logo className="h-11 md:h-13 w-auto group-hover:scale-105 transition-transform duration-300" />
          </Link>
        </div>

        {/* Middle: Centered Animated Navigation */}
        <nav className="hidden lg:flex items-center justify-center gap-2 font-label-md text-sm font-semibold">
          {/* Home */}
          <Link href="/" className={navItemClass(isHomeActive)}>
            <span className="material-symbols-outlined text-[17px] leading-none text-primary/80">
              home
            </span>
            <span>Home</span>
          </Link>

          {/* Institutes Hover Dropdown */}
          <div className="relative group">
            <button
              type="button"
              className={`${navItemClass(Boolean(isInstituteActive))} cursor-pointer`}
            >
              <span className="material-symbols-outlined text-[17px] leading-none text-primary/80">
                account_balance
              </span>
              <span>Institutes</span>
              <span className="material-symbols-outlined text-base leading-none transition-transform duration-300 group-hover:rotate-180">
                expand_more
              </span>
            </button>

            {/* Dropdown Menu */}
            <div className="invisible opacity-0 translate-y-3 scale-95 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-all duration-200 ease-out absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-72 z-50">
              <div className="bg-surface-container-lowest rounded-2xl shadow-xl border border-primary-container/15 p-2 space-y-1">
                {instituteCategories.map((cat) => {
                  const active = pathname?.startsWith(cat.href);
                  return (
                    <Link
                      key={cat.href}
                      href={cat.href}
                      className={`group/item flex items-start gap-3 p-3 rounded-xl transition-all duration-200 hover:translate-x-1 ${
                        active
                          ? "bg-primary-container/10 text-primary"
                          : "hover:bg-surface-container-low text-on-surface"
                      }`}
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary-container/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5 group-hover/item:scale-110 group-hover/item:bg-primary group-hover/item:text-on-primary transition-all duration-200">
                        <span className="material-symbols-outlined text-lg leading-none">
                          {cat.icon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-primary leading-tight">
                          {cat.label}
                        </div>
                        <div className="text-[11px] text-on-surface-variant mt-0.5 leading-snug">
                          {cat.desc}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Compare */}
          <Link href="/compare" className={`${navItemClass(Boolean(isCompareActive))} group/cmp`}>
            <span className="material-symbols-outlined text-[17px] leading-none text-secondary transition-transform duration-300 group-hover/cmp:rotate-180">
              compare_arrows
            </span>
            <span>Compare</span>
          </Link>

          {/* States */}
          <Link href="/states" className={navItemClass(Boolean(isStatesActive))}>
            <span className="material-symbols-outlined text-[17px] leading-none text-primary/80">
              map
            </span>
            <span>States</span>
          </Link>
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center justify-center font-label-md text-sm text-primary bg-surface-container-low hover:bg-surface-container hover:text-primary px-4 py-2.5 rounded-xl border border-primary-container/20 transition-all hover:-translate-y-0.5 font-semibold"
          >
            Login
          </Link>
          <a
            href="tel:1800202338"
            className="inline-flex items-center justify-center font-label-md text-sm text-on-primary bg-primary-container hover:bg-primary px-5 py-2.5 rounded-xl shadow-[0_2px_8px_rgba(91,42,134,0.15)] transition-all hover:-translate-y-0.5 gap-1.5 font-semibold"
          >
            <span className="material-symbols-outlined text-base leading-none">support_agent</span>
            <span>Talk to Counselor</span>
          </a>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-primary hover:bg-surface-container-low"
            aria-label="Toggle Navigation Menu"
          >
            <span className="material-symbols-outlined text-2xl">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface-container-lowest border-b border-primary-container/10 px-4 py-4 space-y-2">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-on-surface font-semibold hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-base text-primary">home</span>
            <span>Home</span>
          </Link>

          <div>
            <button
              type="button"
              onClick={() => setMobileInstitutesOpen(!mobileInstitutesOpen)}
              className="w-full flex items-center justify-between py-2 text-on-surface font-semibold hover:text-primary"
            >
              <span className="flex items-center gap-2">
                <span className="material-symbols-outlined text-base text-primary">account_balance</span>
                <span>Institutes</span>
              </span>
              <span
                className={`material-symbols-outlined text-lg transition-transform ${
                  mobileInstitutesOpen ? "rotate-180" : ""
                }`}
              >
                expand_more
              </span>
            </button>
            {mobileInstitutesOpen && (
              <div className="pl-3 space-y-1 pb-2">
                {instituteCategories.map((cat) => (
                  <Link
                    key={cat.href}
                    href={cat.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 py-2 text-sm text-on-surface-variant hover:text-primary font-medium"
                  >
                    <span className="material-symbols-outlined text-base text-primary">
                      {cat.icon}
                    </span>
                    <span>{cat.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/compare"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-on-surface font-semibold hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-base text-secondary">compare_arrows</span>
            <span>Compare</span>
          </Link>

          <Link
            href="/states"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-on-surface font-semibold hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-base text-primary">map</span>
            <span>States</span>
          </Link>

          <div className="pt-2 border-t border-primary-container/10 flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center py-2.5 rounded-xl border border-primary-container/20 text-primary font-semibold"
            >
              Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
