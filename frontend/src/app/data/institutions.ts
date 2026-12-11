export interface CourseInfo {
  name?: string;
  degree: string; // e.g. "B.Tech", "M.Tech", "MBA", "PGDM", "Class 5-12"
  branchOrSpecialization: string; // e.g. "Computer Science & Engg", "Finance", "ICSE Curriculum"
  level?: string;
  stream?: string;
  duration: string; // e.g. "4 Years", "2 Years", "Annual"
  feesText?: string;
  feePeriod?: string;
  feePeriodUnreliable?: boolean;
  annualFee: number; // in INR
  totalFee?: number; // in INR
  eligibility?: string;
  examsAccepted: string[]; // e.g. ["JEE Main", "MHT-CET"] or ["CAT", "XAT"]
  avgPackage?: number; // in INR LPA
  highestPackage?: number; // in INR LPA
  seats?: number;
}

export interface Institution {
  id: string;
  slug: string;
  name: string;
  category: "engineering" | "management" | "boarding";
  streams?: string[];
  shortDescription: string;
  state: string;
  city: string;
  area: string;
  address?: string;
  pincode?: string;
  website?: string;
  phone?: string;
  phones?: string[];
  email?: string;
  emails?: string[];
  establishedYear: number;
  rating: number;
  reviewsCount: number;
  /** real + admin-boosted page views (only set for Colleges / Boarding Schools tables) */
  viewsCount?: number;
  featured: boolean;
  image: string;
  logoUrl?: string;
  imageUrls?: string[];

  // Ownership vs Institute Type separation (Core Principle)
  ownership: "Government (Central)" | "Government (State)" | "Government-Aided" | "Private" | "Public-Private";
  instituteType: string; // e.g. "IIT", "NIT", "State Unitary University", "Deemed University", "IIM", "Private Autonomous B-School", "Independent Residential School"
  isAutonomous: boolean; // Autonomous status tag
  affiliation?: string[];

  // Accreditations & NIRF
  accreditations: string[]; // e.g. ["NAAC A++", "NBA", "AACSB", "AMBA", "NIRF Rank #17"]
  nirfRank?: number;

  // Facilities
  facilities: string[];

  // Rich optional details JSON (placements, recruiters, scholarships, faqs, etc.)
  details?: Record<string, any>;
  profileHighlights?: {
    placements_about?: string;
    campus_about?: string;
    scholarships_about?: string;
    hostel_fees_text?: string;
    faculty_list?: string[];
    exam_eligibility_rows?: Array<{ degree: string; eligibility: string; exams: string }>;
  };

  // Normalized CollegeDekho-aligned tables
  courses: CourseInfo[];
  placementRecords?: Array<Record<string, any>>;
  recruiters?: string[];
  reviewSummary?: {
    overall: number;
    infrastructure?: number | null;
    placement?: number | null;
    hostel?: number | null;
    faculty?: number | null;
    count: number;
  } | null;
  cutoffRecords?: Array<Record<string, any>>;
  scholarshipRecords?: Array<Record<string, any>>;
  rankingRecords?: Array<Record<string, any>>;
  admissionDates?: Array<Record<string, any>>;
  faqRecords?: Array<{ question: string; answer: string; display_order?: number }>;

  // Category-specific details
  boardingDetails?: {
    board: "CBSE" | "ICSE/ISC" | "IB" | "Cambridge IGCSE" | "State Board";
    gender: "Co-ed" | "Boys" | "Girls";
    boardingType: "Full Residential" | "Day-cum-Boarding" | "Weekly Boarding";
    classRange: string; // e.g. "Class 5 - 12", "Nursery - 12"
    campusAcreage?: number;
    studentTeacherRatio?: string;
  };
}

