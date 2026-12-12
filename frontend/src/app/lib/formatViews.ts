export function formatViews(count: number | null | undefined): string {
  const n = Math.max(0, Math.floor(Number(count || 0)));
  if (n >= 1_000_000) {
    const val = (n / 1_000_000).toFixed(1).replace(/\.0$/, "");
    return `${val}M`;
  }
  if (n >= 1_000) {
    const val = (n / 1_000).toFixed(1).replace(/\.0$/, "");
    return `${val}K`;
  }
  return n.toLocaleString("en-IN");
}
