import type React from "react";

export interface SectionStyle {
  visible?: boolean;
  headingColor?: string;
  subtextColor?: string;
  bgColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  badgeColor?: string;
  headingFont?: string;
  bodyFont?: string;
  fontSize?: string;
  fontWeight?: string;
}

export interface PickedInstitutionCard {
  id: string;
  rawId?: number;
  kind: "college" | "boarding_school";
  category: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  rating: number;
  reviews?: number;
  image?: string;
  badge?: string;
  description?: string;
  metric1Label?: string;
  metric1Value?: string;
  metric2Label?: string;
  metric2Value?: string;
  buttonText?: string;
  link?: string;
  logo?: string;
  established?: number | null;
  boards?: string[];
  boardingType?: string;
  gender?: string;
  feeMin?: number | null;
}

export interface FooterRowItem {
  name: string;
  slug: string;
  visible: boolean;
}

export interface FooterRowGroup {
  label: string;
  tag: string;
  visible: boolean;
  pattern: string;
  source: "auto" | "manual";
  autoKind?: "city" | "state" | "manual";
  categoryRoute?: string;
  items: FooterRowItem[];
}

export interface FooterExpandableRow {
  icon: string;
  title: string;
  subtitle: string;
  visible: boolean;
  defaultOpen: boolean;
  groups: FooterRowGroup[];
}

export interface CounsellingModalField {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
  visible: boolean;
  type: "text" | "tel" | "email" | "select" | "textarea" | "city_select";
  options?: string[];
  errorMessage?: string;
}

export interface CookieCategoryConfig {
  key: string;
  title: string;
  description: string;
  locked: boolean;
  defaultOn: boolean;
}

export interface ExamExplorerItem {
  code: string;
  name: string;
  tab: string;
  conductedBy: string;
  acceptedBy: string;
  subjects: string;
  eligibility: string;
  count: string;
  auto: boolean;
  color: string;
  colorTo?: string;
  links: { text: string; url: string }[];
  visible: boolean;
}

export interface ExamExplorerCategory {
  key: string;
  label: string;
  headingText: string;
  headingHighlight: string;
  subtext: string;
  tabs: string[];
  detailLabels: {
    acceptedBy: string;
    subjects: string;
    eligibility: string;
    countSuffix: string;
  };
  exams: ExamExplorerItem[];
}

export interface MasterLocationItem {
  city: string;
  state: string;
  slug: string;
  image: string;
  showIn: string[];
  showOn: string[];
  featured: boolean;
  order: number;
  count: string;
  auto: boolean;
  active: boolean;
}

export interface InfoPageContent {
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  body: string;
  highlights: { label: string; value: string }[];
  ctaText?: string;
  ctaLink?: string;
}

export interface HomepageCmsData {
  navbar: {
    logo: string;
    items: {
      label: string;
      link: string;
      visible: boolean;
      children?: { icon: string; title: string; subtitle: string; link: string }[];
    }[];
    ctaText: string;
    ctaLink: string;
    style: SectionStyle;
  };
  mobileNav: {
    visible?: boolean;
    items: { label: string; icon: string; link: string }[];
    style: SectionStyle;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    locationLabel: string;
    locations: string[];
    image: string;
    tourCard: { title: string; subtitle: string };
    floatingBadges: { icon: string; title: string; subtitle: string; visible?: boolean }[];
    style: SectionStyle;
  };
  heroStats: {
    visible?: boolean;
    items: { label: string; value: string; auto: boolean; key?: string; note?: string }[];
    style: SectionStyle;
  };
  sectors: {
    label: string;
    heading: string;
    subtext: string;
    cards: {
      number: string;
      title: string;
      tags: string[];
      description: string;
      chips: { icon: string; text: string }[];
      buttonText: string;
      link: string;
    }[];
    style: SectionStyle;
  };
  states: {
    label: string;
    heading: string;
    subtext: string;
    items: {
      name: string;
      count: string;
      auto: boolean;
      cities: string;
      slug: string;
      image: string;
    }[];
    buttonText: string;
    buttonLink: string;
    style: SectionStyle;
  };
  featured: {
    label: string;
    heading: string;
    badge: string;
    mode: "auto" | "manual";
    /** size of the cards in the listing-page Featured strip */
    cardSize: "normal" | "compact";
    items: PickedInstitutionCard[];
    style: SectionStyle;
  };
  institutionCta: {
    icon: string;
    tag: string;
    heading: string;
    description: string;
    button1: { text: string; link: string };
    button2: { text: string; link: string };
    style: SectionStyle;
  };
  howItWorks: {
    label: string;
    heading: string;
    subtext: string;
    steps: {
      stepLabel: string;
      icon: string;
      title: string;
      description: string;
      chip: string;
    }[];
    style: SectionStyle;
  };
  recommended: {
    label: string;
    heading: string;
    subtext: string;
    buttonText: string;
    buttonLink: string;
    mode: "auto" | "manual";
    items: PickedInstitutionCard[];
    style: SectionStyle;
  };
  blog: {
    label: string;
    heading: string;
    linkText: string;
    link: string;
    mode: "auto" | "manual";
    postSlugs: string[];
    style: SectionStyle;
  };
  branchExplorer: {
    label: string;
    heading: string;
    subtext: string;
    buttonText: string;
    buttonLink: string;
    tabs: string[];
    branches: {
      name: string;
      tab: string;
      trending: boolean;
      count: string;
      auto: boolean;
      avgCtc: string;
      link: string;
    }[];
    style: SectionStyle;
  };
  feesPlanner: {
    label: string;
    heading: string;
    subtext: string;
    totalToggleLabel: string;
    perYearToggleLabel: string;
    helperText: string;
    slider: { min: number; max: number; step: number; default: number };
    bands: {
      label: string;
      count: string;
      auto: boolean;
      note: string;
      popular: boolean;
      link: string;
    }[];
    disclaimer: string;
    style: SectionStyle;
  };
  exams: {
    label: string;
    heading: string;
    subtext: string;
    tabs: string[];
    items: {
      code: string;
      name: string;
      level: string;
      conductedBy: string;
      acceptedBy: string;
      subjects: string;
      eligibility: string;
      count: string;
      auto: boolean;
      links: { text: string; url: string }[];
    }[];
    style: SectionStyle;
  };
  highestRated: {
    label: string;
    heading: string;
    ratingBadge: string;
    mode: "auto" | "manual";
    items: PickedInstitutionCard[];
    limit: number;
    style: SectionStyle;
  };
  counsellingCta: {
    label: string;
    heading: string;
    description: string;
    button1: { text: string; link: string };
    button2: { text: string; link: string };
    style: SectionStyle;
  };
  faq: {
    label: string;
    heading: string;
    subtext: string;
    items: { question: string; answer: string }[];
    style: SectionStyle;
  };
  footer: {
    logo: string;
    description: string;
    helpline: string;
    email: string;
    badges: { icon: string; text: string }[];
    rows: FooterExpandableRow[];
    columns: { title: string; links: { label: string; url: string }[] }[];
    bottomBar: {
      copyright: string;
      backToTop: string;
      cookieSettingsLabel: string;
    };
    copyright: string;
    disclaimer: string;
    bottomBadges: { icon: string; text: string }[];
    style: SectionStyle;
  };
  counsellingModal: {
    badge: { text: string; icon: string; visible: boolean };
    title: string;
    subtitle: string;
    colors: [string, string];
    fields: CounsellingModalField[];
    defaultCategory: string;
    buttonText: string;
    buttonColor: string;
    privacyNote: string;
    privacyLink: string;
    consentText: string;
    success: { title: string; message: string; autoCloseSeconds: number };
    errorMessage: string;
    notifyEmail: string;
    whatsappNumber: string;
    saveToEnquiries: boolean;
    honeypotEnabled: boolean;
    duplicateWarning: boolean;
    leadSource: boolean;
    autoOpenSeconds: number;
  };
  cookieBanner: {
    enabled: boolean;
    icon: string;
    title: string;
    description: string;
    buttons: { acceptAll: string; essentialOnly: string; customize: string };
    closeButton: { visible: boolean; onCloseAction: "essential" | "ask_later" };
    privacyText: string;
    privacyLink: string;
    position: "bottom-left" | "bottom-center" | "bottom-right";
    reappearDays: number;
    categories: CookieCategoryConfig[];
    colors: { bg: string; text: string; button: string; buttonText: string; secondaryButton: string };
  };
  examExplorer: {
    categories: ExamExplorerCategory[];
  };
  locations: MasterLocationItem[];
  seo: {
    title: string;
    description: string;
    keywords: string[];
    ogImage: string;
    twitterImage: string;
  };
  listingCta: {
    badge: string;
    heading: string;
    description: string;
    buttonText: string;
    namePlaceholder: string;
    phonePlaceholder: string;
    emailPlaceholder: string;
    style: SectionStyle;
  };
  loginPage: {
    badge: string;
    heading: string;
    subtitle: string;
    parentLabel: string;
    schoolLabel: string;
    style: SectionStyle;
  };
  aboveFooter: {
    visible: boolean;
    placement: "homepage" | "all";
    title: string;
    htmlContent: string;
    style: SectionStyle;
  };
  // PES_LISTING_EDITORIAL_AND_HELPLINES_V14
  categoryHelplines: {
    boarding: { label: string; phone: string; callButtonText: string };
    engineering: { label: string; phone: string; callButtonText: string };
    management: { label: string; phone: string; callButtonText: string };
  };
  listingEditorial: {
    introEnabled: boolean;
    introDefaultExpanded: boolean;
    introByCategory: {
      boarding: string;
      engineering: string;
      management: string;
    };
    highlightsBelowEnabled: boolean;
    highlightsBelowByCategory: {
      boarding: string;
      engineering: string;
      management: string;
    };
  };
  infoPages: Record<string, InfoPageContent>;
  // PES_PROFILE_ADVISORY_CMS_V18
  profileAdvisory: ProfileAdvisoryCms;
}

export interface AdvisoryProfileConfig {
  brandTag: string;
  counsellorName: string;
  counsellorRole: string;
  counsellorPhoto: string;
  onlineStatus: string;
  showOnlineDot: boolean;
  stat1Value: string;
  stat1Label: string;
  stat2Value: string;
  stat2Label: string;
  bullets: string[];
  formTitle: string;
  formSubtitle: string;
  ctaText: string;
  nameLabel: string;
  mobileLabel: string;
  cityLabel: string;
  levelLabel: string;
  cityPlaceholder: string;
  privacyText: string;
  helplinePhone: string;
  selectOptions: string[];
}

export interface ProfileAdvisoryCms {
  enabled: boolean;
  profileDisclaimer?: string;
  defaultProfile: AdvisoryProfileConfig;
  byCategory: {
    boarding: Partial<AdvisoryProfileConfig>;
    engineering: Partial<AdvisoryProfileConfig>;
    management: Partial<AdvisoryProfileConfig>;
  };
  byState: Record<string, Partial<AdvisoryProfileConfig>>;
}

export const DEFAULT_PROFILE_ADVISORY: ProfileAdvisoryCms = {
  enabled: true,
  profileDisclaimer:
    "Disclaimer: ProEduServ is an independent educational discovery and counselling platform. All rankings, seat matrices, fee structures, facilities, and admission timelines are indicative and sourced from institutional disclosures, public records, and statutory bodies (AISHE/NIRF/CBSE/ICSE/IB). Prospective students and parents are advised to verify final fees, eligibility, and seat availability directly with the institution's official admissions office.",
  defaultProfile: {
    brandTag: "ProEduServ | Advisory",
    counsellorName: "Ananya Sharma",
    counsellorRole: "Lead School Advisor",
    counsellorPhoto: "",
    onlineStatus: "Online Now",
    showOnlineDot: true,
    stat1Value: "2,500+",
    stat1Label: "Parents Guided",
    stat2Value: "4.8",
    stat2Label: "Rating",
    bullets: [
      "Personalized campus shortlist",
      "Verified fee & seat details",
      "Fast admission support",
    ],
    formTitle: "Get Free Admission Guidance",
    formSubtitle: "Connect with our expert to find the best-fit campus.",
    ctaText: "Request Free Callback",
    nameLabel: "Parent Name",
    mobileLabel: "Mobile Number",
    cityLabel: "City / Locality",
    levelLabel: "Class",
    cityPlaceholder: "e.g., Bangalore, Dehradun",
    privacyText: "Your details are 100% confidential. By submitting you agree to the",
    helplinePhone: "",
    selectOptions: [
      "Nursery / KG",
      "Class 1 - Class 3",
      "Class 4 - Class 5",
      "Class 6 - Class 8",
      "Class 9 - Class 10",
      "Class 11 - Class 12",
    ],
  },
  byCategory: {
    boarding: {
      counsellorName: "Ananya Sharma",
      counsellorRole: "Lead Boarding School Advisor",
      stat1Value: "2,500+",
      stat1Label: "Parents Guided",
      stat2Value: "4.8",
      stat2Label: "Rating",
      bullets: [
        "Personalized school shortlist",
        "Verified fee & seat details",
        "Fast admission support",
      ],
      formTitle: "Get Free Admission Guidance",
      formSubtitle: "Connect with our expert to find the best-fit boarding school for your child.",
      ctaText: "Request Free Callback",
      nameLabel: "Parent Name",
      levelLabel: "Class",
      cityPlaceholder: "e.g., Dehradun, Bangalore",
      selectOptions: [
        "Nursery / KG",
        "Class 1 - Class 3",
        "Class 4 - Class 5",
        "Class 6 - Class 8",
        "Class 9 - Class 10",
        "Class 11 - Class 12",
      ],
    },
    engineering: {
      counsellorName: "Rohan Deshmukh",
      counsellorRole: "Senior Engineering Admissions Advisor",
      stat1Value: "3,200+",
      stat1Label: "Aspirants Guided",
      stat2Value: "4.9",
      stat2Label: "Rating",
      bullets: [
        "JEE / State CET cutoff matching",
        "Verified B.Tech fee & ROI breakdown",
        "Direct college shortlist support",
      ],
      formTitle: "Get Free Engineering Guidance",
      formSubtitle: "Connect with our B.Tech expert for rank cutoffs, branches, and verified fee details.",
      ctaText: "Request Free Callback",
      nameLabel: "Student / Parent Name",
      levelLabel: "Course",
      cityPlaceholder: "e.g., Pune, Bengaluru",
      selectOptions: [
        "B.Tech / B.E.",
        "M.Tech / M.E.",
        "Diploma / Polytechnic",
        "BCA / MCA",
        "B.Sc / M.Sc",
        "Other Degree / Program",
      ],
    },
    management: {
      counsellorName: "Meera Nair",
      counsellorRole: "Lead MBA / PGDM Admissions Advisor",
      stat1Value: "1,800+",
      stat1Label: "MBA Admits Guided",
      stat2Value: "4.8",
      stat2Label: "Rating",
      bullets: [
        "CAT / XAT / SNAP score shortlisting",
        "Verified placement & ROI audit",
        "Scholarship & GD-PI support",
      ],
      formTitle: "Get Free MBA / PGDM Guidance",
      formSubtitle: "Connect with our management expert to compare top B-Schools, fees, and packages.",
      ctaText: "Request Free Callback",
      nameLabel: "Student Name",
      levelLabel: "Course",
      cityPlaceholder: "e.g., Mumbai, Delhi NCR",
      selectOptions: [
        "MBA / PGDM",
        "Executive MBA",
        "BBA / BMS",
        "B.Com / M.Com",
        "Other Management Program",
      ],
    },
  },
  byState: {},
};

