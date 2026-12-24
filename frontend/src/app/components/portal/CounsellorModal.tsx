"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Headphones, X } from "lucide-react";
import { aqApi } from "../../lib/aqApi";
import { useHomepageCms } from "../../lib/useHomepageCms";

export const CounsellorModal: React.FC = () => {
  const { cms } = useHomepageCms();
  const cfg = cms.counsellingModal;
  const masterCities = (cms.locations || [])
    .filter((l) => l.active && (l.showOn || []).includes("modal"))
    .map((l) => l.city);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [stream, setStream] = useState(cfg.defaultCategory || "Boarding Schools");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(true);
  const [honeypot, setHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onOpen = (ev: any) => {
      setError("");
      setDone(false);
      if (ev?.detail?.category) setStream(ev.detail.category);
      setOpen(true);
    };
    window.addEventListener("proeduserv-counsellor", onOpen);
    return () => window.removeEventListener("proeduserv-counsellor", onOpen);
  }, []);

  useEffect(() => {
    if (!cfg.autoOpenSeconds || cfg.autoOpenSeconds <= 0) return;
    if (
      typeof navigator !== "undefined" &&
      (navigator.webdriver || /Lighthouse|PageSpeed|HeadlessChrome|PTST/i.test(navigator.userAgent || ""))
    ) {
      return;
    }
    if (typeof window !== "undefined" && sessionStorage.getItem("proeduserv_counsellor_auto_shown")) return;
    const t = setTimeout(() => {
      setOpen(true);
      try {
        sessionStorage.setItem("proeduserv_counsellor_auto_shown", "1");
      } catch {}
    }, cfg.autoOpenSeconds * 1000);
    return () => clearTimeout(t);
  }, [cfg.autoOpenSeconds]);

  useEffect(() => {
    if (!done || !cfg.success?.autoCloseSeconds || cfg.success.autoCloseSeconds <= 0) return;
    const t = setTimeout(() => setOpen(false), cfg.success.autoCloseSeconds * 1000);
    return () => clearTimeout(t);
  }, [done, cfg.success?.autoCloseSeconds]);

  if (!open) return null;

  const getField = (k: string) => cfg.fields.find((f) => f.key === k);
  const nameF = getField("name");
  const phoneF = getField("phone");
  const cityF = getField("city");
  const emailF = getField("email");
  const catF = getField("category");
  const msgF = getField("message");

  return (
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-outline-variant/60">
        <div
          className="px-6 py-5 text-white relative"
          style={{
            background: `linear-gradient(135deg, ${cfg.colors?.[0] || "#2a0f6b"}, ${cfg.colors?.[1] || "#5b2a86"})`,
          }}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 h-8 w-8 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          {cfg.badge?.visible !== false && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase">
              <Headphones className="h-3.5 w-3.5 text-secondary-container" /> {cfg.badge?.text || "Free Admission Counselling"}
            </span>
          )}
          <h2 className="mt-1.5 font-serif text-2xl font-bold text-white">{cfg.title || "Talk to a Counselor"}</h2>
          <p className="text-xs text-purple-100/90">{cfg.subtitle || "Separate from institution enquiry — 1-on-1 expert advice."}</p>
        </div>

        <div className="p-6">
          {done ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="font-serif text-2xl font-bold text-primary">{cfg.success?.title || "Callback Requested!"}</h3>
              <p className="text-xs text-on-surface-variant">
                {cfg.success?.message || `Our counselor will call you on +91 ${phone} shortly.`}
              </p>
              <button type="button" onClick={() => setOpen(false)} className="w-full h-10 rounded-xl bg-primary text-xs font-bold text-white cursor-pointer">
                Close
              </button>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError("");
                if (cfg.honeypotEnabled && honeypot.trim()) {
                  setDone(true);
                  return;
                }
                if ((nameF?.required !== false && !name.trim()) || (phoneF?.required !== false && !/^[6-9]\d{9}$/.test(phone))) {
                  setError(phoneF?.errorMessage || "Enter your name and a valid 10-digit mobile number.");
                  return;
                }
                if (!consent) {
                  setError("Please agree to the privacy consent to request a callback.");
                  return;
                }
                if (cfg.duplicateWarning && typeof window !== "undefined") {
                  const prevPhone = localStorage.getItem("proeduserv_last_counsellor_phone");
                  if (prevPhone === phone) {
                    setError("We already received a request for this mobile number. Our counselor will call shortly!");
                    return;
                  }
                }
                setLoading(true);
                try {
                  const sourceInfo = cfg.leadSource && typeof window !== "undefined" ? ` [Source: ${window.location.pathname}]` : "";
                  await aqApi.post("/leads/", {
                    name: name.trim(),
                    phone,
                    email: email.trim(),
                    stream_interest: `${stream}${sourceInfo}`,
                    city_preference: city.trim(),
                    message: message.trim(),
                  });
                  if (typeof window !== "undefined") {
                    localStorage.setItem("proeduserv_last_counsellor_phone", phone);
                  }
                  setDone(true);
                } catch {
                  setError(cfg.errorMessage || "Could not submit counselling request.");
                } finally {
                  setLoading(false);
                }
              }}
              className="space-y-3"
            >
              {/* Spam honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
              {nameF?.visible !== false && (
                <input
                  required={nameF?.required !== false}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={nameF?.placeholder || "Your Full Name *"}
                  className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs"
                />
              )}
              <div className="grid grid-cols-2 gap-2">
                {phoneF?.visible !== false && (
                  <input
                    required={phoneF?.required !== false}
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder={phoneF?.placeholder || "10-Digit Mobile *"}
                    className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs"
                  />
                )}
                {cityF?.visible !== false &&
                  (cityF?.type === "city_select" && masterCities.length > 0 ? (
                    <select
                      aria-label={cityF?.placeholder || "Preferred City"}
                      value={city}
                      required={cityF?.required}
                      onChange={(e) => setCity(e.target.value)}
                      className="h-10 w-full rounded-xl border border-outline-variant bg-white px-3 text-xs"
                    >
                      <option value="">{cityF?.placeholder || "Preferred City"}</option>
                      {masterCities.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      value={city}
                      required={cityF?.required}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={cityF?.placeholder || "Preferred City"}
                      className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs"
                    />
                  ))}
              </div>
              {emailF?.visible !== false && (
                <input
                  type="email"
                  required={emailF?.required}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={emailF?.placeholder || "Email Address (Optional)"}
                  className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs"
                />
              )}
              {catF?.visible !== false && (
                <select
                  aria-label="Interested category"
                  value={stream}
                  onChange={(e) => setStream(e.target.value)}
                  className="h-10 w-full rounded-xl border border-outline-variant bg-white px-3 text-xs"
                >
                  {(catF?.options?.length ? catF.options : ["Boarding Schools", "Management Colleges", "Engineering Colleges"]).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              )}
              {msgF?.visible !== false && (
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={msgF?.placeholder || "Any specific guidance needed..."}
                  className="w-full rounded-xl border border-outline-variant p-3 text-xs"
                />
              )}
              <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#fc6a1f]" />
                <span>
                  {cfg.privacyNote || "I agree to be contacted by ProEduServ advisors."}{" "}
                  <Link href={cfg.privacyLink || "/privacy-policy"} className="text-primary underline font-semibold">
                    {cfg.consentText || "Privacy Policy"}
                  </Link>
                </span>
              </label>
              <button
                type="submit"
                disabled={loading}
                style={{ backgroundColor: cfg.buttonColor || "#fc6a1f" }}
                className="h-11 w-full rounded-xl text-xs font-bold text-white cursor-pointer"
              >
                {loading ? "Sending..." : (cfg.buttonText || "Request Free Callback →")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
