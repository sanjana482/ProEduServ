import { API_URL } from "./api";

async function tryRefreshToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const refresh = localStorage.getItem("aq_refresh_token");
  if (!refresh) return null;
  try {
    const r = await fetch(`${API_URL}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });
    if (!r.ok) return null;
    const d = await r.json();
    if (d?.access) {
      localStorage.setItem("aq_access_token", d.access);
      return d.access;
    }
  } catch {
    // ignore
  }
  return null;
}

async function request(
  method: string,
  path: string,
  body?: any,
  opts?: { headers?: Record<string, string>; _retried?: boolean }
): Promise<{ data: any; status: number }> {
  const url = path.startsWith("http") ? path : `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
  const token = typeof window !== "undefined" ? localStorage.getItem("aq_access_token") : null;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const headers: Record<string, string> = {
    ...(opts?.headers || {}),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  } else if (isFormData) {
    delete headers["Content-Type"];
  }

  let res = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 401 && token && !opts?._retried && typeof window !== "undefined") {
    const newAccess = await tryRefreshToken();
    if (newAccess) {
      return request(method, path, body, { ...opts, _retried: true });
    }
    localStorage.removeItem("aq_access_token");
    localStorage.removeItem("aq_refresh_token");
    if (method === "GET" && !path.startsWith("/auth")) {
      return request(method, path, body, { ...opts, _retried: true });
    }
  }

  let data: any = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const err: any = new Error(data?.detail || data?.error || `HTTP ${res.status}`);
    err.response = { status: res.status, data };
    throw err;
  }

  return { data, status: res.status };
}

export const aqApi = {
  get: (path: string, opts?: any) => request("GET", path, undefined, opts),
  post: (path: string, body?: any, opts?: any) => request("POST", path, body, opts),
  patch: (path: string, body?: any, opts?: any) => request("PATCH", path, body, opts),
  put: (path: string, body?: any, opts?: any) => request("PUT", path, body, opts),
  delete: (path: string, opts?: any) => request("DELETE", path, undefined, opts),
};