function mergePartialAdvisory(
  base: AdvisoryProfileConfig,
  ov?: Partial<AdvisoryProfileConfig> | null
): AdvisoryProfileConfig {
  if (!ov || typeof ov !== "object") return base;
  const out: AdvisoryProfileConfig = { ...base };
  (Object.keys(ov) as Array<keyof AdvisoryProfileConfig>).forEach((k) => {
    const val = ov[k];
    if (val === undefined || val === null) return;
    if (typeof val === "string") {
      if (val.trim() !== "") (out as any)[k] = val;
    } else if (Array.isArray(val)) {
      const cleaned = val.map((x) => String(x || "").trim()).filter(Boolean);
      if (cleaned.length > 0) (out as any)[k] = cleaned;
    } else {
      (out as any)[k] = val;
    }
  });
  return out;
}

export function resolveProfileAdvisory(
  cms: HomepageCmsData,
  category: "boarding" | "engineering" | "management",
  state?: string | null
): AdvisoryProfileConfig {
  const pa = cms?.profileAdvisory;
  const baseDefault = DEFAULT_PROFILE_ADVISORY.defaultProfile;
  const baseCat = DEFAULT_PROFILE_ADVISORY.byCategory?.[category] || {};
  let res = mergePartialAdvisory(baseDefault, baseCat);

  const pickDiff = (
    obj: Partial<AdvisoryProfileConfig> | undefined,
    ref: Partial<AdvisoryProfileConfig>
  ): Partial<AdvisoryProfileConfig> => {
    if (!obj || typeof obj !== "object") return {};
    const diff: Partial<AdvisoryProfileConfig> = {};
    (Object.keys(obj) as Array<keyof AdvisoryProfileConfig>).forEach((k) => {
      const v = obj[k];
      const r = ref[k];
      if (JSON.stringify(v) !== JSON.stringify(r)) {
        (diff as any)[k] = v;
      }
    });
    return diff;
  };

  if (pa?.defaultProfile) {
    res = mergePartialAdvisory(res, pickDiff(pa.defaultProfile, baseDefault));
  }
  if (pa?.byCategory?.[category]) {
    res = mergePartialAdvisory(res, pickDiff(pa.byCategory[category], baseCat));
  }

  const rawState = String(state || "").trim().toLowerCase();
  if (rawState && pa?.byState && typeof pa.byState === "object") {
    const entries = Object.entries(pa.byState);
    // First apply generic "all::State" or bare "State" override
    for (const [k, ov] of entries) {
      const kl = k.trim().toLowerCase();
      if (kl === rawState || kl === `all::${rawState}`) {
        res = mergePartialAdvisory(res, ov);
      }
    }
    // Highest priority: category + state override ("boarding::uttarakhand", etc.)
    for (const [k, ov] of entries) {
      const kl = k.trim().toLowerCase();
      if (kl === `${category}::${rawState}`) {
        res = mergePartialAdvisory(res, ov);
      }
    }
  }
  return res;
}

// PES_BOARDING_EXPLORER_AND_ABOVE_FOOTER_V13
export const BOARDING_EXPLORER_FOOTER_COLUMN = {
  title: "Explore Boarding Schools By",
  links: [
    { label: "State Wise CBSE Boarding Schools", url: "/affilated/cbse/state" },
    { label: "City Wise CBSE Boarding Schools", url: "/affilated/cbse/city" },
    { label: "State Wise IB Boarding Schools", url: "/affilated/ib/state" },
    { label: "City Wise IB Boarding Schools", url: "/affilated/ib/city" },
    { label: "State Wise ICSE Boarding Schools", url: "/affilated/icse/state" },
    { label: "City Wise ICSE Boarding Schools", url: "/affilated/icse/city" },
    { label: "State Wise IGCSE Boarding Schools", url: "/affilated/igcse/state" },
    { label: "City Wise IGCSE Boarding Schools", url: "/affilated/igcse/city" },
    { label: "State Wise State Board Boarding Schools", url: "/affilated/state-board/state" },
    { label: "City Wise State Board Boarding Schools", url: "/affilated/state-board/city" },
  ],
};

export const DEFAULT_CATEGORY_HELPLINES = {
  boarding: { label: "Boarding School Admission Helpline", phone: "+91 88289 12891", callButtonText: "Call Admission Desk" },
  engineering: { label: "Engineering Admission Helpline", phone: "+91 88289 12891", callButtonText: "Call Engineering Desk" },
  management: { label: "MBA / PGDM Admission Helpline", phone: "+91 88289 12891", callButtonText: "Call MBA Desk" },
};

export const DEFAULT_LISTING_INTRO_HTML = {
  boarding: "<h2>Explore, Learn, and Shine: A Guide to Best Schools in {state}</h2>\n<p>Seeking knowledge, a path to explore? {state}'s Best boarding schools, unlock wisdom's door. Diverse subjects, ignite your inner light, Shape your tomorrow, future shining bright.</p>\n\n<h3>Unlocking Brilliance: Best {state} Boarding Schools</h3>\n<p>Explore beyond textbooks; ignite your mind, {state}'s Best boarding schools, diverse options you'll find. From classic subjects to fields yet to bloom, Shape your future, in a nurturing room.</p>\n\n<h3>Beyond the Classroom Walls: A Journey of Holistic Development at {state}’s Best Boarding Schools</h3>\n<p>Go beyond the classroom, boundaries transcend, For Best Boarding schools in {state} recommend. Holistic development, a journey without end, Intellectual growth, with emotions in tune, they blend. Social bonds blossoming, under the midday moon.</p>\n\n<h3>Beyond Borders, Beyond Friendships: A Global Learning Journey at {state}’s Best Boarding Schools</h3>\n<p>Best Boarding schools in {state}, where perspectives shine. Global classrooms, where friendships take flight, Understanding blossoms, bathed in global light.</p>\n\n<h3>Beyond the Rankings: Unlocking Your Potential at {state}’s Best Boarding Schools</h3>\n<p>Best Boarding schools in {state}, the key. Faculty's expertise, the environment's key, Extracurricular offerings, a network so grand, Seek guidance from mentors, a helping hand.</p>\n\n<h3>Beyond the Checklist: A Strategic Guide to {state}’s Best Boarding Schools</h3>\n<p>Best Boarding schools in {state}, you'll find. Admission requirements, carefully unwind, Prepare for exams, applications complete, submit on time. Avoid any defeat, let your future climb.</p>\n\n<h3>Beyond the Application: ProEduServ Empowers Your Admissions Success at {state}’s Best Boarding Schools</h3>\n<p>Best Boarding schools in {state} put you to the test. ProEduServ.com guides you, with knowledge to invest, from exploration to the final embrace, we suggest. We support your journey, finding your rightful place.</p>",
  engineering: "<h2>Engineering Colleges in {state} for 2027-28: When Worry Meets Responsibility at the Admission Crossroads</h2>\n<p>Let’s be honest. If you are reading this, your dining table has probably turned into an admission war room. Prospectuses stacked in one corner. Fee sheets filled with question marks. Your child scrolling quietly, acting calm. You are holding it together, but the worry hums. Engineering Colleges in {state} promise opportunity, yes, but choosing between Engineering Colleges in {state} for 2027-28 Session or even specific B.Tech Colleges in {state} brings decisions that feel heavy and permanent.</p>\n<p>Here’s the thing… let’s slow this down. You don’t need to solve everything today. You just need clarity. And clarity arrives when parents view Engineering Colleges in {state} the way experienced families do not through fear, but through understanding how Engineering Colleges in {state} actually shape growth, confidence, and direction.</p>\n\n<h3>Decoding the Real Quality of Engineering Colleges in {state} for 2027-28 Session</h3>\n<p>Every website screams about rankings. It’s a confusing alphabet soup of NIRF, NAAC and NBA. Here’s the thing, they all matter, but they are not report cards. They are tools for judging Engineering Colleges in {state}. Your job is to know which tool to use.</p>\n<p>Let’s simplify it. NIRF offers a broad-strokes comparison of B.Tech colleges in {state}. Use it to create a shortlist, then look closer. NBA accreditation is the critical gold standard for the engineering program itself at any Engineering College in {state}. It looks at the nitty-gritty, Are the labs updated? Do the teachers know their stuff? When you see NBA accreditation for your child’s chosen branch at a B.Tech college in {state}, it’s a solid thumbs-up. NAAC grading is a health check for the entire college ecosystem, signaling a well-managed institution among Engineering Colleges in {state}.</p>\n<p>So, what’s the human way to use this? Look for a consistent story across all metrics for your shortlisted B.Tech colleges in {state} for 2027-28 Session. But once you have narrowed your list, ignore the tiny differences in rank. The real difference between Engineering Colleges in {state} is not on paper. It’s in the campus culture, the faculty approachability and the daily environment. Choosing between B.Tech colleges in {state} means looking past the data to find the right home.</p>\n\n<h3>ProEduServ.com: Your Personalized Bridge to Engineering Colleges in {state} for 2027-28 Session</h3>\n<p>We know this is complex. The sheer volume of applications, the pressure of the CET scores and the tactical complexity of the CAP rounds for Engineering Colleges in {state} can feel like a second job.</p>\n<p>That’s precisely why ProEduServ.com exists. We are not a generic counseling service. We are a team of senior admissions experts specializing solely in the Engineering Colleges in {state} admissions landscape. We believe in providing personalized, deeply supportive guidance. We take your child's profile (scores, personality, budget and branch interest) and use our deep, updated knowledge of every college’s real-world status beyond the marketing to create a bespoke shortlist. Our service simplifies the entire process: personalized counseling, optimized college shortlisting and stress-free CAP round strategy. We remove the guesswork and anxiety from your family, allowing you to focus on your child’s emotional well-being while we ensure the best possible academic outcome. It’s genuine help from someone who truly understands the {state} system.</p>",
  management: '<h2>Management Colleges in {state} for 2027-28 Session: A Parent’s Complete Guide to the Perfect MBA Choice</h2>\n<p>Choosing from Management Colleges in {state} for your child can feel like walking through a maze. Let’s be honest, Management Colleges in {state} come with endless options, cities and MBA formats and that’s where most parents get stuck, will my child grow academically, socially and professionally in the right Management Colleges in {state} for 2027-28 Session? Take a deep breath. We have helped hundreds of families shortlist Management Colleges in {state}, and here’s the thing, we can simplify it. In this Page, We will break down student life in Management Colleges in {state}, how the city around these Management Colleges in {state} shapes careers and why technology-driven learning defines today’s Management Colleges in {state} MBA experience.</p>\n\n<h3>A Day in the Life at Management Colleges in {state}</h3>\n<p>Let’s be honest, whenever We guide families considering Management Colleges in {state}, parents often ask, “But what does a typical day really look like inside these MBA/PGDM Colleges in {state}?” They want to imagine their child’s life at a top Management College in {state}, the friendships, the pressure, the routine, the laughter, the growth they will find at MBA/PGDM Colleges in {state}.</p>\n<p>The confusing part is, a good management program at any of the leading Management Colleges in {state} is a transformative, two-year pressure cooker designed to forge professional maturity. It\'s an intense experience at any of the best MBA/PGDM Colleges in {state}.</p>\n\n<h3>The Daily Grind: From Classroom Buzz to Hostel Bonds in Management Colleges in {state}</h3>\n<p>Most days start early in the environment of Management Colleges in {state}. Hostels buzz with rushed students grabbing breakfast before classes, which usually begin by 8:30 or 9:00 AM at most MBA/PGDM Colleges in {state}.</p>\n<ul class="af-chk">\n  <li><strong>Classroom Energy:</strong> Management classrooms at Management Colleges in {state} are anything but quiet lectures. Professors push for group discussions, case-solving and short presentations in these MBA/PGDM Colleges in {state}. Students argue politely, challenge each other and discover new interests unexpectedly. That atmosphere, where a shy student raising their hand for the first time gets an applause is the supportive environment you want from an MBA/PGDM College in {state}.</li>\n  <li><strong>The Busy Afternoon:</strong> Afternoons at Management Colleges in {state} are a frantic juggle. Students manage group projects, research work and club activities. Coordinating five minds for a project is not easy, it’s frustrating, chaotic and completely essential. These experiences teach responsibility, compromise and project management under pressure, a core feature of life at any good Management College in {state}.</li>\n  <li><strong>Hostel Friendships:</strong> This is where lifelong memories are made. Evenings are filled with chai sessions, discussing dreams and helping each other through assignment stress. Hostels at Management Colleges in {state} are independent living boot camps, your child learns to manage budgeting, laundry and time, sometimes clumsily, but always with progress.</li>\n</ul>\n\n<h3>How ProEduServ.com Supports Parents and Students in {state}</h3>\n<p>This is where most parents get stuck, sorting through endless Management Colleges in {state}, specializations and cities. Here’s the thing, ProEduServ.com steps in as a trusted guide for families exploring Management Colleges in {state}. With ProEduServ.com, families choose Management Colleges in {state} confidently, knowing their child will grow, learn and succeed professionally. Contact ProEduServ.com on {phone}</p>',
};

