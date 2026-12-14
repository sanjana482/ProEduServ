/**
 * Portal API client & session helpers for ProEduServ
 * Preserves exact VIDYAVISTA_ contracts & types, with clean fallback to portalMock
 * when /portal/* backend endpoints are not yet connected.
 */

import { API_URL } from "./api";
import { handleMockPortalRequest } from "./portalMock";

export const TOKEN_KEY = "vv_portal_token";
export const USER_KEY = "vv_portal_user";

export interface PortalUser {
  role: "school" | "parent" | "admin";
  id: number;
  name: string;
  institutionName?: string;
  studentName?: string;
  schoolId?: number | null;
  schoolSlug?: string | null;
  email: string;
  mobile: string;
  status?: string;
  schoolLinkStatus?: "none" | "pending_claim" | "pending_new" | "approved" | "rejected";
  editApprovalStatus?: "none" | "pending" | "approved" | "rejected";
  hasClaimedFreeTrial?: boolean;
  leadsRemaining?: number;
  profileCompletion?: number;
}

export interface CaptchaChallenge {
  token: string;
  svg: string;
  question?: string;
}

export interface PortalPlan {
  id: number;
  name: string;
  slug: string;
  planType: string;
  price: number;
  gstPercent: number;
  validityDays: number;
  leadsIncluded: number;
  description: string;
  features: string[];
  grantsFeatured: boolean;
  grantsRecommended: boolean;
  grantsTopRated: boolean;
  grantsVerified: boolean;
  isPopular: boolean;
}

export interface PortalInvoice {
  id: number;
  invoiceNumber: string;
  planName: string;
  planDescription: string;
  subtotal: number;
  discount: number;
  gstPercent: number;
  gstAmount: number;
  totalAmount: number;
  paymentMode: string;
  status: string;
  issuedDate: string;
  recipientName: string;
  recipientAddress: string;
}

export interface PortalMembership {
  id: number;
  planName: string;
  planType: string;
  startDate: string;
  endDate: string;
  leadsAllocated: number;
  leadsUsed: number;
  leadsRemaining: number;
  status: string;
  daysRemaining: number;
}

export interface SchoolLead {
  id: number;
  parentName: string;
  relation: string;
  childName: string;
  className: string;
  session: string;
  city: string;
  preferredLocation: string;
  mobile: string;
  email: string;
  note: string;
  status: string;
  adminStatus: string;
  schoolStatus: string;
  isUnlocked: boolean;
  unlockedAt: string;
  schoolNote: string;
  followupDate: string;
  leadSourceTag: string;
  createdAt: string;
}

export function getPortalToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function getPortalUser(): PortalUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as PortalUser) : null;
  } catch {
    return null;
  }
}

export function setPortalSession(token: string, user: PortalUser) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearPortalSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function portalApi<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getPortalToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const isProdSite =
    typeof window !== "undefined" &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname);
  const pointsToLocalhost =
    API_URL.includes("127.0.0.1") || API_URL.includes("localhost");
  const isAuthPath = path.startsWith("/portal/auth/");

  const maxAttempts = isProdSite && !pointsToLocalhost ? 3 : isAuthPath ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
        cache: "no-store",
      });
      if (res.status === 404 && !isAuthPath) {
        return (await handleMockPortalRequest(path, options)) as T;
      }
      if ([502, 503, 504].includes(res.status) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, isProdSite ? 2500 : 1000));
        continue;
      }
      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        const isHtml = /^\s*<(!doctype|html)/i.test(text || "");
        data = {
          error: isHtml
            ? `Server encountered a temporary error (${res.status}). Please try again in a moment.`
            : (text || "").slice(0, 260) || "Server error",
        };
      }
      if (!res.ok) {
        const err: any = new Error(data.error || data.detail || `Request failed (${res.status})`);
        err.status = res.status;
        err.code = data.code;
        err.data = data;
        throw err;
      }
      return data as T;
    } catch (err: any) {
      if (err?.status && (err.status !== 404 || isAuthPath)) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, isProdSite ? 2500 : 1000));
        continue;
      }
      if (isProdSite) {
        throw new Error(
          pointsToLocalhost
            ? "Backend API URL (NEXT_PUBLIC_API_URL) is not configured in Vercel Environment Variables."
            : "Unable to reach the ProEduServ server. Please wait 20 seconds (server waking up) and try again."
        );
      }
      if (isAuthPath) {
        throw new Error(`Could not reach backend server at ${API_URL}. Please make sure the Django backend is running.`);
      }
      return (await handleMockPortalRequest(path, options)) as T;
    }
  }
  throw new Error("Unable to reach the ProEduServ server.");
}

export async function fetchCaptcha(): Promise<CaptchaChallenge> {
  return portalApi<CaptchaChallenge>(`/portal/auth/captcha?_t=${Date.now()}`);
}

export async function portalUpload(file: File): Promise<{ url: string; path?: string; name?: string }> {
  const token = getPortalToken();
  const form = new FormData();
  form.append("file", file);
  try {
    const res = await fetch(`${API_URL}/portal/school/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (res.status === 404) {
      return { url: URL.createObjectURL(file), name: file.name };
    }
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { error: text || "Upload failed" };
    }
    if (!res.ok) {
      throw new Error(data.error || `Upload failed (${res.status})`);
    }
    return data;
  } catch {
    return { url: URL.createObjectURL(file), name: file.name };
  }
}
