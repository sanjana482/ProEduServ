/**
 * Mock data & stateful localStorage fallback for ProEduServ Portal APIs
 * Mirrors all endpoints from VIDYAVISTA_ /portal/* so UI & flows work end-to-end
 * even before Django portal routes are wired.
 */

import type {
  CaptchaChallenge,
  PortalInvoice,
  PortalMembership,
  PortalPlan,
  PortalUser,
  SchoolLead,
} from "./portalApi";

const MOCK_DB_KEY = "proeduserv_portal_mock_db_v1";

interface MockDbState {
  captchaAnswer: string;
  captchaQuestion: string;
  otpByEmail: Record<string, string>;
  verifiedEmails: Record<string, boolean>;
  parentProfile: {
    id: number;
    parentName: string;
    studentName: string;
    mobile: string;
    email: string;
    lookingForClass: string;
    admissionType: string;
    preferredCity: string;
    preferredBoard: string;
    profileCompletion: number;
  };
  parentEnquiries: any[];
  parentShortlistedIds: number[];
  parentReviews: any[];
  schoolAccount: {
    id: number;
    contactPerson: string;
    designation: string;
    institutionName: string;
    mobile: string;
    email: string;
    city: string;
    state: string;
    status: "pending" | "approved" | "rejected";
    schoolLinkStatus: "none" | "pending_claim" | "pending_new" | "approved" | "rejected";
    editApprovalStatus: "none" | "pending" | "approved" | "rejected";
    requestedSchoolName?: string;
    claimProof: string;
    profileCompletion: number;
    checklist: { step: number; label: string; done: boolean }[];
  };
  activeSchoolId: number;
  managedSchools: any[];
  pendingBranchClaims: any[];
  schoolCredits: {
    hasActivePlan: boolean;
    activePlanName: string;
    leadsTotal: number;
    leadsUsed: number;
    leadsRemaining: number;
    endDate: string;
    daysRemaining: number;
  };
  schoolLeads: SchoolLead[];
  schoolMemberships: PortalMembership[];
  schoolInvoices: PortalInvoice[];
}

