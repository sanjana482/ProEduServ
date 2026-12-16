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
  infoPages: Record<string, InfoPageContent>;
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
    aboveFooter: {
    visible: true,
    placement: "homepage",
    title: "Welcome to ProEduServ.com – Where Education Choices Get Clear",
    htmlContent: DEFAULT_ABOVE_FOOTER_HTML,
    style: { ...DEFAULT_STYLE },
  },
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
        title: "Boarding Schools",
        links: [
          { label: "All Boarding Schools", url: "/boarding-schools" },
          { label: "Dehradun Schools", url: "/city/dehradun" },
          { label: "Mussoorie Boarding", url: "/city/mussoorie" },
          { label: "Ooty & Nilgiris", url: "/city/ooty" },
          { label: "Panchgani Academies", url: "/city/panchgani" },
          { label: "Shimla & Kasauli", url: "/city/shimla" },
          { label: "Bangalore Residential", url: "/city/bangalore" },
          { label: "Nainital Heritage", url: "/city/nainital" },
        ],
      },
      {
        title: "Management MBA",
        links: [
          { label: "Top 50 B-Schools", url: "/management-colleges" },
          { label: "NIRF Ranked Institutes", url: "/management-colleges?filter=nirf" },
          { label: "Executive MBA", url: "/management-colleges?filter=executive" },
          { label: "Average CTC Insights", url: "/management-colleges" },
          { label: "AACSB Accredited", url: "/management-colleges?filter=aacsb" },
          { label: "Pune Management Hub", url: "/city/pune" },
          { label: "Mumbai Tier-1 B-Schools", url: "/city/mumbai" },
          { label: "Delhi NCR Institutions", url: "/city/delhi" },
        ],
      },
      {
        title: "State Portals",
        links: [
          { label: "Maharashtra (MHT-CET)", url: "/states/maharashtra" },
          { label: "Karnataka (KEA)", url: "/states/karnataka" },
          { label: "Delhi NCR (JAC)", url: "/states/delhi-ncr" },
          { label: "Tamil Nadu (TNEA)", url: "/states/tamil-nadu" },
          { label: "Uttar Pradesh (UPTAC)", url: "/states/uttar-pradesh" },
          { label: "Telangana (TS-EAMCET)", url: "/states/telangana" },
          { label: "West Bengal (WBJEE)", url: "/states/west-bengal" },
          { label: "Uttarakhand (UTU)", url: "/states/uttarakhand" },
        ],
      },
      {
        title: "Student Tools",
        links: [
          { label: `Cutoff Predictor ${currentYear}`, url: "/engineering-colleges" },
          { label: "Fee & ROI Calculator", url: "/management-colleges" },
          { label: "Hostel Quality Index", url: "/boarding-schools" },
          { label: "Scholarship Finder", url: "/engineering-colleges" },
          { label: "Syllabus & Exam Guides", url: "/blog" },
          { label: "Multi-College Comparison", url: "/compare" },
          { label: "Parent Admission Handbook", url: "/parent-handbook" },
          { label: "Verified Alumni Network", url: "/alumni-network" },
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
      const hasExploreBoarding = out.footer.columns.some(
        (c: any) => typeof c?.title === "string" && c.title.toLowerCase().includes("explore boarding")
      );
      if (!hasExploreBoarding && out.footer.columns[0]?.title === "Boarding Schools") {
        out.footer.columns = [BOARDING_EXPLORER_FOOTER_COLUMN, ...out.footer.columns];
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
