export function toTelHref(phone?: string): string {
  const raw = String(phone || "").trim();
  if (!raw) return "tel:+918828912891";
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "tel:+918828912891";
  if (raw.startsWith("+")) return `tel:+${digits}`;
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:+${digits}`;
}

export function renderLocationEditorialHtml(
  rawHtml: string,
  opts: {
    locationTitle?: string;
    stateTitle?: string;
    cityName?: string;
    isAllIndia?: boolean;
    phone?: string;
  }
): string {
  let out = String(rawHtml || "");
  if (!out.trim()) return "";

  const cleanCity = (opts.cityName || "").trim();
  const cleanState = (opts.stateTitle || "").trim();
  const cleanLoc = (opts.locationTitle || "").trim();
  const activeLoc = cleanCity || cleanLoc || cleanState || "India";
  const displayPhone = (opts.phone || "+91 88289 12891").trim();
  const telHref = toTelHref(displayPhone);

  // Adjacent pairs collapse cleanly to the active location name
  out = out
    .replace(/\{state\}\s*[,/-]?\s*\{city\}/gi, activeLoc)
    .replace(/\{city\}\s*[,/-]?\s*\{state\}/gi, activeLoc)
    .replace(/\{location\}/gi, activeLoc);

  const hasSeparateCity = /\{city\}/i.test(out);
  const hasSeparateState = /\{state\}/i.test(out);

  if (
    hasSeparateCity &&
    hasSeparateState &&
    cleanCity &&
    cleanState &&
    !opts.isAllIndia &&
    cleanCity.toLowerCase() !== cleanState.toLowerCase()
  ) {
    out = out.replace(/\{city\}/gi, cleanCity).replace(/\{state\}/gi, cleanState);
  } else {
    out = out.replace(/\{city\}/gi, activeLoc).replace(/\{state\}/gi, activeLoc);
  }

  const safeTelHtml = `<a href="${telHref}" class="pes-phone-link">${displayPhone}</a>`;
  out = out.replace(/\{phone\}/gi, safeTelHtml);
  return out;
}