const CATALOG_SCHOOLS = [
  {
    schoolId: 101,
    id: 101,
    slug: "the-doon-school-dehradun",
    name: "The Doon School",
    area: "Mall Road",
    city: "Dehradun",
    state: "Uttarakhand",
    pincode: "248001",
    address: "Mall Road, Krishna Nagar, Dehradun, Uttarakhand 248001",
    board: "IB",
    type: "Boarding School",
    gender: "Boys",
    gradeFrom: "Class 7",
    gradeTo: "Class 12",
    admissionStatus: "open",
    admissionSession: "2027-28",
    rating: 4.9,
    fee: 1120000,
    feeMin: 950000,
    feeMax: 1200000,
    phone: "9876501010",
    landline: "01352526400",
    email: "admissions@doonschool.edu.in",
    website: "https://www.doonschool.com",
    medium: "English",
    studentTeacherRatio: "10:1",
    schoolTiming: "7:30 AM - 4:30 PM",
    affiliationNo: "IB-001428",
    campus: "72 Acres",
    established: 1935,
    students: 580,
    teachers: 62,
    about:
      "The Doon School is one of India's premier all-boys residential schools set in a lush 72-acre campus in Dehradun, offering IB & Cambridge curricula with holistic leadership development.",
    facilities: ["Hostel", "Sports", "Science labs", "Library", "Swimming pool", "Computer lab", "Medical room", "Auditorium"],
    feeComponents: [
      { session: "2027-28", className: "Class 7 - 10", name: "Annual Boarding & Tuition", frequency: "Annually", amount: 1120000 },
      { session: "2027-28", className: "Class 11 - 12", name: "IB Diploma Tuition & Hostel", frequency: "Annually", amount: 1200000 },
    ],
    awards: [{ name: "Best Boys Boarding School in India", position: "Rank #1", year: "2025" }],
    videos: [{ title: "Campus Life at Doon", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }],
    photos: [{ url: "/images/school-placeholder.svg", caption: "Main Heritage Building" }],
    image: "/images/school-placeholder.svg",
    logoUrl: "",
    brochureUrl: "",
    reviews: [
      {
        id: 501,
        name: "Vikramaditya Rao",
        role: "Alumni Parent",
        rating: 5,
        ratingSports: 5,
        ratingExtracurricular: 5,
        ratingValue: 4,
        ratingAcademics: 5,
        ratingInfrastructure: 5,
        ratingSafety: 5,
        text: "Exceptional pastoral care, global exposure, and disciplined residential life. Faculty mentorship is unmatched.",
        isApproved: true,
        createdAt: "12 Nov 2026",
        schoolReply: "Thank you for your warm words! We remain committed to nurturing well-rounded leaders.",
        replyApproved: true,
      },
      {
        id: 502,
        name: "Meera Kapoor",
        role: "Parent (Class 9)",
        rating: 5,
        ratingAcademics: 5,
        ratingSafety: 5,
        text: "Very transparent admission process and responsive housemasters. Our son loves the sports and debating societies.",
        isApproved: true,
        createdAt: "28 Nov 2026",
        schoolReply: "",
        replyApproved: false,
      },
    ],
  },
  {
    schoolId: 102,
    id: 102,
    slug: "welham-girls-school-dehradun",
    name: "Welham Girls' School",
    area: "Dalanwala",
    city: "Dehradun",
    state: "Uttarakhand",
    board: "ICSE",
    type: "Boarding School",
    gender: "Girls",
    rating: 4.8,
    fee: 890000,
    feeMin: 820000,
    feeMax: 960000,
    image: "/images/school-placeholder.svg",
    reviews: [],
  },
  {
    schoolId: 103,
    id: 103,
    slug: "indus-international-school-pune",
    name: "Indus International School",
    area: "Mulshi",
    city: "Pune",
    state: "Maharashtra",
    board: "IB",
    type: "Boarding School",
    gender: "Co-ed",
    rating: 4.7,
    fee: 780000,
    feeMin: 680000,
    feeMax: 920000,
    image: "/images/school-placeholder.svg",
    reviews: [],
  },
  {
    schoolId: 104,
    id: 104,
    slug: "bishop-cotton-school-shimla",
    name: "Bishop Cotton School",
    area: "New Shimla",
    city: "Shimla",
    state: "Himachal Pradesh",
    board: "ICSE",
    type: "Boarding School",
    gender: "Boys",
    rating: 4.8,
    fee: 740000,
    feeMin: 700000,
    feeMax: 810000,
    image: "/images/school-placeholder.svg",
    reviews: [],
  },
  {
    schoolId: 105,
    id: 105,
    slug: "delhi-public-school-r-k-puram",
    name: "Delhi Public School, R.K. Puram",
    area: "R.K. Puram",
    city: "New Delhi",
    state: "Delhi",
    board: "CBSE",
    type: "Day",
    gender: "Co-ed",
    rating: 4.8,
    fee: 210000,
    feeMin: 185000,
    feeMax: 245000,
    image: "/images/school-placeholder.svg",
    reviews: [],
  },
  {
    schoolId: 106,
    id: 106,
    slug: "mayo-college-ajmer",
    name: "Mayo College",
    area: "Srinagar Road",
    city: "Ajmer",
    state: "Rajasthan",
    board: "CBSE",
    type: "Boarding School",
    gender: "Boys",
    rating: 4.9,
    fee: 865000,
    feeMin: 820000,
    feeMax: 920000,
    image: "/images/school-placeholder.svg",
    reviews: [],
  },
];

export const MOCK_PLANS: PortalPlan[] = [
  {
    id: 1,
    name: "Starter Growth Plan",
    slug: "starter-growth",
    planType: "yearly",
    price: 14999,
    gstPercent: 18,
    validityDays: 365,
    leadsIncluded: 100,
    description: "Complete 1-year institutional listing with 100 verified parent leads & verified badge.",
    features: [
      "100 Verified Parent Admission Leads",
      "365 Days Active Institutional Profile",
      "Verified School Badge on Search & Listing",
      "Direct Parent Call & WhatsApp Access",
    ],
    grantsFeatured: false,
    grantsRecommended: true,
    grantsTopRated: false,
    grantsVerified: true,
    isPopular: false,
  },
  {
    id: 2,
    name: "Premier Featured Plan",
    slug: "premier-featured",
    planType: "yearly",
    price: 29999,
    gstPercent: 18,
    validityDays: 365,
    leadsIncluded: 250,
    description: "Maximum visibility on homepage & city rankings plus 250 verified parent enquiries.",
    features: [
      "250 Verified Parent Admission Leads",
      "Homepage Featured + Top Rated Badges",
      "Priority Placement in City & Board Filters",
      "Dedicated Admission Counselor Support",
    ],
    grantsFeatured: true,
    grantsRecommended: true,
    grantsTopRated: true,
    grantsVerified: true,
    isPopular: true,
  },
  {
    id: 3,
    name: "Lead Booster +50",
    slug: "booster-50",
    planType: "topup",
    price: 4999,
    gstPercent: 18,
    validityDays: 365,
    leadsIncluded: 50,
    description: "Instant +50 parent lead unlock credits added to your active balance.",
    features: ["50 Extra Verified Leads", "Never expires during active year"],
    grantsFeatured: false,
    grantsRecommended: false,
    grantsTopRated: false,
    grantsVerified: false,
    isPopular: false,
  },
  {
    id: 4,
    name: "Lead Booster +100",
    slug: "booster-100",
    planType: "topup",
    price: 8999,
    gstPercent: 18,
    validityDays: 365,
    leadsIncluded: 100,
    description: "Best value +100 parent lead unlock credits for peak admission season.",
    features: ["100 Extra Verified Leads", "Priority Lead Routing"],
    grantsFeatured: false,
    grantsRecommended: false,
    grantsTopRated: false,
    grantsVerified: false,
    isPopular: true,
  },
];

