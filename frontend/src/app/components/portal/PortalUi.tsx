"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, RefreshCw, ShieldCheck } from "lucide-react";
import type { CaptchaChallenge } from "../../lib/portalApi";

export function useCountUp(target: number, duration = 650): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    if (end <= 0) {
      setValue(0);
      return;
    }
    let startTime: number | null = null;
    let rafId = 0;
    const step = (ts: number) => {
      if (!startTime) startTime = ts;
      const progress = Math.min(1, (ts - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(end * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);
  return value;
}

export function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "bg-surface-container-high" };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-error" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-secondary-container" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-primary-container" };
  return { score: 4, label: "Strong", color: "bg-emerald-600" };
}

export function CaptchaBox({
  captcha,
  answer,
  onAnswerChange,
  onRefresh,
  loading,
}: {
  captcha: CaptchaChallenge | null;
  answer: string;
  onAnswerChange: (val: string) => void;
  onRefresh: () => void;
  loading?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-low/70 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
          <ShieldCheck className="h-3.5 w-3.5 text-secondary-container" />
          <span>Security Verification *</span>
        </label>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-container hover:text-primary transition disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
        <div
          className="h-11 min-w-[144px] rounded-xl overflow-hidden border border-outline-variant/70 bg-surface-container-lowest flex items-center justify-center shrink-0"
          dangerouslySetInnerHTML={{
            __html:
              captcha?.svg ||
              `<span style="font-size:12px;color:#5b2a86;font-weight:700">${captcha?.question || "Loading..."}</span>`,
          }}
        />
        <input
          type="text"
          required
          maxLength={6}
          value={answer}
          onChange={(e) => onAnswerChange(e.target.value)}
          placeholder="Enter answer"
          className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 text-sm font-semibold text-on-surface placeholder:text-outline/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
        />
      </div>
    </div>
  );
}

export function PasswordInput({
  label,
  value,
  onChange,
  placeholder = "Enter password",
  required = true,
  minLength,
  showStrength = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  showStrength?: boolean;
}) {
  const [show, setShow] = useState(false);
  const strength = showStrength ? getPasswordStrength(value) : null;

  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
        {label}
      </label>
      <div className="relative">
        <input
          type={show ? "text" : "password"}
          required={required}
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 pr-11 text-sm text-on-surface placeholder:text-outline/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow(!show)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary transition"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {showStrength && value && strength && (
        <div className="mt-2 flex items-center gap-2">
          <div className="flex flex-1 gap-1">
            {[1, 2, 3, 4].map((lvl) => (
              <div
                key={lvl}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  strength.score >= lvl ? strength.color : "bg-surface-container-high"
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-bold text-on-surface-variant">{strength.label}</span>
        </div>
      )}
    </div>
  );
}

export function SkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-28 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5 animate-pulse"
        >
          <div className="h-3 w-24 rounded bg-surface-container-high" />
          <div className="mt-3 h-7 w-16 rounded bg-surface-container-highest" />
          <div className="mt-2 h-2.5 w-28 rounded bg-surface-container" />
        </div>
      ))}
    </div>
  );
}
