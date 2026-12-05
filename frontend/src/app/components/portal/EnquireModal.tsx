"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { API_URL } from "../../lib/api";

export interface EnquireModalOptions {
  schoolName?: string;
  schoolId?: number;
  city?: string;
  kind?: "college" | "boarding_school";
  options?: string[];
  cls?: string;
}

const DEFAULT_SCHOOL_CLASSES = [
  "Nursery",
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
];

const INITIAL = {
  child: "",
  cls: "",
  session: "2027-28",
  parent: "",
  role: "Student",
  mobile: "",
  email: "",
  city: "",
  note: "",
  terms: false,
};

export const EnquireModal: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [schoolName, setSchoolName] = useState("Selected Institution");
  const [schoolId, setSchoolId] = useState<number | undefined>(undefined);
  const [institutionCity, setInstitutionCity] = useState("");
  const [instKind, setInstKind] = useState<"college" | "boarding_school">("college");
  const [availableOptions, setAvailableOptions] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [f, setF] = useState(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [done, setDone] = useState(false);

  const isSchool = instKind === "boarding_school";
  const steps = isSchool ? ["Child & Class", "Parent Details", "Review"] : ["Course & Applicant", "Contact Details", "Review"];

  const set = <K extends keyof typeof INITIAL>(k: K, v: (typeof INITIAL)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = ((e as CustomEvent).detail || {}) as EnquireModalOptions;
      const nextKind: "college" | "boarding_school" =
        detail.kind === "boarding_school" ? "boarding_school" : "college";
      setInstKind(nextKind);
      if (detail.schoolName) setSchoolName(detail.schoolName);
      setSchoolId(detail.schoolId);
      setInstitutionCity(detail.city || "");

      const ROMAN_MAP: Record<string, string> = {
        I: "Class 1", II: "Class 2", III: "Class 3", IV: "Class 4", V: "Class 5",
        VI: "Class 6", VII: "Class 7", VIII: "Class 8", IX: "Class 9", X: "Class 10",
        XI: "Class 11", XII: "Class 12",
      };
      const expandGradeRange = (rawOpts: string[]): string[] => {
        if (rawOpts.length === 1 && /to|-/i.test(rawOpts[0])) {
          const parts = rawOpts[0].split(/\s*(?:to|-|–)\s*/i);
          if (parts.length === 2) {
            const norm = (s: string) => {
              const t = s.replace(/^Class\s+/i, "").trim().toUpperCase();
              if (ROMAN_MAP[t]) return ROMAN_MAP[t];
              if (/^\d+$/.test(t)) return `Class ${t}`;
              return DEFAULT_SCHOOL_CLASSES.find((c) => c.toLowerCase() === s.trim().toLowerCase()) || s.trim();
            };
            const a = DEFAULT_SCHOOL_CLASSES.indexOf(norm(parts[0]));
            const b = DEFAULT_SCHOOL_CLASSES.indexOf(norm(parts[1]));
            if (a >= 0 && b >= a) return DEFAULT_SCHOOL_CLASSES.slice(a, b + 1);
          }
        }
        return rawOpts;
      };

      const cleanOpts = expandGradeRange(
        Array.from(new Set((detail.options || []).map((x) => String(x || "").trim()).filter(Boolean)))
      );
      const resolvedOpts =
        cleanOpts.length > 0
          ? cleanOpts
          : nextKind === "boarding_school"
            ? DEFAULT_SCHOOL_CLASSES
            : ["B.E. / B.Tech", "M.Tech"];
      setAvailableOptions(resolvedOpts);

      const defaultChoice =
        detail.cls && resolvedOpts.includes(detail.cls)
          ? detail.cls
          : resolvedOpts.length === 1
            ? resolvedOpts[0]
            : "";

      let prefill = {
        ...INITIAL,
        role: nextKind === "boarding_school" ? "Mother" : "Student",
        cls: defaultChoice,
      };
      try {
        const raw = localStorage.getItem("vv_portal_user");
        const u = raw ? JSON.parse(raw) : null;
        if (u && u.role === "parent") {
          prefill = {
            ...prefill,
            child: u.studentName || "",
            parent: u.name || "",
            mobile: u.mobile || "",
            email: u.email || "",
          };
        }
      } catch {}

      setF(prefill);
      setDone(false);
      setStep(0);
      setErrors({});
      setSendError("");
      setOpen(true);
    };

    window.addEventListener("proeduserv-enquire", onOpen);
    window.addEventListener("vv-apply", onOpen);
    return () => {
      window.removeEventListener("proeduserv-enquire", onOpen);
      window.removeEventListener("vv-apply", onOpen);
    };
  }, []);

  const close = useCallback(() => {
    if (sending) return;
    setOpen(false);
    if (done) {
      setF(INITIAL);
      setStep(0);
      setDone(false);
      setErrors({});
    }
    setSendError("");
  }, [done, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (f.child.trim().length < 2)
        e.child = isSchool ? "Please enter your child's full name." : "Please enter applicant full name.";
      if (!f.cls) e.cls = isSchool ? "Please select a class." : "Please select a course / programme.";
    }
    if (s === 1) {
      if (isSchool && f.parent.trim().length < 2) e.parent = "Please enter parent / guardian name.";
      if (!/^[6-9]\d{9}$/.test(f.mobile)) e.mobile = "Enter a valid 10-digit Indian mobile number.";
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address.";
      if (f.city.trim().length < 2) e.city = "Please enter your city.";
    }
    if (s === 2 && !f.terms) e.terms = "Please accept the declaration to submit.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    if (!validate(2)) return;
    setSending(true);
    setSendError("");
    try {
      const applicantName = isSchool ? f.parent.trim() : (f.parent.trim() || f.child.trim());
      const res = await fetch(`${API_URL}/portal/enquiries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName,
          schoolId,
          institutionCity,
          childName: f.child.trim(),
          className: f.cls,
          session: f.session,
          parentName: applicantName,
          relation: f.role,
          mobile: f.mobile,
          email: f.email.trim(),
          city: f.city.trim(),
          note: f.note.trim(),
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Could not submit enquiry.");
      }
      setDone(true);
    } catch (err: any) {
      setSendError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center bg-[#19052b]/65 p-3 sm:p-5 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="relative w-full max-w-xl overflow-hidden rounded-[28px] bg-white shadow-[0_30px_80px_-20px_rgba(67,13,110,0.45)] border border-primary/15 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-on-primary-fixed via-primary to-primary-container px-6 py-5 sm:px-7 text-white">
          <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-secondary-container/25 blur-2xl" />
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-4 top-4 h-9 w-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center text-white hover:bg-white/25 transition"
          >
            <X className="h-4 w-4" />
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-fixed">
            <GraduationCap className="h-3.5 w-3.5 text-secondary-container" />
            <span>{isSchool ? "School Admission Enquiry" : "College Admission Enquiry"}</span>
          </span>
          <h2 className="mt-2 pr-10 font-serif text-2xl sm:text-[26px] font-bold leading-snug text-white line-clamp-2">
            {schoolName}
          </h2>
          <p className="mt-0.5 text-xs text-primary-fixed-dim flex items-center gap-2">
            {institutionCity && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-secondary-container" />
                {institutionCity}
              </span>
            )}
            <span>&middot; Academic Session {f.session}</span>
          </p>
        </div>

        {/* Modern Stepper */}
        {!done && (
          <div className="border-b border-outline-variant/40 bg-surface-container-low px-6 py-3.5 sm:px-7">
            <div className="grid grid-cols-3 gap-2">
              {steps.map((label, idx) => {
                const isDone = step > idx;
                const isCurrent = step === idx;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => isDone && setStep(idx)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 text-[11px] sm:text-xs font-bold transition ${
                      isCurrent
                        ? "bg-primary text-white shadow-sm"
                        : isDone
                          ? "bg-emerald-100 text-emerald-800 cursor-pointer hover:bg-emerald-200/70"
                          : "bg-white/70 text-on-surface-variant border border-outline-variant/40"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-extrabold ${
                        isCurrent
                          ? "bg-secondary-container text-white"
                          : isDone
                            ? "bg-emerald-600 text-white"
                            : "bg-surface-container-high text-primary"
                      }`}
                    >
                      {isDone ? <Check className="h-2.5 w-2.5" /> : idx + 1}
                    </span>
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="overflow-y-auto px-6 py-6 sm:px-7 space-y-4">
          {done ? (
            <div className="py-5 text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 shadow-sm">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-primary">Enquiry Submitted!</h3>
                <p className="mt-2 text-xs sm:text-sm text-on-surface-variant max-w-md mx-auto leading-relaxed">
                  Thank you! Your enquiry for <strong className="text-primary">{schoolName}</strong> (
                  <strong>{f.cls}</strong>) has been sent to the ProEduServ &amp; Institution Admission Desk.
                </p>
              </div>
              <div className="rounded-2xl bg-surface-container-low border border-outline-variant/50 p-4 text-left text-xs space-y-1.5">
                <p className="font-bold text-primary">What happens next?</p>
                <p className="text-on-surface-variant">✓ Verified fee structure &amp; admission timeline shared on +91 {f.mobile}.</p>
                <p className="text-on-surface-variant">✓ Priority guidance from ProEduServ Admission Desk.</p>
              </div>
              <button
                type="button"
                onClick={close}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-primary to-primary-container text-xs sm:text-sm font-bold text-white shadow-md"
              >
                Done / Close
              </button>
            </div>
          ) : (
            <>
              {sendError && (
                <div className="rounded-xl bg-error-container px-4 py-2.5 text-xs font-bold text-on-error-container">
                  {sendError}
                </div>
              )}

              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                      {isSchool ? "Student / Child Full Name *" : "Applicant / Student Full Name *"}
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
                      <input
                        value={f.child}
                        onChange={(e) => set("child", e.target.value)}
                        placeholder={isSchool ? "e.g. Aarav Sharma" : "e.g. Rohan Kulkarni"}
                        className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 pl-10 pr-4 text-sm text-on-surface focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition"
                      />
                    </div>
                    {errors.child && <p className="mt-1 text-xs text-error font-semibold">{errors.child}</p>}
                  </div>

                  {/* Course / Class selection — strictly from this institution */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant flex items-center gap-1.5">
                        <BookOpen className="h-3.5 w-3.5 text-primary" />
                        <span>
                          {isSchool ? "Select Class Offered *" : "Select Course / Programme *"}
                        </span>
                      </label>
                      <span className="text-[11px] font-semibold text-primary">
                        {availableOptions.length} {isSchool ? "classes" : "courses"} offered
                      </span>
                    </div>

                    {availableOptions.length <= 6 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {availableOptions.map((opt) => {
                          const active = f.cls === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => set("cls", opt)}
                              className={`text-left rounded-xl border px-3.5 py-2.5 text-xs font-bold transition flex items-center justify-between gap-2 ${
                                active
                                  ? "border-primary bg-primary text-white shadow-sm"
                                  : "border-outline-variant/70 bg-surface-container-low/60 text-on-surface hover:border-primary/50 hover:bg-surface-container"
                              }`}
                            >
                              <span className="line-clamp-1">{opt}</span>
                              {active && <Check className="h-3.5 w-3.5 shrink-0 text-secondary-container" />}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <select
                        value={f.cls}
                        onChange={(e) => set("cls", e.target.value)}
                        className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 px-3.5 text-sm font-medium text-on-surface focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
                      >
                        <option value="">
                          {isSchool ? "Choose a class..." : "Choose a course..."}
                        </option>
                        {availableOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}
                    {errors.cls && <p className="mt-1 text-xs text-error font-semibold">{errors.cls}</p>}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      <span>Academic Session</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {["2027-28", "2026-27"].map((sess) => (
                        <button
                          key={sess}
                          type="button"
                          onClick={() => set("session", sess)}
                          className={`h-10 rounded-xl border text-xs font-bold transition ${
                            f.session === sess
                              ? "border-primary bg-primary-fixed text-primary"
                              : "border-outline-variant/60 bg-white text-on-surface-variant hover:bg-surface-container-low"
                          }`}
                        >
                          {sess}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                        {isSchool ? "Parent / Guardian Name *" : "Parent / Guardian Name (Optional)"}
                      </label>
                      <div className="relative">
                        <UserRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
                        <input
                          value={f.parent}
                          onChange={(e) => set("parent", e.target.value)}
                          placeholder="e.g. Rajesh Sharma"
                          className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 pl-10 pr-3.5 text-sm focus:bg-white focus:border-primary focus:outline-none"
                        />
                      </div>
                      {errors.parent && <p className="mt-1 text-xs text-error font-semibold">{errors.parent}</p>}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                        Applying As
                      </label>
                      <select
                        value={f.role}
                        onChange={(e) => set("role", e.target.value)}
                        className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 px-3 text-sm"
                      >
                        {!isSchool && <option value="Student">Self (Student)</option>}
                        <option value="Mother">Mother</option>
                        <option value="Father">Father</option>
                        <option value="Guardian">Guardian</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                        10-Digit Mobile Number *
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
                        <input
                          type="tel"
                          maxLength={10}
                          value={f.mobile}
                          onChange={(e) => set("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))}
                          placeholder="9876543210"
                          className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 pl-10 pr-3.5 text-sm font-mono focus:bg-white focus:border-primary focus:outline-none"
                        />
                      </div>
                      {errors.mobile && <p className="mt-1 text-xs text-error font-semibold">{errors.mobile}</p>}
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                        Your City *
                      </label>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
                        <input
                          value={f.city}
                          onChange={(e) => set("city", e.target.value)}
                          placeholder="e.g. Bengaluru"
                          className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 pl-10 pr-3.5 text-sm focus:bg-white focus:border-primary focus:outline-none"
                        />
                      </div>
                      {errors.city && <p className="mt-1 text-xs text-error font-semibold">{errors.city}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
                      <input
                        type="email"
                        value={f.email}
                        onChange={(e) => set("email", e.target.value)}
                        placeholder="applicant@gmail.com"
                        className="h-11 w-full rounded-xl border border-outline-variant bg-surface-container-low/50 pl-10 pr-3.5 text-sm focus:bg-white focus:border-primary focus:outline-none"
                      />
                    </div>
                    {errors.email && <p className="mt-1 text-xs text-error font-semibold">{errors.email}</p>}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-gradient-to-br from-surface-container-low to-surface-container border border-primary/15 p-4 text-xs space-y-1.5">
                    <p className="font-serif text-base font-bold text-primary">{schoolName}</p>
                    <p>
                      <span className="text-on-surface-variant">{isSchool ? "Student:" : "Applicant:"}</span>{" "}
                      <strong className="text-on-surface">{f.child}</strong> &middot;{" "}
                      <span className="text-on-surface-variant">{isSchool ? "Class:" : "Course:"}</span>{" "}
                      <strong className="text-primary">{f.cls}</strong> ({f.session})
                    </p>
                    <p>
                      <span className="text-on-surface-variant">Contact:</span>{" "}
                      <strong>{f.parent || f.child}</strong> ({f.role}) &middot; +91 {f.mobile} &middot; {f.city}
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                      Special Requirement / Query (Optional)
                    </label>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={f.note}
                      onChange={(e) => set("note", e.target.value)}
                      placeholder={
                        isSchool
                          ? "Hostel preference, boarding safety, campus tour request..."
                          : "Cutoff query, hostel / scholarship details, entrance exam score..."
                      }
                      className="w-full rounded-xl border border-outline-variant bg-surface-container-low/50 p-3 text-xs focus:bg-white focus:border-primary focus:outline-none"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl bg-surface-container-low p-3 text-xs text-on-surface-variant cursor-pointer border border-outline-variant/40">
                    <input
                      type="checkbox"
                      checked={f.terms}
                      onChange={(e) => set("terms", e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <span>
                      I authorize ProEduServ &amp; <strong>{schoolName}</strong> to contact me regarding admission
                      updates, fee structure, and counselling.
                    </span>
                  </label>
                  {errors.terms && <p className="text-xs text-error font-semibold">{errors.terms}</p>}
                </div>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-outline-variant/40">
                {step > 0 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-outline-variant px-4 text-xs font-bold text-on-surface-variant hover:bg-surface-container transition"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-on-surface-variant">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>100% Free &amp; Verified</span>
                  </span>
                )}

                {step < 2 ? (
                  <button
                    type="button"
                    onClick={() => validate(step) && setStep((s) => s + 1)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-primary-container px-6 text-xs font-bold text-white shadow-md hover:brightness-110 transition"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={submit}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-secondary-container to-secondary px-6 text-xs font-bold text-white shadow-lg shadow-secondary-container/30 hover:brightness-110 transition disabled:opacity-50"
                  >
                    <span>{sending ? "Submitting..." : "Submit Enquiry"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
