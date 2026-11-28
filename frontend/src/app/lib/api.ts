import { INSTITUTIONS_DATA, type Institution } from "../data/institutions";

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";

export async function fetchInstitutionsByCategory(
  category: "boarding" | "engineering" | "management"
): Promise<Institution[]> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${API_URL}/institutions/?category=${category}&all=true`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    const results = Array.isArray(data) ? data : data.results;
    if (Array.isArray(results) && results.length > 0) {
      return results.map((item: any) => ({
        ...item,
        id: String(item.id),
        rating: Number(item.rating) || 4.5,
      }));
    }
  } catch {
    // Fallback to local data when backend is offline or during static build
  }
  return INSTITUTIONS_DATA.filter((i) => i.category === category);
}
