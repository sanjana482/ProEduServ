// Cookie-based user preference (category + state/city) — modeled on VidyaVista's vv_pref.
// Cookie name: proeduserv_pref | value: URL-encoded JSON | expiry: 1 year

export type CategoryLabel =
  | "Boarding Schools"
  | "Management (MBA)"
  | "Engineering (B.Tech)";

export type Preference = {
  category: CategoryLabel;
  /** Selected State or City name. Empty string = "All India" (not chosen yet). */
  location: string;
  kind?: "state" | "city";
};

export const COOKIE_NAME = "proeduserv_pref";
/** Fired after the cookie changes so Home, LocationModal, and Listings stay in sync */
export const PREF_EVENT = "proeduserv-pref";

const MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const DEFAULT_PREF: Preference = {
  category: "Boarding Schools",
  location: "",
};

const VALID_CATEGORIES: CategoryLabel[] = [
  "Boarding Schools",
  "Management (MBA)",
  "Engineering (B.Tech)",
];

const notify = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PREF_EVENT));
  }
};

export function readPreference(): Preference | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!raw) return null;
  try {
    const data = JSON.parse(decodeURIComponent(raw.slice(COOKIE_NAME.length + 1)));
    const category: CategoryLabel = VALID_CATEGORIES.includes(data?.category)
      ? data.category
      : "Boarding Schools";
    return {
      category,
      location: typeof data?.location === "string" ? data.location.slice(0, 60) : "",
      kind: data?.kind === "city" ? "city" : data?.kind === "state" ? "state" : undefined,
    };
  } catch {
    return null;
  }
}

export function savePreference(pref: Preference) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie =
    `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(pref))}` +
    `; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  notify();
}

export function clearPreference() {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax`;
  notify();
}
