/** 950 -> "950", 1240 -> "1.2K", 15300 -> "15.3K", 250000 -> "2.5L" (Indian style) */
export function formatViews(n?: number | null): string {
  const v = Number(n || 0);
  if (v < 1000) return String(v);
  if (v < 100000) return `${(v / 1000).toFixed(v < 10000 ? 1 : 0).replace(/\.0$/, "")}K`;
  return `${(v / 100000).toFixed(1).replace(/\.0$/, "")}L`;
}