export const DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML = {
  boarding: '<h2>Best Boarding Schools in {state} for 2027-28 Session : Fees, Admission, Reviews &amp; Contact No</h2>\n\n<h3>Why Choose Boarding Schools in {state}?</h3>\n<p>For many parents, the decision to send their child to a boarding school in {state} can be a complex one. However, boarding schools in {state} offer a unique and enriching educational experience that fosters academic excellence, personal growth, and holistic development.</p>\n<p>Imagine your child blossoming in a vibrant learning environment. Boarding schools in {state} offer a unique chance for that to happen. These {state} based boarding schools are known for their academic muscle – think rigorous classes with small student-to-teacher ratios, led by passionate educators. But it\'s not all about textbooks. {state} Boarding schools provide a secure environment with around-the-clock supervision, giving you peace of mind. The structured schedule not only promotes stability but also helps your child develop valuable time-management skills. And let\'s not forget the rich tapestry of {state} boarding students.</p>\n\n<h3>Demystifying the Maze: Admission Age at {state}\'s Boarding Schools</h3>\n<p>Choosing a boarding school in {state} is a significant decision for parents and students alike. Unlike a uniform age for entry, the admission age at {state}\'s boarding schools varies significantly. Here\'s a breakdown of the general framework:</p>\n<ul class="af-chk">\n  <li><strong>Minimum Age:</strong> While there\'s no set minimum age across all {state} boarding schools, most institutions accept students from the age of 7 years onwards. This aligns with the starting age for primary education in India.</li>\n  <li><strong>Specific Grade Levels:</strong> The admission age is often linked to the specific grade level the student is applying for. For instance, a school might accept students into Grade 6 only if they turn 11 by a specific date.</li>\n  <li><strong>Individual School Policies:</strong> Ultimately, each {state} boarding school has its own age criteria, which can be found on their official website or by contacting the admissions department directly.</li>\n</ul>\n\n<h3>Navigating the Cost of Best Boarding Schools in {state}: A Fee Breakdown</h3>\n<p>Choosing a {state} boarding school for your child is a significant decision, and understanding the financial implications is crucial. The fee structure of boarding schools in {state} varies considerably depending on several factors, including:</p>\n<div class="af-grid">\n  <div class="af-box">\n    <h3>Location</h3>\n    <p>Urban {state} boarding schools, particularly those in cities, generally command higher fees compared to their counterparts in smaller towns. This is often due to factors like higher operational costs and land prices.</p>\n  </div>\n  <div class="af-box">\n    <h3>Board Affiliation</h3>\n    <p>{state} boarding Schools affiliated with international boards like IB and Cambridge typically have higher fees compared to national boards like CBSE and state boards. This difference reflects the additional resources and curriculum associated with international education.</p>\n  </div>\n  <div class="af-box">\n    <h3>Facilities &amp; Amenities</h3>\n    <p>{state} boarding Schools offering extensive facilities like state-of-the-art infrastructure, specialized sports academies, or personalized learning programs may have higher fees to cover the associated costs.</p>\n  </div>\n</div>\n<p>Here\'s a general overview of the fee structure of {state} you can expect:</p>\n<ul class="af-chk">\n  <li><strong>Fees Range at Boarding Schools in {state}:</strong> Fees can range anywhere from ₹1 lakh to ₹13.5 lakh annually.</li>\n  <li><strong>Fees Breakdown at Boarding Schools in {state}:</strong> Typically, fees encompass tuition, boarding charges, meals, laundry, and other miscellaneous expenses.</li>\n  <li><strong>Additional Costs at Boarding Schools in {state}:</strong> Some schools might have separate charges for activities, transportation, uniforms, and entrance exams.</li>\n</ul>\n\n<h3>Admission Process for Best Boarding Schools in {state}</h3>\n<p>The admission process for boarding schools in {state} can vary depending on the specific school. However, some general steps are typically involved:</p>\n<ul class="af-chk">\n  <li><strong>Research and shortlist schools:</strong> Begin by researching and short listing {state} boarding schools that align with your academic interests, extracurricular preferences, and budget.</li>\n  <li><strong>Review admission requirements:</strong> Carefully review the admission requirements of your shortlisted boarding schools in {state}, including entrance exams, academic transcripts, application forms, and deadlines.</li>\n  <li><strong>Prepare for entrance exams:</strong> If required, prepare for any entrance exams mandated by the {state} Boarding schools you are applying to.</li>\n  <li><strong>Submit applications:</strong> Complete and submit the application forms well before the deadlines set by each boarding school in {state}.</li>\n  <li><strong>Interviews and selection:</strong> Some {state} based Boarding schools may conduct interviews as part of the selection process.</li>\n</ul>\n\n<h3>Choosing the Right Boarding School in {state}: A Guide for Success!</h3>\n<p>Choosing the right {state} boarding school is a crucial decision that can significantly impact your academic journey and personal development. ProEduServ.com offers the following guidance to ensure you make an informed decision:</p>\n<ul class="af-chk">\n  <li><strong>Explore individual {state} boarding school websites:</strong> Each {state} boarding school website provides detailed information about its academic programs, extracurricular activities, facilities, and admission process.</li>\n  <li><strong>Attend {state} boarding school fairs and open houses:</strong> These events offer valuable opportunities to interact with {state} boarding school representatives, current students, and alumni.</li>\n  <li><strong>Consider factors beyond rankings of Boarding Schools in {state}:</strong> While rankings offer a general perspective, consider aspects like {state} boarding school environment, faculty expertise, extracurricular offerings, and alumni network that resonate with your individual needs and aspirations.</li>\n  <li><strong>Seek guidance from counselors or mentors:</strong> Their experience and insights can be invaluable in navigating the {state} boarding school selection process.</li>\n</ul>\n\n<div class="af-closing">\n  <h2>ProEduServ.com: Your Partner in Finding the Perfect Boarding School in {state}!</h2>\n  <p>ProEduServ.com understands that choosing the right {state} boarding school can be a daunting task. We are here to guide and support you throughout the process, from exploring your options to securing admission to your dream boarding school in {state}.</p>\n  <p><strong>Here\'s how ProEduServ.com can assist you in taking admission at best boarding schools in {state}:</strong></p>\n  <p>• <strong>Understanding your options:</strong> We provide comprehensive information about various boarding schools in {state}, including their academic programs, facilities, admission processes, and unique offerings.<br/>\n  • <strong>Personalized guidance:</strong> We offer personalized advice and admission support for Boarding Schools in {state} based on your individual needs, academic profile, and aspirations.<br/>\n  • <strong>Application support:</strong> We assist you with completing application forms, ensuring accuracy and meeting deadlines of Boarding Schools in {state}.</p>\n  <p><strong>Remember, the final decision regarding your education rests with you. ProEduServ.com empowers you to make an informed choice by providing the necessary guidance and support throughout your {state} boarding school selection journey. Call us on {phone}</strong></p>\n</div>',
  engineering: '<h2>Top Engineering Colleges in {state} for 2027-28: Fees, Admission, Reviews &amp; Contact No</h2>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: Understanding the Real Cost Beyond Tuition Fees</h3>\n<p>Let’s be honest. This is where most parents get stuck. The fee shown online for Engineering Colleges in {state} looks manageable. Then reality steps in with extra bills tied to Engineering Colleges in {state}.</p>\n<p>When evaluating Engineering Colleges in {state} or comparing B.Tech Colleges in {state} for 2027-28 Session, always build the full cost picture. Tuition acts as the headline number. The real story inside Engineering Colleges in {state} includes:</p>\n<ul class="af-chk">\n  <li>Hostel and mess charges at Engineering Colleges in {state} that rise every year</li>\n  <li>Books, laptops, software licenses and project materials required by B.Tech Colleges in {state}</li>\n  <li>Daily travel, printing, certifications and exam fees linked to Engineering Colleges in {state}</li>\n  <li>Small but constant expenses across Engineering Colleges in {state} that quietly stack up</li>\n</ul>\n<p>Here’s the thing… families who plan yearly, not semester by semester, handle Engineering Colleges in {state} with far less stress. Create a simple annual budget for Engineering Colleges in {state} for 2027-28 Session. Add a buffer. That’s not pessimism. That’s preparation. The confusing part is peace of mind.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: Scholarships, Concessions and Missed Opportunities Parents Regret</h3>\n<p>Let’s be honest. Every year, We meet parents who say, “We didn’t know this scholarship existed.”</p>\n<p>This is where most parents get stuck. They look at one option and stop. Look wider when reviewing Engineering Colleges in {state} for 2027-28 Session. Combine sources across Engineering Colleges in {state}:</p>\n<ul class="af-chk">\n  <li>{state} state and central government scholarships linked to Engineering Colleges in {state}</li>\n  <li>Merit-based awards offered by Engineering Colleges in {state}</li>\n  <li>Minority, caste-based and income-linked schemes used by B.Tech Colleges in {state}</li>\n  <li>Corporate and NGO-funded grants connected to Engineering Colleges in {state}</li>\n</ul>\n<p>The confusing part is timing. Deadlines matter. Documents matter. One missed form while dealing with Engineering Colleges in {state} can cost lakhs over four years.</p>\n<p>Here’s the thing… ask colleges directly about installment plans or fee flexibility in Engineering Colleges in {state} for 2027-28 Session. Some Engineering Colleges in {state} offer solutions quietly to families who speak up respectfully. Silence rarely helps when navigating B.Tech Colleges in {state}.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: Education Loans Without the Fear Factor</h3>\n<p>Let’s be honest, education loans scare parents more than entrance exams. This is where most parents get stuck. When considering loans for Engineering Colleges in {state}, don’t compare interest rates alone. Look deeper into how Engineering Colleges in {state} align with loan terms:</p>\n<ul class="af-chk">\n  <li>Moratorium periods that cover study years in Engineering Colleges in {state}</li>\n  <li>Clear repayment start timelines after graduation from B.Tech Colleges in {state}</li>\n  <li>Options for partial or early repayment linked to Engineering Colleges in {state}</li>\n  <li>Whether Engineering Colleges in {state} assist with bank documentation</li>\n</ul>\n<p>Here’s the thing… some Engineering Colleges in {state} actively guide parents through loan processing because they understand the system. That support tied to Engineering Colleges in {state} saves time, energy and nerves.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: ROI Thinking That Protects Your Child’s Future</h3>\n<p>Let’s be honest. Lower fees don’t always signal smarter choices. Higher fees don’t guarantee quality either, especially when parents compare Engineering Colleges in {state} or scan through B.Tech Colleges in {state} for 2027-28 Session.</p>\n<p>When comparing Engineering Colleges in {state} for 2027-28 Session, shift your focus to return on investment not sticker price. Ask grounded, practical questions about Engineering Colleges in {state}:</p>\n<ul class="af-chk">\n  <li>What’s the median placement salary at Engineering Colleges in {state}, not the highest claim?</li>\n  <li>How strong are internship-to-job conversions in Engineering Colleges in {state}?</li>\n  <li>Do companies visit Engineering Colleges in {state} regularly or only once in a while?</li>\n  <li>Does the college reinvest in labs and faculty development like top B.Tech Colleges in {state}?</li>\n</ul>\n<p>Here’s the thing… sometimes a slightly higher spend at the right Engineering Colleges in {state} delivers better exposure, stronger confidence and long-term growth. The goal while choosing Engineering Colleges in {state} is not saving money today. It’s avoiding regret tomorrow.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: Hostel Life as the Unspoken Emotional Turning Point</h3>\n<p>Let’s be honest. That first hostel goodbye stays etched in a parent’s heart. For many students entering Engineering Colleges in {state}, hostel life inside Engineering Colleges in {state} becomes their first real test of independence.</p>\n<p>And yes, life in Engineering Colleges in {state} gets messy. Laundry disasters. Budget mistakes. Late nights. Homesickness. Every B.Tech College in {state} sees it.</p>\n<p>Here’s the thing… this is also where growth accelerates within Engineering Colleges in {state}. Hostels at Engineering Colleges in {state} teach lessons no classroom can: conflict resolution, time management, empathy, resilience. This is life education running parallel to academics in Engineering Colleges in {state} and shaping students across B.Tech Colleges in {state}.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: Preparing Your Child (and Yourself) for Hostel Reality</h3>\n<p>Let’s be honest. Preparation cuts panic for parents and students alike. Before hostel life starts at Engineering Colleges in {state}, focus on basics that actually matter at Engineering Colleges in {state}:</p>\n<ul class="af-chk">\n  <li>Teach simple money handling, ATM use, monthly limits early for Engineering Colleges in {state}</li>\n  <li>Encourage basic self-care skills and simple meals needed in Engineering Colleges in {state}</li>\n  <li>Set a communication rhythm that supports without suffocating students in B.Tech Colleges in {state}</li>\n  <li>Discuss safety clearly and calmly, without fear-mongering, for Engineering Colleges in {state}</li>\n</ul>\n<p>Here’s the thing… trust fuels independence at Engineering Colleges in {state}. Over-monitoring does the opposite in B.Tech Colleges in {state}. This is where most parents get stuck. Balance matters especially when students step into hostel life at Engineering Colleges in {state}.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: Choosing the Right Hostel Environment, Not Just a Room</h3>\n<p>Let’s be honest. Not all hostels feel the same. When parents compare Engineering Colleges in {state}, they need to look far beyond bed counts at Engineering Colleges in {state} or even popular B.Tech Colleges in {state}.</p>\n<p>While evaluating Engineering Colleges in {state}, ask the questions that actually affect daily life in Engineering Colleges in {state}:</p>\n<ul class="af-chk">\n  <li>Medical support and campus security at Engineering Colleges in {state}</li>\n  <li>Cleanliness of common areas and study rooms inside Engineering Colleges in {state}</li>\n  <li>Food quality and flexibility offered by B.Tech Colleges in {state}</li>\n  <li>Freshers’ support systems or mentor programs within Engineering Colleges in {state}</li>\n</ul>\n<p>Here’s the thing… We have seen quiet students thrive at Engineering Colleges in {state} simply because the college matched them with the right seniors. The confusing part is brochures. Environment inside Engineering Colleges in {state} shapes outcomes far more than marketing ever admits.</p>\n\n<h3>Engineering Colleges in {state} for 2027-28 Session: How ProEduServ.com Helps Parents and Students Feel Grounded</h3>\n<p>Let’s be honest. From experience, many parents don’t need more data while exploring Engineering Colleges in {state} for 2027-28 Session. They need interpretation, reassurance and a clear direction while choosing between Engineering Colleges in {state} or even specific B.Tech Colleges in {state} for 2027-28 Session.</p>\n<p>This is where most parents get stuck. And this is where ProEduServ.com steps in for families navigating Engineering Colleges in {state}. ProEduServ.com doesn’t push colleges. We listen first. We understand {state} specific admission realities tied to Engineering Colleges in {state}, CAP rounds, cut-offs, fee structures and campus culture across B.Tech Colleges in {state}.</p>\n<ul class="af-chk">\n  <li>Honest college short listing aligned with marks, budget and temperament within Engineering Colleges in {state}</li>\n  <li>Clear explanations of rankings and accreditation across Engineering Colleges in {state}, without jargon</li>\n  <li>Financial planning clarity related to B.Tech Colleges in {state}, not unrealistic promises</li>\n  <li>Emotional relief for parents overwhelmed by choices among Engineering Colleges in {state}</li>\n</ul>\n<p>The confusing part is noise. Think of ProEduServ.com as the calm voice during a chaotic admission season for Engineering Colleges in {state}.</p>\n\n<div class="af-closing">\n  <h2>Bringing It All Together: Your Path to Confidence for 2027-28 Session</h2>\n  <p>So, where do you start? Take a deep breath. You are already ahead by seeking clarity on Engineering Colleges in {state} for 2027-28 Session. Begin with the metrics to find quality, then build that honest budget. Have those brave conversations about life skills, too.</p>\n  <p>Here’s the thing: you are not choosing a four-year sentence. You are choosing a launchpad. The right B.Tech college in {state} will challenge your child’s mind while supporting their growth. It’s where fees feel like an investment. The best Engineering Colleges in {state} provide that crucial launchpad. Your search for the right B.Tech college in {state} is about finding that environment. Let’s be honest, evaluating Engineering Colleges in {state} for 2027-28 Session means looking for a place that builds capable engineers. When you find a great B.Tech college in {state}, you will see that investment pay off in their confidence.</p>\n  <p><strong>Need Personalized Engineering Admission Help? Call us on {phone}</strong></p>\n</div>',
  management: '<h2>MBA/PGDM in {state} for 2027-28 Session: Fees, Admission, Reviews &amp; Contact No</h2>\n<p>Let’s be honest, when you are up at night thinking about your child’s future, it’s not just about rankings and brochures. It’s about the life they will live for two years at Management Colleges in {state}. Will they be happy? Will they grow? Will they be prepared for a world that feels like it’s changing daily? We have sat across from hundreds of parents in {state} who carry these same quiet worries about MBA/PGDM Colleges in {state}. The good news? You are asking the right questions.</p>\n<p>So, let’s move beyond the brochures together. We want to walk you through what truly defines a great MBA experience here at MBA/PGDM Colleges in {state}, the daily rhythm, the power of location for MBA/PGDM Colleges in {state} and the silent, tech-driven revolution in the classroom. Think of this as a conversation, a way to piece together the full picture for Management Colleges in {state}. That’s the reality of Management Colleges in {state} and it’s worth understanding.</p>\n\n<h3>Embracing Technology: The Modern MBA in {state}</h3>\n<p>Here’s a question We are getting from sharp, worried parents lately about Management Colleges in {state}: "With all this talk of AI, won’t management roles become obsolete? Should my child just be learning to code instead of doing an MBA from MBA/PGDM Colleges in {state}?"</p>\n<p>It’s a fair fear, but it misses the mark. The rise of technology doesn’t make management obsolete, it radically transforms the manager’s role within any modern Management College in {state}. The future manager coming out of these MBA/PGDM Colleges in {state} won\'t be the one who can code, but the one who can ask the right questions of the technology, interpret its data in a human context and lead teams in an AI-augmented world. Progressive Management Colleges in {state} are leaping ahead by weaving tech fluency into the very DNA of every subject. They are not just adding an “AI for Business” elective, they are making technology the language of business itself across their entire curriculum, a sign of a quality MBA/PGDM College in {state}.</p>\n\n<h3>The DNA of a Modern Management College in {state}</h3>\n<p>The confusing part is discerning which Management Colleges in {state} are truly integrating technology:</p>\n<div class="af-grid">\n  <div class="af-box">\n    <h3>Marketing</h3>\n    <p>It’s no longer about a catchy slogan taught at MBA/PGDM Colleges in {state}. Students use AI tools for sentiment analysis of social media, leverage analytics for hyper-personalized campaigns and design strategies informed by real-time data dashboards.</p>\n  </div>\n  <div class="af-box">\n    <h3>Finance</h3>\n    <p>Beyond traditional Excel models, they are working with blockchain simulations and using algorithmic trading platforms in financial labs, essential skills taught by top Management Colleges in {state}. They learn to assess risks and opportunities associated with FinTech innovations, preparing them to speak the language of both the CTO and the CFO, a key focus for any competitive MBA/PGDM College in {state}.</p>\n  </div>\n  <div class="af-box">\n    <h3>Operations &amp; HR</h3>\n    <p>They use advanced simulation software to optimize complex supply chains and explore how AI can aid in unbiased talent screening or predictive attrition modelling. The focus at these Management Colleges in {state} shifts from merely doing a process to using technology to do it smarter, faster and more fairly, a necessary mandate for MBA/PGDM Colleges in {state}.</p>\n  </div>\n</div>\n<p>In {state}, being connected to thriving industry hubs means these Management Colleges in {state} give students direct access to the latest tools, the talent pool and the fast-moving front lines of technological change. Guest lecturers are often product managers and data scientists, not just conventional CEOs. The goal of MBA/PGDM Colleges in {state} is to produce technology-translators and leaders who can bridge the critical gap between the tech team and the business outcome.</p>\n\n<h3>Emotional Growth at MBA/PGDM Colleges in {state}: Beyond Grades and Placements</h3>\n<p>An MBA at Management Colleges in {state} goes far beyond academics, it’s a personal journey. Students at Management Colleges in {state} deal with homesickness, pressure, team clashes and moments of self-doubt. Here’s the thing, the right Management Colleges in {state} step in with mentors, peer networks and counseling that actually help. Clubs, startup platforms and leadership roles at Management Colleges in {state} matter just as much because they build confidence, resilience, and direction.</p>\n\n<h3>MBA/PGDM Colleges in {state} for 2027-28 Session: Your Next Step - From Worry to Confident Action</h3>\n<p>We know choosing among Management Colleges in {state} for 2027-28 Session feels like a big decision. It is. But see it for what it truly is, a strategic investment in your child’s potential at an MBA/PGDM College in {state}. You now have a framework, look at the life inside the campus and ensure the curriculum speaks the language of the future.</p>\n<p>Take a deep breath. Start the conversation with your child about their ideal MBA/PGDM Colleges in {state} for 2027-28 Session. Explore their instincts. When you are ready for a clear plan, know that supportive expertise is just a conversation away. Let’s get your child into the right Management College in {state} for them. Finding that perfect fit among MBA/PGDM Colleges in {state} is the final goal.</p>\n\n<h3>MBA/PGDM Colleges in {state} for 2027-28 Session: Practical Guidance for Parents</h3>\n<ul class="af-chk">\n  <li>Start by visiting Management Colleges in {state} yourself. There’s nothing like walking through Management Colleges in {state}, watching how students talk, collaborate, carry themselves and having real conversations with them to understand the vibe.</li>\n  <li>Let’s be honest, alumni matter. Strong alumni networks from Management Colleges in {state} often become the bridge to internships, mentors, and first jobs.</li>\n  <li>This is where most parents get stuck: ROI. Look closely at fees, living expenses and realistic salary outcomes while comparing Management Colleges in {state} for 2027-28 Session.</li>\n  <li>Finally, connect the dots. Choose Management Colleges in {state} whose specializations genuinely match your child’s career goals, not just what sounds popular.</li>\n</ul>\n\n<div class="af-closing">\n  <h2>MBA/PGDM Colleges in {state} for 2027-28 Session: Admission Guidance</h2>\n  <p>Let\'s be honest: how do you practically apply all this high-level knowledge to a shortlist of actual Management Colleges in {state}? This is where many parents start to panic, buried under a mountain of brochures and misleading website claims about MBA/PGDM Colleges in {state}.</p>\n  <p>Here’s the thing: you don’t have to tackle the selection of Management Colleges in {state} alone. Our team at ProEduServ.com specialize exclusively in admissions guidance for MBA/PGDM Colleges in {state}. We don’t just process forms; we act as your personal, trusted advisor for all the best Management Colleges in {state}. We take the stress out of the equation by providing expert help for MBA/PGDM Colleges in {state} through Personalized Counseling, Strategic College Shortlisting, and Stress Reduction for Parents.</p>\n  <p>We believe in the service because we have seen the relief on parents\' faces when the path to securing a seat in a great MBA/PGDM College in {state} becomes clear. We are here to be your grounded, honest partner in this crucial journey. <strong>Call us on {phone}</strong></p>\n</div>',
};

