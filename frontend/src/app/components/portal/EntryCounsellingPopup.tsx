'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { API_URL } from '../../lib/api';
import { fetchCaptcha, getPortalToken, portalApi, type CaptchaChallenge } from '../../lib/portalApi';

export const EntryCounsellingPopup: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState<any>(null);
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', interest: 'Boarding Schools', city: '' });

  useEffect(() => {
    if (
      (typeof navigator !== 'undefined' &&
        (navigator.webdriver || /Lighthouse|PageSpeed|HeadlessChrome|PTST/i.test(navigator.userAgent || '')))
    ) {
      return;
    }
    if (getPortalToken()) return;
    try {
      const dismissedUntil = Number(localStorage.getItem('proeduserv_popup_dismissed_until') || '0');
      if (Date.now() < dismissedUntil) return;
    } catch {}

    let timer: any;
    fetch(`${API_URL}/popup/?track=view`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.enabled) return;
        setCfg(data);
        const delayMs = Math.max(3, Number(data.delay_seconds || 8)) * 1000;
        timer = setTimeout(() => {
          setOpen(true);
          fetchCaptcha().then(setCaptcha).catch(() => {});
        }, delayMs);
      })
      .catch(() => {});

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleDismiss = () => {
    setOpen(false);
    try {
      const days = Number(cfg?.frequency_days || 3);
      localStorage.setItem('proeduserv_popup_dismissed_until', String(Date.now() + days * 86400000));
    } catch {}
    fetch(`${API_URL}/popup/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'dismiss' }),
    }).catch(() => {});
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-primary/15">
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close popup"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-surface-container hover:text-primary"
        >
          <X className="h-5 w-5" />
        </button>

        {done ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h3 className="font-serif text-2xl font-bold text-primary">Request Verified!</h3>
            <p className="text-xs text-on-surface-variant">Our senior admission counselor will contact you shortly.</p>
          </div>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-[10px] font-bold uppercase text-primary">
              <Sparkles className="h-3 w-3 text-secondary-container" /> Free Admission Counselling
            </span>
            <h3 className="mt-2 font-serif text-2xl font-bold text-primary">
              {cfg?.heading || 'Get Free Admission Counselling'}
            </h3>
            <p className="mt-1 text-xs text-on-surface-variant">
              {cfg?.subtext || 'Register now for verified fee structures & 1-on-1 guidance.'}
            </p>

            {err && <div className="mt-3 rounded-xl bg-error-container px-3 py-2 text-xs font-bold text-on-error-container">{err}</div>}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setErr('');
                try {
                  const res = await fetch(`${API_URL}/popup/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...form, otp }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error || 'Verification failed');
                  setDone(true);
                  try {
                    localStorage.setItem('proeduserv_popup_dismissed_until', String(Date.now() + 365 * 86400000));
                  } catch {}
                  setTimeout(() => setOpen(false), 1800);
                } catch (e: any) {
                  setErr(e.message || 'Could not submit.');
                }
              }}
              className="mt-4 space-y-3"
            >
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Student / Parent Name *" className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="tel" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="10-Digit Phone *" className="h-10 rounded-xl border border-outline-variant px-3 text-xs" />
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Preferred City" className="h-10 rounded-xl border border-outline-variant px-3 text-xs" />
              </div>
              <select aria-label="Interested in" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })} className="h-10 w-full rounded-xl border border-outline-variant bg-white px-3 text-xs">
                <option value="Boarding Schools">Boarding Schools</option>
                <option value="Engineering Colleges">Engineering Colleges</option>
                <option value="Management Colleges">Management Colleges</option>
              </select>

              <div className="flex items-center gap-2">
                <div className="h-10 rounded-xl overflow-hidden border border-outline-variant shrink-0" dangerouslySetInnerHTML={{ __html: captcha?.svg || '' }} />
                <input required maxLength={6} autoComplete="off" autoCorrect="off" spellCheck={false} value={captchaAnswer} onChange={(e) => setCaptchaAnswer(e.target.value.replace(/\s+/g, "").toUpperCase())} placeholder="Captcha code" className="h-10 flex-1 rounded-xl border border-outline-variant px-3 text-xs uppercase" />
                <button type="button" onClick={() => { setCaptchaAnswer(''); fetchCaptcha().then(setCaptcha).catch(() => {}); }} className="text-[11px] font-bold text-primary hover:underline shrink-0">Refresh</button>
              </div>

              <div className="flex gap-2">
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address *" className="h-10 flex-1 rounded-xl border border-outline-variant px-3 text-xs" />
                <button
                  type="button"
                  onClick={async () => {
                    setErr('');
                    try {
                      await portalApi('/portal/auth/send-otp', {
                        method: 'POST',
                        body: JSON.stringify({
                          email: form.email,
                          purpose: 'popup_verify',
                          captchaToken: captcha?.token || '',
                          captchaAnswer,
                        }),
                      });
                      setOtpSent(true);
                    } catch (e: any) {
                      const msg = String(e?.message || 'Could not send OTP.');
                      if (e?.code === 'captcha_invalid' || msg.toLowerCase().includes('captcha')) {
                        setCaptchaAnswer('');
                        fetchCaptcha().then(setCaptcha).catch(() => {});
                      }
                      setErr(msg);
                    }
                  }}
                  className="h-10 shrink-0 rounded-xl bg-primary px-3 text-xs font-bold text-white"
                >
                  {otpSent ? 'Resend' : 'Send OTP'}
                </button>
              </div>

              {otpSent && (
                <input required maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Enter 6-digit Email OTP *" className="h-10 w-full rounded-xl border border-primary px-3 text-xs font-mono font-bold tracking-widest" />
              )}

              <button type="submit" disabled={!otpSent} className="h-11 w-full rounded-xl bg-gradient-to-r from-primary to-primary-container text-xs font-bold text-white disabled:opacity-50">
                Verify &amp; Book Free Counselling
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