function createDefaultDb(): MockDbState {
  return {
    captchaAnswer: "9",
    captchaQuestion: "4 + 5 = ?",
    otpByEmail: {},
    verifiedEmails: {},
    parentProfile: {
      id: 1,
      parentName: "Rajesh Sharma",
      studentName: "Aarav Sharma",
      mobile: "9876543210",
      email: "rajesh.sharma@gmail.com",
      lookingForClass: "Class 8",
      admissionType: "Boarding School",
      preferredCity: "Dehradun",
      preferredBoard: "CBSE",
      profileCompletion: 85,
    },
    parentEnquiries: [
      {
        id: 2001,
        applicationNumber: "PRO-2001",
        schoolId: 101,
        schoolSlug: "the-doon-school-dehradun",
        schoolName: "The Doon School",
        schoolCity: "Dehradun",
        childName: "Aarav Sharma",
        parentName: "Rajesh Sharma",
        mobile: "9876543210",
        className: "Class 8",
        session: "2027-28",
        status: "Contacted",
        adminStatus: "contacted",
        schoolStatus: "unlocked",
        isUnlocked: true,
        note: "Looking for full residential boarding with strong robotics & cricket facilities.",
        createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      },
      {
        id: 2002,
        applicationNumber: "PRO-2002",
        schoolId: 106,
        schoolSlug: "mayo-college-ajmer",
        schoolName: "Mayo College",
        schoolCity: "Ajmer",
        childName: "Aarav Sharma",
        parentName: "Rajesh Sharma",
        mobile: "9876543210",
        className: "Class 8",
        session: "2027-28",
        status: "Under Review",
        adminStatus: "pending",
        schoolStatus: "pending",
        isUnlocked: false,
        note: "Prefer CBSE curriculum with campus visit next month.",
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      },
    ],
    parentShortlistedIds: [101, 103],
    parentReviews: [
      {
        id: 901,
        schoolName: "The Doon School",
        rating: 5,
        text: "Transparent admission interaction and super supportive campus tour team. Great academic & co-curricular balance.",
        isApproved: true,
        createdAt: "18 Nov 2026",
        schoolReply: "Thank you for visiting our campus! We look forward to welcoming Aarav.",
      },
    ],
    schoolAccount: {
      id: 5001,
      contactPerson: "Dr. Ananya Deshmukh",
      designation: "Principal & Director",
      institutionName: "The Doon School",
      mobile: "9820011223",
      email: "principal@doonschool.edu.in",
      city: "Dehradun",
      state: "Uttarakhand",
      status: "approved",
      schoolLinkStatus: "approved",
      editApprovalStatus: "approved",
      claimProof: "IB-001428",
      profileCompletion: 78,
      checklist: [
        { step: 1, label: "Basic School Info & Location", done: true },
        { step: 2, label: "Contact & Social Links", done: true },
        { step: 3, label: "Academics & About School", done: true },
        { step: 4, label: "Campus Facilities", done: true },
        { step: 5, label: "Fee Structure & Breakdown", done: true },
        { step: 6, label: "Awards & Recognitions", done: true },
        { step: 7, label: "Campus Videos", done: true },
        { step: 8, label: "Cover & Gallery Photos", done: false },
        { step: 9, label: "Official Logo & Brochure", done: false },
        { step: 10, label: "Final Review & Submission", done: true },
      ],
    },
    activeSchoolId: 101,
    managedSchools: [CATALOG_SCHOOLS[0], CATALOG_SCHOOLS[2]],
    pendingBranchClaims: [],
    schoolCredits: {
      hasActivePlan: true,
      activePlanName: "Premier Featured Plan (Annual)",
      leadsTotal: 250,
      leadsUsed: 38,
      leadsRemaining: 212,
      endDate: "31 Dec 2027",
      daysRemaining: 392,
    },
    schoolLeads: [
      {
        id: 301,
        parentName: "Rajesh Sharma",
        relation: "Father",
        childName: "Aarav Sharma",
        className: "Class 8",
        session: "2027-28",
        city: "New Delhi",
        preferredLocation: "Dehradun",
        mobile: "9876543210",
        email: "rajesh.sharma@gmail.com",
        note: "Looking for full residential boarding with robotics & cricket.",
        status: "Accepted by School",
        adminStatus: "contacted",
        schoolStatus: "unlocked",
        isUnlocked: true,
        unlockedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
        schoolNote: "Campus visit scheduled for Saturday 11 AM.",
        followupDate: "2026-12-12",
        leadSourceTag: "Direct Enquiry",
        createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      },
      {
        id: 302,
        parentName: "Sunita Malhotra",
        relation: "Mother",
        childName: "Kabir Malhotra",
        className: "Class 7",
        session: "2027-28",
        city: "Gurugram",
        preferredLocation: "Dehradun / Mussoorie",
        mobile: "98XXXXXX42",
        email: "su****@outlook.com",
        note: "Interested in IB/Cambridge residential curriculum for 2027 intake.",
        status: "Pending",
        adminStatus: "verified",
        schoolStatus: "pending",
        isUnlocked: false,
        unlockedAt: "",
        schoolNote: "",
        followupDate: "",
        leadSourceTag: "Featured Listing",
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      },
      {
        id: 303,
        parentName: "Arvind Kulkarni",
        relation: "Father",
        childName: "Rohan Kulkarni",
        className: "Class 9",
        session: "2027-28",
        city: "Pune",
        preferredLocation: "Dehradun",
        mobile: "97XXXXXX19",
        email: "ar****@yahoo.co.in",
        note: "Need fee structure and scholarship details for Class 9.",
        status: "Pending",
        adminStatus: "verified",
        schoolStatus: "pending",
        isUnlocked: false,
        unlockedAt: "",
        schoolNote: "",
        followupDate: "",
        leadSourceTag: "Search Match",
        createdAt: new Date(Date.now() - 6 * 3600000).toISOString(),
      },
      {
        id: 304,
        parentName: "Neha Verma",
        relation: "Mother",
        childName: "Vivaan Verma",
        className: "Class 11",
        session: "2027-28",
        city: "Jaipur",
        preferredLocation: "Dehradun",
        mobile: "9911223344",
        email: "neha.verma@gmail.com",
        note: "Science stream + JEE/SAT guidance.",
        status: "converted",
        adminStatus: "converted",
        schoolStatus: "converted",
        isUnlocked: true,
        unlockedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        schoolNote: "Admission offer accepted and seat confirmed.",
        followupDate: "",
        leadSourceTag: "Counsellor Referral",
        createdAt: new Date(Date.now() - 12 * 86400000).toISOString(),
      },
    ],
    schoolMemberships: [],
    schoolInvoices: [
      {
        id: 801,
        invoiceNumber: "INV-PRO-2026-0801",
        planName: "Premier Featured Plan",
        planDescription: "Premier Featured Plan — 1 Year Membership (250 Verified Leads)",
        subtotal: 29999,
        discount: 0,
        gstPercent: 18,
        gstAmount: 5400,
        totalAmount: 35399,
        paymentMode: "UPI / Corporate Transfer",
        status: "paid",
        issuedDate: "01 Dec 2026",
        recipientName: "The Doon School",
        recipientAddress: "Mall Road, Dehradun, Uttarakhand",
      },
    ],
  };
}