export const DEFAULT_ABOVE_FOOTER_HTML = '<div class="af-wrap">\n  <h2 class="af-hero-title">Welcome to ProEduServ.com – Where Education Choices Get Clear</h2>\n  <p class="af-lead">This decision carries weight. Yet instead of clarity, families often face mixed messages – brochures that highlight only the best angles and calls that carefully sidestep what really matters. The result is more doubt, not confidence.</p>\n  <p>ProEduServ.com cuts through that noise.</p>\n  <p>This platform exists for one reason – clarity. Real data. Clean comparisons. No paywalls. No pressure. Just information that helps you choose confidently, whether you’re planning early schooling or mapping a professional degree.</p>\n  <p>From boarding schools to engineering colleges to management institutes, ProEduServ puts everything side by side so you can see what actually matters.</p>\n\n  <h2>Why Parents and Students Trust ProEduServ</h2>\n  <p>Every feature on ProEduServ.com serves a practical purpose. Nothing sits here just to look impressive.</p>\n  <div class="af-grid">\n    <div class="af-box">\n      <h3>Always Free. No Catch.</h3>\n      <p>You won’t hit a surprise login wall. You won’t get nudged into paid “premium” upgrades. ProEduServ stays open and accessible because informed decisions shouldn’t depend on budgets.</p>\n    </div>\n    <div class="af-box">\n      <h3>Real Comparisons, Not Marketing Spin</h3>\n      <p>No school or college should be judged on one number or one promise. ProEduServ.com puts institutions side by side – looking at rankings, fees, facilities, and what you actually get in the long run, so decisions feel sensible, not rushed.</p>\n    </div>\n    <div class="af-box">\n      <h3>Built for Parents. Useful for Students.</h3>\n      <p>Parents want structure. Students want clarity. ProEduServ speaks to both without talking down to either.</p>\n    </div>\n    <div class="af-box">\n      <h3>Updated, Verified, Relevant</h3>\n      <p>Outdated rankings waste time. ProEduServ.com focuses on current data that reflects how institutions perform today, not five years ago.</p>\n    </div>\n  </div>\n\n  <h2>Find the Right Boarding School Without Guesswork</h2>\n  <p>Boarding school decisions shape habits, discipline, confidence, and independence. That’s not a casual choice.</p>\n  <p>ProEduServ.com helps parents evaluate boarding schools with depth, not assumptions.</p>\n  <h3 class="af-subhead">What You See on ProEduServ</h3>\n  <ul class="af-chk">\n    <li>Academic approach and curriculum style</li>\n    <li>Campus infrastructure and student life</li>\n    <li>Sports, arts, leadership, and co-curricular focus</li>\n    <li>Fee structure with clear annual cost visibility</li>\n    <li>Rankings that reflect outcomes, not popularity</li>\n  </ul>\n  <p>With ProEduServ, you don’t rely on word-of-mouth. You rely on facts.</p>\n\n  <h2>Engineering College Search That Goes Beyond Rankings</h2>\n  <p>Engineering education decides career direction early. A good college opens doors. A rushed decision closes them.</p>\n  <p>ProEduServ.com breaks down engineering colleges in a way students actually need.</p>\n  <h3 class="af-subhead">What Makes ProEduServ Different Here</h3>\n  <ul class="af-chk">\n    <li>Program-wise clarity, not generic listings</li>\n    <li>Faculty strength and academic depth</li>\n    <li>Campus environment and learning resources</li>\n    <li>Fee comparisons across similar institutions</li>\n    <li>Value alignment between cost and outcomes</li>\n  </ul>\n  <p>ProEduServ helps students think beyond brand names and focus on fit.</p>\n\n  <h2>Choose Management Colleges with ROI in Mind</h2>\n  <p>Management education costs real money. It also promises real opportunity, when chosen wisely.</p>\n  <p>ProEduServ.com supports future managers, entrepreneurs, and leaders by keeping the evaluation grounded.</p>\n  <h3 class="af-subhead">Management College Insights on ProEduServ</h3>\n  <ul class="af-chk">\n    <li>Program specializations and academic structure</li>\n    <li>Faculty background and teaching philosophy</li>\n    <li>Industry exposure and institutional credibility</li>\n    <li>Transparent cost breakdowns</li>\n    <li>Practical value assessment, not hype</li>\n  </ul>\n  <p>With ProEduServ, you judge colleges by substance, not slogans.</p>\n\n  <h2>How ProEduServ.com Actually Works</h2>\n  <p>No learning curve. No clutter.</p>\n  <div class="af-steps">\n    <div class="af-box">\n      <h3>Step 1: Begin with focus</h3>\n      <p>Choose the category that matters right now – school, engineering, or management. Clear inputs lead to clear outcomes.</p>\n    </div>\n    <div class="af-box">\n      <h3>Step 2: Compare without the chaos</h3>\n      <p>No jumping tabs. No mental clutter. ProEduServ.com keeps comparisons simple and readable.</p>\n    </div>\n    <div class="af-box">\n      <h3>Step 3: Dig past the headlines</h3>\n      <p>Rankings tell one story. Details tell the rest. Explore deeper before forming opinions.</p>\n    </div>\n    <div class="af-box">\n      <h3>Step 4: Make a grounded choice</h3>\n      <p>Confidence comes from clarity. Decide knowing the data supports you.</p>\n    </div>\n  </div>\n  <p>That’s how ProEduServ keeps the process honest.</p>\n\n  <h2>What You Gain by Using ProEduServ</h2>\n  <p>Time matters. Money matters. Peace of mind matters more.</p>\n  <ul class="af-chk">\n    <li>You stop chasing scattered information</li>\n    <li>You avoid costly enrollment mistakes</li>\n    <li>You align education with long-term goals</li>\n    <li>You stay in control of decisions</li>\n  </ul>\n  <p>ProEduServ.com doesn’t tell you what to choose. It helps you understand why one option fits better than another.</p>\n\n  <div class="af-closing">\n    <h2>Education Decisions Should Feel Empowering</h2>\n    <p>Parents want reassurance. Students want direction. Both deserve transparency.</p>\n    <p>That’s why ProEduServ exists to bring structure, clarity, and fairness into education search across India.</p>\n    <p><strong>If you’re serious about choosing right, ProEduServ.com belongs in your decision process.</strong></p>\n  </div>\n</div>';

