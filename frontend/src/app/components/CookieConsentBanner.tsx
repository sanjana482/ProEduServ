"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, ShieldCheck, X } from "lucide-react";
import { API_URL } from "../lib/api";
import { useHomepageCms } from "../lib/useHomepageCms";

const CONSENT_COOKIE = "proeduserv_cookie_consent";

export interface CookieConsentState {
  essential: boolean;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt?: string;
}

export function readCookieConsent(): CookieConsentState | null {
  if (typeof document === "undefined") return null;
  const hit = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`));
  if (!hit) return null;
  try {
    return JSON.parse(decodeURIComponent(hit.slice(CONSENT_COOKIE.length + 1)));
  } catch {
    return null;
  }
}

export function hasCookieConsent(key: "preferences" | "analytics" | "marketing"): boolean {
  const c = readCookieConsent();
  return Boolean(c?.[key]);
}

function writeConsentCookie(payload: CookieConsentState, days: number) {
  if (typeof document === "undefined") return;
  const maxAge = Math.max(1, days || 180) * 86400;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const value = encodeURIComponent(JSON.stringify({ ...payload, updatedAt: new Date().toISOString() }));
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;

  // DPDP Act consent record in DB
  try {
    const token =
      localStorage.getItem("vv_portal_token") ||
      localStorage.getItem("proeduserv_token") ||
      localStorage.getItem("portal_token");
    fetch(`${API_URL}/portal/cookie-consent/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    }).catch(() => {});
  } catch {}
}

export function CookieConsentBanner() {
  const { cms } = useHomepageCms();
  const cfg = cms.cookieBanner;

  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [choices, setChoices] = useState<Record<string, boolean>>({
    essential: true,
    preferences: true,
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing && cfg.enabled !== false) {
      setVisible(true);
    }
    if (existing) {
      setChoices({
        essential: true,
        preferences: Boolean(existing.preferences),
        analytics: Boolean(existing.analytics),
        marketing: Boolean(existing.marketing),
      });
    } else {
      const defaults: Record<string, boolean> = { essential: true };
      (cfg.categories || []).forEach((c) => {
        defaults[c.key] = c.locked || c.defaultOn;
      });
      setChoices(defaults);
    }
  }, [cfg.enabled, cfg.categories]);

  useEffect(() => {
    const onReopen = () => {
      setShowPrefs(true);
      setVisible(true);
    };
    window.addEventListener("proeduserv-open-cookie-settings", onReopen);
    return () => window.removeEventListener("proeduserv-open-cookie-settings", onReopen);
  }, []);

  if (!visible || cfg.enabled === false) return null;

  const acceptAll = () => {
    writeConsentCookie(
      { essential: true, preferences: true, analytics: true, marketing: true },
      cfg.reappearDays
    );
    setVisible(false);
  };

  const acceptEssential = () => {
    writeConsentCookie(
      { essential: true, preferences: false, analytics: false, marketing: false },
      cfg.reappearDays
    );
    setVisible(false);
  };

  const saveCustom = () => {
    writeConsentCookie(
      {
        essential: true,
        preferences: Boolean(choices.preferences),
        analytics: Boolean(choices.analytics),
        marketing: Boolean(choices.marketing),
      },
      cfg.reappearDays
    );
    setVisible(false);
  };

  const handleClose = () => {
    if (cfg.closeButton?.onCloseAction === "ask_later") {
      setVisible(false);
      return;
    }
    acceptEssential();
  };

  const posClass =
    cfg.position === "bottom-center"
      ? "left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] sm:max-w-lg"
      : cfg.position === "bottom-right"
      ? "left-4 right-4 sm:left-auto sm:right-6 sm:max-w-lg"
      : "left-4 right-4 sm:left-6 sm:right-auto sm:max-w-lg";

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      style={{ backgroundColor: cfg.colors?.bg || "#1f0a38", color: cfg.colors?.text || "#ffffff" }}
      className={`fixed bottom-16 lg:bottom-5 ${posClass} z-50 rounded-2xl border border-purple-400/25 shadow-2xl p-4 sm:p-5`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#fc6a1f]/20 text-[#fc6a1f] flex items-center justify-center shrink-0">
            <Cookie className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold tracking-tight">{cfg.title || "We use cookies"}</h3>
            <p className="text-[11px] opacity-80">
              {cfg.description}{" "}
              {cfg.privacyLink && (
                <Link href={cfg.privacyLink} className="underline text-amber-300 font-semibold">
                  {cfg.privacyText || "Privacy Policy"}
                </Link>
              )}
            </p>
          </div>
        </div>
        {cfg.closeButton?.visible !== false && (
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cookie banner"
            className="opacity-75 hover:opacity-100 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {showPrefs && (
        <div className="mt-3 pt-3 border-t border-white/15 space-y-2.5 text-xs">
          {(cfg.categories || []).map((cat) => (
            <label key={cat.key} className="flex items-start justify-between gap-3 cursor-pointer">
              <div>
                <div className="font-semibold flex items-center gap-1.5">
                  {cat.locked && <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />}
                  <span>{cat.title}</span>
                </div>
                <p className="text-[11px] opacity-75">{cat.description}</p>
              </div>
              {cat.locked ? (
                <span className="text-[10px] font-bold text-emerald-300 shrink-0 mt-0.5">Always ON</span>
              ) : (
                <input
                  type="checkbox"
                  checked={Boolean(choices[cat.key])}
                  onChange={(e) => setChoices((prev) => ({ ...prev, [cat.key]: e.target.checked }))}
                  className="mt-1 accent-[#fc6a1f]"
                />
              )}
            </label>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={acceptAll}
          style={{ backgroundColor: cfg.colors?.button || "#fc6a1f", color: cfg.colors?.buttonText || "#ffffff" }}
          className="rounded-xl px-4 py-2 text-xs font-bold cursor-pointer transition"
        >
          {cfg.buttons?.acceptAll || "Accept All"}
        </button>
        <button
          type="button"
          onClick={acceptEssential}
          style={{ backgroundColor: cfg.colors?.secondaryButton || "rgba(255,255,255,0.12)" }}
          className="rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition"
        >
          {cfg.buttons?.essentialOnly || "Essential Only"}
        </button>
        <button
          type="button"
          onClick={() => (showPrefs ? saveCustom() : setShowPrefs(true))}
          className="rounded-xl border border-white/25 hover:bg-white/10 px-3.5 py-2 text-xs font-semibold cursor-pointer transition"
        >
          {showPrefs ? "Save Choices" : (cfg.buttons?.customize || "Customize")}
        </button>
      </div>
    </div>
  );
}
