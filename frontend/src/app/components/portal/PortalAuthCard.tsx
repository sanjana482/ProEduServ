"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, Phone, Search, UserRound, Building2 } from "lucide-react";
import Logo from "../Logo";
import {
  fetchCaptcha,
  portalApi,
  setPortalSession,
  type CaptchaChallenge,
  type PortalUser,
} from "../../lib/portalApi";
import { useHomepageCms } from "../../lib/useHomepageCms";
import "./portal-auth.css";

type Role = "parent" | "school";

const STREAM_OPTIONS = [
  "Engineering (B.Tech / M.Tech)",
  "Management (MBA / PGDM)",
  "Boarding School (Class 1-12)",
] as const;

const COURSES_BY_STREAM: Record<string, string[]> = {
  "Engineering (B.Tech / M.Tech)": ["B.Tech / B.E.", "M.Tech", "B.Tech (Lateral)"],
  "Management (MBA / PGDM)": ["MBA", "PGDM", "Executive MBA", "BBA"],
  "Boarding School (Class 1-12)": [
    "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6",
    "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12",
  ],
};

function getStrength(v: string): { score: number; label: string } {
  let s = 0;
  if (v.length >= 6) s++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v) && v.length >= 8) s++;
  return { score: s, label: ["", "Weak", "Fair", "Good", "Strong"][s] || "" };
}