const currentYear = new Date().getFullYear();
const nextYearShort = String((currentYear + 1) % 100).padStart(2, "0");

export const DEFAULT_STYLE: SectionStyle = {
  visible: true,
  headingColor: "",
  subtextColor: "",
  bgColor: "",
  buttonColor: "",
  buttonTextColor: "",
  badgeColor: "",
  headingFont: "",
  bodyFont: "",
  fontSize: "",
  fontWeight: "",
};

export const DEFAULT_HOMEPAGE_CMS: HomepageCmsData = {
  navbar: {
    logo: "ProEduServ.com",
    items: [
      { label: "Home", link: "/", visible: true },
      {
        label: "Institutes",
        link: "/boarding-schools",
        visible: true,
        children: [
          {
            icon: "school",
            title: "Boarding Schools",
            subtitle: "CBSE, ICSE, IB & Cambridge Residential",
            link: "/boarding-schools",
          },
          {
            icon: "memory",
            title: "Engineering Colleges",
            subtitle: "IITs, NITs, B.Tech & Autonomous",
            link: "/engineering-colleges",
          },
          {
            icon: "business_center",
            title: "Management Colleges",
            subtitle: "IIMs, MBA / PGDM & Top B-Schools",
            link: "/management-colleges",
          },
        ],
      },
      { label: "Compare", link: "/compare", visible: true },
      { label: "Blog", link: "/blog", visible: true },
      {
        label: "For Institutions",
        link: "/institution-login",
        visible: true,
        children: [
          {
            icon: "login",
            title: "Owner Login",
            subtitle: "Manage campus profile & leads",
            link: "/institution-login",
          },
          {
            icon: "add_business",
            title: "Register Your Institution",
            subtitle: "Claim or list your school/college",
            link: "/register?role=school",
          },
        ],
      },
      { label: "Login", link: "/login", visible: true },
    ],
    ctaText: "Talk to Counselor",
    ctaLink: "#counsellor",
    style: { ...DEFAULT_STYLE },
  },
  mobileNav: {
    visible: true,
    items: [
      { label: "Home", icon: "home", link: "/" },
      { label: "Institutes", icon: "school", link: "#institutes" },
      { label: "Compare", icon: "compare_arrows", link: "/compare" },
      { label: "Login", icon: "person", link: "/login" },
    ],
    style: { ...DEFAULT_STYLE },
  },
  hero: {
    badge: `All-India Admissions Portal ${currentYear}–${nextYearShort}`,
    title: "Where the right campus finds the right student.",
    subtitle:
      "India's most rigorous, parent-trusted academic discovery network. Curating accredited boarding schools, top-tier management institutes, and premier engineering faculties across every state.",
    searchPlaceholder: "Search school, college or city (e.g. Pune, RVCE, Doon)...",
    locationLabel: "Location",
    locations: ["All India", "Maharashtra", "Karnataka", "Uttarakhand", "Delhi NCR", "Tamil Nadu", "Rajasthan", "Uttar Pradesh"],
    image: "/hero-campus.jpg",
    tourCard: {
      title: "Campus Discovery Tour",
      subtitle: "Dehradun, Pune & Mumbai",
    },
    floatingBadges: [
      { icon: "verified", title: "CBSE & IB Verified", subtitle: "Residential Protocols", visible: true },
      { icon: "workspace_premium", title: "NIRF Top Ranked", subtitle: "Validated Placement CTC", visible: true },
      { icon: "bolt", title: "Admissions Active", subtitle: `Session ${currentYear}–${nextYearShort}`, visible: true },
    ],
    style: { ...DEFAULT_STYLE },
  },
  heroStats: {
    visible: true,
    items: [
      { label: "INSTITUTES", value: "14,500+", auto: true, key: "totalInstitutes" },
      { label: "STATES", value: "28", auto: true, key: "totalStates" },
      { label: "CITIES", value: "350+", auto: true, key: "totalCities" },
      { label: "Parent Satisfaction Rate", value: "99.4%", auto: false, note: "Verified parent survey feedback" },
    ],
    style: { ...DEFAULT_STYLE },
  },
  sectors: {
    label: "Curated Discovery Sectors",
    heading: "Choose the right academic path for your future.",
    subtext: "Compare accredited campuses across India with transparent fee structures, cutoffs, and parent reviews.",
    cards: [
      {
        number: "01",
        title: "Boarding Schools",
        tags: ["CBSE / ICSE / IB", "Residential"],
        description: "Heritage and modern residential campuses across Dehradun, Mussoorie, Ooty, Panchgani, and Bengaluru.",
        chips: [
          { icon: "verified", text: "Pastoral Care" },
          { icon: "sports_cricket", text: "Sports & Labs" },
          { icon: "payments", text: "Transparent Fees" },
        ],
        buttonText: "Explore Boarding Schools",
        link: "/boarding-schools",
      },
      {
        number: "02",
        title: "Management (MBA)",
        tags: ["CAT / XAT / GMAT", "PGDM & MBA"],
        description: "Top IIMs and private B-Schools benchmarked on median CTC, alumni network, and global accreditations.",
        chips: [
          { icon: "trending_up", text: "Placement ROI" },
          { icon: "workspace_premium", text: "AACSB / NBA" },
          { icon: "groups", text: "Corporate Ties" },
        ],
        buttonText: "Explore MBA Colleges",
        link: "/management-colleges",
      },
      {
        number: "03",
        title: "Engineering (B.Tech)",
        tags: ["JEE / State CET", "B.E. & B.Tech"],
        description: "IITs, NITs, IIITs, and autonomous engineering institutes filtered by branch cutoffs and research labs.",
        chips: [
          { icon: "memory", text: "Branch Cutoffs" },
          { icon: "science", text: "Research Labs" },
          { icon: "rocket_launch", text: "Tech Placements" },
        ],
        buttonText: "Explore Engineering",
        link: "/engineering-colleges",
      },
    ],
    style: { ...DEFAULT_STYLE },
  },
  states: {
    label: "Pan-India Academic Geography",
    heading: "Browse Institutes by State",
    subtext: "Explore verified schools and colleges across India's top education hubs.",
    items: [
      { name: "Maharashtra", count: "1,840+", auto: true, cities: "Pune, Mumbai, Nagpur", slug: "maharashtra", image: "location_city" },
      { name: "Karnataka", count: "1,420+", auto: true, cities: "Bengaluru, Mysuru, Manipal", slug: "karnataka", image: "apartment" },
      { name: "Uttarakhand", count: "480+", auto: true, cities: "Dehradun, Mussoorie, Nainital", slug: "uttarakhand", image: "landscape" },
      { name: "Delhi NCR", count: "960+", auto: true, cities: "New Delhi, Gurugram, Noida", slug: "delhi", image: "account_balance" },
      { name: "Tamil Nadu", count: "1,310+", auto: true, cities: "Chennai, Coimbatore, Ooty", slug: "tamil-nadu", image: "school" },
      { name: "Rajasthan", count: "740+", auto: true, cities: "Jaipur, Ajmer, Pilani", slug: "rajasthan", image: "castle" },
      { name: "Uttar Pradesh", count: "1,590+", auto: true, cities: "Lucknow, Kanpur, Varanasi", slug: "uttar-pradesh", image: "menu_book" },
      { name: "Telangana", count: "890+", auto: true, cities: "Hyderabad, Warangal", slug: "telangana", image: "hub" },
    ],
    buttonText: "View all 28 States & 8 Union Territories Directory",
    buttonLink: "/states",
    style: { ...DEFAULT_STYLE },
  },
  featured: {
    label: "Editorial & Partner Selection",
    heading: "Featured Institutions",
    badge: "Live Featured Placement",
    mode: "auto",
    cardSize: "normal",
    items: [],
    style: { ...DEFAULT_STYLE },
  },
  institutionCta: {
    icon: "domain_verification",
    tag: "For Principals, Deans & Registrars",
    heading: "Run a school or college? List your institute.",
    description:
      "Join verified academic leaders across India. Manage your official campus profile, publish fee & placement disclosures, and connect directly with genuine applicants.",
    button1: { text: "Claim or Register Campus", link: "/register?role=school" },
    button2: { text: "Institution Owner Login", link: "/institution-login" },
    style: { ...DEFAULT_STYLE },
  },
  howItWorks: {
    label: "Simple 4-Step Process",
    heading: "How ProEduServ Works",
    subtext: "From shortlisting to final admission — transparent and parent-first.",
    steps: [
      {
        stepLabel: "Step 01 • Select",
        icon: "tune",
        title: "Choose Category & City",
        description: "Pick Boarding School, MBA, or Engineering and filter by preferred state or city.",
        chip: "Smart Filters",
      },
      {
        stepLabel: "Step 02 • Compare",
        icon: "compare_arrows",
        title: "Benchmark Fees & Outcomes",
        description: "Compare annual tuition, hostel facilities, cutoffs, and placement CTC side-by-side.",
        chip: "Verified Data",
      },
      {
        stepLabel: "Step 03 • Shortlist",
        icon: "bookmark_added",
        title: "Shortlist & Read Reviews",
        description: "Save top campuses to your parent dashboard and read Super-Admin-verified reviews.",
        chip: "Parent Portal",
      },
      {
        stepLabel: "Step 04 • Apply",
        icon: "support_agent",
        title: "Talk to Counsellor & Apply",
        description: "Get 1-on-1 unbiased admission guidance and connect directly with campus admissions.",
        chip: "100% Free",
      },
    ],
    style: { ...DEFAULT_STYLE },
  },
  recommended: {
    label: "Curated Institutional Excellence",
    heading: "Recommended Schools & Colleges",
    subtext: "Handpicked campuses verified for academics, safety, and placement outcomes.",
    buttonText: "Explore All Institutes",
    buttonLink: "/boarding-schools",
    mode: "auto",
    items: [],
    style: { ...DEFAULT_STYLE },
  },
  blog: {
    label: "Parent & Student Guides",
    heading: "Admission Blogs & Campus Guides",
    linkText: `${currentYear} Admission Playbooks →`,
    link: "/blog",
    mode: "auto",
    postSlugs: [],
    style: { ...DEFAULT_STYLE },
  },
  branchExplorer: {
    label: "Engineering Specializations",
    heading: "Explore Engineering Branches",
    subtext: "Compare colleges, average packages, and career scope across top B.Tech disciplines.",
    buttonText: "View All Branches",
    buttonLink: "/engineering-colleges",
    tabs: ["All", "Computing", "Electronics", "Core", "Emerging"],
    branches: [
      { name: "Computer Science & Engineering", tab: "Computing", trending: true, count: "1,850+ Colleges", auto: false, avgCtc: "₹12.4 LPA", link: "/engineering-colleges?stream=Computer+Science" },
      { name: "Artificial Intelligence & ML", tab: "Emerging", trending: true, count: "940+ Colleges", auto: false, avgCtc: "₹13.8 LPA", link: "/engineering-colleges?stream=AI+%26+ML" },
      { name: "Data Science & Analytics", tab: "Computing", trending: true, count: "780+ Colleges", auto: false, avgCtc: "₹11.5 LPA", link: "/engineering-colleges?stream=Data+Science" },
      { name: "Electronics & Communication", tab: "Electronics", trending: false, count: "1,620+ Colleges", auto: false, avgCtc: "₹8.9 LPA", link: "/engineering-colleges?stream=Electronics" },
      { name: "Information Technology", tab: "Computing", trending: false, count: "1,410+ Colleges", auto: false, avgCtc: "₹10.6 LPA", link: "/engineering-colleges?stream=Information+Technology" },
      { name: "Mechanical Engineering", tab: "Core", trending: false, count: "1,710+ Colleges", auto: false, avgCtc: "₹6.8 LPA", link: "/engineering-colleges?stream=Mechanical" },
      { name: "Electrical Engineering", tab: "Electronics", trending: false, count: "1,380+ Colleges", auto: false, avgCtc: "₹7.4 LPA", link: "/engineering-colleges?stream=Electrical" },
      { name: "Civil Engineering", tab: "Core", trending: false, count: "1,490+ Colleges", auto: false, avgCtc: "₹6.2 LPA", link: "/engineering-colleges?stream=Civil" },
      { name: "Robotics & Automation", tab: "Emerging", trending: true, count: "420+ Colleges", auto: false, avgCtc: "₹9.6 LPA", link: "/engineering-colleges?stream=Robotics" },
      { name: "Cyber Security", tab: "Emerging", trending: true, count: "510+ Colleges", auto: false, avgCtc: "₹11.2 LPA", link: "/engineering-colleges?stream=Cyber+Security" },
      { name: "Chemical Engineering", tab: "Core", trending: false, count: "460+ Colleges", auto: false, avgCtc: "₹7.9 LPA", link: "/engineering-colleges?stream=Chemical" },
      { name: "Aerospace Engineering", tab: "Core", trending: false, count: "210+ Colleges", auto: false, avgCtc: "₹9.1 LPA", link: "/engineering-colleges?stream=Aerospace" },
    ],
    style: { ...DEFAULT_STYLE },
  },
  feesPlanner: {
    label: "Smart Tuition Budget Planner",
    heading: "Plan Your Education Budget",
    subtext: "Estimate annual or full-program fees and discover campuses matching your budget.",
    totalToggleLabel: "Total (4 yrs)",
    perYearToggleLabel: "Per year",
    helperText: "Have a budget in mind?",
    slider: { min: 0, max: 25, step: 1, default: 6 },
    bands: [
      { label: "Under ₹1L / yr", count: "Govt & Aided", auto: false, note: "IITs, NITs, State Govt", popular: false, link: "/engineering-colleges?maxFee=100000" },
      { label: "₹1L – ₹3L / yr", count: "Value Private", auto: false, note: "Top State & Deemed", popular: true, link: "/engineering-colleges?maxFee=300000" },
      { label: "₹3L – ₹6L / yr", count: "Premier Campuses", auto: false, note: "Residential & Autonomous", popular: true, link: "/boarding-schools?maxFee=600000" },
      { label: "₹6L – ₹12L / yr", count: "Top B-Schools & IB", auto: false, note: "IB Boarding & PGDM", popular: false, link: "/management-colleges?maxFee=1200000" },
      { label: "₹12L+ / yr", count: "Elite Global", auto: false, note: "IIMs & International", popular: false, link: "/management-colleges" },
    ],
    disclaimer: "Fees are indicative and sourced from official institutional disclosures. Scholarships & waivers may reduce net payable tuition.",
    style: { ...DEFAULT_STYLE },
  },
  exams: {
    label: "Entrance Exams Directory",
    heading: "Entrance Exam Explorer",
    subtext: "Check exam schedules, accepted colleges, eligibility, and cutoff insights.",
    tabs: ["All", "National", "State", "University", "Postgraduate"],
    items: [
      {
        code: "JEE Main",
        name: "Joint Entrance Examination (Main)",
        level: "National",
        conductedBy: "NTA",
        acceptedBy: "NITs, IIITs, CFTIs & 1,200+ Colleges",
        subjects: "Physics, Chemistry, Mathematics",
        eligibility: "Class 12 PCM (75% or top 20 percentile)",
        count: "1,200+ Colleges",
        auto: false,
        links: [
          { text: "View Colleges", url: "/engineering-colleges" },
          { text: "Syllabus & Pattern", url: "/blog" },
          { text: "Cutoff Trends", url: "/engineering-colleges" },
        ],
      },
      {
        code: "CAT",
        name: "Common Admission Test",
        level: "Postgraduate",
        conductedBy: "IIMs",
        acceptedBy: "21 IIMs & 1,000+ Top B-Schools",
        subjects: "VARC, DILR, Quantitative Ability",
        eligibility: "Bachelor's degree with 50% (45% reserved)",
        count: "1,000+ B-Schools",
        auto: false,
        links: [
          { text: "View B-Schools", url: "/management-colleges" },
          { text: "Syllabus & Pattern", url: "/blog" },
          { text: "Cutoff Trends", url: "/management-colleges" },
        ],
      },
      {
        code: "MHT-CET",
        name: "Maharashtra Common Entrance Test",
        level: "State",
        conductedBy: "State CET Cell, Maharashtra",
        acceptedBy: "350+ Maharashtra Engineering Colleges",
        subjects: "Physics, Chemistry, Mathematics",
        eligibility: "Class 12 PCM (45% General / 40% Reserved)",
        count: "350+ Colleges",
        auto: false,
        links: [
          { text: "View Colleges", url: "/engineering-colleges/maharashtra" },
          { text: "Syllabus & Pattern", url: "/blog" },
          { text: "Cutoff Trends", url: "/engineering-colleges/maharashtra" },
        ],
      },
      {
        code: "KCET",
        name: "Karnataka Common Entrance Test",
        level: "State",
        conductedBy: "KEA Karnataka",
        acceptedBy: "240+ Karnataka Engineering Colleges",
        subjects: "Physics, Chemistry, Mathematics",
        eligibility: "Class 12 PCM (45% aggregate)",
        count: "240+ Colleges",
        auto: false,
        links: [
          { text: "View Colleges", url: "/engineering-colleges/karnataka" },
          { text: "Syllabus & Pattern", url: "/blog" },
          { text: "Cutoff Trends", url: "/engineering-colleges/karnataka" },
        ],
      },
    ],
    style: { ...DEFAULT_STYLE },
  },
  highestRated: {
    label: "Top Rated Nationwide",
    heading: "Highest Rated Schools & Colleges in India",
    ratingBadge: "4.9 / 5.0 Verified Campus Ratings",
    mode: "auto",
    items: [],
    limit: 3,
    style: { ...DEFAULT_STYLE },
  },
  counsellingCta: {
    label: "100% Free & Unbiased Guidance",
    heading: "Not sure which school or college fits best?",
    description:
      "Speak with our senior academic advisors for personalized shortlisting across Boarding Schools, MBA, and B.Tech admissions.",
    button1: { text: "Talk to a Counsellor", link: "#counsellor" },
    button2: { text: "Compare Institutions", link: "/compare" },
    style: { ...DEFAULT_STYLE },
  },
  faq: {
    label: "Clarity & Assurance",
    heading: "Frequently Asked Questions",
    subtext: "Everything parents and students ask before shortlisting an institution.",
    items: [
      {
        question: "How does ProEduServ verify school and college data?",
        answer: "Every campus profile is audited against official AISHE, NIRF, CBSE/ICSE/IB, and statutory council disclosures before publishing.",
      },
      {
        question: "Is admissions counselling on ProEduServ really free?",
        answer: "Yes! Our guidance, shortlisting, and comparison tools are 100% free and unbiased for students and parents.",
      },
      {
        question: "Are parent reviews moderated before appearing on the site?",
        answer: "Yes. Every review is verified and approved by our moderation team to ensure authentic, helpful feedback.",
      },
      {
        question: "Can schools or colleges claim and update their official profile?",
        answer: "Yes, authorized registrars and principals can register via Institution Login and submit profile updates for approval.",
      },
      {
        question: "What categories of institutions are listed on ProEduServ?",
        answer: "ProEduServ covers residential Boarding Schools (CBSE, ICSE, IB, IGCSE, State Board), Engineering Colleges (B.Tech/B.E./M.Tech), and Management B-Schools (MBA/PGDM) across India.",
      },
      {
        question: "How can I compare multiple schools or colleges side by side?",
        answer: "Use our Multi-College & School Comparison tool to evaluate annual fees, rankings, boards/exams accepted, placement CTC, and campus facilities side by side.",
      },
      {
        question: "Does ProEduServ charge any brokerage or hidden admission fee?",
        answer: "No. ProEduServ is a zero-brokerage platform—parents and students pay tuition and hostel fees directly to the institution's official account.",
      },
      {
        question: "How do I find boarding schools or colleges in my preferred city or state?",
        answer: "Use the Hero Search bar or State & City Explorer sections to filter verified campuses by state, city, annual fee bracket, board, or entrance exam.",
      },
      {
        question: "Can parents schedule guided campus visits through ProEduServ?",
        answer: "Yes, our admissions advisors coordinate directly with school and college offices to arrange verified campus tours and headmaster or counsellor meetings.",
      },
      {
        question: "How often are fee structures, cutoffs, and rankings updated?",
        answer: "Our editorial and data verification team updates fee schedules, NIRF ranks, entrance exam cutoffs, and placement statistics ahead of every admission cycle.",
      },
    ],
    style: { ...DEFAULT_STYLE },
  },
  footer: {
    logo: "ProEduServ.com",
    description:
      "India's premier academic discovery and institutional verification network. Bridging aspiring students and discerning parents with accredited residential boarding schools, top tier B-Schools, and prestigious engineering faculties.",
    helpline: "1800-202-EDU",
    email: "counselor@proeduserv.com",
    badges: [
      { icon: "workspace_premium", text: "ISO 9001:2015" },
      { icon: "verified_user", text: "AICTE & UGC Audited" },
    ],
    columns: [
      BOARDING_EXPLORER_FOOTER_COLUMN,
      {
        title: "Boarding Schools (State & City)",
        links: [
          { label: "All Boarding Schools", url: "/boarding-schools" },
          { label: "Uttarakhand Boarding Schools", url: "/boarding-school-available-in-uttarakhand" },
          { label: "Maharashtra Boarding Schools", url: "/boarding-school-available-in-maharashtra" },
          { label: "Karnataka Boarding Schools", url: "/boarding-school-available-in-karnataka" },
          { label: "Rajasthan Boarding Schools", url: "/boarding-school-available-in-rajasthan" },
          { label: "Dehradun Boarding Schools", url: "/boarding-school-in-dehradun" },
          { label: "Mussoorie Boarding Schools", url: "/boarding-school-in-mussoorie" },
          { label: "Ooty Boarding Schools", url: "/boarding-school-in-ooty" },
          { label: "Shimla Boarding Schools", url: "/boarding-school-in-shimla" },
          { label: "Bangalore Boarding Schools", url: "/boarding-school-in-bangalore" },
        ],
      },
      {
        title: "Engineering Colleges (State & City)",
        links: [
          { label: "All Engineering Colleges", url: "/engineering-colleges" },
          { label: "Maharashtra Engineering Colleges", url: "/engineering-college-available-in-maharashtra" },
          { label: "Karnataka Engineering Colleges", url: "/engineering-college-available-in-karnataka" },
          { label: "Tamil Nadu Engineering Colleges", url: "/engineering-college-available-in-tamil-nadu" },
          { label: "Uttar Pradesh Engineering Colleges", url: "/engineering-college-available-in-uttar-pradesh" },
          { label: "Delhi NCR Engineering Colleges", url: "/engineering-college-available-in-delhi-ncr" },
          { label: "Pune Engineering Colleges", url: "/engineering-college-in-pune" },
          { label: "Bangalore Engineering Colleges", url: "/engineering-college-in-bangalore" },
          { label: "Chennai Engineering Colleges", url: "/engineering-college-in-chennai" },
          { label: "Hyderabad Engineering Colleges", url: "/engineering-college-in-hyderabad" },
        ],
      },
      {
        title: "Management / MBA (State & City)",
        links: [
          { label: "All Management / MBA Colleges", url: "/management-colleges" },
          { label: "Maharashtra MBA Colleges", url: "/management-college-available-in-maharashtra" },
          { label: "Karnataka MBA Colleges", url: "/management-college-available-in-karnataka" },
          { label: "Delhi NCR MBA Colleges", url: "/management-college-available-in-delhi-ncr" },
          { label: "Tamil Nadu MBA Colleges", url: "/management-college-available-in-tamil-nadu" },
          { label: "Uttar Pradesh MBA Colleges", url: "/management-college-available-in-uttar-pradesh" },
          { label: "Mumbai MBA Colleges", url: "/management-college-in-mumbai" },
          { label: "Pune MBA Colleges", url: "/management-college-in-pune" },
          { label: "Bangalore MBA Colleges", url: "/management-college-in-bangalore" },
          { label: "Delhi MBA Colleges", url: "/management-college-in-delhi" },
        ],
      },
      {
        title: "Company & Ethics",
        links: [
          { label: "About ProEduServ", url: "/about-us" },
          { label: "Careers & Mentors", url: "/careers" },
          { label: "Press & Media Coverage", url: "/press" },
          { label: "List Your Institute", url: "/register?role=school" },
          { label: "Privacy Policy", url: "/privacy-policy" },
          { label: "Terms of Service", url: "/terms-and-conditions" },
          { label: "Student Grievance Cell", url: "/grievance-cell" },
          { label: "Editorial Board Connect", url: "/editorial-board" },
        ],
      },
    ],
    copyright: `© ${currentYear} ProEduServ.com. All rights reserved. Registered Indian Educational Search & Verification Portal.`,
    disclaimer:
      "ProEduServ is an independent educational discovery network. All rankings, seat matrices, and fee data are verified against official AISHE/NIRF and statutory council disclosures.",
    rows: [
      {
        icon: "business_center",
        title: "Management Colleges (MBA / PGDM)",
        subtitle: "Explore top B-Schools by city, state, UG/PG programs",
        visible: true,
        defaultOpen: false,
        groups: [
          { label: "By city", tag: "PG", visible: true, pattern: "MBA Colleges in {item}", source: "auto", autoKind: "city", categoryRoute: "/management-colleges", items: [] },
          { label: "By state", tag: "PG", visible: true, pattern: "MBA Colleges in {item}", source: "auto", autoKind: "state", categoryRoute: "/management-colleges", items: [] },
          {
            label: "By degree",
            tag: "UG / PG",
            visible: true,
            pattern: "{item}",
            source: "manual",
            items: [
              { name: "MBA / PGDM", slug: "/management-colleges", visible: true },
              { name: "Executive MBA", slug: "/management-colleges?filter=executive", visible: true },
              { name: "BBA / BMS", slug: "/management-colleges?stream=BBA", visible: true },
            ],
          },
        ],
      },
      {
        icon: "memory",
        title: "Engineering Colleges (B.Tech / M.Tech)",
        subtitle: "Browse IITs, NITs, and autonomous tech institutes",
        visible: true,
        defaultOpen: false,
        groups: [
          { label: "By city", tag: "UG", visible: true, pattern: "Engineering Colleges in {item}", source: "auto", autoKind: "city", categoryRoute: "/engineering-colleges", items: [] },
          { label: "By state", tag: "UG", visible: true, pattern: "Engineering Colleges in {item}", source: "auto", autoKind: "state", categoryRoute: "/engineering-colleges", items: [] },
          {
            label: "By branch",
            tag: "UG / PG",
            visible: true,
            pattern: "{item} Colleges",
            source: "manual",
            items: [
              { name: "Computer Science", slug: "/engineering-colleges?stream=Computer+Science", visible: true },
              { name: "AI & Data Science", slug: "/engineering-colleges?stream=AI", visible: true },
              { name: "Electronics & ECE", slug: "/engineering-colleges?stream=Electronics", visible: true },
            ],
          },
        ],
      },
      {
        icon: "school",
        title: "Boarding Schools in India",
        subtitle: "Residential CBSE, ICSE, IB & Cambridge campuses",
        visible: true,
        defaultOpen: false,
        groups: [
          { label: "By city", tag: "", visible: true, pattern: "Boarding Schools in {item}", source: "auto", autoKind: "city", categoryRoute: "/boarding-schools", items: [] },
          { label: "By state", tag: "", visible: true, pattern: "Boarding Schools in {item}", source: "auto", autoKind: "state", categoryRoute: "/boarding-schools", items: [] },
          {
            label: "By board & gender",
            tag: "",
            visible: true,
            pattern: "{item} Boarding Schools",
            source: "manual",
            items: [
              { name: "CBSE", slug: "/boarding-schools?board=CBSE", visible: true },
              { name: "ICSE / ISC", slug: "/boarding-schools?board=ICSE", visible: true },
              { name: "IB / Cambridge", slug: "/boarding-schools?board=IB", visible: true },
              { name: "Co-ed", slug: "/boarding-schools?gender=Co-ed", visible: true },
              { name: "Girls", slug: "/boarding-schools?gender=Girls", visible: true },
              { name: "Boys", slug: "/boarding-schools?gender=Boys", visible: true },
            ],
          },
        ],
      },
      {
        icon: "quiz",
        title: "Entrance Exams Directory",
        subtitle: "CAT, JEE Main, MHT-CET, AISSEE, RIMC & cutoff guides",
        visible: true,
        defaultOpen: false,
        groups: [
          {
            label: "Popular exams",
            tag: "",
            visible: true,
            pattern: "{item}",
            source: "manual",
            items: [
              { name: "JEE Main", slug: "/engineering-colleges", visible: true },
              { name: "CAT & XAT", slug: "/management-colleges", visible: true },
              { name: "MHT-CET", slug: "/engineering-colleges/maharashtra", visible: true },
              { name: "AISSEE & RIMC", slug: "/boarding-schools", visible: true },
            ],
          },
        ],
      },
    ],
    bottomBar: {
      copyright: `© ${currentYear} ProEduServ.com. All rights reserved.`,
      backToTop: "Back to top",
      cookieSettingsLabel: "Cookie settings",
    },
    bottomBadges: [
      { icon: "verified_user", text: "AISHE Audited Data" },
      { icon: "security", text: "256-Bit SSL Secured" },
    ],
    style: { ...DEFAULT_STYLE },
  },
  seo: {
    title: "ProEduServ - India's Trusted Academic Search Platform",
    description:
      "Curating accredited boarding schools, top-tier management institutes, and premier engineering faculties across every state in India.",
    keywords: ["boarding schools in india", "engineering colleges", "mba colleges", "proeduserv"],
    ogImage: "",
    twitterImage: "",
  },
  listingCta: {
    badge: "FREE ADMISSIONS COUNSELLING",
    heading: "Need help shortlisting the right campus?",
    description:
      "Ask our admissions team about fees, cutoffs, scholarships, hostel facilities, and application deadlines — 100% free, unbiased guidance.",
    buttonText: "Ask a Counsellor →",
    namePlaceholder: "Your Full Name *",
    phonePlaceholder: "10-digit Mobile Number *",
    emailPlaceholder: "Email (Optional)",
    style: { ...DEFAULT_STYLE },
  },
  loginPage: {
    badge: "ProEduServ Unified Portal",
    heading: "Welcome back to ProEduServ",
    subtitle: "Sign in to access your saved shortlists, enquiries, reviews, or institution dashboard.",
    parentLabel: "Parent / Student",
    schoolLabel: "School / College Owner",
    style: { ...DEFAULT_STYLE },
  },
  infoPages: {
    about: {
      slug: "about",
      badge: "Our Mission & Verification Standards",
      title: "About ProEduServ",
      subtitle: "India's independent academic discovery and institutional verification network.",
      body: "ProEduServ helps families and students make confident admission decisions across Boarding Schools, Management Institutes (MBA/PGDM), and Engineering Colleges (B.Tech/M.Tech). Every campus listing is cross-checked against official AISHE, NIRF, CBSE, ICSE, IB, AICTE, and UGC disclosures, paired with moderated parent reviews and transparent fee ranges.",
      highlights: [
        { label: "Verification Standard", value: "AISHE & Council Audited" },
        { label: "Coverage", value: "28 States & 8 UTs" },
        { label: "Counselling", value: "100% Unbiased & Free" },
      ],
      ctaText: "Explore Verified Institutes",
      ctaLink: "/boarding-schools",
    },
    careers: {
      slug: "careers",
      badge: "Join Our Academic Team",
      title: "Careers & Academic Mentors",
      subtitle: "Work with counsellors, data researchers, and education technologists.",
      body: "We are always looking for experienced academic counsellors, campus verification analysts, and full-stack engineers passionate about transparent higher-education discovery in India. Send your profile to our team or connect with our HR desk.",
      highlights: [
        { label: "Open Tracks", value: "Admissions Advisors & Data" },
        { label: "Work Mode", value: "Hybrid / Remote India" },
        { label: "Impact", value: "Thousands of Families Guided" },
      ],
      ctaText: "Contact Our Team",
      ctaLink: "/contact-us",
    },
    press: {
      slug: "press",
      badge: "Media & Publications",
      title: "Press & Media Coverage",
      subtitle: "Official press kit, institutional research reports, and media inquiries.",
      body: "Journalists, education researchers, and institutional partners can request verified annual fee trend reports, boarding school indices, and placement benchmarks from ProEduServ's editorial desk.",
      highlights: [
        { label: "Media Desk", value: "counselor@proeduserv.com" },
        { label: "Annual Reports", value: "Fees & Placement Index" },
        { label: "Brand Assets", value: "Verified Logos & Data" },
      ],
      ctaText: "Reach Press Desk",
      ctaLink: "/contact-us",
    },
    "privacy-policy": {
      slug: "privacy-policy",
      badge: "Data Protection & Cookies",
      title: "Privacy Policy",
      subtitle: "How ProEduServ protects parent, student, and institutional data.",
      body: "ProEduServ collects only the information necessary to deliver personalized campus shortlists, verified enquiries, and secure OTP authentication. We never sell student or parent contact details to unauthorized third parties. Enquiries are shared strictly with the specific institutions you choose to contact.",
      highlights: [
        { label: "Encryption", value: "256-Bit SSL & JWT" },
        { label: "Cookie Control", value: "Customizable Preferences" },
        { label: "Data Sharing", value: "Consent-Based Only" },
      ],
      ctaText: "Contact Privacy Officer",
      ctaLink: "/contact-us",
    },
    terms: {
      slug: "terms",
      badge: "Platform Terms",
      title: "Terms of Service",
      subtitle: "Guidelines for parents, students, and registered educational institutions.",
      body: "By accessing ProEduServ, users agree to submit authentic reviews and genuine admission enquiries. Institutions claiming profiles must provide valid authorization documents. All fee figures, cutoffs, and placement statistics are published for informational comparison and verified periodically.",
      highlights: [
        { label: "Review Policy", value: "Super-Admin Moderated" },
        { label: "Institution Claims", value: "Document Verified" },
        { label: "Compliance", value: "Indian IT Act Compliant" },
      ],
      ctaText: "Back to Home",
      ctaLink: "/",
    },
    "grievance-cell": {
      slug: "grievance-cell",
      badge: "Student & Parent Protection",
      title: "Student Grievance Cell",
      subtitle: "Report inaccurate campus data, fee discrepancies, or review concerns.",
      body: "If you spot outdated fee disclosures, misleading claims, or have a grievance regarding an institution listing or enquiry, our Grievance Redressal Officer reviews every submission within 48 business hours.",
      highlights: [
        { label: "Response SLA", value: "Within 48 Hours" },
        { label: "Helpline", value: "1800-202-EDU" },
        { label: "Escalation", value: "Direct Super-Admin Audit" },
      ],
      ctaText: "Submit Grievance",
      ctaLink: "/contact-us",
    },
    "parent-handbook": {
      slug: "parent-handbook",
      badge: "Admissions Resource",
      title: "Parent Admission Handbook",
      subtitle: "Step-by-step checklists for boarding school, B.Tech, and MBA admissions.",
      body: "Use our Parent Admission Handbook to evaluate residential safety protocols, teacher-student ratios, board affiliations (CBSE, ICSE, IB, Cambridge), scholarship eligibility, and placement ROI before finalizing your child's admission.",
      highlights: [
        { label: "Checklist", value: "Documents & Fee Audit" },
        { label: "Safety", value: "Pastoral & Hostel Standards" },
        { label: "Guides", value: "Updated Every Admission Cycle" },
      ],
      ctaText: "Read Admission Blogs",
      ctaLink: "/blog",
    },
    "alumni-network": {
      slug: "alumni-network",
      badge: "Verified Campus Voices",
      title: "Verified Alumni Network",
      subtitle: "Authentic student and alumni perspectives moderated for accuracy.",
      body: "ProEduServ connects prospective applicants with verified parent and alumni reviews. Every review and official school response passes through Super Admin moderation before appearing publicly.",
      highlights: [
        { label: "Moderation", value: "100% Verified Submissions" },
        { label: "Transparency", value: "Official Campus Replies" },
        { label: "Coverage", value: "Schools & Colleges India" },
      ],
      ctaText: "Browse Top Rated",
      ctaLink: "/engineering-colleges",
    },
    "editorial-board": {
      slug: "editorial-board",
      badge: "Academic Integrity",
      title: "Editorial Board Connect",
      subtitle: "Meet the research & verification standards behind ProEduServ rankings.",
      body: "Our Editorial Board oversees institutional data collection, state-level cutoff tracking, and academic blog playbooks. Institutional registrars can submit updated brochures and placement reports directly through their dashboard.",
      highlights: [
        { label: "Data Sources", value: "AISHE, NIRF & Boards" },
        { label: "Updates", value: "Continuous Audit" },
        { label: "Contact", value: "counselor@proeduserv.com" },
      ],
      ctaText: "Contact Editorial Board",
      ctaLink: "/contact-us",
    },
  },
  counsellingModal: {
    badge: { text: "FREE ADMISSION COUNSELLING", icon: "headphones", visible: true },
    title: "Talk to a Counselor",
    subtitle: "Separate from institution enquiry — 1-on-1 expert advice.",
    colors: ["#2a0f6b", "#5b2a86"],
    defaultCategory: "Boarding Schools",
    fields: [
      { key: "name", label: "Full Name", placeholder: "Your Full Name *", required: true, visible: true, type: "text", errorMessage: "Please enter your full name." },
      { key: "phone", label: "Mobile Number", placeholder: "10-Digit Mobile *", required: true, visible: true, type: "tel", errorMessage: "Enter a valid 10-digit mobile number." },
      { key: "city", label: "Preferred City", placeholder: "Preferred City", required: false, visible: true, type: "city_select" },
      { key: "email", label: "Email Address", placeholder: "Email Address (Optional)", required: false, visible: true, type: "email" },
      {
        key: "category",
        label: "Category",
        placeholder: "Select Category",
        required: true,
        visible: true,
        type: "select",
        options: ["Boarding Schools", "Management Colleges", "Engineering Colleges"],
      },
      { key: "message", label: "Specific Guidance", placeholder: "Any specific guidance needed...", required: false, visible: true, type: "textarea" },
    ],
    buttonText: "Request Free Callback →",
    buttonColor: "#fc6a1f",
    privacyNote: "I agree to be contacted by ProEduServ academic advisors regarding admissions.",
    privacyLink: "/privacy-policy",
    consentText: "Read Privacy Policy",
    success: {
      title: "Callback Requested!",
      message: "Our senior academic counselor will call you shortly.",
      autoCloseSeconds: 6,
    },
    errorMessage: "Could not submit counselling request. Please try again.",
    notifyEmail: "counselor@proeduserv.com",
    whatsappNumber: "",
    saveToEnquiries: true,
    honeypotEnabled: true,
    duplicateWarning: true,
    leadSource: true,
    autoOpenSeconds: 0,
  },
  cookieBanner: {
    enabled: true,
    icon: "cookie",
    title: "We use cookies",
    description: "For secure login sessions, saved location preferences, and better campus recommendations.",
    buttons: { acceptAll: "Accept All", essentialOnly: "Essential Only", customize: "Customize" },
    closeButton: { visible: true, onCloseAction: "essential" },
    privacyText: "Privacy Policy",
    privacyLink: "/privacy-policy",
    position: "bottom-left",
    reappearDays: 180,
    categories: [
      { key: "essential", title: "Essential (Login & Security)", description: "Required for OTP login, security CAPTCHA, and session protection. Always active.", locked: true, defaultOn: true },
      { key: "preferences", title: "Preferences (Saved City & Category)", description: "Remembers your preferred state, city, and stream across visits.", locked: false, defaultOn: true },
      { key: "analytics", title: "Analytics & Search Quality", description: "Helps us understand popular searches and improve campus discovery.", locked: false, defaultOn: false },
      { key: "marketing", title: "Marketing & Personalization", description: "Shows relevant admission deadlines and scholarship alerts.", locked: false, defaultOn: false },
    ],
    colors: { bg: "#1f0a38", text: "#ffffff", button: "#fc6a1f", buttonText: "#ffffff", secondaryButton: "rgba(255,255,255,0.12)" },
  },
  examExplorer: {
    categories: [
      {
        key: "management",
        label: "Management",
        headingText: "Explore {category} Colleges",
        headingHighlight: "By Entrance Exam",
        subtext: "Pick the MBA / PGDM exam you are preparing for and instantly view accepting B-Schools, eligibility, and cutoff trends.",
        tabs: ["All", "National", "State"],
        detailLabels: { acceptedBy: "Accepted By", subjects: "Exam Sections", eligibility: "Eligibility", countSuffix: "B-Schools accept" },
        exams: [
          {
            code: "CAT",
            name: "Common Admission Test",
            tab: "National",
            conductedBy: "Indian Institutes of Management (IIMs)",
            acceptedBy: "21 IIMs, FMS Delhi, MDI Gurgaon, SPJIMR, IIT DoMs",
            subjects: "VARC · DILR · Quantitative Ability",
            eligibility: "Bachelor's degree with 50% marks (45% reserved)",
            count: "1,150",
            auto: true,
            color: "#5b2a86",
            colorTo: "#8f5de8",
            links: [
              { text: "View colleges", url: "/management-colleges?exam=CAT" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/management-colleges?exam=CAT" },
            ],
            visible: true,
          },
          {
            code: "XAT",
            name: "Xavier Aptitude Test",
            tab: "National",
            conductedBy: "XLRI Jamshedpur",
            acceptedBy: "XLRI, XIMB, IMT Ghaziabad, TAPMI, Great Lakes",
            subjects: "Verbal & Logical · Decision Making · QA & DI · GK",
            eligibility: "Recognized Bachelor's degree (final year eligible)",
            count: "820",
            auto: true,
            color: "#1e56a0",
            colorTo: "#4a8fe7",
            links: [
              { text: "View colleges", url: "/management-colleges?exam=XAT" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/management-colleges?exam=XAT" },
            ],
            visible: true,
          },
          {
            code: "SNAP",
            name: "Symbiosis National Aptitude Test",
            tab: "National",
            conductedBy: "Symbiosis International (Deemed University)",
            acceptedBy: "SIBM Pune, SCMHRD, SIIB, SIBM Bengaluru & 16 SIU Institutes",
            subjects: "General English · A-LR · Quantitative, DI & DS",
            eligibility: "Graduate with 50% marks (45% SC/ST)",
            count: "16",
            auto: true,
            color: "#b83b5e",
            colorTo: "#f08a5d",
            links: [
              { text: "View colleges", url: "/management-colleges?exam=SNAP" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/management-colleges?exam=SNAP" },
            ],
            visible: true,
          },
          {
            code: "MAH-CET",
            name: "Maharashtra MBA Common Entrance Test",
            tab: "State",
            conductedBy: "State CET Cell, Maharashtra",
            acceptedBy: "JBIMS, SIMSREE, PUMBA, Welingkar & Maharashtra B-Schools",
            subjects: "Logical · Abstract · Quantitative · Verbal Ability",
            eligibility: "Graduation with 50% aggregate (45% Maharashtra reserved)",
            count: "330",
            auto: true,
            color: "#1c9a5a",
            colorTo: "#65d69b",
            links: [
              { text: "View colleges", url: "/management-colleges/maharashtra" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/management-colleges/maharashtra" },
            ],
            visible: true,
          },
        ],
      },
      {
        key: "engineering",
        label: "Engineering",
        headingText: "Explore {category} Colleges",
        headingHighlight: "By Entrance Exam",
        subtext: "Pick the B.Tech entrance exam you are preparing for and check accepting campuses, subjects, and cutoff trends.",
        tabs: ["All", "National", "State", "University"],
        detailLabels: { acceptedBy: "Accepted By", subjects: "Subjects", eligibility: "Eligibility", countSuffix: "colleges accept" },
        exams: [
          {
            code: "JEE Main",
            name: "Joint Entrance Examination (Main)",
            tab: "National",
            conductedBy: "National Testing Agency (NTA)",
            acceptedBy: "NITs, IIITs, GFTIs & 1,200+ Engineering Colleges",
            subjects: "Physics · Chemistry · Mathematics",
            eligibility: "Class 12 PCM or equivalent",
            count: "1,240",
            auto: true,
            color: "#6a3fb5",
            colorTo: "#9b7bf0",
            links: [
              { text: "View colleges", url: "/engineering-colleges?exam=JEE+Main" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/engineering-colleges?exam=JEE+Main" },
            ],
            visible: true,
          },
          {
            code: "MHT-CET",
            name: "Maharashtra Common Entrance Test",
            tab: "State",
            conductedBy: "State CET Cell, Maharashtra",
            acceptedBy: "COEP, VJTI, PICT & 350+ Maharashtra Institutes",
            subjects: "Physics · Chemistry · Mathematics",
            eligibility: "Class 12 PCM (45% General / 40% Reserved)",
            count: "350",
            auto: true,
            color: "#2a7b9b",
            colorTo: "#57c785",
            links: [
              { text: "View colleges", url: "/engineering-colleges/maharashtra" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/engineering-colleges/maharashtra" },
            ],
            visible: true,
          },
          {
            code: "KCET",
            name: "Karnataka Common Entrance Test",
            tab: "State",
            conductedBy: "Karnataka Examinations Authority (KEA)",
            acceptedBy: "RVCE, BMSCE, MSRIT & Karnataka Government Quota Seats",
            subjects: "Physics · Chemistry · Mathematics",
            eligibility: "Class 12 PCM with Karnataka domicile criteria",
            count: "240",
            auto: true,
            color: "#e8a317",
            colorTo: "#f9d56e",
            links: [
              { text: "View colleges", url: "/engineering-colleges/karnataka" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/engineering-colleges/karnataka" },
            ],
            visible: true,
          },
          {
            code: "VITEEE",
            name: "VIT Engineering Entrance Exam",
            tab: "University",
            conductedBy: "Vellore Institute of Technology",
            acceptedBy: "VIT Vellore, Chennai, AP & Bhopal Campuses",
            subjects: "Physics · Chemistry · Maths / Biology · English · Aptitude",
            eligibility: "Class 12 PCM/PCB with 60% aggregate",
            count: "4",
            auto: true,
            color: "#0f8f8f",
            colorTo: "#5dd6c0",
            links: [
              { text: "View colleges", url: "/engineering-colleges?exam=VITEEE" },
              { text: "Syllabus & pattern", url: "/blog" },
              { text: "Cutoff trends", url: "/engineering-colleges?exam=VITEEE" },
            ],
            visible: true,
          },
        ],
      },
      {
        key: "boarding",
        label: "Boarding Schools",
        headingText: "Explore {category}",
        headingHighlight: "By City",
        subtext: "Pick a popular boarding school city across India to explore verified residential campuses, curricula, and direct admissions.",
        tabs: ["All", "National", "Scholarship"],
        detailLabels: { acceptedBy: "Participating Schools", subjects: "Test Pattern", eligibility: "Class & Age Eligibility", countSuffix: "schools accept" },
        exams: [
          {
            code: "AISSEE",
            name: "All India Sainik Schools Entrance Examination",
            tab: "National",
            conductedBy: "National Testing Agency (NTA)",
            acceptedBy: "33+ Sainik Schools & Approved New Sainik Schools across India",
            subjects: "Mathematics · Intelligence · Language · General Knowledge / Science",
            eligibility: "Class VI (Age 10–12 yrs) & Class IX (Age 13–15 yrs)",
            count: "33+",
            auto: false,
            color: "#35115c",
            colorTo: "#6e2ca8",
            links: [
              { text: "View schools", url: "/boarding-schools" },
              { text: "Test pattern", url: "/blog" },
              { text: "Admission guide", url: "/parent-handbook" },
            ],
            visible: true,
          },
          {
            code: "RIMC",
            name: "Rashtriya Indian Military College Entrance Exam",
            tab: "National",
            conductedBy: "RIMC Dehradun (Ministry of Defence)",
            acceptedBy: "Rashtriya Indian Military College, Dehradun",
            subjects: "English · Mathematics · General Knowledge + Viva-Voce",
            eligibility: "Class VIII Admission (Age 11.5–13 yrs; Studying in Class VII)",
            count: "1",
            auto: false,
            color: "#b83b5e",
            colorTo: "#fc6a1f",
            links: [
              { text: "View schools", url: "/boarding-schools/uttarakhand/dehradun" },
              { text: "Test pattern", url: "/blog" },
              { text: "Admission guide", url: "/parent-handbook" },
            ],
            visible: true,
          },
          {
            code: "RMS CET",
            name: "Rashtriya Military Schools Common Entrance Test",
            tab: "National",
            conductedBy: "Ministry of Defence, Govt. of India",
            acceptedBy: "5 Rashtriya Military Schools (Chail, Ajmer, Belgaum, Bengaluru, Dholpur)",
            subjects: "Intelligence · General Knowledge · Mathematics · English",
            eligibility: "Class VI (Age 10–12 yrs) & Class IX (Age 13–15 yrs)",
            count: "5",
            auto: false,
            color: "#0f8f8f",
            colorTo: "#3ec1d3",
            links: [
              { text: "View schools", url: "/boarding-schools" },
              { text: "Test pattern", url: "/blog" },
              { text: "Admission guide", url: "/parent-handbook" },
            ],
            visible: true,
          },
        ],
      },
    ],
  },
  aboveFooter: {
    visible: true,
    placement: "homepage",
    title: "Welcome to ProEduServ.com – Where Education Choices Get Clear",
    htmlContent: DEFAULT_ABOVE_FOOTER_HTML,
    style: { ...DEFAULT_STYLE },
  },
  categoryHelplines: {
    boarding: { ...DEFAULT_CATEGORY_HELPLINES.boarding },
    engineering: { ...DEFAULT_CATEGORY_HELPLINES.engineering },
    management: { ...DEFAULT_CATEGORY_HELPLINES.management },
  },
  listingEditorial: {
    introEnabled: true,
    introDefaultExpanded: false,
    introByCategory: {
      boarding: DEFAULT_LISTING_INTRO_HTML.boarding,
      engineering: DEFAULT_LISTING_INTRO_HTML.engineering,
      management: DEFAULT_LISTING_INTRO_HTML.management,
    },
    highlightsBelowEnabled: true,
    highlightsBelowByCategory: {
      boarding: DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML.boarding,
      engineering: DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML.engineering,
      management: DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML.management,
    },
  },
  profileAdvisory: DEFAULT_PROFILE_ADVISORY,
  locations: [
    { city: "Dehradun", state: "Uttarakhand", slug: "dehradun", image: "", showIn: ["boarding", "engineering", "management"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 1, count: "45+", auto: true, active: true },
    { city: "Mussoorie", state: "Uttarakhand", slug: "mussoorie", image: "", showIn: ["boarding"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 2, count: "18+", auto: true, active: true },
    { city: "Pune", state: "Maharashtra", slug: "pune", image: "", showIn: ["boarding", "management", "engineering"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 3, count: "320+", auto: true, active: true },
    { city: "Mumbai", state: "Maharashtra", slug: "mumbai", image: "", showIn: ["management", "engineering"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 4, count: "280+", auto: true, active: true },
    { city: "Bengaluru", state: "Karnataka", slug: "bangalore", image: "", showIn: ["boarding", "management", "engineering"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 5, count: "410+", auto: true, active: true },
    { city: "Ooty", state: "Tamil Nadu", slug: "ooty", image: "", showIn: ["boarding"], showOn: ["footer", "homepage", "modal"], featured: false, order: 6, count: "15+", auto: true, active: true },
    { city: "Panchgani", state: "Maharashtra", slug: "panchgani", image: "", showIn: ["boarding"], showOn: ["footer", "homepage", "modal"], featured: false, order: 7, count: "14+", auto: true, active: true },
    { city: "Ajmer", state: "Rajasthan", slug: "ajmer", image: "", showIn: ["boarding"], showOn: ["footer", "homepage", "modal"], featured: false, order: 8, count: "12+", auto: true, active: true },
    { city: "New Delhi", state: "Delhi NCR", slug: "delhi", image: "", showIn: ["management", "engineering"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 9, count: "260+", auto: true, active: true },
    { city: "Hyderabad", state: "Telangana", slug: "hyderabad", image: "", showIn: ["management", "engineering"], showOn: ["footer", "homepage", "hero", "modal"], featured: true, order: 10, count: "230+", auto: true, active: true },
    { city: "Chennai", state: "Tamil Nadu", slug: "chennai", image: "", showIn: ["management", "engineering"], showOn: ["footer", "homepage", "modal"], featured: false, order: 11, count: "210+", auto: true, active: true },
    { city: "Nainital", state: "Uttarakhand", slug: "nainital", image: "", showIn: ["boarding"], showOn: ["footer", "modal"], featured: false, order: 12, count: "10+", auto: true, active: true },
  ],
};

export function deepMergeCms<T>(base: T, override: any): T {
  if (override === null || override === undefined) return base;
  if (Array.isArray(base)) {
    return (Array.isArray(override) && override.length > 0 ? override : base) as unknown as T;
  }
  if (typeof base === "object" && base !== null && typeof override === "object" && !Array.isArray(override)) {
    const out: any = { ...base };
    for (const k of Object.keys(override)) {
      const ov = override[k];
      if (ov === undefined || ov === null) continue;
      if (typeof ov === "string" && ov.trim() === "" && typeof (base as any)[k] === "string" && (base as any)[k] !== "") {
        // Keep default if admin left text empty
        continue;
      }
      if (k in out) {
        out[k] = deepMergeCms(out[k], ov);
      } else {
        out[k] = ov;
      }
    }
    if (out.footer && Array.isArray(out.footer.columns) && out.footer.columns.length > 0) {
      const hasLegacyCols = out.footer.columns.some((c: any) => {
        const t = typeof c?.title === "string" ? c.title.toLowerCase() : "";
        return t === "student tools" || t === "state portals";
      });
      if (hasLegacyCols) {
        out.footer.columns = (base as any).footer?.columns || out.footer.columns;
      } else {
        out.footer.columns = out.footer.columns.filter(
          (c: any) => (c?.title || "").trim().toLowerCase() !== "student tools"
        );
        const hasExploreBoarding = out.footer.columns.some(
          (c: any) => typeof c?.title === "string" && c.title.toLowerCase().includes("explore boarding")
        );
        if (!hasExploreBoarding && out.footer.columns[0]?.title?.toLowerCase().includes("boarding")) {
          out.footer.columns = [BOARDING_EXPLORER_FOOTER_COLUMN, ...out.footer.columns];
        }
      }
    }
    if (out.faq && Array.isArray(out.faq.items) && out.faq.items.length < 10) {
      const baseFaqs = ((base as any).faq?.items || []) as { question: string; answer: string }[];
      const mergedFaqs = [...out.faq.items];
      for (const bf of baseFaqs) {
        if (mergedFaqs.length >= 10) break;
        const key = String(bf.question || "").slice(0, 28).toLowerCase();
        if (!mergedFaqs.some((x: any) => String(x?.question || "").toLowerCase().includes(key))) {
          mergedFaqs.push(bf);
        }
      }
      out.faq.items = mergedFaqs;
    }
    for (const htmlKey of ["listingIntroHtml", "listingHighlightsBelowHtml"] as const) {
      if (out[htmlKey] && typeof out[htmlKey] === "object") {
        for (const catKey of ["boarding", "engineering", "management"] as const) {
          if (typeof out[htmlKey][catKey] === "string") {
            out[htmlKey][catKey] = out[htmlKey][catKey]
              .replace(/2026-2027/g, "2027-2028")
              .replace(/2026–2027/g, "2027–2028")
              .replace(/2026-27/g, "2027-28")
              .replace(/2026–27/g, "2027–28");
          }
        }
      }
    }
    return out;
  }
  return override as T;
}

export function styleToCss(style?: SectionStyle): React.CSSProperties {
  if (!style) return {};
  const css: React.CSSProperties = {};
  if (style.bgColor) css.backgroundColor = style.bgColor;
  if (style.headingColor) css.color = style.headingColor;
  if (style.bodyFont) css.fontFamily = style.bodyFont;
  if (style.fontSize) css.fontSize = style.fontSize;
  if (style.fontWeight) css.fontWeight = style.fontWeight as any;
  return css;
}
