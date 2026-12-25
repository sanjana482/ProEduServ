export function slugifyUrlPart(val?: string | null): string {
  return String(val || "")
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type SlugableInstitution = {
  slug?: string | null;
  name?: string | null;
  city?: string | null;
  state?: string | null;
  sections?: string[] | null;
  category?: string | null;
  primary_section?: string | null;
  kind?: string | null;
};

/**
 * Ensures an institution's detail slug includes city and state at the end
 * (e.g. `anubose-institute-of-technology-khammam-telangana`) without duplicating
 * segments already present at the end of `slug`.
 */
export function buildInstitutionDetailSlug(inst: SlugableInstitution): string {
  const baseSlug = slugifyUrlPart(inst.slug || inst.name || "institution") || "institution";
  const citySlug = slugifyUrlPart(inst.city);
  const stateSlug = slugifyUrlPart(inst.state);

  let finalSlug = baseSlug;
  if (
    citySlug &&
    finalSlug !== citySlug &&
    !finalSlug.endsWith(`-${citySlug}`) &&
    !(stateSlug && finalSlug.endsWith(`-${citySlug}-${stateSlug}`))
  ) {
    finalSlug = `${finalSlug}-${citySlug}`;
  }
  if (stateSlug && finalSlug !== stateSlug && !finalSlug.endsWith(`-${stateSlug}`)) {
    finalSlug = `${finalSlug}-${stateSlug}`;
  }
  return finalSlug;
}

export function getCollegeCategoryPrefix(inst: SlugableInstitution): "engineering-college" | "management-college" {
  const cat = String(inst.category || inst.primary_section || "").toLowerCase().trim();
  if (cat === "management" || cat === "mba" || cat === "pgdm") {
    return "management-college";
  }
  if (cat === "engineering" || cat === "btech") {
    return "engineering-college";
  }
  const sections = Array.isArray(inst.sections)
    ? inst.sections.map((s) => String(s).toLowerCase().trim())
    : [];
  const hasEng = sections.some((s) => s === "engineering" || s === "eng" || s === "btech");
  const hasMgmt = sections.some((s) => s === "management" || s === "mgmt" || s === "mba" || s === "pgdm");
  if (hasMgmt && !hasEng) {
    return "management-college";
  }
  return "engineering-college";
}

export function buildCollegeDetailPath(inst: SlugableInstitution): string {
  const prefix = getCollegeCategoryPrefix(inst);
  const fullSlug = buildInstitutionDetailSlug(inst);
  return `/${prefix}/${fullSlug}`;
}

export function buildBoardingDetailPath(inst: SlugableInstitution): string {
  const fullSlug = buildInstitutionDetailSlug(inst);
  return `/boarding-school/${fullSlug}`;
}

export function buildStateListingPath(
  category: "boarding" | "engineering" | "management",
  stateSlug: string
): string {
  const s = slugifyUrlPart(stateSlug);
  if (category === "boarding") return `/boarding-school-in-${s}`;
  if (category === "engineering") return `/engineering-college-in-${s}`;
  return `/management-college-in-${s}`;
}