function OverlayArtwork({ idSuffix = "" }: { idSuffix?: string }) {
  return (
    <>
      <svg className="pes-doodle st" style={{ ["--s" as any]: 3 }} viewBox="0 0 490 380" aria-hidden="true">
        <g fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 28h46a8 8 0 0 1 8 8v30a8 8 0 0 1-8 8H52l-12 10V74H30a8 8 0 0 1-8-8V36a8 8 0 0 1 8-8z" />
          <path d="M53 40v2M53 49v13" />
          <rect x="118" y="18" width="36" height="58" rx="7" />
          <circle cx="136" cy="38" r="7" />
          <path d="M124 62q12-14 24 0" />
          <path d="M206 58a26 26 0 0 1 52 0M202 54h8v20h-8zM254 54h8v20h-8zM258 74q0 14-16 14" />
          <rect x="312" y="24" width="64" height="40" rx="4" />
          <path d="M300 72h88M334 40h16M334 48h26" />
          <ellipse cx="440" cy="44" rx="24" ry="17" />
          <path d="M424 56l-6 10 14-6" />
          <circle cx="46" cy="176" r="26" />
          <ellipse cx="46" cy="176" rx="11" ry="26" />
          <path d="M20 176h52M25 162h42M25 190h42" />
          <circle cx="72" cy="202" r="11" />
          <rect x="412" y="282" width="60" height="42" rx="3" />
          <path d="M412 284l30 22 30-22" />
          <circle cx="452" cy="214" r="7" />
          <circle cx="472" cy="214" r="5" />
        </g>
        <g fill="#fff" fillOpacity=".3" fontFamily="Plus Jakarta Sans,sans-serif" fontWeight="700">
          <text x="72" y="205" fontSize="9" textAnchor="middle">24</text>
          <text x="420" y="176" fontSize="34" fontWeight="500">?</text>
          <circle cx="430" cy="44" r="2" />
          <circle cx="440" cy="44" r="2" />
          <circle cx="450" cy="44" r="2" />
          <circle cx="90" cy="110" r="2" />
          <circle cx="150" cy="96" r="2" />
          <circle cx="20" cy="120" r="2" />
          <circle cx="40" cy="240" r="2" />
          <circle cx="104" cy="300" r="2" />
          <circle cx="380" cy="340" r="2" />
          <circle cx="462" cy="150" r="2" />
          <circle cx="470" cy="262" r="2" />
        </g>
        <g className="pes-tw" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" strokeLinecap="round">
          <path d="M176 108v10M171 113h10M90 244v10M85 249h10M330 350v10M325 355h10M450 350v10M445 355h10M30 300v10M25 305h10" />
          <path d="M96 40l8 8m0-8l-8 8M270 20l8 8m0-8l-8 8M180 150l8 8m0-8l-8 8M396 120l8 8m0-8l-8 8" />
        </g>
      </svg>

      <svg className="pes-art st" style={{ ["--s" as any]: 4 }} viewBox="0 0 420 330" aria-hidden="true">
        <defs>
          <linearGradient id={`pesSunG${idSuffix}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fdba74" />
            <stop offset="1" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <ellipse cx="210" cy="306" rx="190" ry="8" fill="#000" opacity=".18" />
        <circle className="pes-sun" cx="210" cy="116" r="98" fill={`url(#pesSunG${idSuffix})`} opacity=".95" />
        <g fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" className="pes-wig">
          <path d="M318 52q6-8 12 0q6-8 12 0" />
          <path d="M92 74q5-7 10 0q5-7 10 0" />
        </g>
        <rect x="20" y="184" width="88" height="8" rx="2" fill="#fff" />
        <rect x="20" y="192" width="88" height="72" fill="#e6dafc" />
        <rect x="312" y="184" width="88" height="8" rx="2" fill="#fff" />
        <rect x="312" y="192" width="88" height="72" fill="#e6dafc" />
        <path
          d="M32 204h12v16h-12zM58 204h12v16h-12zM84 204h12v16h-12zM32 230h12v16h-12zM58 230h12v16h-12zM84 230h12v16h-12zM324 204h12v16h-12zM350 204h12v16h-12zM376 204h12v16h-12zM324 230h12v16h-12zM350 230h12v16h-12zM376 230h12v16h-12z"
          fill="#4a1272"
          opacity=".55"
        />
        <polygon points="90,118 210,58 330,118" fill="#fff" />
        <polygon points="114,113 210,68 306,113" fill="#e6dafc" />
        <circle cx="210" cy="94" r="12" fill="#fff" />
        <circle cx="210" cy="94" r="7" fill="#ea580c" />
        <path d="M210 58V30" stroke="#fff" strokeWidth="2.5" />
        <polygon points="210,30 238,38 210,46" fill="#fff" />
        <rect x="96" y="118" width="228" height="18" rx="2" fill="#fff" />
        <rect x="104" y="136" width="212" height="122" fill="#b79ae6" />
        <path d="M202 258v-46a12 12 0 0 1 24 0v46z" fill="#2d0a4e" />
        <rect className="pes-tw" x="132" y="176" width="12" height="28" rx="6" fill="#fbbf24" />
        <rect x="170" y="176" width="12" height="28" rx="6" fill="#4a1272" />
        <rect x="246" y="176" width="12" height="28" rx="6" fill="#4a1272" />
        <rect className="pes-tw" style={{ animationDelay: "-1.4s" }} x="284" y="176" width="12" height="28" rx="6" fill="#fbbf24" />
        {[112, 150, 188, 226, 264, 302].map((x) => (
          <g key={x}>
            <rect x={x} y="140" width="14" height="116" fill="#fff" />
            <rect x={x + 9} y="140" width="5" height="116" fill="#d9c8f2" />
            <rect x={x - 2} y="134" width="18" height="7" rx="2" fill="#fff" />
            <rect x={x - 2} y="255" width="18" height="7" rx="2" fill="#fff" />
          </g>
        ))}
        <rect x="94" y="262" width="232" height="10" fill="#f3ecff" />
        <rect x="82" y="272" width="256" height="10" fill="#e6dafc" />
        <rect x="70" y="282" width="280" height="10" fill="#d9c8f2" />
        <ellipse cx="14" cy="266" rx="26" ry="14" fill="#7c3aed" />
        <ellipse cx="406" cy="266" rx="26" ry="14" fill="#7c3aed" />
        <path className="pes-tw" fill="#fff" d="M52 90l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
        <path className="pes-tw" style={{ animationDelay: "-1.6s" }} fill="#fbbf24" d="M372 150l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
      </svg>
    </>
  );
}

export default function PortalAuthCard({
  initialFlipped = false,
  defaultRole,
}: {
  initialFlipped?: boolean;
  defaultRole?: Role;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cardRef = useRef<HTMLElement | null>(null);
  const { cms } = useHomepageCms();
  const loginCms = cms.loginPage;

  const initialRole: Role =
    defaultRole || (searchParams.get("role") === "school" ? "school" : "parent");
  const modeParam = searchParams.get("mode");
  const claimSchoolNameParam = searchParams.get("claim_school_name") || searchParams.get("school_name") || "";
  const claimSchoolIdParam = searchParams.get("claim_school_id") || searchParams.get("school_id") || "";
  const claimCityParam = searchParams.get("city") || "";
  const claimStateParam = searchParams.get("state") || "";

  const [role, setRole] = useState<Role>(initialRole);
  const [flipped, setFlipped] = useState<boolean>(initialFlipped || modeParam === "register");
  const [moving, setMoving] = useState(false);
  const [forgotMode, setForgotMode] = useState<boolean>(modeParam === "forgot");
  const [forgotStep, setForgotStep] = useState<"send_otp" | "reset">("send_otp");

  // Captcha
  const [captcha, setCaptcha] = useState<CaptchaChallenge | null>(null);
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const [captchaError, setCaptchaError] = useState("");
  const captchaReqIdRef = useRef(0);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [signupCaptchaAnswer, setSignupCaptchaAnswer] = useState("");

  // Sign In state
  const [identifier, setIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginStatus, setLoginStatus] = useState<"idle" | "loading" | "done">("idle");
  const [loginMsg, setLoginMsg] = useState<{ text: string; ok?: boolean }>({ text: "" });
  const [loginErrField, setLoginErrField] = useState<string>("");
  const [loginShake, setLoginShake] = useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPw, setForgotNewPw] = useState("");
  const [forgotConfirmPw, setForgotConfirmPw] = useState("");
  const [showForgotPw, setShowForgotPw] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Sign Up OTP-First state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [signupStatus, setSignupStatus] = useState<"idle" | "loading" | "done">("idle");
  const [signupMsg, setSignupMsg] = useState<{ text: string; ok?: boolean }>({ text: "" });
  const [signupErrField, setSignupErrField] = useState<string>("");
  const [signupShake, setSignupShake] = useState(false);

  // Parent Register fields
  const [parentName, setParentName] = useState("");
  const [studentName, setStudentName] = useState("");
  const [parentMobile, setParentMobile] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [parentPassword, setParentPassword] = useState("");
  const [lookingForClass, setLookingForClass] = useState("B.Tech / B.E.");
  const [admissionType, setAdmissionType] = useState("Engineering (B.Tech / M.Tech)");
  const [preferredCity, setPreferredCity] = useState("");
  const [emailExistsWarning, setEmailExistsWarning] = useState("");

  useEffect(() => {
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
        if (u?.role === "school") router.replace("/school");
        else if (u?.role === "admin") router.replace("/super-admin");
        else if (u?.role === "parent") router.replace("/parent");
      }
    } catch {
      // ignore invalid JSON
    }
  }, [router]);

  // School Owner Register fields
  const [contactPerson, setContactPerson] = useState("");
  const [designation, setDesignation] = useState("");
  const [institutionName, setInstitutionName] = useState(claimSchoolNameParam);
  const [selectedSchoolId, setSelectedSchoolId] = useState<number | null>(
    claimSchoolIdParam ? Number(claimSchoolIdParam) : null
  );
  const [selectedSchoolKind, setSelectedSchoolKind] = useState<string>("");
  const [schoolMobile, setSchoolMobile] = useState("");
  const [schoolEmail, setSchoolEmail] = useState("");
  const [schoolPassword, setSchoolPassword] = useState("");
  const [schoolCity, setSchoolCity] = useState(claimCityParam);
  const [schoolState, setSchoolState] = useState(claimStateParam);
  const [claimProof, setClaimProof] = useState("");

  // School Autocomplete
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [showSuPw, setShowSuPw] = useState(false);

  const loadNewCaptcha = useCallback(async () => {
    const reqId = ++captchaReqIdRef.current;
    setCaptchaLoading(true);
    setCaptchaError("");
    try {
      const data = await fetchCaptcha();
      if (reqId !== captchaReqIdRef.current) return;
      setCaptcha(data);
      setCaptchaAnswer("");
      setSignupCaptchaAnswer("");
    } catch (err: any) {
      if (reqId !== captchaReqIdRef.current) return;
      setCaptcha(null);
      setCaptchaError(err?.message || "Could not load CAPTCHA. Click Refresh.");
    } finally {
      if (reqId === captchaReqIdRef.current) setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNewCaptcha();
  }, [loadNewCaptcha]);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const t = setTimeout(() => setOtpCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCountdown]);

  // School autocomplete effect
  useEffect(() => {
    if (role !== "school") return;
    const q = institutionName.trim();
    if (q.length < 2 || selectedSchoolId) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await portalApi<{ data: any[] }>(`/portal/schools-search?q=${encodeURIComponent(q)}`);
        setSearchSuggestions(res.data || []);
        setShowSuggestions((res.data || []).length > 0);
      } catch {
        setSearchSuggestions([]);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [institutionName, role, selectedSchoolId]);

  const handleFlip = () => {
    setMoving(true);
    setFlipped((f) => !f);
    setLoginMsg({ text: "" });
    setSignupMsg({ text: "" });
    setForgotMode(false);
    setTimeout(() => setMoving(false), 650);
  };

  const handleRoleSwitch = (nextRole: Role) => {
    setRole(nextRole);
    setLoginMsg({ text: "" });
    setSignupMsg({ text: "" });
    setOtpSent(false);
    setOtpCode("");
    setOtpVerified(false);
  };

  const triggerLoginError = (msg: string, field = "") => {
    setLoginMsg({ text: msg, ok: false });
    setLoginErrField(field);
    setLoginShake(false);
    requestAnimationFrame(() => setLoginShake(true));
  };

  const triggerSignupError = (msg: string, field = "") => {
    setSignupMsg({ text: msg, ok: false });
    setSignupErrField(field);
    setSignupShake(false);
    requestAnimationFrame(() => setSignupShake(true));
  };

  // Pointer parallax on card
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const onPointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--mx", "0");
    el.style.setProperty("--my", "0");
  };

  // Sign In Submit
  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoginErrField("");
    if (!identifier.trim()) return triggerLoginError("Enter your registered mobile number or email.", "identifier");
    if (!loginPassword) return triggerLoginError("Enter your password.", "password");
    if (!captchaAnswer.trim()) return triggerLoginError("Enter the CAPTCHA characters shown.", "captcha");

    setLoginStatus("loading");
    setLoginMsg({ text: "" });
    try {
      const res = await portalApi<{ token: string; user: PortalUser }>("/portal/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: loginPassword,
          role,
          captchaToken: captcha?.token || "",
          captchaAnswer: captchaAnswer.replace(/\s+/g, "").trim(),
        }),
      });
      setPortalSession(res.token, res.user);
      setLoginStatus("done");
      setLoginMsg({ text: "Signed in! Redirecting...", ok: true });
      setTimeout(() => {
        if (res.user.role === "school") router.replace("/school");
        else if (res.user.role === "admin") router.replace("/super-admin");
        else router.replace("/parent");
      }, 650);
    } catch (err: any) {
      setLoginStatus("idle");
      loadNewCaptcha();
      triggerLoginError(err.message || "Invalid credentials or CAPTCHA.", "captcha");
    }
  }

  // Forgot Password Handlers
  async function handleSendForgotOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes("@")) {
      return triggerLoginError("Enter a valid registered email address.", "forgotEmail");
    }
    if (!captchaAnswer.trim()) {
      return triggerLoginError("Enter the CAPTCHA characters shown.", "captcha");
    }
    setLoginStatus("loading");
    try {
      const res = await portalApi<{ message: string }>("/portal/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({
          email: forgotEmail.trim(),
          purpose: "forgot_password",
          role,
          captchaToken: captcha?.token || "",
          captchaAnswer: captchaAnswer.replace(/\s+/g, "").trim(),
        }),
      });
      setLoginStatus("idle");
      setForgotStep("reset");
      setOtpCountdown(60);
      setLoginMsg({ text: res.message || `OTP sent to ${forgotEmail.trim()}.`, ok: true });
    } catch (err: any) {
      setLoginStatus("idle");
      loadNewCaptcha();
      triggerLoginError(err.message || "Could not send reset OTP.");
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (forgotOtp.trim().length !== 6) return triggerLoginError("Enter 6-digit OTP code.");
    if (forgotNewPw.length < 6) return triggerLoginError("New password must be at least 6 characters.");
    if (forgotNewPw !== forgotConfirmPw) return triggerLoginError("Passwords do not match.");
    setLoginStatus("loading");
    try {
      const res = await portalApi<{ message: string }>("/portal/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          email: forgotEmail.trim(),
          otp: forgotOtp.trim(),
          newPassword: forgotNewPw,
          role,
        }),
      });
      setLoginStatus("idle");
      setForgotMode(false);
      setForgotStep("send_otp");
      setForgotOtp("");
      setForgotNewPw("");
      setForgotConfirmPw("");
      setLoginMsg({ text: res.message || "Password reset successfully! Please sign in.", ok: true });
      loadNewCaptcha();
    } catch (err: any) {
      setLoginStatus("idle");
      triggerLoginError(err.message || "Could not reset password.");
    }
  }

  // Sign Up: Step 1 -> Send OTP & Verify OTP (before Password!)
  const activeSuEmail = role === "school" ? schoolEmail : parentEmail;
  const setActiveSuEmail = role === "school" ? setSchoolEmail : setParentEmail;

  async function handleSendSignupOtp() {
    setSignupErrField("");
    if (role === "parent") {
      if (!parentName.trim()) return triggerSignupError("Enter Parent / Guardian full name.", "parentName");
      if (!studentName.trim()) return triggerSignupError("Enter Student / Child name.", "studentName");
      if (parentMobile.length !== 10) return triggerSignupError("Enter a valid 10-digit mobile number.", "parentMobile");
    } else {
      if (!contactPerson.trim()) return triggerSignupError("Enter Owner / Contact Person name.", "contactPerson");
      if (!designation.trim()) return triggerSignupError("Enter Designation / Role.", "designation");
      if (!institutionName.trim()) return triggerSignupError("Enter Institution / School name.", "institutionName");
      if (schoolMobile.length !== 10) return triggerSignupError("Enter a valid 10-digit official mobile number.", "schoolMobile");
      if (!schoolCity.trim()) return triggerSignupError("Enter City.", "schoolCity");
    }
    if (!activeSuEmail.trim() || !activeSuEmail.includes("@")) {
      return triggerSignupError("Enter a valid email address for OTP.", "suEmail");
    }
    const cleanCaptcha = signupCaptchaAnswer.replace(/\s+/g, "").trim();
    if (!captcha?.token || captchaLoading) {
      await loadNewCaptcha();
      return triggerSignupError("Security CAPTCHA refreshed. Please enter the code shown.", "suCaptcha");
    }
    if (!cleanCaptcha) {
      return triggerSignupError("Enter the CAPTCHA characters shown.", "suCaptcha");
    }

    setSendingOtp(true);
    setSignupMsg({ text: "" });
    try {
      const res = await portalApi<{ message: string }>("/portal/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({
          email: activeSuEmail.trim(),
          purpose: role === "school" ? "school_register" : "parent_register",
          captchaToken: captcha.token,
          captchaAnswer: cleanCaptcha,
        }),
      });
      setOtpSent(true);
      setOtpCountdown(60);
      setSignupMsg({ text: res.message || `6-digit OTP sent to ${activeSuEmail.trim()}.`, ok: true });
    } catch (err: any) {
      const msg = String(err?.message || "Could not send OTP.");
      const isCapErr = err?.code === "captcha_invalid" || msg.toLowerCase().includes("captcha");
      if (isCapErr) {
        await loadNewCaptcha();
        triggerSignupError(msg, "suCaptcha");
      } else {
        triggerSignupError(msg, "suEmail");
      }
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifySignupOtp() {
    if (otpCode.trim().length !== 6) {
      return triggerSignupError("Enter the 6-digit OTP code.", "otpCode");
    }
    setVerifyingOtp(true);
    setSignupMsg({ text: "" });
    try {
      const res = await portalApi<{ verified: boolean; message: string }>("/portal/auth/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email: activeSuEmail.trim(), otp: otpCode.trim() }),
      });
      setOtpVerified(true);
      setSignupMsg({
        text: res.message || "OTP verified! Now create your password below to complete registration.",
        ok: true,
      });
    } catch (err: any) {
      triggerSignupError(err.message || "Invalid OTP code.", "otpCode");
    } finally {
      setVerifyingOtp(false);
    }
  }

  // Sign Up Final Submit (Password created AFTER OTP verification)
  async function handleSignupSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!otpVerified) {
      return triggerSignupError("Please verify your email OTP first before creating your password.", "suEmail");
    }
    const activePw = role === "school" ? schoolPassword : parentPassword;
    if (activePw.length < 6) {
      return triggerSignupError("Password must be at least 6 characters.", "suPw");
    }

    setSignupStatus("loading");
    setSignupMsg({ text: "" });
    try {
      if (role === "parent") {
        const res = await portalApi<{ token: string; user: PortalUser }>("/portal/auth/parent/register", {
          method: "POST",
          body: JSON.stringify({
            parentName: parentName.trim(),
            studentName: studentName.trim(),
            mobile: parentMobile.trim(),
            email: parentEmail.trim(),
            password: parentPassword,
            lookingForClass,
            admissionType,
            preferredCity: preferredCity.trim(),
            preferredBoard: "CBSE",
            otp: otpCode.trim(),
            captchaToken: captcha?.token || "",
            captchaAnswer: signupCaptchaAnswer.trim(),
          }),
        });
        setPortalSession(res.token, res.user);
        setSignupStatus("done");
        setSignupMsg({ text: "Parent account created! Redirecting...", ok: true });
        setTimeout(() => router.replace("/parent"), 700);
      } else {
        const res = await portalApi<{ token: string; user: PortalUser }>("/portal/auth/school/register", {
          method: "POST",
          body: JSON.stringify({
            contactPerson: contactPerson.trim(),
            designation: designation.trim(),
            institutionName: institutionName.trim(),
            selectedSchoolId,
            selectedSchoolKind,
            mobile: schoolMobile.trim(),
            email: schoolEmail.trim(),
            password: schoolPassword,
            city: schoolCity.trim(),
            state: schoolState.trim(),
            claimProof: claimProof.trim(),
            otp: otpCode.trim(),
            captchaToken: captcha?.token || "",
            captchaAnswer: signupCaptchaAnswer.trim(),
          }),
        });
        setPortalSession(res.token, res.user);
        setSignupStatus("done");
        setSignupMsg({ text: "Owner profile submitted! Redirecting...", ok: true });
        setTimeout(() => router.replace("/school"), 700);
      }
    } catch (err: any) {
      setSignupStatus("idle");
      triggerSignupError(err.message || "Could not complete registration.");
    }
  }

  const activePw = role === "school" ? schoolPassword : parentPassword;
  const strength = getStrength(activePw);
  const [mobileIntroDismissed, setMobileIntroDismissed] = useState(false);

  return (
    <div className="pes-auth-root">
      {/* Mobile Full-Screen Purple Welcome Curtain with Laptop-Style Campus Animation & Curved Slide-Up */}
      <div className={`pes-mobile-intro${mobileIntroDismissed ? " dismissed" : ""}`}>
        <span className="pes-orb" />
        <span className="pes-ring" style={{ width: 170, height: 170, left: -55, bottom: 30 }} />
        <span className="pes-ring" style={{ width: 90, height: 90, right: -25, top: 60, borderWidth: 14 }} />
        <OverlayArtwork idSuffix="-m" />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-sm">
            {role === "school" ? (loginCms?.schoolLabel || "Institution Portal") : (loginCms?.parentLabel || "Parent Portal")}
          </span>
        </div>

        <div className="relative z-10 text-center space-y-2.5 mt-4 px-2">
          <h2 className="font-serif text-3xl font-bold leading-tight drop-shadow-sm">
            {role === "school" ? (loginCms?.schoolLabel || "Institution Owner Portal") : (loginCms?.heading || "Welcome to ProEduServ")}
          </h2>
          <p className="text-sm text-purple-100 leading-relaxed max-w-xs mx-auto">
            {role === "school"
              ? "Manage your institution profile, unlock verified student enquiries, and boost admissions."
              : (loginCms?.subtitle || "Shortlist verified colleges & boarding schools, compare fees, and track enquiries.")}
          </p>
        </div>

        <div className="relative z-10 mt-auto pt-4 space-y-2.5">
          <button
            type="button"
            onClick={() => setMobileIntroDismissed(true)}
            className="w-full h-12 rounded-full bg-[#fc7129] hover:bg-[#ea580c] text-white font-bold text-sm shadow-xl active:scale-95 transition-all cursor-pointer"
          >
            {flipped ? "Get Started & Register →" : "Get Started / Sign In →"}
          </button>
          <p className="text-center text-[11px] text-purple-200/90">
            Secure OTP &amp; CAPTCHA Verified Access
          </p>
        </div>
      </div>

      <main
        ref={cardRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className={`pes-card${flipped ? " flip" : ""}${moving ? " moving" : ""}`}
      >
        {/* SIGN IN PANE */}
        <section className={`pes-pane signin${!flipped ? " active" : ""}`} aria-label="Sign in">
          <div className="pes-top-row pes-it" style={{ ["--i" as any]: 0 }}>
            <Link href="/" className="pes-back-btn">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </Link>
            <Link href="/" className="inline-flex items-center">
              <Logo className="h-8 w-auto" />
            </Link>
          </div>

          <h1 className="pes-title pes-it" style={{ ["--i" as any]: 1 }}>
            {forgotMode
              ? forgotStep === "send_otp"
                ? "Reset Password"
                : "New Password"
              : role === "school"
                ? "Institution Owner Portal Sign In"
                : "Parent Portal Sign In"}
          </h1>
          <p className="pes-sub pes-it" style={{ ["--i" as any]: 2 }}>
            {forgotMode
              ? forgotStep === "send_otp"
                ? "Enter your registered email & CAPTCHA to receive a 6-digit verification code."
                : `Enter the 6-digit code sent to ${forgotEmail} and set your new password.`
              : "Enter your registered details and solve the security check to continue."}
          </p>

          <div className="mb-3" />

          {!forgotMode ? (
            <form onSubmit={handleLoginSubmit} className={loginShake ? "pes-shake" : ""} noValidate>
              <div className={`pes-field pes-it${loginErrField === "identifier" ? " err" : ""}`} style={{ ["--i" as any]: 4 }}>
                <Mail className="ic h-[18px] w-[18px]" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setLoginErrField("");
                  }}
                  placeholder={role === "school" ? "Mobile number or official email" : "Mobile number or email"}
                  aria-label="Registered mobile number or email"
                />
              </div>

              <div className={`pes-field pes-it${loginErrField === "password" ? " err" : ""}`} style={{ ["--i" as any]: 5 }}>
                <Lock className="ic h-[18px] w-[18px]" />
                <input
                  type={showLoginPw ? "text" : "password"}
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    setLoginErrField("");
                  }}
                  placeholder="Password"
                  aria-label="Password"
                />
                <button
                  type="button"
                  className="pes-eye"
                  onClick={() => setShowLoginPw((s) => !s)}
                  aria-label={showLoginPw ? "Hide password" : "Show password"}
                >
                  {showLoginPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>

              <div className="pes-row-right pes-it" style={{ ["--i" as any]: 6 }}>
                <button
                  type="button"
                  className="pes-link"
                  onClick={() => {
                    setForgotMode(true);
                    setForgotStep("send_otp");
                    setLoginMsg({ text: "" });
                    loadNewCaptcha();
                  }}
                >
                  Forgot password?
                </button>
              </div>

              <div className="pes-cap pes-it" style={{ ["--i" as any]: 7 }}>
                <div
                  className="q"
                  aria-live="polite"
                  dangerouslySetInnerHTML={{
                    __html: captcha?.svg || "<span style='font-size:12px;color:#4a1272'>Loading...</span>",
                  }}
                />
                <div className={`pes-field${loginErrField === "captcha" ? " err" : ""}`}>
                  <input
                    type="text"
                    maxLength={6}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    value={captchaAnswer}
                    onChange={(e) => {
                      setCaptchaAnswer(e.target.value.replace(/\s+/g, "").toUpperCase());
                      setLoginErrField("");
                    }}
                    placeholder="Enter code"
                    aria-label="Captcha code"
                  />
                </div>
                <button type="button" className="pes-link" onClick={loadNewCaptcha}>
                  Refresh
                </button>
              </div>

              <div className={`pes-msg pes-it${loginMsg.ok ? " ok" : ""}`} style={{ ["--i" as any]: 8 }} role="alert">
                {loginMsg.text}
              </div>

              <button
                type="submit"
                className={`pes-btn pes-it${loginStatus === "done" ? " done" : ""}`}
                style={{ ["--i" as any]: 9 }}
                disabled={loginStatus === "loading"}
              >
                {loginStatus === "loading" && <span className="pes-spin" />}
                {loginStatus === "done" && <CheckCircle2 className="h-4 w-4" />}
                <span>
                  {loginStatus === "loading"
                    ? "Signing in..."
                    : loginStatus === "done"
                      ? "Signed in"
                      : role === "school"
                        ? "Sign in to Institution Owner Portal"
                        : "Sign in to Parent Portal"}
                </span>
              </button>
            </form>
          ) : forgotStep === "send_otp" ? (
            <form onSubmit={handleSendForgotOtp} className={loginShake ? "pes-shake" : ""} noValidate>
              <div className="pes-field pes-it" style={{ ["--i" as any]: 4 }}>
                <Mail className="ic h-[18px] w-[18px]" />
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder={role === "school" ? "Registered school email" : "Registered email address"}
                />
              </div>
              <div className="pes-cap pes-it" style={{ ["--i" as any]: 5 }}>
                <div
                  className="q"
                  dangerouslySetInnerHTML={{
                    __html: captcha?.svg || "<span style='font-size:12px;color:#4a1272'>Loading...</span>",
                  }}
                />
                <div className="pes-field">
                  <input
                    type="text"
                    maxLength={6}
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    placeholder="Enter code"
                  />
                </div>
                <button type="button" className="pes-link" onClick={loadNewCaptcha}>
                  Refresh
                </button>
              </div>
              <div className={`pes-msg pes-it${loginMsg.ok ? " ok" : ""}`} style={{ ["--i" as any]: 6 }}>
                {loginMsg.text}
              </div>
              <button type="submit" className="pes-btn pes-it" style={{ ["--i" as any]: 7 }}>
                Send Reset OTP
              </button>
              <div className="mt-3 text-center pes-it" style={{ ["--i" as any]: 8 }}>
                <button type="button" className="pes-link" onClick={() => setForgotMode(false)}>
                  &larr; Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className={loginShake ? "pes-shake" : ""} noValidate>
              <div className="pes-field no-ic pes-it" style={{ ["--i" as any]: 4 }}>
                <input
                  type="text"
                  maxLength={6}
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit Email OTP"
                />
              </div>
              <div className="pes-field pes-it" style={{ ["--i" as any]: 5 }}>
                <Lock className="ic h-[18px] w-[18px]" />
                <input
                  type={showForgotPw ? "text" : "password"}
                  value={forgotNewPw}
                  onChange={(e) => setForgotNewPw(e.target.value)}
                  placeholder="New password (min 6 chars)"
                />
                <button type="button" className="pes-eye" onClick={() => setShowForgotPw((s) => !s)}>
                  {showForgotPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="pes-field pes-it" style={{ ["--i" as any]: 6 }}>
                <Lock className="ic h-[18px] w-[18px]" />
                <input
                  type="password"
                  value={forgotConfirmPw}
                  onChange={(e) => setForgotConfirmPw(e.target.value)}
                  placeholder="Confirm new password"
                />
              </div>
              <div className={`pes-msg pes-it${loginMsg.ok ? " ok" : ""}`} style={{ ["--i" as any]: 7 }}>
                {loginMsg.text}
              </div>
              <button type="submit" className="pes-btn pes-it" style={{ ["--i" as any]: 8 }}>
                Reset &amp; Update Password
              </button>
              <div className="mt-3 text-center pes-it" style={{ ["--i" as any]: 9 }}>
                <button type="button" className="pes-link" onClick={() => setForgotMode(false)}>
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          <p className="pes-m-switch">
            New to ProEduServ?{" "}
            <button type="button" className="pes-link" onClick={handleFlip}>
              Create account
            </button>
          </p>
        </section>

        {/* CREATE ACCOUNT PANE (OTP VERIFICATION FIRST -> THEN PASSWORD) */}
        <section className={`pes-pane signup${flipped ? " active" : ""}`} aria-label="Create account">
          <div className="pes-top-row pes-it" style={{ ["--i" as any]: 0 }}>
            <button type="button" onClick={handleFlip} className="pes-back-btn">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </button>
            <Link href="/" className="inline-flex items-center">
              <Logo className="h-8 w-auto" />
            </Link>
          </div>

          <h1 className="pes-title pes-it" style={{ ["--i" as any]: 1 }}>
            {role === "school" ? "Create institution owner account" : "Create parent account"}
          </h1>
          <p className="pes-sub pes-it" style={{ ["--i" as any]: 2 }}>
            {otpVerified
              ? "Email verified! Set your password below to complete registration."
              : "Verify your email OTP first, then set your account password."}
          </p>

          <div className="mb-3" />

          <form onSubmit={handleSignupSubmit} className={signupShake ? "pes-shake" : ""} noValidate>
            {!otpVerified ? (
              <>
                {role === "parent" ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className={`pes-field${signupErrField === "parentName" ? " err" : ""}`}>
                        <UserRound className="ic h-4 w-4" />
                        <input
                          type="text"
                          value={parentName}
                          onChange={(e) => setParentName(e.target.value)}
                          placeholder="Parent full name *"
                        />
                      </div>
                      <div className={`pes-field${signupErrField === "studentName" ? " err" : ""}`}>
                        <UserRound className="ic h-4 w-4" />
                        <input
                          type="text"
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="Student / child name *"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className={`pes-field${signupErrField === "parentMobile" ? " err" : ""}`}>
                        <Phone className="ic h-4 w-4" />
                        <input
                          type="tel"
                          maxLength={10}
                          value={parentMobile}
                          onChange={(e) => setParentMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          placeholder="10-digit mobile *"
                        />
                      </div>
                      <div className="pes-field no-ic">
                        <input
                          type="text"
                          value={preferredCity}
                          onChange={(e) => setPreferredCity(e.target.value)}
                          placeholder="Preferred city (e.g. Pune)"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="pes-field no-ic">
                        <select
                          value={admissionType}
                          onChange={(e) => {
                            const nextStream = e.target.value;
                            setAdmissionType(nextStream);
                            const nextList = COURSES_BY_STREAM[nextStream] || ["B.Tech / B.E."];
                            setLookingForClass(nextList[0]);
                          }}
                        >
                          {STREAM_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="pes-field no-ic">
                        <select value={lookingForClass} onChange={(e) => setLookingForClass(e.target.value)}>
                          {(COURSES_BY_STREAM[admissionType] || COURSES_BY_STREAM["Engineering (B.Tech / M.Tech)"]).map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className={`pes-field${signupErrField === "contactPerson" ? " err" : ""}`}>
                        <UserRound className="ic h-4 w-4" />
                        <input
                          type="text"
                          value={contactPerson}
                          onChange={(e) => setContactPerson(e.target.value)}
                          placeholder="Owner / contact person *"
                        />
                      </div>
                      <div className={`pes-field no-ic${signupErrField === "designation" ? " err" : ""}`}>
                        <input
                          type="text"
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          placeholder="Designation (Principal/Director) *"
                        />
                      </div>
                    </div>

                    <div className={`pes-field relative${signupErrField === "institutionName" ? " err" : ""}`}>
                      <Building2 className="ic h-4 w-4" />
                      <input
                        type="text"
                        value={institutionName}
                        onChange={(e) => {
                          setInstitutionName(e.target.value);
                          setSelectedSchoolId(null);
                          setSelectedSchoolKind("");
                        }}
                        placeholder="Search or enter institution name *"
                      />
                      <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a77a3]" />
                      {showSuggestions && searchSuggestions.length > 0 && (
                        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-40 overflow-y-auto rounded-2xl border border-[#e2d6f3] bg-white p-1.5 shadow-xl text-xs">
                          {searchSuggestions.map((sc: any) => (
                            <button
                              key={sc.schoolId || sc.slug}
                              type="button"
                              onClick={() => {
                                setInstitutionName(sc.name);
                                setSelectedSchoolId(sc.schoolId || sc.id);
                                setSelectedSchoolKind(sc.kind || "");
                                if (sc.city) setSchoolCity(sc.city);
                                if (sc.state) setSchoolState(sc.state || "");
                                setShowSuggestions(false);
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-[#f3ecff]"
                            >
                              <span className="font-bold text-[#4a1272]">{sc.name}</span>
                              <span className="text-[11px] text-[#6f5f84]">{sc.city}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className={`pes-field${signupErrField === "schoolMobile" ? " err" : ""}`}>
                        <Phone className="ic h-4 w-4" />
                        <input
                          type="tel"
                          maxLength={10}
                          value={schoolMobile}
                          onChange={(e) => setSchoolMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          placeholder="Mobile *"
                        />
                      </div>
                      <div className={`pes-field no-ic${signupErrField === "schoolCity" ? " err" : ""}`}>
                        <input
                          type="text"
                          value={schoolCity}
                          onChange={(e) => setSchoolCity(e.target.value)}
                          placeholder="City *"
                        />
                      </div>
                      <div className="pes-field no-ic">
                        <input
                          type="text"
                          value={schoolState}
                          onChange={(e) => setSchoolState(e.target.value)}
                          placeholder="State"
                        />
                      </div>
                    </div>

                    <div className="pes-field no-ic">
                      <input
                        type="text"
                        value={claimProof}
                        onChange={(e) => setClaimProof(e.target.value)}
                        placeholder="Affiliation No. / Verification ref (Optional)"
                      />
                    </div>
                  </>
                )}

                {/* CAPTCHA before OTP */}
                <div className="pes-cap">
                  <div
                    className="q"
                    dangerouslySetInnerHTML={{
                      __html:
                        captchaLoading
                          ? "<span style='font-size:12px;color:#4a1272'>Loading...</span>"
                          : captcha?.svg || "<span style='font-size:11px;color:#dc2626'>Tap Refresh</span>",
                    }}
                  />
                  <div className={`pes-field${signupErrField === "suCaptcha" ? " err" : ""}`}>
                    <input
                      type="text"
                      maxLength={6}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      value={signupCaptchaAnswer}
                      onChange={(e) => {
                        setSignupCaptchaAnswer(e.target.value.replace(/\s+/g, "").toUpperCase());
                        if (signupErrField === "suCaptcha") setSignupErrField("");
                      }}
                      placeholder="Enter code"
                    />
                  </div>
                  <button type="button" className="pes-link" disabled={captchaLoading} onClick={loadNewCaptcha}>
                    {captchaLoading ? "..." : "Refresh"}
                  </button>
                </div>
                {captchaError && (
                  <p className="text-[11px] font-bold text-rose-600 mb-2 px-1">{captchaError}</p>
                )}

                {/* Email + Send OTP */}
                <div className="flex gap-2 items-center mb-1">
                  <div className={`pes-field flex-1 !mb-0${signupErrField === "suEmail" || emailExistsWarning ? " err" : ""}`}>
                    <Mail className="ic h-4 w-4" />
                    <input
                      type="email"
                      value={activeSuEmail}
                      onChange={(e) => {
                        setActiveSuEmail(e.target.value);
                        if (emailExistsWarning) setEmailExistsWarning("");
                      }}
                      onBlur={async () => {
                        const val = activeSuEmail.trim();
                        if (!val || !val.includes("@")) return;
                        try {
                          const r = await portalApi<{ exists: boolean }>(`/portal/auth/check-email?email=${encodeURIComponent(val)}`);
                          if (r.exists) {
                            setEmailExistsWarning("This email is already registered! Please login instead.");
                          } else {
                            setEmailExistsWarning("");
                          }
                        } catch {
                          // ignore network error
                        }
                      }}
                      placeholder={role === "school" ? "Official institution email *" : "Email address *"}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendSignupOtp}
                    disabled={sendingOtp || otpCountdown > 0 || Boolean(emailExistsWarning)}
                    className="h-[44px] shrink-0 rounded-full bg-[#4a1272] px-4 text-xs font-bold text-white hover:bg-[#6b21a8] transition disabled:opacity-50"
                  >
                    {sendingOtp ? "..." : otpCountdown > 0 ? `${otpCountdown}s` : otpSent ? "Resend" : "Send OTP"}
                  </button>
                </div>
                {emailExistsWarning && (
                  <p className="text-[11px] font-bold text-rose-600 mb-2 px-1">{emailExistsWarning}</p>
                )}

                {/* 6-Digit OTP Verification */}
                {otpSent && (
                  <div className="flex gap-2 items-center mb-2">
                    <div className={`pes-field no-ic flex-1 !mb-0${signupErrField === "otpCode" ? " err" : ""}`}>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifySignupOtp}
                      disabled={verifyingOtp}
                      className="h-[44px] shrink-0 rounded-full bg-[#ea580c] px-4 text-xs font-bold text-white hover:brightness-110 transition"
                    >
                      {verifyingOtp ? "..." : "Verify OTP"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              /* AFTER OTP VERIFIED -> SHOW PASSWORD CREATION */
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Verified: {activeSuEmail}</span>
                </div>

                <div className={`pes-field${signupErrField === "suPw" ? " err" : ""}`}>
                  <Lock className="ic h-[18px] w-[18px]" />
                  <input
                    type={showSuPw ? "text" : "password"}
                    value={activePw}
                    onChange={(e) =>
                      role === "school" ? setSchoolPassword(e.target.value) : setParentPassword(e.target.value)
                    }
                    placeholder="Create password (min 6 characters)"
                  />
                  <button type="button" className="pes-eye" onClick={() => setShowSuPw((s) => !s)}>
                    {showSuPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="pes-meter" data-s={strength.score}>
                  <i />
                  <i />
                  <i />
                  <i />
                  <span>{strength.label}</span>
                </div>

                <button
                  type="submit"
                  className={`pes-btn${signupStatus === "done" ? " done" : ""}`}
                  disabled={signupStatus === "loading"}
                >
                  {signupStatus === "loading" && <span className="pes-spin" />}
                  {signupStatus === "done" && <CheckCircle2 className="h-4 w-4" />}
                  <span>
                    {signupStatus === "loading"
                      ? "Creating account..."
                      : signupStatus === "done"
                        ? "Account created"
                        : role === "school"
                          ? "Submit Owner Profile"
                          : "Create Parent Account"}
                  </span>
                </button>
              </div>
            )}

            <div className={`pes-msg${signupMsg.ok ? " ok" : ""}`} role="alert">
              {signupMsg.text}
            </div>
          </form>

          <p className="pes-m-switch">
            Already registered?{" "}
            <button type="button" className="pes-link" onClick={handleFlip}>
              Sign in
            </button>
          </p>
        </section>

        {/* SLIDING PURPLE & ORANGE OVERLAY */}
        <aside className="pes-overlay" aria-hidden="false">
          <span className="pes-orb" />
          <span className="pes-ring" style={{ width: 210, height: 210, left: -70, bottom: -60 }} />
          <span
            className="pes-ring"
            style={{
              width: 150,
              height: 150,
              right: -44,
              bottom: 110,
              borderWidth: 12,
              borderColor: "rgba(249,115,22,.32)",
            }}
          />
          <span className="pes-ring" style={{ width: 90, height: 90, right: 30, top: -26, borderWidth: 14 }} />
          <span className="pes-sq" style={{ width: 96, height: 96, right: -26, top: 210 }} />
          <span className="pes-sq" style={{ width: 60, height: 60, left: 34, top: 34, borderWidth: 11 }} />

          <div className={`pes-ov ov-a${!flipped ? " on" : ""}`}>
            <div className="pes-wave l">
              <svg viewBox="0 0 56 1200" preserveAspectRatio="none">
                <path
                  fill="#fff"
                  d="M0 0H28q16 75 0 150q-16 75 0 150q16 75 0 150q-16 75 0 150q16 75 0 150q-16 75 0 150q16 75 0 150q-16 75 0 150V1200H0z"
                />
              </svg>
            </div>
            <h2 className="st" style={{ ["--s" as any]: 0 }}>
              {role === "school" ? (loginCms?.schoolLabel || "Hello, partner!") : (loginCms?.heading || "Hello, parent!")}
            </h2>
            <p className="st" style={{ ["--s" as any]: 1 }}>
              {role === "school"
                ? "Manage your institute profile, enquiries and admissions from one dashboard."
                : (loginCms?.subtitle || "Track every school & college application with clarity and confidence. New here? Start in a minute.")}
            </p>
            <button type="button" className="pes-ghost st" style={{ ["--s" as any]: 2 }} onClick={handleFlip}>
              Create account
            </button>
            <OverlayArtwork />
          </div>

          <div className={`pes-ov ov-b${flipped ? " on" : ""}`}>
            <div className="pes-wave r">
              <svg viewBox="0 0 56 1200" preserveAspectRatio="none">
                <path
                  fill="#fff"
                  d="M0 0H28q16 75 0 150q-16 75 0 150q16 75 0 150q-16 75 0 150q16 75 0 150q-16 75 0 150q16 75 0 150q-16 75 0 150V1200H0z"
                />
              </svg>
            </div>
            <h2 className="st" style={{ ["--s" as any]: 0 }}>
              Welcome back!
            </h2>
            <p className="st" style={{ ["--s" as any]: 1 }}>
              Your shortlisted institutions and application stages are waiting for you.
            </p>
            <button type="button" className="pes-ghost st" style={{ ["--s" as any]: 2 }} onClick={handleFlip}>
              Sign in
            </button>
            <OverlayArtwork />
          </div>
        </aside>
      </main>
    </div>
  );
}
