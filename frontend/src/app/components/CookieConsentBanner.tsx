"use client";

import React, { useEffect, useState } from "react";
import { Cookie, ShieldCheck, X } from "lucide-react";

const CONSENT_COOKIE = "proeduserv_cookie_consent";
const MAX_AGE = 60 * 60 * 24 * 365;

function readConsentCookie(): string | null {
  if (typeof document === "undefined") return null;
  const hit = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`));
  return hit ? decodeURIComponent(hit.slice(CONSENT_COOKIE.length + 1)) : null;
}

function writeConsentCookie(payload: { essential: boolean; preferences: boolean; analytics: boolean }) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = encodeURIComponent(JSON.stringify({ ...payload, updatedAt: new Date().toISOString() }));
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState({ preferences: true, analytics: true });

  useEffect(() => {
    if (!readConsentCookie()) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const acceptAll = () => {
    writeConsentCookie({ essential: true, preferences: true, analytics: true });
    setVisible(false);
  };

  const acceptEssential = () => {
    writeConsentCookie({ essential: true, preferences: false, analytics: false });
    setVisible(false);
  };

  const saveCustom = () => {
    writeConsentCookie({ essential: true, preferences: prefs.preferences, analytics: prefs.analytics });
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-16 lg:bottom-5 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-lg z-50 rounded-2xl bg-[#1f0a38] text-white border border-purple-400/25 shadow-2xl p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-[#fc6a1f]/20 text-[#fc6a1f] flex items-center justify-center shrink-0">
            <Cookie className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold tracking-tight">We use cookies</h3>
            <p className="text-[11px] text-purple-200/80">
              For secure login sessions, saved location preferences, and better campus recommendations.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={acceptEssential}
          aria-label="Close cookie banner"
          className="text-purple-300 hover:text-white p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {showPrefs && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Essential Session Cookies
            </span>
            <span className="text-[11px] text-purple-300">Always Active</span>
          </div>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Location &amp; Category Preferences</span>
            <input
              type="checkbox"
              checked={prefs.preferences}
              onChange={(e) => setPrefs((p) => ({ ...p, preferences: e.target.checked }))}
              className="accent-[#fc6a1f]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Analytics &amp; Search Improvements</span>
            <input
              type="checkbox"
              checked={prefs.analytics}
              onChange={(e) => setPrefs((p) => ({ ...p, analytics: e.target.checked }))}
              className="accent-[#fc6a1f]"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={acceptAll}
          className="rounded-xl bg-[#fc6a1f] hover:bg-[#e55910] px-4 py-2 text-xs font-bold text-white cursor-pointer transition"
        >
          Accept All
        </button>
        <button
          type="button"
          onClick={acceptEssential}
          className="rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer transition"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => (showPrefs ? saveCustom() : setShowPrefs(true))}
          className="rounded-xl border border-white/20 hover:bg-white/10 px-3.5 py-2 text-xs font-semibold text-purple-100 cursor-pointer transition"
        >
          {showPrefs ? "Save Preferences" : "Customize"}
        </button>
      </div>
    </div>
  );
}
