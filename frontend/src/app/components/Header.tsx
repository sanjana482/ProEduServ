"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Logo from "./Logo";
import LocationModal from "./LocationModal";
import { readPreference, savePreference, type CategoryLabel } from "../lib/preferences";
import { useHomepageCms } from "../lib/useHomepageCms";
import { styleToCss } from "../lib/homepageCms";

export default function Header() {
  const pathname = usePathname();
  const { cms } = useHomepageCms();
  const navCfg = cms.navbar;
  const mobileCfg = cms.mobileNav;
  const [mobileInstitutesSheetOpen, setMobileInstitutesSheetOpen] = useState(false);
  const [selectedState, setSelectedState] = useState<string>("");
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [modalInitialCategory, setModalInitialCategory] = useState<CategoryLabel>("Boarding Schools");
  const [dashboardHref, setDashboardHref] = useState<string | null>(null);

  useEffect(() => {
    const syncState = () => {
      const pref = readPreference();
      if (pref?.location && pref.kind === "state") {
        setSelectedState(pref.location);
      } else {
        setSelectedState("");
      }
      try {
        const tok =
          localStorage.getItem("vv_portal_token") ||
          localStorage.getItem("proeduserv_token") ||
          localStorage.getItem("portal_token");
        const rawUser =
          localStorage.getItem("vv_portal_user") ||
          localStorage.getItem("proeduserv_portal_user") ||
          localStorage.getItem("portal_user");
        if (tok && rawUser) {
          const u = JSON.parse(rawUser);
          if (u?.role === "school") setDashboardHref("/school");
          else if (u?.role === "admin") setDashboardHref("/super-admin");
          else setDashboardHref("/parent");
        } else {
          setDashboardHref(null);
        }
      } catch {
        setDashboardHref(null);
      }
    };
    syncState();
    window.addEventListener("focus", syncState);
    window.addEventListener("storage", syncState);
    return () => {
      window.removeEventListener("focus", syncState);
      window.removeEventListener("storage", syncState);
    };
  }, [pathname]);

  const stateSlug = selectedState
    ? selectedState.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
    : "";

  const institutesDropdown = navCfg.items.find((i) => i.label.toLowerCase().includes("institute"))?.children;
  const instituteCategories: Array<{
    id: "boarding" | "engineering" | "management";
    prefLabel: CategoryLabel;
    label: string;
    desc: string;
    href: string;
    icon: string;
  }> = [
    {
      id: "boarding",
      prefLabel: "Boarding Schools",
      label: institutesDropdown?.[0]?.title || "Boarding Schools",
      desc: selectedState ? `In ${selectedState} • CBSE, ICSE & IB` : (institutesDropdown?.[0]?.subtitle || "CBSE, ICSE, IB & Cambridge Residential"),
      href: stateSlug ? `/boarding-school-available-in-${stateSlug}` : (institutesDropdown?.[0]?.link || "/boarding-schools"),
      icon: institutesDropdown?.[0]?.icon || "school",
    },
    {
      id: "engineering",
      prefLabel: "Engineering (B.Tech)",
      label: institutesDropdown?.[1]?.title || "Engineering Colleges",
      desc: selectedState ? `In ${selectedState} • B.Tech & Autonomous` : (institutesDropdown?.[1]?.subtitle || "IITs, NITs, B.Tech & Autonomous"),
      href: stateSlug ? `/engineering-college-available-in-${stateSlug}` : (institutesDropdown?.[1]?.link || "/engineering-colleges"),
      icon: institutesDropdown?.[1]?.icon || "memory",
    },
    {
      id: "management",
      prefLabel: "Management (MBA)",
      label: institutesDropdown?.[2]?.title || "Management Colleges",
      desc: selectedState ? `In ${selectedState} • MBA / PGDM & B-Schools` : (institutesDropdown?.[2]?.subtitle || "IIMs, MBA / PGDM & Top B-Schools"),
      href: stateSlug ? `/management-college-available-in-${stateSlug}` : (institutesDropdown?.[2]?.link || "/management-colleges"),
      icon: institutesDropdown?.[2]?.icon || "business_center",
    },
  ];

  const isHomeActive = pathname === "/";
  const isInstituteActive =
    pathname?.startsWith("/boarding-schools") ||
    pathname?.startsWith("/engineering-colleges") ||
    pathname?.startsWith("/management-colleges") ||
    pathname?.startsWith("/states");
  const isCompareActive = pathname?.startsWith("/compare");

  const navItemClass = (active: boolean) =>
    `relative px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-primary-container/10 after:content-[''] after:absolute after:bottom-1 after:left-3.5 after:right-3.5 after:h-[2px] after:rounded-full after:bg-gradient-to-r after:from-primary after:to-secondary-container after:transition-transform after:duration-300 after:origin-left ${
      active
        ? "text-primary font-bold bg-primary-container/10 after:scale-x-100"
        : "text-on-surface-variant hover:text-primary after:scale-x-0 hover:after:scale-x-100"
    }`;

  return (
    <>
      <header
        className="fixed top-0 left-0 w-full z-50 shadow-[0_1px_8px_rgba(91,42,134,0.06)] bg-surface-container-lowest/95 backdrop-blur-md border-b border-primary-container/10"
        style={styleToCss(navCfg.style)}
      >
        <div className="h-16 md:h-20 max-w-7xl mx-auto px-3.5 sm:px-4 md:px-6 flex items-center justify-between gap-3">
          {/* Left: Logo */}
          <div className="flex items-center flex-shrink-0">
            <Link className="flex items-center focus:outline-none group" href="/">
              <Logo className="h-9 sm:h-11 md:h-13 w-auto group-hover:scale-105 transition-transform duration-300" />
            </Link>
          </div>

          {/* Middle: Centered Compact Desktop Navigation */}
          <nav className="hidden lg:flex items-center justify-center gap-1 font-label-md text-[13.5px] font-semibold">
            <Link href="/" className={navItemClass(isHomeActive)}>
              <span>Home</span>
            </Link>

            {/* Institutes Hover Dropdown */}
            <div className="relative group">
              <button
                type="button"
                className={`${navItemClass(Boolean(isInstituteActive))} cursor-pointer`}
              >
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
                        key={cat.id}
                        href={cat.href}
                        onClick={(e) => {
                          if (selectedState) {
                            savePreference({ category: cat.prefLabel, location: selectedState, kind: "state" });
                          } else {
                            e.preventDefault();
                            setModalInitialCategory(cat.prefLabel);
                            setLocationModalOpen(true);
                          }
                        }}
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

            <Link href="/compare" className={navItemClass(Boolean(isCompareActive))}>
              <span>Compare</span>
            </Link>

            <Link href="/blog" className={navItemClass(Boolean(pathname?.startsWith("/blog")))}>
              <span>Blog</span>
            </Link>

            {/* For Institutions Dropdown */}
            <div className="relative group">
              <button
                type="button"
                className={`${navItemClass(Boolean(pathname?.startsWith("/institution-login") || pathname?.startsWith("/school")))} cursor-pointer`}
              >
                <span>For Institutions</span>
                <span className="material-symbols-outlined text-base leading-none transition-transform duration-300 group-hover:rotate-180">
                  expand_more
                </span>
              </button>
              <div className="invisible opacity-0 translate-y-3 scale-95 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-all duration-200 ease-out absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-60 z-50">
                <div className="bg-surface-container-lowest rounded-2xl shadow-xl border border-primary-container/15 p-2 space-y-1">
                  <Link href="/institution-login" className="block px-3 py-2.5 rounded-xl text-xs font-bold text-primary hover:bg-surface-container-low">
                    Institution Owner Login
                  </Link>
                  <Link href="/institution-login?mode=register" className="block px-3 py-2.5 rounded-xl text-xs font-bold text-secondary hover:bg-surface-container-low">
                    Register Your Institution
                  </Link>
                </div>
              </div>
            </div>
          </nav>

          {/* Right: Login / Dashboard & Counselor Actions */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            <Link
              href={dashboardHref || "/login"}
              className="inline-flex items-center justify-center font-label-md text-xs sm:text-sm text-primary bg-surface-container-low hover:bg-surface-container hover:text-primary px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-primary-container/20 transition-all hover:-translate-y-0.5 font-semibold"
            >
              {dashboardHref ? "Dashboard" : "Login"}
            </Link>
            <button
              type="button"
              onClick={() => {
                if (navCfg.ctaLink && !navCfg.ctaLink.startsWith("#")) {
                  window.location.href = navCfg.ctaLink;
                } else {
                  window.dispatchEvent(new CustomEvent("proeduserv-counsellor"));
                }
              }}
              style={navCfg.style?.buttonColor ? { backgroundColor: navCfg.style.buttonColor, color: navCfg.style.buttonTextColor || "#ffffff" } : undefined}
              className="inline-flex items-center justify-center font-label-md text-xs sm:text-sm text-on-primary bg-primary-container hover:bg-primary px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl shadow-[0_2px_8px_rgba(91,42,134,0.15)] transition-all hover:-translate-y-0.5 gap-1.5 font-semibold cursor-pointer"
            >
              <span className="material-symbols-outlined text-base leading-none">support_agent</span>
              <span className="sm:hidden">Counselor</span>
              <span className="hidden sm:inline md:hidden">Counselor</span>
              <span className="hidden md:inline">{navCfg.ctaText || "Talk to Counselor"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* MOBILE BOTTOM NAVIGATION BAR (App-Style Dock)                     */}
      {/* ================================================================= */}
      {mobileCfg?.visible !== false && (
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-container-lowest/95 backdrop-blur-lg border-t border-primary-container/15 shadow-[0_-4px_24px_rgba(67,13,110,0.1)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="grid grid-cols-4 h-[66px] max-w-lg mx-auto px-1">
          {/* Home */}
          <Link
            href="/"
            onClick={() => setMobileInstitutesSheetOpen(false)}
            className={`relative flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
              isHomeActive ? "text-primary font-bold" : "text-on-surface-variant"
            }`}
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-all duration-200 ${
                isHomeActive ? "bg-primary-container/15 scale-105" : ""
              }`}
            >
              <span
                className="material-symbols-outlined text-[21px] leading-none block"
                style={isHomeActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >
                home
              </span>
            </span>
            <span className="text-[11px] leading-none">Home</span>
          </Link>

          {/* Institutes (Opens Bottom Sheet) */}
          <button
            type="button"
            onClick={() => setMobileInstitutesSheetOpen((o) => !o)}
            className={`relative flex flex-col items-center justify-center gap-0.5 transition-all duration-200 cursor-pointer ${
              isInstituteActive || mobileInstitutesSheetOpen
                ? "text-primary font-bold"
                : "text-on-surface-variant"
            }`}
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-all duration-200 ${
                isInstituteActive || mobileInstitutesSheetOpen
                  ? "bg-primary-container/15 scale-105"
                  : ""
              }`}
            >
              <span
                className="material-symbols-outlined text-[21px] leading-none block"
                style={
                  isInstituteActive || mobileInstitutesSheetOpen
                    ? { fontVariationSettings: "'FILL' 1" }
                    : undefined
                }
              >
                account_balance
              </span>
            </span>
            <span className="text-[11px] leading-none">Institutes</span>
          </button>

          {/* Compare */}
          <Link
            href="/compare"
            onClick={() => setMobileInstitutesSheetOpen(false)}
            className={`relative flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
              isCompareActive ? "text-primary font-bold" : "text-on-surface-variant"
            }`}
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-all duration-200 ${
                isCompareActive ? "bg-primary-container/15 scale-105" : ""
              }`}
            >
              <span className="material-symbols-outlined text-[21px] leading-none block text-secondary">
                compare_arrows
              </span>
            </span>
            <span className="text-[11px] leading-none">Compare</span>
          </Link>

          {/* Profile / Dashboard */}
          <Link
            href={dashboardHref || "/login"}
            onClick={() => setMobileInstitutesSheetOpen(false)}
            className={`relative flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
              pathname?.startsWith("/parent") || pathname?.startsWith("/school") || pathname?.startsWith("/login")
                ? "text-primary font-bold"
                : "text-on-surface-variant"
            }`}
          >
            <span
              className={`px-3.5 py-1 rounded-full transition-all duration-200 ${
                pathname?.startsWith("/parent") || pathname?.startsWith("/school") || pathname?.startsWith("/login")
                  ? "bg-primary-container/15 scale-105"
                  : ""
              }`}
            >
              <span className="material-symbols-outlined text-[21px] leading-none block">
                account_circle
              </span>
            </span>
            <span className="text-[11px] leading-none">{dashboardHref ? "Profile" : (mobileCfg?.items?.[3]?.label || "Login")}</span>
          </Link>
        </div>
      </nav>
      )}

      {/* ================================================================= */}
      {/* MOBILE INSTITUTES BOTTOM SHEET DRAWER                             */}
      {/* ================================================================= */}
      {mobileInstitutesSheetOpen && (
        <div
          onClick={() => setMobileInstitutesSheetOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-black/45 backdrop-blur-xs flex flex-col justify-end pb-[66px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-container-lowest rounded-t-3xl p-5 shadow-2xl border-t border-primary-container/15 space-y-3 animate-fade-in-up"
          >
            <div className="flex items-center justify-between pb-2 border-b border-primary-container/10">
              <span className="font-serif text-lg font-bold text-primary">
                Explore Institutes
              </span>
              <button
                type="button"
                onClick={() => setMobileInstitutesSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-primary text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {instituteCategories.map((cat) => {
                const active = pathname?.startsWith(cat.href);
                return (
                  <Link
                    key={cat.id}
                    href={cat.href}
                    onClick={(e) => {
                      setMobileInstitutesSheetOpen(false);
                      if (selectedState) {
                        savePreference({ category: cat.prefLabel, location: selectedState, kind: "state" });
                      } else {
                        e.preventDefault();
                        setModalInitialCategory(cat.prefLabel);
                        setLocationModalOpen(true);
                      }
                    }}
                    className={`flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all ${
                      active
                        ? "bg-primary-container/10 border-primary text-primary"
                        : "bg-surface-container-low border-primary-container/10 text-on-surface"
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-xl">{cat.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-primary">{cat.label}</div>
                      <div className="text-xs text-on-surface-variant truncate">{cat.desc}</div>
                    </div>
                    <span className="material-symbols-outlined text-base text-secondary">
                      arrow_forward
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <LocationModal
        isOpen={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        initialCategory={modalInitialCategory}
        onSelectLocation={(loc) => {
          if (loc && loc !== "All India") setSelectedState(loc);
        }}
      />
    </>
  );
}