export const INSTITUTIONS_DATA: Institution[] = [
  // ==========================================
  // 1. BOARDING SCHOOLS (Bulk upload via Admin/API)
  // ==========================================

  // ==========================================
  // 2. ENGINEERING COLLEGES (Technical Facets)
  // ==========================================
  {
    id: "eng-1",
    slug: "coep-technological-university-pune",
    name: "COEP Technological University",
    category: "engineering",
    shortDescription: "Established in 1854, COEP is Asia's third oldest technical institute offering cutting-edge engineering disciplines and stellar corporate placements.",
    state: "Maharashtra",
    city: "Pune",
    area: "Shivajinagar",
    establishedYear: 1854,
    rating: 4.9,
    reviewsCount: 1420,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCuNwq1L0KGNCP6iFErrW3nESIrlCdpctljHYuTOI-sAhoZjDEEANStmzIObp64N2ga6eHfMQQ8T2jLzznz11Q0Gr07EO8SKKmh2AUUymBxa0uf7yYjWPvAyougndyE6ofb316VIrICoqLiQUoaMsNf0q3fZZTvoZQ1nLorChuDumd1IAxRbLv2OnnHhxNKzYpS0GmybaDOk-KBDKHGChsU3Bv9VOCAQlYmeBKfbq_P",
    ownership: "Government (State)",
    instituteType: "State Unitary University",
    isAutonomous: true,
    accreditations: ["NAAC A++", "NBA Accredited", "NIRF Rank #52"],
    nirfRank: 52,
    facilities: ["Hostel", "High-Performance Computing Lab", "Robotics Club", "Incubation Center", "Sports Grounds", "Wi-Fi Campus"],
    courses: [
      {
        degree: "B.Tech",
        branchOrSpecialization: "Computer Science & Engineering",
        duration: "4 Years",
        annualFee: 165000,
        examsAccepted: ["MHT-CET", "JEE Main"],
        avgPackage: 17.5,
        highestPackage: 50.5,
        seats: 120,
      },
      {
        degree: "B.Tech",
        branchOrSpecialization: "AI & Data Science",
        duration: "4 Years",
        annualFee: 165000,
        examsAccepted: ["MHT-CET", "JEE Main"],
        avgPackage: 16.8,
        highestPackage: 45.0,
        seats: 60,
      },
      {
        degree: "M.Tech",
        branchOrSpecialization: "VLSI & Embedded Systems",
        duration: "2 Years",
        annualFee: 110000,
        examsAccepted: ["GATE"],
        avgPackage: 14.2,
        highestPackage: 32.0,
        seats: 25,
      },
    ],
  },
  {
    id: "eng-2",
    slug: "vjti-mumbai",
    name: "Veermata Jijabai Technological Institute (VJTI)",
    category: "engineering",
    shortDescription: "Premier state-funded autonomous engineering institute in Mumbai celebrated for rigorous software, electronic, and civil engineering.",
    state: "Maharashtra",
    city: "Mumbai",
    area: "Matunga",
    establishedYear: 1887,
    rating: 4.8,
    reviewsCount: 1150,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDCR_YwXEGOztzUDYrEDmgx5z8kQFROgbJFwBQpzvu2lj8Of_rc2PCZr3TPXzHuisgEmzy2P8bHKebPtZHo0OjgGFbK1-CzeAjN7oIJ3cVNoYB39M2wntNOskVTgEzgGKIQRxHG8DuC-EWhXyGQSSOF3rETqCSeoMxaXJfeu0emTrqAPRMz8Ftc3b8rkoHhw1QCYKEHKbdjsFNZ9EKEXximKePPA-eOMh7_JSHCeYSV",
    ownership: "Government (State)",
    instituteType: "State University",
    isAutonomous: true,
    accreditations: ["NAAC A+", "NBA Tier-1", "NIRF Rank #82"],
    nirfRank: 82,
    facilities: ["Hostel", "Central Library", "Innovation Hub", "Cafeteria", "Sports Complex"],
    courses: [
      {
        degree: "B.Tech",
        branchOrSpecialization: "Computer Engineering",
        duration: "4 Years",
        annualFee: 140000,
        examsAccepted: ["MHT-CET", "JEE Main"],
        avgPackage: 18.2,
        highestPackage: 62.0,
        seats: 120,
      },
      {
        degree: "B.Tech",
        branchOrSpecialization: "Electronics & Communication (ECE)",
        duration: "4 Years",
        annualFee: 140000,
        examsAccepted: ["MHT-CET", "JEE Main"],
        avgPackage: 15.0,
        highestPackage: 42.0,
        seats: 90,
      },
    ],
  },
  {
    id: "eng-3",
    slug: "pict-pune",
    name: "Pune Institute of Computer Technology (PICT)",
    category: "engineering",
    shortDescription: "India's highest coding-density private engineering campus located in Pune, producing elite software architects for Google, Microsoft, and Nvidia.",
    state: "Maharashtra",
    city: "Pune",
    area: "Dhankawadi",
    establishedYear: 1983,
    rating: 4.7,
    reviewsCount: 920,
    featured: false,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAMcQAUcmJVFeigUnGvhUbpTN0U7io4DElUPXC51eVXwhAJ1ZKKVG8JMnJ8Nk-IzLnqGPXR90ZHk-gl2bP1qo1CpXs4CJfwCTHqGnWn8_wBHiEkdW8eRSdfWgnFfBE9u7M7GNLvEwdGIKiwmUwOaY3ZIqB-xadxgCJqOZBuEOYV_cyzzMOddhGN_QiWXBbPFrbnpKcSZDc-yAy0DYP1Y3y5lI1mnotpTR8n-6mLMsCH",
    ownership: "Private",
    instituteType: "Autonomous",
    isAutonomous: true,
    accreditations: ["NAAC A+", "NBA Accredited"],
    facilities: ["Hostel", "AI Incubator", "Digital Library", "Maker Space", "Auditorium"],
    courses: [
      {
        degree: "B.Tech",
        branchOrSpecialization: "Computer Science & Engineering",
        duration: "4 Years",
        annualFee: 125000,
        examsAccepted: ["MHT-CET", "JEE Main"],
        avgPackage: 15.6,
        highestPackage: 44.0,
        seats: 240,
      },
      {
        degree: "B.Tech",
        branchOrSpecialization: "Information Technology (IT)",
        duration: "4 Years",
        annualFee: 125000,
        examsAccepted: ["MHT-CET", "JEE Main"],
        avgPackage: 14.5,
        highestPackage: 38.0,
        seats: 180,
      },
    ],
  },
  {
    id: "eng-4",
    slug: "nit-surathkal",
    name: "National Institute of Technology Karnataka (NITK Surathkal)",
    category: "engineering",
    shortDescription: "Premier Institute of National Importance on the Arabian Sea coast, celebrated for world-class technical education, patents, and campus beach.",
    state: "Karnataka",
    city: "Mangalore",
    area: "Surathkal",
    establishedYear: 1960,
    rating: 4.9,
    reviewsCount: 1650,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCuNwq1L0KGNCP6iFErrW3nESIrlCdpctljHYuTOI-sAhoZjDEEANStmzIObp64N2ga6eHfMQQ8T2jLzznz11Q0Gr07EO8SKKmh2AUUymBxa0uf7yYjWPvAyougndyE6ofb316VIrICoqLiQUoaMsNf0q3fZZTvoZQ1nLorChuDumd1IAxRbLv2OnnHhxNKzYpS0GmybaDOk-KBDKHGChsU3Bv9VOCAQlYmeBKfbq_P",
    ownership: "Government (Central)",
    instituteType: "NIT",
    isAutonomous: true,
    accreditations: ["NIRF Rank #12", "NBA Tier-1", "Institute of National Importance"],
    nirfRank: 12,
    facilities: ["Hostel & Mess", "Private Beach", "Supercomputing Center", "Swimming Pool", "Innovation Center"],
    courses: [
      {
        degree: "B.Tech",
        branchOrSpecialization: "Computer Science & Engineering",
        duration: "4 Years",
        annualFee: 175000,
        examsAccepted: ["JEE Main", "DASA"],
        avgPackage: 23.5,
        highestPackage: 54.5,
        seats: 140,
      },
      {
        degree: "B.Tech",
        branchOrSpecialization: "Mechanical Engineering",
        duration: "4 Years",
        annualFee: 175000,
        examsAccepted: ["JEE Main"],
        avgPackage: 13.5,
        highestPackage: 35.0,
        seats: 120,
      },
    ],
  },
  {
    id: "eng-5",
    slug: "bits-pilani",
    name: "Birla Institute of Technology and Science (BITS Pilani)",
    category: "engineering",
    shortDescription: "India's highest-ranked private Deemed University with zero-attendance policy, Practice School internships, and startup unicorns.",
    state: "Rajasthan",
    city: "Pilani",
    area: "Vidya Vihar",
    establishedYear: 1964,
    rating: 4.9,
    reviewsCount: 1890,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAMcQAUcmJVFeigUnGvhUbpTN0U7io4DElUPXC51eVXwhAJ1ZKKVG8JMnJ8Nk-IzLnqGPXR90ZHk-gl2bP1qo1CpXs4CJfwCTHqGnWn8_wBHiEkdW8eRSdfWgnFfBE9u7M7GNLvEwdGIKiwmUwOaY3ZIqB-xadxgCJqOZBuEOYV_cyzzMOddhGN_QiWXBbPFrbnpKcSZDc-yAy0DYP1Y3y5lI1mnotpTR8n-6mLMsCH",
    ownership: "Private",
    instituteType: "Deemed University",
    isAutonomous: true,
    accreditations: ["NAAC A", "Institute of Eminence", "NIRF Rank #25"],
    nirfRank: 25,
    facilities: ["Hostel & Mess", "Innovation Garage", "Library", "Telepresence Labs", "Sports Complex"],
    courses: [
      {
        degree: "B.Tech",
        branchOrSpecialization: "Computer Science & Engineering",
        duration: "4 Years",
        annualFee: 560000,
        examsAccepted: ["BITSAT"],
        avgPackage: 22.8,
        highestPackage: 60.7,
        seats: 180,
      },
    ],
  },

  // ==========================================
  // 3. MANAGEMENT COLLEGES (MBA / PGDM Facets)
  // ==========================================
  {
    id: "mgmt-1",
    slug: "sibm-pune",
    name: "Symbiosis Institute of Business Management (SIBM)",
    category: "management",
    shortDescription: "Symbiosis flagship business school in Lavale Hills, renowned for student-driven culture, corporate partnerships, and stellar marketing & finance placements.",
    state: "Maharashtra",
    city: "Pune",
    area: "Lavale",
    establishedYear: 1978,
    rating: 4.9,
    reviewsCount: 980,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAtQ2zwHD9efiWiP0iLRBa7F-plLFyUgwzofg2Slf3L8cAI9gLgc3N3no88UHTuXQ7r3bEhRy7MkcmeBX0cD_IHjFVBrpZMPCTtYvKo1zfPK3ddOCMxKwfAT20uKpCxyBRSm-odXoxugqInNVd6SH2Tpy0uwcS4dPp3pBgizhcGzjVLWLDsNFvb_ctL01G58L4BplbfqA7xE2oNkq4i8pevctPuguHTZXsZQKUq0rP3",
    ownership: "Private",
    instituteType: "Deemed University",
    isAutonomous: true,
    accreditations: ["NIRF Rank #17", "NAAC A++", "EFMD Member"],
    nirfRank: 17,
    facilities: ["Hostel & Mess", "Auditorium", "Bloomberg Terminals", "Amphitheatre", "Swimming Pool", "Wi-Fi Campus"],
    courses: [
      {
        degree: "MBA",
        branchOrSpecialization: "Marketing",
        duration: "2 Years",
        annualFee: 1210000,
        totalFee: 2420000,
        examsAccepted: ["SNAP"],
        avgPackage: 26.77,
        highestPackage: 49.0,
        seats: 180,
      },
      {
        degree: "MBA",
        branchOrSpecialization: "Finance",
        duration: "2 Years",
        annualFee: 1210000,
        totalFee: 2420000,
        examsAccepted: ["SNAP"],
        avgPackage: 25.4,
        highestPackage: 45.0,
        seats: 90,
      },
      {
        degree: "MBA",
        branchOrSpecialization: "Human Resources (HR)",
        duration: "2 Years",
        annualFee: 1210000,
        totalFee: 2420000,
        examsAccepted: ["SNAP"],
        avgPackage: 24.8,
        highestPackage: 40.0,
        seats: 60,
      },
    ],
  },
  {
    id: "mgmt-2",
    slug: "spjimr-mumbai",
    name: "S.P. Jain Institute of Management & Research (SPJIMR)",
    category: "management",
    shortDescription: "India's top autonomous B-School with prestigious AACSB & AMBA global accreditations and revolutionary Autumn Internships.",
    state: "Maharashtra",
    city: "Mumbai",
    area: "Andheri West",
    establishedYear: 1981,
    rating: 4.8,
    reviewsCount: 710,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuBfaCeq8bT6p9aqLoH8BiRhCpFiS54y2wv3h1K008yRSMvg_ebCg5Zpn8xmFwWr_T_GaeL_1dzNQU4NWHjV5U8PtvZz57v_ZE0gElBUfz3wiyd0mpRbueCuDFT5A3svb5p-gReH8Xfzzh8Xtr2oDx_9DOyZNqb8aTJyWStLw4oxhAHTKQ-O47M_qD6wnJBy9vbeyfEcOtFrwH-1Sl3ey4QRewCSpWfAd_gFYedXnwiC",
    ownership: "Private",
    instituteType: "Private Autonomous B-School",
    isAutonomous: true,
    accreditations: ["AACSB Accredited", "AMBA Accredited", "NIRF Rank #20"],
    nirfRank: 20,
    facilities: ["Hostel", "Executive Classrooms", "Behavioral Lab", "Library", "Cafeteria"],
    courses: [
      {
        degree: "PGDM",
        branchOrSpecialization: "Finance",
        duration: "2 Years",
        annualFee: 1125000,
        totalFee: 2250000,
        examsAccepted: ["CAT", "GMAT"],
        avgPackage: 33.02,
        highestPackage: 77.8,
        seats: 120,
      },
      {
        degree: "PGDM",
        branchOrSpecialization: "Business Analytics",
        duration: "2 Years",
        annualFee: 1125000,
        totalFee: 2250000,
        examsAccepted: ["CAT", "GMAT"],
        avgPackage: 32.5,
        highestPackage: 65.0,
        seats: 60,
      },
    ],
  },
  {
    id: "mgmt-3",
    slug: "jbims-mumbai",
    name: "Jamnalal Bajaj Institute of Management Studies (JBIMS)",
    category: "management",
    shortDescription: "The CEO Factory of India, delivering highest Return on Investment (RoI) with legacy corporate mentors and Mumbai finance network.",
    state: "Maharashtra",
    city: "Mumbai",
    area: "Churchgate",
    establishedYear: 1965,
    rating: 4.9,
    reviewsCount: 910,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuDTSC3mhA2k6j-j3tpTpUDs0YsIAinRvusRmJk9MP2ORfKkbl3GAOaEu6NPkSY8Rr1P7mb_whOr4kDO7Tu8BG3DAGAp9DzQBAfvgGT42ZuaypNfckgidVMb3nrzbqxda2JTzHpcaKe-pCMHm5kIMF96QkxQ4giDts72RccI1JXKKYKO3u0936T0ZUB5cj4NjTr3__5wmIxcQFDZoOP1mawO__UWWjWkOjlZPse9lU3i",
    ownership: "Government (State)",
    instituteType: "State University",
    isAutonomous: true,
    accreditations: ["NAAC A", "AICTE Approved", "Mumbai Univ Autonomous"],
    facilities: ["Library", "Auditorium", "Computer Lab", "Corporate Hall", "Hostel"],
    courses: [
      {
        degree: "MBA",
        branchOrSpecialization: "Finance",
        duration: "2 Years",
        annualFee: 300000,
        totalFee: 600000,
        examsAccepted: ["MAH-MBA CET", "CAT"],
        avgPackage: 28.02,
        highestPackage: 44.0,
        seats: 160,
      },
      {
        degree: "MBA",
        branchOrSpecialization: "Operations",
        duration: "2 Years",
        annualFee: 300000,
        totalFee: 600000,
        examsAccepted: ["MAH-MBA CET", "CAT"],
        avgPackage: 26.5,
        highestPackage: 38.0,
        seats: 60,
      },
    ],
  },
  {
    id: "mgmt-4",
    slug: "iim-bangalore",
    name: "Indian Institute of Management Bangalore (IIM-B)",
    category: "management",
    shortDescription: "Asia's leading management school nestled in an all-stone green oasis, known for global faculty, case research, and tech entrepreneurship.",
    state: "Karnataka",
    city: "Bangalore",
    area: "Bannerghatta Road",
    establishedYear: 1973,
    rating: 5.0,
    reviewsCount: 1420,
    featured: true,
    image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAtQ2zwHD9efiWiP0iLRBa7F-plLFyUgwzofg2Slf3L8cAI9gLgc3N3no88UHTuXQ7r3bEhRy7MkcmeBX0cD_IHjFVBrpZMPCTtYvKo1zfPK3ddOCMxKwfAT20uKpCxyBRSm-odXoxugqInNVd6SH2Tpy0uwcS4dPp3pBgizhcGzjVLWLDsNFvb_ctL01G58L4BplbfqA7xE2oNkq4i8pevctPuguHTZXsZQKUq0rP3",
    ownership: "Government (Central)",
    instituteType: "IIM",
    isAutonomous: true,
    accreditations: ["EQUIS Accredited", "NIRF Rank #2", "Institute of National Importance"],
    nirfRank: 2,
    facilities: ["Hostel & Mess", "Executive Education Block", "Sports Center", "Library", "Swimming Pool"],
    courses: [
      {
        degree: "MBA",
        branchOrSpecialization: "Business Analytics",
        duration: "2 Years",
        annualFee: 1250000,
        totalFee: 2500000,
        examsAccepted: ["CAT", "GMAT"],
        avgPackage: 35.31,
        highestPackage: 80.0,
        seats: 180,
      },
      {
        degree: "Executive MBA",
        branchOrSpecialization: "Finance",
        duration: "1 Year",
        annualFee: 2900000,
        totalFee: 2900000,
        examsAccepted: ["GMAT", "GRE"],
        avgPackage: 33.8,
        highestPackage: 65.0,
        seats: 75,
      },
    ],
  },
];
