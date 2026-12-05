"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Headphones, X } from "lucide-react";
import { aqApi } from "../../lib/aqApi";

export const CounsellorModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [stream, setStream] = useState("Boarding Schools");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onOpen = () => {
      setError("");
      setDone(false);
      setOpen(true);
    };
    window.addEventListener("proeduserv-counsellor", onOpen);
    return () => window.removeEventListener("proeduserv-counsellor", onOpen);
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-outline-variant/60">
        <div className="bg-gradient-to-r from-on-primary-fixed via-primary to-primary-container px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 h-8 w-8 rounded-full bg-white/15 flex items-center justify-center"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase">
            <Headphones className="h-3.5 w-3.5 text-secondary-container" /> Free Admission Counselling
          </span>
          <h2 className="mt-1.5 font-serif text-2xl font-bold text-white">Talk to a Counselor</h2>
          <p className="text-xs text-primary-fixed-dim">Separate from institution enquiry — 1-on-1 expert advice.</p>
        </div>

        <div className="p-6">
          {done ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="font-serif text-2xl font-bold text-primary">Callback Requested!</h3>
              <p className="text-xs text-on-surface-variant">Our counselor will call you on +91 {phone} shortly.</p>
              <button type="button" onClick={() => setOpen(false)} className="w-full h-10 rounded-xl bg-primary text-xs font-bold text-white">
                Close
              </button>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError("");
                if (!name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
                  setError("Enter your name and a valid 10-digit mobile number.");
                  return;
                }
                setLoading(true);
                try {
                  await aqApi.post("/leads/", {
                    name: name.trim(),
                    phone,
                    email: email.trim(),
                    stream_interest: stream,
                    city_preference: city.trim(),
                    message: message.trim(),
                  });
                  setDone(true);
                } catch {
                  setError("Could not submit counselling request.");
                } finally {
                  setLoading(false);
                }
              }}
              className="space-y-3"
            >
              {error && <div className="rounded-xl bg-error-container px-3 py-2 text-xs font-bold text-on-error-container">{error}</div>}
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Full Name *" className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="tel" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-Digit Mobile *" className="h-10 rounded-xl border border-outline-variant px-3 text-xs" />
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Preferred City" className="h-10 rounded-xl border border-outline-variant px-3 text-xs" />
              </div>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address (Optional)" className="h-10 w-full rounded-xl border border-outline-variant px-3 text-xs" />
              <select value={stream} onChange={(e) => setStream(e.target.value)} className="h-10 w-full rounded-xl border border-outline-variant bg-white px-3 text-xs">
                <option value="Boarding Schools">Boarding Schools</option>
                <option value="Engineering Colleges">Engineering Colleges</option>
                <option value="Management Colleges">Management Colleges</option>
              </select>
              <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Any specific guidance needed..." className="w-full rounded-xl border border-outline-variant p-3 text-xs" />
              <button type="submit" disabled={loading} className="h-11 w-full rounded-xl bg-gradient-to-r from-primary to-primary-container text-xs font-bold text-white">
                {loading ? "Sending..." : "Request Free Callback →"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