function loadDb(): MockDbState {
  if (typeof window === "undefined") return createDefaultDb();
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY);
    if (!raw) {
      const fresh = createDefaultDb();
      localStorage.setItem(MOCK_DB_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as MockDbState;
  } catch {
    return createDefaultDb();
  }
}

function saveDb(db: MockDbState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
  } catch {}
}

function generateCaptchaCode(length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function buildCaptchaSvg(code: string): string {
  const colors = ["#4a1272", "#6b21a8", "#ea580c", "#2d0a4e", "#7c3aed"];
  const charsSvg = code
    .split("")
    .map((ch, idx) => {
      const x = 16 + idx * 19;
      const y = 30 + Math.round((Math.random() - 0.5) * 8);
      const rot = Math.round((Math.random() - 0.5) * 32);
      const color = colors[idx % colors.length];
      return `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" font-family="monospace,serif" font-size="21" font-weight="800" fill="${color}">${ch}</text>`;
    })
    .join("");

  const noiseLines = Array.from({ length: 4 })
    .map(() => {
      const y1 = Math.round(6 + Math.random() * 36);
      const y2 = Math.round(6 + Math.random() * 36);
      const cx = Math.round(40 + Math.random() * 60);
      const cy = Math.round(4 + Math.random() * 40);
      return `<path d="M4 ${y1} Q${cx} ${cy} 136 ${y2}" stroke="#c4b5fd" stroke-width="1.3" fill="none" opacity="0.85"/>`;
    })
    .join("");

  const dots = Array.from({ length: 18 })
    .map(() => {
      const cx = Math.round(6 + Math.random() * 128);
      const cy = Math.round(6 + Math.random() * 36);
      return `<circle cx="${cx}" cy="${cy}" r="1.2" fill="#9b8bb1" opacity="0.55"/>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="48" viewBox="0 0 140 48">
    <defs>
      <linearGradient id="capBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f5eaff"/>
        <stop offset="100%" stop-color="#fff7ed"/>
      </linearGradient>
    </defs>
    <rect width="140" height="48" rx="24" fill="url(#capBg)" stroke="#fdba74" stroke-width="1.5"/>
    ${dots}
    ${noiseLines}
    ${charsSvg}
  </svg>`;
}

export async function handleMockPortalRequest(path: string, options: RequestInit = {}): Promise<any> {
  const db = loadDb();
  const method = (options.method || "GET").toUpperCase();
  const body = options.body && typeof options.body === "string" ? JSON.parse(options.body) : {};

  // 1. CAPTCHA
  if (path.startsWith("/portal/auth/captcha")) {
    const code = generateCaptchaCode(6);
    db.captchaAnswer = code;
    db.captchaQuestion = code;
    saveDb(db);
    const challenge: CaptchaChallenge = {
      token: "mock-captcha-token",
      svg: buildCaptchaSvg(code),
      question: code,
    };
    return challenge;
  }

  // 2. SEND / VERIFY OTP
  if (path === "/portal/auth/send-otp" && method === "POST") {
    if (String(body.captchaAnswer || "").trim().toLowerCase() !== db.captchaAnswer.toLowerCase()) {
      const err: any = new Error("Incorrect security captcha answer. Please try again.");
      err.status = 400;
      throw err;
    }
    const email = String(body.email || "").trim().toLowerCase();
    const demoOtp = "123456";
    db.otpByEmail[email] = demoOtp;
    saveDb(db);
    return { ok: true, message: `Verification code sent to ${email}. (Demo OTP: 123456)` };
  }

  if (path === "/portal/auth/verify-otp" && method === "POST") {
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    if (otp !== (db.otpByEmail[email] || "123456")) {
      const err: any = new Error("Invalid 6-digit OTP code. Use 123456 in demo mode.");
      err.status = 400;
      throw err;
    }
    db.verifiedEmails[email] = true;
    saveDb(db);
    return { ok: true, verified: true, message: "Email verified successfully." };
  }

  // 3. LOGIN
  if (path === "/portal/auth/login" && method === "POST") {
    if (String(body.captchaAnswer || "").trim().toLowerCase() !== db.captchaAnswer.toLowerCase()) {
      const err: any = new Error("Incorrect security captcha answer.");
      err.status = 400;
      throw err;
    }
    const role: "parent" | "school" = body.role === "school" ? "school" : "parent";
    const user: PortalUser =
      role === "school"
        ? {
            id: db.schoolAccount.id,
            role: "school",
            name: db.schoolAccount.contactPerson,
            institutionName: db.schoolAccount.institutionName,
            schoolId: db.activeSchoolId,
            schoolSlug: db.managedSchools.find((s) => s.id === db.activeSchoolId)?.slug,
            email: db.schoolAccount.email,
            mobile: db.schoolAccount.mobile,
            status: db.schoolAccount.status,
            schoolLinkStatus: db.schoolAccount.schoolLinkStatus,
            editApprovalStatus: db.schoolAccount.editApprovalStatus,
            leadsRemaining: db.schoolCredits.leadsRemaining,
            profileCompletion: db.schoolAccount.profileCompletion,
          }
        : {
            id: db.parentProfile.id,
            role: "parent",
            name: db.parentProfile.parentName,
            studentName: db.parentProfile.studentName,
            email: db.parentProfile.email,
            mobile: db.parentProfile.mobile,
            profileCompletion: db.parentProfile.profileCompletion,
          };
    return { token: `mock-${role}-jwt-token`, user };
  }

  // 4. REGISTER PARENT
  if (path === "/portal/auth/parent/register" && method === "POST") {
    if (String(body.captchaAnswer || "").trim().toLowerCase() !== db.captchaAnswer.toLowerCase()) {
      const err: any = new Error("Incorrect security captcha answer.");
      err.status = 400;
      throw err;
    }
    db.parentProfile = {
      ...db.parentProfile,
      parentName: body.parentName || db.parentProfile.parentName,
      studentName: body.studentName || db.parentProfile.studentName,
      mobile: body.mobile || db.parentProfile.mobile,
      email: body.email || db.parentProfile.email,
      lookingForClass: body.lookingForClass || "Class 5",
      admissionType: body.admissionType || "Boarding School",
      preferredCity: body.preferredCity || "Dehradun",
      preferredBoard: body.preferredBoard || "CBSE",
      profileCompletion: 90,
    };
    saveDb(db);
    const user: PortalUser = {
      id: db.parentProfile.id,
      role: "parent",
      name: db.parentProfile.parentName,
      studentName: db.parentProfile.studentName,
      email: db.parentProfile.email,
      mobile: db.parentProfile.mobile,
      profileCompletion: db.parentProfile.profileCompletion,
    };
    return { token: "mock-parent-jwt-token", user };
  }

  // 5. REGISTER SCHOOL
  if (path === "/portal/auth/school/register" && method === "POST") {
    if (String(body.captchaAnswer || "").trim().toLowerCase() !== db.captchaAnswer.toLowerCase()) {
      const err: any = new Error("Incorrect security captcha answer.");
      err.status = 400;
      throw err;
    }
    db.schoolAccount = {
      ...db.schoolAccount,
      contactPerson: body.contactPerson || db.schoolAccount.contactPerson,
      designation: body.designation || db.schoolAccount.designation,
      institutionName: body.institutionName || db.schoolAccount.institutionName,
      mobile: body.mobile || db.schoolAccount.mobile,
      email: body.email || db.schoolAccount.email,
      city: body.city || db.schoolAccount.city,
      state: body.state || db.schoolAccount.state,
      claimProof: body.claimProof || "",
      status: "approved",
      schoolLinkStatus: body.selectedSchoolId ? "approved" : "pending_new",
    };
    saveDb(db);
    const user: PortalUser = {
      id: db.schoolAccount.id,
      role: "school",
      name: db.schoolAccount.contactPerson,
      institutionName: db.schoolAccount.institutionName,
      email: db.schoolAccount.email,
      mobile: db.schoolAccount.mobile,
      status: db.schoolAccount.status,
      schoolLinkStatus: db.schoolAccount.schoolLinkStatus,
    };
    return { token: "mock-school-jwt-token", user };
  }

  // 6. FORGOT / CHANGE PASSWORD
  if (path === "/portal/auth/reset-password" && method === "POST") {
    return { ok: true, message: "Password updated successfully! Please sign in with your new password." };
  }
  if (path === "/portal/auth/change-password" && method === "POST") {
    return { ok: true, message: "Password updated successfully." };
  }

  // 7. SCHOOLS SEARCH
  if (path.startsWith("/portal/schools-search")) {
    const q = decodeURIComponent(path.split("q=")[1] || "").toLowerCase();
    const matches = CATALOG_SCHOOLS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.state.toLowerCase().includes(q) ||
        s.board.toLowerCase().includes(q)
    );
    return { data: matches };
  }

  // 8. PARENT DASHBOARD
  if (path === "/portal/parent/dashboard") {
    if (method === "PUT") {
      db.parentProfile = {
        ...db.parentProfile,
        parentName: body.parentName ?? db.parentProfile.parentName,
        studentName: body.studentName ?? db.parentProfile.studentName,
        mobile: body.mobile ?? db.parentProfile.mobile,
        email: body.email ?? db.parentProfile.email,
        lookingForClass: body.lookingForClass ?? db.parentProfile.lookingForClass,
        admissionType: body.admissionType ?? db.parentProfile.admissionType,
        preferredCity: body.preferredCity ?? db.parentProfile.preferredCity,
        preferredBoard: body.preferredBoard ?? db.parentProfile.preferredBoard,
        profileCompletion: 100,
      };
      saveDb(db);
    }
    const shortlisted = CATALOG_SCHOOLS.filter((s) => db.parentShortlistedIds.includes(s.schoolId));
    return {
      profile: db.parentProfile,
      enquiries: db.parentEnquiries,
      shortlisted,
      recommendedSchools: CATALOG_SCHOOLS,
      reviews: db.parentReviews,
    };
  }

  if (path === "/portal/parent/shortlist/toggle" && method === "POST") {
    const sid = Number(body.schoolId);
    const exists = db.parentShortlistedIds.includes(sid);
    db.parentShortlistedIds = exists
      ? db.parentShortlistedIds.filter((x) => x !== sid)
      : [...db.parentShortlistedIds, sid];
    saveDb(db);
    return {
      ok: true,
      shortlisted: !exists,
      message: exists ? "Removed from Shortlisted Schools." : "Added to Shortlisted Schools.",
    };
  }

  // 9. SCHOOL DASHBOARD
  if (path === "/portal/school/dashboard") {
    const activeSchool = db.managedSchools.find((s) => s.id === db.activeSchoolId) || CATALOG_SCHOOLS[0];
    const unlockedCount = db.schoolLeads.filter((l) => l.isUnlocked).length;
    const pendingCount = db.schoolLeads.filter((l) => !l.isUnlocked && l.schoolStatus !== "rejected").length;
    const rejectedCount = db.schoolLeads.filter((l) => l.schoolStatus === "rejected").length;
    return {
      account: db.schoolAccount,
      school: activeSchool,
      credits: db.schoolCredits,
      stats: {
        totalLeads: db.schoolLeads.length,
        unlockedLeads: unlockedCount,
        pendingLeads: pendingCount,
        rejectedLeads: rejectedCount,
        reviewRequestedLeads: 0,
        shortlists: 42,
        reviews: activeSchool.reviews?.length || 2,
      },
      recentLeads: db.schoolLeads,
      memberships: db.schoolMemberships,
      invoices: db.schoolInvoices,
      plans: MOCK_PLANS,
      managedSchools: db.managedSchools,
      pendingBranchClaims: db.pendingBranchClaims,
    };
  }

  if (path === "/portal/school/request-school" && method === "POST") {
    if (body.mode === "claim") {
      const found = CATALOG_SCHOOLS.find((s) => s.schoolId === Number(body.schoolId));
      db.schoolAccount.schoolLinkStatus = "pending_claim";
      db.schoolAccount.requestedSchoolName = found?.name || "Requested School";
      db.schoolAccount.claimProof = body.claimProof || "";
    } else {
      db.schoolAccount.schoolLinkStatus = "pending_new";
      db.schoolAccount.requestedSchoolName = body.name;
    }
    saveDb(db);
    return { ok: true, message: "School request submitted for Administrator approval." };
  }

  if (path.match(/^\/portal\/school\/leads\/\d+\/unlock$/) && method === "POST") {
    if (db.schoolCredits.leadsRemaining <= 0) {
      const err: any = new Error("Not enough lead credits remaining.");
      err.status = 402;
      err.code = "NO_CREDITS";
      throw err;
    }
    const leadId = Number(path.split("/")[4]);
    db.schoolCredits.leadsRemaining -= 1;
    db.schoolCredits.leadsUsed += 1;
    let updatedLead: SchoolLead | null = null;
    db.schoolLeads = db.schoolLeads.map((l) => {
      if (l.id !== leadId) return l;
      updatedLead = {
        ...l,
        isUnlocked: true,
        status: "Accepted by School",
        schoolStatus: "unlocked",
        mobile: "9876509876",
        email: `${l.parentName.toLowerCase().replace(/\s+/g, ".")}@gmail.com`,
        unlockedAt: new Date().toISOString(),
      };
      return updatedLead;
    });
    saveDb(db);
    return { ok: true, message: "Parent contact unlocked! 1 lead credit used.", lead: updatedLead };
  }

  if (path.match(/^\/portal\/school\/leads\/\d+\/update$/) && method === "POST") {
    const leadId = Number(path.split("/")[4]);
    let updatedLead: SchoolLead | null = null;
    db.schoolLeads = db.schoolLeads.map((l) => {
      if (l.id !== leadId) return l;
      const next = { ...l };
      if (body.action === "reject") {
        next.schoolStatus = "rejected";
        next.status = "Rejected";
      } else if (body.action === "convert") {
        next.adminStatus = "converted";
        next.schoolStatus = "converted";
        next.status = "converted";
      }
      if (body.schoolNote !== undefined) next.schoolNote = body.schoolNote;
      if (body.followupDate !== undefined) next.followupDate = body.followupDate;
      updatedLead = next;
      return next;
    });
    saveDb(db);
    return { ok: true, lead: updatedLead };
  }

  if (path === "/portal/school/profile" && method === "POST") {
    const idx = db.managedSchools.findIndex((s) => s.id === db.activeSchoolId);
    if (idx >= 0) {
      db.managedSchools[idx] = { ...db.managedSchools[idx], ...body };
    }
    db.schoolAccount.editApprovalStatus = "pending";
    db.schoolAccount.profileCompletion = Math.min(100, (db.schoolAccount.profileCompletion || 78) + 4);
    saveDb(db);
    return { ok: true, message: "Profile changes saved and queued for Administrator approval." };
  }

  if (path === "/portal/coupons/check" && method === "POST") {
    const code = String(body.code || "").toUpperCase();
    const amount = Number(body.amount || 0);
    if (code === "PRO20" || code === "SAVE10" || code === "WELCOME") {
      const discountAmount = Math.round(amount * (code === "PRO20" ? 0.2 : 0.1));
      return { ok: true, code, discountAmount };
    }
    const err: any = new Error("Invalid coupon code. Try PRO20 or SAVE10.");
    err.status = 400;
    throw err;
  }

  if (path === "/portal/school/subscribe" && method === "POST") {
    const plan = MOCK_PLANS.find((p) => p.id === Number(body.planId)) || MOCK_PLANS[0];
    const discount = body.couponCode ? Math.round(plan.price * 0.1) : 0;
    const taxable = Math.max(0, plan.price - discount);
    const gstAmount = Math.round((taxable * plan.gstPercent) / 100);
    const totalAmount = taxable + gstAmount;
    db.schoolCredits.hasActivePlan = true;
    if (plan.planType !== "topup") db.schoolCredits.activePlanName = plan.name;
    db.schoolCredits.leadsTotal += plan.leadsIncluded;
    db.schoolCredits.leadsRemaining += plan.leadsIncluded;
    const inv: PortalInvoice = {
      id: Date.now(),
      invoiceNumber: `INV-PRO-${String(Math.floor(1000 + Math.random() * 9000))}`,
      planName: plan.name,
      planDescription: `${plan.name} (+${plan.leadsIncluded} Verified Leads)`,
      subtotal: plan.price,
      discount,
      gstPercent: plan.gstPercent,
      gstAmount,
      totalAmount,
      paymentMode: String(body.paymentMode || "UPI").toUpperCase(),
      status: "paid",
      issuedDate: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      recipientName: db.schoolAccount.institutionName,
      recipientAddress: `${db.schoolAccount.city}, ${db.schoolAccount.state}`,
    };
    db.schoolInvoices = [inv, ...db.schoolInvoices];
    saveDb(db);
    return { ok: true, message: `${plan.name} activated! +${plan.leadsIncluded} leads added.` };
  }

  if (path === "/portal/school/switch-branch" && method === "POST") {
    db.activeSchoolId = Number(body.schoolId);
    saveDb(db);
    return { ok: true, message: "Switched active institution dashboard." };
  }

  if (path === "/portal/school/claim-branch" && method === "POST") {
    const found = CATALOG_SCHOOLS.find((s) => s.schoolId === Number(body.schoolId));
    if (found) {
      db.pendingBranchClaims = [...db.pendingBranchClaims, { id: found.schoolId, name: found.name, city: found.city }];
      saveDb(db);
    }
    return { ok: true, message: "Branch claim submitted for Administrator verification." };
  }

  if (path.match(/^\/portal\/school\/reviews\/\d+\/reply$/) && method === "POST") {
    const rid = Number(path.split("/")[4]);
    const active = db.managedSchools.find((s) => s.id === db.activeSchoolId);
    if (active && Array.isArray(active.reviews)) {
      active.reviews = active.reviews.map((r: any) =>
        r.id === rid ? { ...r, schoolReply: body.reply, replyApproved: false } : r
      );
      saveDb(db);
    }
    return { ok: true, message: "Official reply submitted for moderation." };
  }

  return { ok: true };
}
