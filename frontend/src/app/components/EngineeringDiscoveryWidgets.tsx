"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useHomepageCms } from "../lib/useHomepageCms";

interface BranchItem {
  name: string;
  icon: string;
  count: number;
  avgCtc: string;
  tags: string[];
  trending: boolean;
  colors: [string, string];
}

const BRANCHES: BranchItem[] = [
  { name: "Computer Science (CSE)", icon: "code", count: 620, avgCtc: "₹12 LPA", tags: ["Computing"], trending: true, colors: ["#6a3fb5", "#9b7bf0"] },
  { name: "Information Technology", icon: "monitor", count: 410, avgCtc: "₹9.5 LPA", tags: ["Computing"], trending: false, colors: ["#3b6fd8", "#7cb4e6"] },
  { name: "AI & Data Science", icon: "chip", count: 340, avgCtc: "₹11 LPA", tags: ["Computing", "Emerging"], trending: true, colors: ["#4b2587", "#c25be0"] },
  { name: "Electronics & Comm. (ECE)", icon: "signal", count: 480, avgCtc: "₹8 LPA", tags: ["Electronics"], trending: true, colors: ["#0f8f8f", "#5dd6c0"] },
  { name: "Electrical Engineering", icon: "bolt", count: 430, avgCtc: "₹7 LPA", tags: ["Electronics"], trending: false, colors: ["#e8a317", "#f9d56e"] },
  { name: "Mechanical Engineering", icon: "gear", count: 560, avgCtc: "₹6 LPA", tags: ["Core"], trending: false, colors: ["#e2652a", "#f9a24f"] },
  { name: "Civil Engineering", icon: "build", count: 520, avgCtc: "₹5 LPA", tags: ["Core"], trending: false, colors: ["#7a5a3a", "#c8a37a"] },
  { name: "Chemical Engineering", icon: "flask", count: 190, avgCtc: "₹6.5 LPA", tags: ["Core"], trending: false, colors: ["#1c9a5a", "#7fd7a2"] },
  { name: "Aerospace Engineering", icon: "rocket", count: 70, avgCtc: "₹9 LPA", tags: ["Core", "Emerging"], trending: false, colors: ["#2c4fa8", "#6f93f0"] },
  { name: "Automobile Engineering", icon: "car", count: 130, avgCtc: "₹5.5 LPA", tags: ["Core"], trending: false, colors: ["#c4344f", "#f58a9c"] },
  { name: "Robotics & Automation", icon: "robot", count: 85, avgCtc: "₹8.5 LPA", tags: ["Electronics", "Emerging"], trending: true, colors: ["#7a3b9f", "#d08be8"] },
  { name: "Biotechnology", icon: "dna", count: 160, avgCtc: "₹5 LPA", tags: ["Emerging"], trending: false, colors: ["#2f8f4e", "#9bd86b"] },
];

const BRANCH_TABS = ["All", "Computing", "Electronics", "Core", "Emerging"];

function BranchSvg({ icon }: { icon: string }) {
  switch (icon) {
    case "code":
      return <path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14" />;
    case "monitor":
      return <path d="M3 5h18v11H3zM8 20h8M12 16v4" />;
    case "chip":
      return <path d="M9 9h6v6H9zM12 3v4M12 17v4M3 12h4M17 12h4M7 7l2 2M15 15l2 2M17 7l-2 2M7 17l2-2" />;
    case "signal":
      return (
        <>
          <path d="M12 12v9M8 21h8M5.5 8a9 9 0 0 1 13 0M8.5 11a5 5 0 0 1 7 0" />
          <circle cx="12" cy="12" r="1" />
        </>
      );
    case "bolt":
      return <path d="M13 2L4 14h7l-1 8 9-12h-7z" />;
    case "gear":
      return (
        <>
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M5 19l2-2" />
        </>
      );
    case "build":
      return <path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6M8 11h2M14 11h2" />;
    case "flask":
      return <path d="M9 3h6M10 3v6L4 20h16L14 9V3M7 15h10" />;
    case "rocket":
      return (
        <>
          <path d="M12 2c3 3 4 7 4 11l-4 4-4-4c0-4 1-8 4-11zM8 17l-3 3M16 17l3 3" />
          <circle cx="12" cy="9" r="1.2" />
        </>
      );
    case "car":
      return <path d="M3 14l2-6h14l2 6v4H3zM7 18v2M17 18v2M6 14h12" />;
    case "robot":
      return (
        <>
          <path d="M6 8h12v10H6zM12 4v4M3 12v3M21 12v3M9 17h6" />
          <circle cx="9" cy="13" r=".8" />
          <circle cx="15" cy="13" r=".8" />
        </>
      );
    default:
      return <path d="M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12M9 7h6M9 17h6" />;
  }
}

const FEE_RANGES: [number, number | null, number, string][] = [
  [0, 1, 210, "Mostly Government"],
  [1, 2, 340, "Govt & Private"],
  [2, 4, 520, "Private"],
  [4, 8, 430, "Private · Autonomous"],
  [8, 12, 260, "Top Private"],
  [12, 16, 140, "Premium"],
  [16, null, 90, "Premium · Deemed"],
];
const MAX_FEE_COUNT = Math.max(...FEE_RANGES.map((r) => r[2]));

const formatLakhsUnit = (l: number) =>
  l >= 1 ? `${Number(l.toFixed(2))}${l === 1 ? " Lakh" : " Lakhs"}` : `${Math.round(l * 100)}k`;

const formatFeeLabel = (lo: number, hi: number | null) => {
  if (lo === 0 && hi !== null) return `Below ₹${formatLakhsUnit(hi)}`;
  if (hi === null) return `Above ₹${formatLakhsUnit(lo)}`;
  return lo >= 1
    ? `₹${Number(lo.toFixed(2))} – ${Number(hi.toFixed(2))} Lakhs`
    : `₹${formatLakhsUnit(lo)} – ₹${formatLakhsUnit(hi)}`;
};

interface ExamItem {
  short: string;
  full: string;
  by: string;
  levels: string[];
  acceptedBy: string;
  subjects: string;
  eligibility: string;
  count: number;
  colors: [string, string];
}

const ENTRANCE_EXAMS: ExamItem[] = [
  { short: "JEE Main", full: "Joint Entrance Examination (Main)", by: "National Testing Agency (NTA)", levels: ["National"], acceptedBy: "NITs, IIITs, GFTIs and other central institutes", subjects: "Physics · Chemistry · Mathematics", eligibility: "Class 12 (PCM) or equivalent", count: 1240, colors: ["#6a3fb5", "#9b7bf0"] },
  { short: "JEE Advanced", full: "Joint Entrance Examination (Advanced)", by: "IITs (rotating organising IIT)", levels: ["National"], acceptedBy: "Indian Institutes of Technology (IITs)", subjects: "Physics · Chemistry · Mathematics", eligibility: "Qualify JEE Main (top rank-holders)", count: 23, colors: ["#c4344f", "#f58a9c"] },
  { short: "GATE", full: "Graduate Aptitude Test in Engineering", by: "IISc and IITs (rotating)", levels: ["National", "Postgraduate"], acceptedBy: "M.Tech at IITs, NITs and PSU recruitment", subjects: "Branch-specific paper", eligibility: "B.E. / B.Tech final-year or graduates", count: 890, colors: ["#2c4fa8", "#6f93f0"] },
  { short: "BITSAT", full: "BITS Admission Test", by: "BITS Pilani", levels: ["University"], acceptedBy: "BITS Pilani, Goa and Hyderabad campuses", subjects: "Physics · Chemistry · Maths · English · Logical Reasoning", eligibility: "Class 12 with PCM (+ English)", count: 3, colors: ["#e2652a", "#f9a24f"] },
  { short: "VITEEE", full: "VIT Engineering Entrance Exam", by: "Vellore Institute of Technology", levels: ["University"], acceptedBy: "VIT campuses", subjects: "Physics · Chemistry · Maths / Biology · English · Aptitude", eligibility: "Class 12 with PCM", count: 4, colors: ["#0f8f8f", "#5dd6c0"] },
  { short: "SRMJEEE", full: "SRM Joint Engineering Entrance Exam", by: "SRM Institute of Science and Technology", levels: ["University"], acceptedBy: "SRM campuses", subjects: "Physics · Chemistry · Maths", eligibility: "Class 12 with PCM", count: 5, colors: ["#7a3b9f", "#d08be8"] },
  { short: "MHT-CET", full: "Maharashtra Common Entrance Test", by: "State CET Cell, Maharashtra", levels: ["State"], acceptedBy: "Engineering colleges in Maharashtra", subjects: "Physics · Chemistry · Mathematics", eligibility: "Class 12 (PCM); domicile quota applies", count: 360, colors: ["#1c9a5a", "#7fd7a2"] },
  { short: "KCET", full: "Karnataka Common Entrance Test", by: "Karnataka Examinations Authority", levels: ["State"], acceptedBy: "Colleges in Karnataka (government quota seats)", subjects: "Physics · Chemistry · Mathematics", eligibility: "Class 12 (PCM); Karnataka criteria", count: 240, colors: ["#e8a317", "#f9d56e"] },
  { short: "COMEDK", full: "COMEDK UGET", by: "COMEDK", levels: ["State"], acceptedBy: "Private engineering colleges in Karnataka", subjects: "Physics · Chemistry · Mathematics", eligibility: "Class 12 (PCM); minimum marks apply", count: 190, colors: ["#3b6fd8", "#7cb4e6"] },
  { short: "EAPCET", full: "Engineering, Agriculture & Pharmacy CET (TS / AP)", by: "State higher education councils", levels: ["State"], acceptedBy: "Colleges in Telangana and Andhra Pradesh", subjects: "Maths · Physics · Chemistry", eligibility: "Class 12 (MPC); state criteria", count: 420, colors: ["#4b2587", "#c25be0"] },
  { short: "WBJEE", full: "West Bengal Joint Entrance Examination", by: "West Bengal JEE Board", levels: ["State"], acceptedBy: "Colleges in West Bengal", subjects: "Physics · Chemistry · Mathematics", eligibility: "Class 12 (PCM)", count: 150, colors: ["#7a5a3a", "#c8a37a"] },
  { short: "KEAM", full: "Kerala Engineering Architecture Medical", by: "Commissioner for Entrance Examinations, Kerala", levels: ["State"], acceptedBy: "Colleges in Kerala", subjects: "Physics · Chemistry · Mathematics", eligibility: "Class 12 (PCM); Kerala criteria", count: 130, colors: ["#2f8f4e", "#9bd86b"] },
];

const EXAM_TABS = ["All", "National", "State", "University", "Postgraduate"];

const MBA_BRANCHES: BranchItem[] = [
  { name: "Finance & FinTech", icon: "chart", count: 490, avgCtc: "₹14 LPA", tags: ["Core"], trending: true, colors: ["#6a3fb5", "#9b7bf0"] },
  { name: "Marketing & Brand Mgmt", icon: "signal", count: 520, avgCtc: "₹13 LPA", tags: ["Core"], trending: true, colors: ["#e2652a", "#f9a24f"] },
  { name: "Business Analytics", icon: "chip", count: 310, avgCtc: "₹15 LPA", tags: ["Emerging"], trending: true, colors: ["#4b2587", "#c25be0"] },
  { name: "Human Resources (HR)", icon: "build", count: 390, avgCtc: "₹11 LPA", tags: ["Core"], trending: false, colors: ["#0f8f8f", "#5dd6c0"] },
  { name: "Operations & Supply Chain", icon: "gear", count: 280, avgCtc: "₹12.5 LPA", tags: ["Core"], trending: false, colors: ["#2c4fa8", "#6f93f0"] },
  { name: "International Business", icon: "rocket", count: 185, avgCtc: "₹13.5 LPA", tags: ["Emerging"], trending: false, colors: ["#7a3b9f", "#d08be8"] },
  { name: "Healthcare & Hospital Mgmt", icon: "dna", count: 140, avgCtc: "₹10.5 LPA", tags: ["Specialized"], trending: false, colors: ["#1c9a5a", "#7fd7a2"] },
  { name: "Entrepreneurship & Family Biz", icon: "bolt", count: 120, avgCtc: "₹12 LPA", tags: ["Emerging"], trending: false, colors: ["#e8a317", "#f9d56e"] },
];
const MBA_TABS = ["All", "Core", "Emerging", "Specialized"];

const SCHOOL_BOARDS: BranchItem[] = [
  { name: "CBSE Residential", icon: "build", count: 540, avgCtc: "₹3.5L – ₹7L/yr", tags: ["National"], trending: true, colors: ["#6a3fb5", "#9b7bf0"] },
  { name: "ICSE / ISC Boarding", icon: "monitor", count: 260, avgCtc: "₹4.5L – ₹9L/yr", tags: ["National"], trending: true, colors: ["#2c4fa8", "#6f93f0"] },
  { name: "IB Diploma & PYP", icon: "rocket", count: 115, avgCtc: "₹8L – ₹16L/yr", tags: ["International"], trending: true, colors: ["#4b2587", "#c25be0"] },
  { name: "Cambridge (IGCSE)", icon: "chip", count: 145, avgCtc: "₹6L – ₹14L/yr", tags: ["International"], trending: false, colors: ["#0f8f8f", "#5dd6c0"] },
  { name: "Girls Boarding Schools", icon: "dna", count: 110, avgCtc: "₹4L – ₹10L/yr", tags: ["Format"], trending: false, colors: ["#c4344f", "#f58a9c"] },
  { name: "Boys Heritage Schools", icon: "gear", count: 95, avgCtc: "₹5L – ₹12L/yr", tags: ["Format"], trending: false, colors: ["#e2652a", "#f9a24f"] },
  { name: "Co-Ed Boarding Campuses", icon: "signal", count: 480, avgCtc: "₹3.8L – ₹11L/yr", tags: ["Format"], trending: true, colors: ["#1c9a5a", "#7fd7a2"] },
];
const BOARD_TABS = ["All", "National", "International", "Format"];

const MBA_EXAMS: ExamItem[] = [
  { short: "CAT", full: "Common Admission Test", by: "Indian Institutes of Management (IIMs)", levels: ["National"], acceptedBy: "IIMs, FMS, MDI, SPJIMR, IIT DoMS & 1,000+ B-Schools", subjects: "VARC · DILR · Quantitative Ability", eligibility: "Bachelor's degree with 50% marks", count: 1150, colors: ["#6a3fb5", "#9b7bf0"] },
  { short: "XAT", full: "Xavier Aptitude Test", by: "XLRI Jamshedpur", levels: ["National"], acceptedBy: "XLRI, XIMB, IMT, TAPMI, Great Lakes & 800+ institutes", subjects: "VALR · Decision Making · QADI · GK", eligibility: "Recognized Bachelor's degree", count: 820, colors: ["#c4344f", "#f58a9c"] },
  { short: "SNAP", full: "Symbiosis National Aptitude Test", by: "Symbiosis International University", levels: ["University"], acceptedBy: "SIBM Pune, SCMHRD, SIIB, SIOM & 16 SIU institutes", subjects: "General English · Analytical & Logical · Quant", eligibility: "Graduation with 50% (45% SC/ST)", count: 16, colors: ["#e2652a", "#f9a24f"] },
  { short: "NMAT", full: "NMAT by GMAC", by: "Graduate Management Admission Council", levels: ["National"], acceptedBy: "NMIMS, KJ Somaiya, XIM, TAPMI, SDA Bocconi", subjects: "Language Skills · Quant · Logical Reasoning", eligibility: "Bachelor's degree in any discipline", count: 55, colors: ["#0f8f8f", "#5dd6c0"] },
  { short: "CMAT", full: "Common Management Admission Test", by: "National Testing Agency (NTA)", levels: ["National"], acceptedBy: "JBIMS, SIMSREE, Welingkar, GIM & AICTE colleges", subjects: "Quant · Logical · Language · GK · Innovation", eligibility: "Graduation in any stream", count: 950, colors: ["#2c4fa8", "#6f93f0"] },
  { short: "MAH-MBA CET", full: "Maharashtra MBA Common Entrance Test", by: "State CET Cell, Maharashtra", levels: ["State"], acceptedBy: "JBIMS, SIMSREE, PUMBA & Maharashtra B-Schools", subjects: "Logical · Abstract · Quant · Verbal", eligibility: "Graduation with 50%", count: 330, colors: ["#1c9a5a", "#7fd7a2"] },
];
const MBA_EXAM_TABS = ["All", "National", "State", "University"];

const BOARDING_HUBS: ExamItem[] = [
  { short: "Dehradun", full: "Dehradun Valley Heritage Hub", by: "Uttarakhand Residential Cluster", levels: ["North"], acceptedBy: "The Doon School, Welham, Kasiga, Woodstock nearby", subjects: "CBSE · CISCE · IB Diploma · Cambridge", eligibility: "Classes 1–12 • Admissions Nov–Mar", count: 48, colors: ["#6a3fb5", "#9b7bf0"] },
  { short: "Mussoorie", full: "Mussoorie Hill Station Schools", by: "Garhwal Himalayan Cluster", levels: ["North"], acceptedBy: "Woodstock School, Wynberg-Allen, St. George's", subjects: "IB · Cambridge IGCSE · ICSE/ISC", eligibility: "Classes 3–12 • International & Heritage", count: 22, colors: ["#2c4fa8", "#6f93f0"] },
  { short: "Ajmer", full: "Ajmer Royal Heritage Campuses", by: "Rajasthan Residential Cluster", levels: ["West"], acceptedBy: "Mayo College, Mayo College Girls' School", subjects: "CBSE · Cambridge · Equestrian & Sports", eligibility: "Classes 4–12 • Entrance Assessment", count: 16, colors: ["#e2652a", "#f9a24f"] },
  { short: "Ooty", full: "Ooty & Nilgiris Residential Belt", by: "Tamil Nadu Hill Cluster", levels: ["South"], acceptedBy: "Lawrence School Lovedale, Good Shepherd, Hebron", subjects: "CBSE · ICSE · IB · IGCSE", eligibility: "Classes 1–12 • 100+ Acre Green Campuses", count: 28, colors: ["#0f8f8f", "#5dd6c0"] },
  { short: "Panchgani", full: "Panchgani & Mahabaleshwar", by: "Sahyadri Boarding Cluster", levels: ["West"], acceptedBy: "New Era, Sanjeewan Vidyalaya, St. Peter's", subjects: "CBSE · ICSE · State Board", eligibility: "Classes 1–12 • Near Pune & Mumbai", count: 25, colors: ["#1c9a5a", "#7fd7a2"] },
  { short: "Bengaluru", full: "Bengaluru Global Residential", by: "Karnataka International Cluster", levels: ["South"], acceptedBy: "TISB, Indus International, Jain International", subjects: "IB PYP/MYP/DP · Cambridge · CBSE", eligibility: "Day-cum-Boarding & Weekly Boarding", count: 35, colors: ["#7a3b9f", "#d08be8"] },
];
interface BoardingCityHub {
  city: string;
  state: string;
  citySlug: string;
  stateSlug: string;
  region: "North" | "South" | "West" | "East";
  tagline: string;
  topSchools: string;
  boards: string;
  boardingInfo: string;
  fallbackCount: string;
  colors: [string, string];
}

const BOARDING_CITY_HUBS: BoardingCityHub[] = [
  { city: "Dehradun", state: "Uttarakhand", citySlug: "dehradun", stateSlug: "uttarakhand", region: "North", tagline: "India's Boarding School Capital", topSchools: "The Doon School, Welham Boys' & Girls', Kasiga, Hopetown", boards: "CBSE · ICSE / ISC · IB · Cambridge", boardingInfo: "Classes 1–12 · Full & Weekly Residential", fallbackCount: "48+", colors: ["#430d6e", "#7c3aed"] },
  { city: "Mussoorie", state: "Uttarakhand", citySlug: "mussoorie", stateSlug: "uttarakhand", region: "North", tagline: "Himalayan Heritage Campuses", topSchools: "Woodstock School, Wynberg-Allen, St. George's College", boards: "IB · Cambridge IGCSE · ICSE / ISC", boardingInfo: "Classes 3–12 · Heritage & International Boarding", fallbackCount: "22+", colors: ["#2c4fa8", "#6f93f0"] },
  { city: "Bengaluru", state: "Karnataka", citySlug: "bengaluru", stateSlug: "karnataka", region: "South", tagline: "Global International Boarding Hub", topSchools: "TISB, Indus International, Jain International, Stonehill", boards: "IB PYP/MYP/DP · Cambridge · CBSE", boardingInfo: "Classes 1–12 · Day-cum-Boarding & Weekly", fallbackCount: "38+", colors: ["#6d28d9", "#c084fc"] },
  { city: "Pune", state: "Maharashtra", citySlug: "pune", stateSlug: "maharashtra", region: "West", tagline: "Academic & Sports Residential Belt", topSchools: "Mercedes-Benz International, Cathedral Vidya, Indus Pune", boards: "CBSE · IB · IGCSE · ICSE", boardingInfo: "Classes 1–12 · Full & Weekday Boarding", fallbackCount: "34+", colors: ["#b83b5e", "#fc6a1f"] },
  { city: "Ooty", state: "Tamil Nadu", citySlug: "ooty", stateSlug: "tamil-nadu", region: "South", tagline: "Nilgiris Green Hill Campuses", topSchools: "Lawrence School Lovedale, Good Shepherd, Hebron School", boards: "CBSE · ICSE · IB · IGCSE", boardingInfo: "Classes 1–12 · 100+ Acre Hilltop Campuses", fallbackCount: "28+", colors: ["#0f8f8f", "#3ec1d3"] },
  { city: "Panchgani", state: "Maharashtra", citySlug: "panchgani", stateSlug: "maharashtra", region: "West", tagline: "Sahyadri Hill Boarding Cluster", topSchools: "New Era High School, St. Peter's, Sanjeewan Vidyalaya", boards: "CBSE · ICSE · State Board", boardingInfo: "Classes 1–12 · Close to Pune & Mumbai", fallbackCount: "25+", colors: ["#1c9a5a", "#5dd6c0"] },
  { city: "Ajmer", state: "Rajasthan", citySlug: "ajmer", stateSlug: "rajasthan", region: "West", tagline: "Royal Heritage Boarding Schools", topSchools: "Mayo College, Mayo College Girls' School, Sophia", boards: "CBSE · Cambridge · CISCE", boardingInfo: "Classes 4–12 · Sports & Equestrian Campuses", fallbackCount: "16+", colors: ["#d97706", "#f59e0b"] },
  { city: "Shimla", state: "Himachal Pradesh", citySlug: "shimla", stateSlug: "himachal-pradesh", region: "North", tagline: "Historic Himalayan Boarding Schools", topSchools: "Bishop Cotton School, Lawrence School Sanawar nearby", boards: "ICSE / ISC · CBSE", boardingInfo: "Classes 3–12 · Heritage Residential Traditions", fallbackCount: "18+", colors: ["#1d4ed8", "#60a5fa"] },
  { city: "Nainital", state: "Uttarakhand", citySlug: "nainital", stateSlug: "uttarakhand", region: "North", tagline: "Lake-Town Residential Campuses", topSchools: "Sherwood College, St. Joseph's, Birla Vidya Mandir", boards: "ICSE / ISC · CBSE", boardingInfo: "Classes 3–12 · All-Round Residential Education", fallbackCount: "15+", colors: ["#047857", "#34d399"] },
  { city: "Jaipur", state: "Rajasthan", citySlug: "jaipur", stateSlug: "rajasthan", region: "West", tagline: "Modern & Heritage Boarding Hub", topSchools: "Jayshree Periwal Global, MGD Girls' School, Neerja Modi", boards: "IB · Cambridge · CBSE", boardingInfo: "Classes 1–12 · Co-Ed & Girls Boarding", fallbackCount: "24+", colors: ["#c2410c", "#fb923c"] },
  { city: "Darjeeling", state: "West Bengal", citySlug: "darjeeling", stateSlug: "west-bengal", region: "East", tagline: "Eastern Himalayan Boarding Schools", topSchools: "St. Paul's School, North Point, Loreto Convent", boards: "ICSE / ISC · CBSE", boardingInfo: "Classes 1–12 · Classic Hill Station Boarding", fallbackCount: "14+", colors: ["#4f46e5", "#818cf8"] },
  { city: "Hyderabad", state: "Telangana", citySlug: "hyderabad", stateSlug: "telangana", region: "South", tagline: "Premier South India Residential Hub", topSchools: "Hyderabad Public School, Aga Khan Academy, Sreenidhi", boards: "IB · Cambridge · CBSE · ICSE", boardingInfo: "Classes 1–12 · Modern Boarding Campuses", fallbackCount: "26+", colors: ["#7e22ce", "#e879f9"] },
];
const BOARDING_CITY_TABS: Array<"All" | "North" | "South" | "West" | "East"> = ["All", "North", "South", "West", "East"];

const BOARDING_HUB_TABS = ["All", "North", "South", "West"];

export default function EngineeringDiscoveryWidgets({ category = "Engineering" }: { category?: string }) {
  const { cms, dbStats } = useHomepageCms();
  const mode = category.toLowerCase().includes("boarding")
    ? "boarding"
    : category.toLowerCase().includes("management") || category.toLowerCase().includes("mba")
    ? "management"
    : "engineering";

  const rawExamCats = cms.examExplorer?.categories || [];
  const examOrder: Record<string, number> = { boarding: 0, engineering: 1, management: 2 };
  const examCats = [...rawExamCats].sort(
    (a, b) => (examOrder[a.key] ?? 9) - (examOrder[b.key] ?? 9)
  );
  const [selectedExamCatKey, setSelectedExamCatKey] = useState<string>("boarding");
  const [branchCat, setBranchCat] = useState<"boarding" | "engineering" | "management">(mode);
  const [feeCat, setFeeCat] = useState<"boarding" | "engineering" | "management">(mode);

  useEffect(() => {
    setBranchCat(mode);
    setFeeCat(mode);
  }, [mode]);

  const activeExamCat = examCats.find((c) => c.key === selectedExamCatKey) || examCats[0];

  const activeBranches = branchCat === "boarding" ? SCHOOL_BOARDS : branchCat === "management" ? MBA_BRANCHES : BRANCHES;
  const activeBranchTabs = branchCat === "boarding" ? BOARD_TABS : branchCat === "management" ? MBA_TABS : BRANCH_TABS;
  const activeExamTabs = activeExamCat?.tabs?.length ? activeExamCat.tabs : ["All", "National", "State"];
  const branchCategoryRoute = branchCat === "boarding" ? "/boarding-schools" : branchCat === "management" ? "/management-colleges" : "/engineering-colleges";
  const feeCategoryRoute = feeCat === "boarding" ? "/boarding-schools" : feeCat === "management" ? "/management-colleges" : "/engineering-colleges";
  const categoryRoute = mode === "boarding" ? "/boarding-schools" : mode === "management" ? "/management-colleges" : "/engineering-colleges";

  const resolveExamCount = (code: string, fallbackCount: string, isAuto: boolean) => {
    if (isAuto && dbStats?.examCounts) {
      const key = code.trim().toUpperCase();
      const dbHit = dbStats.examCounts[key];
      if (typeof dbHit === "number" && dbHit > 0) return dbHit.toLocaleString("en-IN");
    }
    return fallbackCount;
  };

  const activeExams: ExamItem[] = (activeExamCat?.exams || [])
    .filter((ex) => ex.visible !== false)
    .map((ex) => ({
      short: ex.code,
      full: ex.name,
      by: ex.conductedBy,
      levels: [ex.tab],
      acceptedBy: ex.acceptedBy,
      subjects: ex.subjects,
      eligibility: ex.eligibility,
      count: Number(String(ex.count).replace(/[^\d]/g, "")) || 0,
      displayCount: resolveExamCount(ex.code, ex.count, ex.auto),
      colors: [ex.color || "#5b2a86", ex.colorTo || "#8f5de8"] as [string, string],
      links: ex.links || [],
    })) as any[];

  // Widget 1: Branch/Board Explorer state
  const [activeTab, setActiveTab] = useState("All");
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [scrollProgress, setScrollProgress] = useState({ width: 30, left: 0 });
  const dragState = useRef({ down: false, sx: 0, s0: 0, moved: false });

  useEffect(() => {
    setActiveTab("All");
    setExamTab("All");
    setSelectedExamIdx(0);
  }, [mode]);

  const filteredBranches = activeBranches.filter(
    (b) => activeTab === "All" || b.tags.includes(activeTab)
  );

  const updateScrollState = useCallback(() => {
    const g = gridRef.current;
    if (!g) return;
    const sl = g.scrollLeft;
    const cw = g.clientWidth;
    const sw = g.scrollWidth;
    const mx = sw - cw;
    setCanPrev(sl >= 8);
    setCanNext(sl < mx - 8);
    setScrollProgress({
      width: sw ? Math.min(100, (cw / sw) * 100) : 100,
      left: sw ? (sl / sw) * 100 : 0,
    });
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => window.removeEventListener("resize", updateScrollState);
  }, [activeTab, updateScrollState]);

  const scrollByAmount = (dir: number) => {
    const g = gridRef.current;
    if (!g) return;
    g.scrollBy({ left: dir * g.clientWidth * 0.8, behavior: "smooth" });
  };

  // Widget 2: Fees Explorer state
  const [feeMode, setFeeMode] = useState<"t" | "y">("t");
  const [budgetVal, setBudgetVal] = useState<number>(6);
  const divisor = feeMode === "t" ? 1 : 4;

  const activeRangeIndex = FEE_RANGES.findIndex((r) => {
    const total = budgetVal * divisor;
    return total >= r[0] && (r[1] === null || total < r[1]);
  });

  const handleModeSwitch = (mode: "t" | "y") => {
    setFeeMode(mode);
    setBudgetVal(mode === "t" ? 6 : 1.5);
  };

  const activeRange = activeRangeIndex >= 0 ? FEE_RANGES[activeRangeIndex] : null;

  // Widget 3: Entrance Exam (Colleges) OR Boarding School Cities (ONLY for Boarding Schools)
  const [examTab, setExamTab] = useState("All");
  const [selectedExamIdx, setSelectedExamIdx] = useState(0);
  const [boardingRegionTab, setBoardingRegionTab] = useState<"All" | "North" | "South" | "West" | "East">("All");
  const [boardingCitySearch, setBoardingCitySearch] = useState("");
  const [selectedCityIdx, setSelectedCityIdx] = useState(0);
  const isBoardingCityMode = (activeExamCat?.key || selectedExamCatKey) === "boarding";

  const allBoardingCities: BoardingCityHub[] = React.useMemo(() => {
    const map = new Map<string, BoardingCityHub>();
    for (const h of BOARDING_CITY_HUBS) {
      map.set(h.citySlug.toLowerCase(), h);
    }
    const dbMap = dbStats?.boardingCityCounts || {};
    for (const [rawName, cnt] of Object.entries(dbMap)) {
      const name = rawName.trim();
      if (!name) continue;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      if (!slug || map.has(slug)) continue;
      const titleName = name.replace(/\b\w/g, (ch) => ch.toUpperCase());
      map.set(slug, {
        city: titleName,
        state: "India",
        citySlug: slug,
        stateSlug: "",
        region: "North",
        tagline: `Verified Boarding Schools in ${titleName}`,
        topSchools: `Explore top residential campuses in ${titleName}`,
        boards: "CBSE · ICSE / ISC · IB · State Board",
        boardingInfo: "Full & Weekly Residential · Verified Fees",
        fallbackCount: `${cnt}+`,
        colors: ["#5b2a86", "#8f5de8"],
      });
    }
    return Array.from(map.values());
  }, [dbStats?.boardingCityCounts]);

  const filteredBoardingCities = allBoardingCities.filter((c) => {
    const regionOk = boardingRegionTab === "All" || c.region === boardingRegionTab || c.state === "India";
    const q = boardingCitySearch.trim().toLowerCase();
    const searchOk = !q || c.city.toLowerCase().includes(q) || c.state.toLowerCase().includes(q);
    return regionOk && searchOk;
  });
  const activeBoardingCity = filteredBoardingCities[selectedCityIdx] || filteredBoardingCities[0];
  const resolveBoardingCityCount = (cityHub: BoardingCityHub) => {
    const map = dbStats?.boardingCityCounts || {};
    const liveHit = map[cityHub.city.toLowerCase()] || map[cityHub.citySlug.toLowerCase()];
    if (typeof liveHit === "number" && liveHit > 0) return `${liveHit}+`;
    return cityHub.fallbackCount;
  };
  const filteredExams = activeExams.filter(
    (e) => examTab === "All" || e.levels.includes(examTab)
  );
  const activeExam = filteredExams[selectedExamIdx] || filteredExams[0];

  return (
    <>
      {/* ================================================================= */}
      {/* SECTION 1: EXPLORE BY BRANCH / SPECIALIZATION / BOARD              */}
      {/* ================================================================= */}
      <section className="w-full py-20 md:py-28 bg-white border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2">
                {branchCat === "boarding" ? "Curriculum & Boarding Explorer" : branchCat === "management" ? "MBA Specialization Explorer" : "Interactive Branch Explorer"}
              </span>
              <h2 className="font-serif text-3xl md:text-5xl text-primary font-bold leading-tight">
                {branchCat === "boarding" ? "Explore Boarding Schools " : branchCat === "management" ? "Explore Management Colleges " : "Explore Engineering Colleges "}
                <span className="italic text-primary-container">
                  {branchCat === "boarding" ? "By Board" : branchCat === "management" ? "By Specialization" : "By Branch"}
                </span>
              </h2>
              <p className="text-sm md:text-base text-on-surface-variant mt-3 max-w-2xl leading-relaxed">
                {branchCat === "boarding"
                  ? "Filter residential campuses across India by CBSE, ICSE, IB, Cambridge curricula and boarding formats."
                  : branchCat === "management"
                  ? "Instantly discover top B-Schools and PGDM institutes across Finance, Marketing, Analytics, HR, and Operations."
                  : "Instantly filter and view top-rated engineering colleges based on the branch that best suits your career."}
              </p>
            </div>
            <div className="flex flex-col items-start md:items-end gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "boarding", label: "Boarding Schools" },
                    { key: "engineering", label: "Engineering Colleges" },
                    { key: "management", label: "Management (MBA)" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => {
                      setBranchCat(t.key);
                      setActiveTab("All");
                      if (gridRef.current) gridRef.current.scrollLeft = 0;
                    }}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      branchCat === t.key
                        ? "bg-[#fc6a1f] text-white shadow-sm"
                        : "bg-purple-50 text-primary border border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <Link
                href={branchCategoryRoute}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-secondary transition-colors"
              >
                <span>{branchCat === "boarding" ? "View All Boards" : branchCat === "management" ? "View All Specializations" : "View All Branches"}</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </Link>
            </div>
          </div>

          {/* Filter Tabs & Carousel Arrows */}
          <div className="flex items-center justify-between gap-4 flex-wrap mb-8">
            <div className="flex items-center gap-2.5 flex-wrap">
              {activeBranchTabs.map((t) => {
                const active = activeTab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setActiveTab(t);
                      if (gridRef.current) gridRef.current.scrollLeft = 0;
                    }}
                    className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? "bg-primary border-primary text-on-primary shadow-md shadow-purple-900/15"
                        : "bg-surface-container-lowest border-purple-200/70 text-on-surface-variant hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!canPrev}
                onClick={() => scrollByAmount(-1)}
                aria-label="Previous branches"
                className="w-11 h-11 rounded-full border border-purple-200 bg-white text-primary text-xl flex items-center justify-center transition-all hover:bg-primary hover:text-white disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-primary cursor-pointer shadow-sm"
              >
                ‹
              </button>
              <button
                type="button"
                disabled={!canNext}
                onClick={() => scrollByAmount(1)}
                aria-label="Next branches"
                className="w-11 h-11 rounded-full border border-purple-200 bg-white text-primary text-xl flex items-center justify-center transition-all hover:bg-primary hover:text-white disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-primary cursor-pointer shadow-sm"
              >
                ›
              </button>
            </div>
          </div>

          {/* Scrollable Branch Cards */}
          <div
            ref={gridRef}
            onScroll={() => requestAnimationFrame(updateScrollState)}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse" || !gridRef.current) return;
              dragState.current = { down: true, sx: e.clientX, s0: gridRef.current.scrollLeft, moved: false };
            }}
            onPointerMove={(e) => {
              if (!dragState.current.down || !gridRef.current) return;
              const d = e.clientX - dragState.current.sx;
              if (Math.abs(d) > 4) dragState.current.moved = true;
              gridRef.current.scrollLeft = dragState.current.s0 - d;
            }}
            onPointerUp={() => {
              dragState.current.down = false;
            }}
            className="flex gap-5 overflow-x-auto scroll-smooth no-scrollbar py-4 px-1 cursor-grab active:cursor-grabbing select-none"
          >
            {filteredBranches.map((b) => {
              const bLower = b.name.toLowerCase();
              let branchHref = branchCategoryRoute;
              if (branchCat === "boarding") {
                if (bLower.includes("cbse")) branchHref = "/boarding-schools?board=CBSE";
                else if (bLower.includes("icse")) branchHref = "/boarding-schools?board=ICSE";
                else if (bLower.includes("ib")) branchHref = "/boarding-schools?board=IB";
                else if (bLower.includes("cambridge") || bLower.includes("igcse")) branchHref = "/boarding-schools?board=IGCSE";
                else if (bLower.includes("girls")) branchHref = "/boarding-schools?gender=Girls";
                else if (bLower.includes("boys")) branchHref = "/boarding-schools?gender=Boys";
                else if (bLower.includes("co-ed")) branchHref = "/boarding-schools?gender=Co-Ed";
              } else {
                branchHref = `${branchCategoryRoute}?course=${encodeURIComponent(b.name)}`;
              }
              return (
              <Link
                key={b.name}
                href={branchHref}
                onClick={(e) => {
                  if (dragState.current.moved) {
                    e.preventDefault();
                    dragState.current.moved = false;
                  }
                }}
                className="group relative flex-[0_0_224px] bg-white border border-purple-100 hover:border-primary/40 rounded-[24px] p-6 text-center flex flex-col items-center gap-2 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl shadow-sm overflow-hidden"
              >
                {b.trending && (
                  <span className="absolute top-3 right-3 bg-secondary-container text-white text-[10px] font-bold rounded-full px-2.5 py-0.5 shadow-sm">
                    Trending
                  </span>
                )}
                <div
                  className="w-16 h-16 rounded-[20px] grid place-items-center transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
                  style={{
                    background: `linear-gradient(135deg, ${b.colors[0]}, ${b.colors[1]})`,
                    boxShadow: `0 10px 20px -6px ${b.colors[0]}`,
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-7 h-7 fill-none stroke-white stroke-[1.7]"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <BranchSvg icon={b.icon} />
                  </svg>
                </div>
                <b className="text-[15px] font-bold text-on-surface mt-2 leading-snug">
                  {b.name}
                </b>{" "}
                <small className="text-xs text-on-surface-variant font-medium">
                  {b.count} Colleges
                </small>
                <span className="mt-1.5 text-[11px] font-bold text-primary bg-surface-container rounded-full px-3.5 py-1">
                  Avg {b.avgCtc}
                </span>
                <span className="text-xs font-bold text-secondary opacity-0 group-hover:opacity-100 transition-opacity mt-1">
                  {mode === "boarding" ? "View schools →" : "View colleges →"}
                </span>
              </Link>
              );
            })}
          </div>

          {/* Scroll Progress Bar */}
          <div className="h-1 bg-surface-container rounded-full mt-6 max-w-xs overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${scrollProgress.width}%`,
                marginLeft: `${scrollProgress.left}%`,
                background: "linear-gradient(90deg, #430d6e, #fc7129)",
              }}
            />
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 2: ENGINEERING COLLEGES BY FEES (BUDGET PLANNER)          */}
      {/* ================================================================= */}
      <section className="w-full py-20 md:py-28 bg-[#faf6fe] border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2">
                Smart Tuition Budget Planner
              </span>
              <h2 className="font-serif text-3xl md:text-5xl text-primary font-bold leading-tight">
                {feeCat === "boarding" ? "Boarding Schools " : feeCat === "management" ? "Management Colleges " : "Engineering Colleges "}
                <span className="italic text-primary-container">By Fees</span>
              </h2>
              <p className="text-sm md:text-base text-on-surface-variant mt-3 max-w-2xl leading-relaxed">
                {feeCat === "boarding"
                  ? "Discover residential schools in India that match your family's annual boarding & tuition budget."
                  : feeCat === "management"
                  ? "Discover MBA & PGDM colleges in India that match your yearly or total 2-year management budget."
                  : "Discover B.Tech colleges in India that match your family's yearly or total 4-year education budget."}
              </p>
            </div>
            <div className="flex flex-col items-start md:items-end gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "boarding", label: "Boarding Schools" },
                    { key: "engineering", label: "Engineering Colleges" },
                    { key: "management", label: "Management (MBA)" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setFeeCat(t.key)}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      feeCat === t.key
                        ? "bg-[#fc6a1f] text-white shadow-sm"
                        : "bg-white text-primary border border-purple-200 hover:bg-purple-100"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="flex bg-white border border-purple-200/70 rounded-full p-1.5 shadow-sm">
                <button
                  type="button"
                  onClick={() => handleModeSwitch("t")}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    feeMode === "t" ? "bg-primary text-on-primary shadow-sm" : "text-on-surface-variant"
                  }`}
                >
                  Total (4 yrs)
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch("y")}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    feeMode === "y" ? "bg-primary text-on-primary shadow-sm" : "text-on-surface-variant"
                  }`}
                >
                  Per year
                </button>
              </div>
            </div>
          </div>

          <div
            className="rounded-[28px] p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-8 items-stretch relative overflow-hidden border border-purple-200/60 shadow-sm"
            style={{ background: "linear-gradient(135deg, #f3ebff, #fdf1ea)" }}
          >
            {/* Left Column: Budget Slider & Coin Art */}
            <div className="flex flex-col justify-center gap-4 p-2 relative z-10">
              <div className="relative w-fit mb-1">
                <svg viewBox="0 0 170 150" className="w-36 sm:w-44 h-auto animate-float" aria-hidden="true">
                  <ellipse cx="85" cy="138" rx="62" ry="8" fill="rgba(75,37,135,.12)" />
                  <g fill="#f9a24f" stroke="#e5832c" strokeWidth="1.5">
                    <ellipse cx="85" cy="122" rx="46" ry="11" />
                    <path d="M39 112v10c0 6 21 11 46 11s46-5 46-11v-10c0 6-21 11-46 11s-46-5-46-11z" />
                    <ellipse cx="85" cy="104" rx="46" ry="11" />
                    <path d="M39 94v10c0 6 21 11 46 11s46-5 46-11V94c0 6-21 11-46 11s-46-5-46-11z" />
                  </g>
                  <ellipse cx="85" cy="86" rx="46" ry="11" fill="#ffc06b" stroke="#e5832c" strokeWidth="1.5" />
                  <text x="85" y="91" textAnchor="middle" fontSize="14" fontWeight="700" fill="#b85a0c">
                    ₹
                  </text>
                  <path d="M85 20 140 44 85 68 30 44z" fill="#4b2587" />
                  <path d="M52 56v18c0 8 15 14 33 14s33-6 33-14V56l-33 15z" fill="#6a3fb5" />
                  <path d="M140 44v22" stroke="#f97a2f" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="140" cy="70" r="4" fill="#f97a2f" />
                </svg>
              </div>

              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
                Have a budget in mind?
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Slide to your yearly or total budget and we&apos;ll highlight the matching B.Tech colleges.
              </p>

              <div className="bg-white/85 backdrop-blur-sm border border-purple-200/70 rounded-2xl p-5 mt-1 shadow-sm">
                <small className="text-on-surface-variant font-bold text-xs uppercase tracking-wider block">
                  {feeMode === "t" ? "Total course fee (4 years)" : "Fee per year"}
                </small>
                <output className="block font-serif text-3xl font-bold text-primary my-1.5">
                  ₹{formatLakhsUnit(budgetVal)} {feeMode === "t" ? "total" : "/ year"}
                </output>
                <input
                  type="range"
                  min={feeMode === "t" ? 0.5 : 0.1}
                  max={feeMode === "t" ? 20 : 5}
                  step={feeMode === "t" ? 0.5 : 0.1}
                  value={budgetVal}
                  onChange={(e) => setBudgetVal(parseFloat(e.target.value))}
                  aria-label="Engineering budget slider"
                  className="w-full accent-[#fc7129] cursor-pointer"
                />
                {activeRange && (
                  <div className="text-xs text-on-surface-variant mt-2.5">
                    <strong className="text-primary">{activeRange[2]} colleges</strong> in the{" "}
                    {formatFeeLabel(activeRange[0] / divisor, activeRange[1] === null ? null : activeRange[1] / divisor)} range
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Fee Bracket Cards */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-md border border-purple-100 relative z-10 flex flex-col justify-between">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {FEE_RANGES.map((r, i) => {
                  const isSelected = i === activeRangeIndex;
                  const lo = r[0] / divisor;
                  const hi = r[1] === null ? null : r[1] / divisor;
                  const annualMinInr = Math.round((r[0] / 4) * 100000);
                  const annualMaxInr = r[1] === null ? null : Math.round((r[1] / 4) * 100000);
                  const feeHref = `${feeCategoryRoute}?minFee=${annualMinInr}${annualMaxInr !== null ? `&maxFee=${annualMaxInr}` : ""}`;
                  return (
                    <Link
                      key={i}
                      href={feeHref}
                      onClick={() => {
                        const mid = (r[0] + (r[1] === null ? r[0] + 2 : r[1])) / 2 / divisor;
                        setBudgetVal(Number(mid.toFixed(1)));
                      }}
                      className={`group relative flex items-center gap-3.5 rounded-2xl p-4 border transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${
                        isSelected
                          ? "border-secondary-container ring-2 ring-secondary-container/25 bg-white shadow-sm"
                          : "border-purple-100 hover:border-primary/40 bg-white"
                      }`}
                    >
                      {(i === 2 || i === 3) && (
                        <span className="absolute -top-2.5 right-3 bg-primary text-on-primary text-[10px] font-bold rounded-full px-2.5 py-0.5 shadow-sm">
                          Popular
                        </span>
                      )}
                      <div
                        className={`w-11 h-11 rounded-full grid place-items-center font-serif text-xl font-bold flex-shrink-0 transition-colors ${
                          isSelected ? "bg-secondary-container text-white" : "bg-surface-container text-primary"
                        }`}
                      >
                        ₹
                      </div>
                      <div className="flex-1 min-w-0">
                        <b className="block text-sm font-bold text-on-surface truncate">
                          {formatFeeLabel(lo, hi)}
                        </b>{" "}
                        <small className="block text-xs text-on-surface-variant mt-0.5 truncate">
                          {r[2]} colleges · {r[3]}
                        </small>
                        <div className="h-1.5 rounded-full bg-surface-container mt-2.5 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.round((r[2] / MAX_FEE_COUNT) * 100)}%`,
                              background: "linear-gradient(90deg, #430d6e, #fc7129)",
                            }}
                          />
                        </div>
                      </div>
                      <span className="text-outline group-hover:text-secondary text-sm font-bold transition-colors">
                        →
                      </span>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-6 pt-4 border-t border-purple-50 text-xs text-on-surface-variant">
                Fees are approximate and vary by branch and year. Always confirm on the college&apos;s official site.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SECTION 3: CATEGORY-WISE EXPLORER (Boarding = Cities, Colleges = Exams) */}
      {/* ================================================================= */}
      <section className="w-full py-14 md:py-24 bg-white border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 md:mb-8 gap-5">
            <div>
              <span className="text-xs text-secondary font-bold uppercase tracking-wider block mb-2">
                {isBoardingCityMode
                  ? "Top Residential School Cities"
                  : `${activeExamCat?.label || "Entrance"} Exams & Admissions`}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl md:text-5xl text-primary font-bold leading-tight">
                {isBoardingCityMode ? (
                  <>
                    Explore Boarding Schools{" "}
                    <span className="italic text-primary-container">By City</span>
                  </>
                ) : (
                  <>
                    {(activeExamCat?.headingText || "Explore {category} Colleges").replace(
                      "{category}",
                      activeExamCat?.label || "Management"
                    )}{" "}
                    <span className="italic text-primary-container">
                      {activeExamCat?.headingHighlight || "By Entrance Exam"}
                    </span>
                  </>
                )}
              </h2>
              <p className="text-sm md:text-base text-on-surface-variant mt-2.5 max-w-2xl leading-relaxed">
                {isBoardingCityMode
                  ? "Pick a popular boarding school city across India to explore verified residential campuses, curricula, and direct admissions."
                  : activeExamCat?.subtext ||
                    "Pick the exam you are preparing for and instantly see the colleges that accept your score, along with eligibility, subjects, and conducting body."}
              </p>
            </div>
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-2">
              {examCats.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    setSelectedExamCatKey(c.key);
                    setExamTab("All");
                    setSelectedExamIdx(0);
                    setBoardingRegionTab("All");
                    setSelectedCityIdx(0);
                  }}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                    (activeExamCat?.key || "") === c.key
                      ? "bg-[#fc6a1f] text-white shadow-sm"
                      : "bg-purple-50 text-primary border border-purple-200 hover:bg-purple-100"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {isBoardingCityMode ? (
            <>
              {/* Region Filter Tabs (Mobile scrollable) */}
              <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-2 mb-6 md:mb-8">
                {BOARDING_CITY_TABS.map((region) => {
                  const active = boardingRegionTab === region;
                  return (
                    <button
                      key={region}
                      type="button"
                      onClick={() => {
                        setBoardingRegionTab(region);
                        setSelectedCityIdx(0);
                      }}
                      className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer border flex-shrink-0 ${
                        active
                          ? "bg-primary border-primary text-on-primary shadow-md shadow-purple-900/15"
                          : "bg-surface-container-lowest border-purple-200/70 text-on-surface-variant hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      {region === "All" ? "All Cities" : `${region} India`}
                    </button>
                  );
                })}
              </div>

              {/* Split Box: Boarding School Cities List + City Detail Spotlight */}
              <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 lg:gap-7 items-start">
                {/* Left City Selector List (Search + Horizontal swipe on mobile, vertical scroll on desktop) */}
                <div className="space-y-3">
                  <div className="relative">
                    <input
                      type="text"
                      value={boardingCitySearch}
                      onChange={(e) => {
                        setBoardingCitySearch(e.target.value);
                        setSelectedCityIdx(0);
                      }}
                      placeholder="Filter boarding city (e.g. Abu Road, Dehradun)..."
                      className="w-full text-xs bg-surface-container-low rounded-xl px-3 py-2.5 pl-9 border border-purple-200 focus:outline-none focus:border-primary text-on-surface"
                    />
                    <span className="material-symbols-outlined absolute left-2.5 top-2.5 text-base text-outline">search</span>
                  </div>
                  <div className="flex lg:flex-col gap-2.5 sm:gap-3 overflow-x-auto lg:overflow-y-auto lg:max-h-[440px] pt-1 pb-3 px-1 lg:pr-2 snap-x no-scrollbar">
                  {(boardingCitySearch.trim() ? filteredBoardingCities : filteredBoardingCities.slice(0, 32)).map((cityHub, i) => {
                    const isSelected = i === selectedCityIdx;
                    const cnt = resolveBoardingCityCount(cityHub);
                    return (
                      <button
                        key={cityHub.citySlug}
                        type="button"
                        onClick={() => setSelectedCityIdx(i)}
                        className={`flex items-center gap-3 rounded-2xl p-3 sm:p-3.5 text-left transition-all duration-200 cursor-pointer flex-[0_0_215px] sm:flex-[0_0_235px] lg:flex-none snap-start border ${
                          isSelected
                            ? "border-transparent text-white shadow-lg lg:translate-x-1"
                            : "border-purple-100 bg-white text-on-surface hover:border-primary/40 lg:hover:translate-x-1"
                        }`}
                        style={
                          isSelected
                            ? {
                                background: `linear-gradient(135deg, ${cityHub.colors[0]}, ${cityHub.colors[1]})`,
                                boxShadow: `0 12px 24px -8px ${cityHub.colors[0]}`,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl grid place-items-center text-white flex-shrink-0"
                          style={{
                            background: isSelected
                              ? "rgba(255,255,255,0.22)"
                              : `linear-gradient(135deg, ${cityHub.colors[0]}, ${cityHub.colors[1]})`,
                          }}
                        >
                          <span className="material-symbols-outlined text-xl">location_city</span>
                        </span>
                        <div className="min-w-0">
                          <b className="block text-sm font-bold truncate">{cityHub.city}</b>
                          <small
                            className={`block text-xs truncate mt-0.5 ${
                              isSelected ? "text-white/85" : "text-on-surface-variant"
                            }`}
                          >
                            {cityHub.state} · {cnt} schools
                          </small>
                        </div>
                      </button>
                    );
                  })}
                  </div>
                </div>

                {/* Right Boarding City Detail Panel */}
                {activeBoardingCity && (
                  <div className="rounded-[24px] border border-purple-100 overflow-hidden bg-white shadow-lg">
                    <div
                      className="relative p-6 sm:p-8 md:p-9 text-white overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${activeBoardingCity.colors[0]}, ${activeBoardingCity.colors[1]})`,
                      }}
                    >
                      <div className="absolute -right-14 -top-20 w-60 h-60 rounded-full bg-white/15 pointer-events-none" />
                      <div className="absolute right-20 -bottom-20 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
                      <div className="relative z-10">
                        <div className="font-serif text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-none">
                          {activeBoardingCity.city}
                        </div>
                        <div className="mt-2.5 text-sm sm:text-base opacity-95 font-medium">
                          {activeBoardingCity.tagline}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-4">
                          <span className="bg-white/20 border border-white/30 rounded-full px-3.5 py-1 text-xs font-semibold">
                            {activeBoardingCity.state}
                          </span>
                          <span className="bg-white/20 border border-white/30 rounded-full px-3.5 py-1 text-xs font-semibold">
                            {activeBoardingCity.region} India Hub
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="p-5 sm:p-7 md:p-8">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                        <div className="bg-surface-container-low rounded-2xl p-4 border border-purple-100/70">
                          <small className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                            Popular Boarding Campuses
                          </small>
                          <b className="text-sm text-on-surface font-semibold leading-snug block">
                            {activeBoardingCity.topSchools}
                          </b>
                        </div>
                        <div className="bg-surface-container-low rounded-2xl p-4 border border-purple-100/70">
                          <small className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                            Boards Available
                          </small>
                          <b className="text-sm text-on-surface font-semibold leading-snug block">
                            {activeBoardingCity.boards}
                          </b>
                        </div>
                        <div className="bg-surface-container-low rounded-2xl p-4 border border-purple-100/70">
                          <small className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                            Classes &amp; Boarding
                          </small>
                          <b className="text-sm text-on-surface font-semibold leading-snug block">
                            {activeBoardingCity.boardingInfo}
                          </b>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 mt-5 sm:mt-6 flex-wrap">
                        <strong className="font-serif text-3xl sm:text-4xl font-bold text-primary">
                          {resolveBoardingCityCount(activeBoardingCity)}
                        </strong>
                        <span className="text-sm text-on-surface-variant font-medium">
                          verified boarding schools in {activeBoardingCity.city}
                        </span>
                      </div>
                      <div className="flex flex-col sm:flex-row flex-wrap gap-3 mt-5 sm:mt-6">
                        <Link
                          href={`/boarding-school-in-${activeBoardingCity.citySlug}`}
                          className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-secondary-container text-white hover:-translate-y-0.5 hover:shadow-lg transition-all text-center"
                        >
                          Explore {activeBoardingCity.city} Boarding Schools →
                        </Link>
                        <Link
                          href={activeBoardingCity.stateSlug ? `/boarding-school-available-in-${activeBoardingCity.stateSlug}` : "/boarding-schools"}
                          className="px-5 py-3 rounded-xl text-xs sm:text-sm font-bold bg-white text-primary border border-purple-200 hover:bg-surface-container-low transition-all text-center"
                        >
                          {activeBoardingCity.stateSlug ? `All ${activeBoardingCity.state} Schools` : "All Boarding Schools"}
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Exam Level Filter Tabs */}
              <div className="flex items-center gap-2.5 flex-wrap mb-8">
                {activeExamTabs.map((t) => {
                  const active = examTab === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setExamTab(t);
                        setSelectedExamIdx(0);
                      }}
                      className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                        active
                          ? "bg-primary border-primary text-on-primary shadow-md shadow-purple-900/15"
                          : "bg-surface-container-lowest border-purple-200/70 text-on-surface-variant hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>

              {/* Split Box: Exam List + Detail Panel */}
              <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-7 items-start">
                {/* Left Exam Selector List */}
                <div className="flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto lg:max-h-[490px] pt-2 pb-3 px-1 lg:pr-2 no-scrollbar">
                  {filteredExams.map((ex: any, i) => {
                    const isSelected = i === selectedExamIdx;
                    return (
                      <button
                        key={ex.short}
                        type="button"
                        onClick={() => setSelectedExamIdx(i)}
                        className={`flex items-center gap-3.5 rounded-2xl p-3.5 text-left transition-all duration-200 cursor-pointer flex-[0_0_235px] lg:flex-none border ${
                          isSelected
                            ? "border-transparent text-white shadow-lg lg:translate-x-1"
                            : "border-purple-100 bg-white text-on-surface hover:border-primary/40 lg:hover:translate-x-1"
                        }`}
                        style={
                          isSelected
                            ? {
                                background: `linear-gradient(135deg, ${ex.colors[0]}, ${ex.colors[1]})`,
                                boxShadow: `0 12px 24px -8px ${ex.colors[0]}`,
                              }
                            : undefined
                        }
                      >
                        <span
                          className="w-14 h-12 rounded-xl grid place-items-center font-bold text-[10px] leading-none whitespace-nowrap text-center text-white flex-shrink-0 px-1.5"
                          style={{
                            background: isSelected
                              ? "rgba(255,255,255,0.22)"
                              : `linear-gradient(135deg, ${ex.colors[0]}, ${ex.colors[1]})`,
                          }}
                        >
                          {ex.short.slice(0, 7)}
                        </span>
                        <div className="min-w-0">
                          <b className="block text-sm font-bold truncate">{ex.short}</b>
                          <small
                            className={`block text-xs truncate mt-0.5 ${
                              isSelected ? "text-white/85" : "text-on-surface-variant"
                            }`}
                          >
                            {ex.levels[0]} · {ex.displayCount || ex.count} colleges
                          </small>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Exam Detail Panel */}
                {activeExam && (
                  <div className="rounded-[24px] border border-purple-100 overflow-hidden bg-white shadow-lg">
                    <div
                      className="relative p-6 sm:p-9 text-white overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${activeExam.colors[0]}, ${activeExam.colors[1]})`,
                      }}
                    >
                      <div className="absolute -right-14 -top-20 w-60 h-60 rounded-full bg-white/15 pointer-events-none" />
                      <div className="absolute right-20 -bottom-20 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />
                      <div className="relative z-10">
                        <div className="font-serif text-4xl sm:text-6xl font-bold tracking-tight leading-none">
                          {activeExam.short}
                        </div>
                        <div className="mt-2.5 text-sm sm:text-base opacity-95 font-medium">
                          {activeExam.full}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-4">
                          {activeExam.levels.map((lv) => (
                            <span
                              key={lv}
                              className="bg-white/20 border border-white/30 rounded-full px-3.5 py-1 text-xs font-semibold"
                            >
                              {lv}
                            </span>
                          ))}
                          <span className="bg-white/20 border border-white/30 rounded-full px-3.5 py-1 text-xs font-semibold">
                            By {activeExam.by}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="p-5 sm:p-8">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-surface-container-low rounded-2xl p-4 border border-purple-100/70">
                          <small className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                            {activeExamCat?.detailLabels?.acceptedBy || "Accepted By"}
                          </small>{" "}
                          <b className="text-sm text-on-surface font-semibold leading-snug block">
                            {activeExam.acceptedBy}
                          </b>
                        </div>
                        <div className="bg-surface-container-low rounded-2xl p-4 border border-purple-100/70">
                          <small className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                            {activeExamCat?.detailLabels?.subjects || "Subjects"}
                          </small>{" "}
                          <b className="text-sm text-on-surface font-semibold leading-snug block">
                            {activeExam.subjects}
                          </b>
                        </div>
                        <div className="bg-surface-container-low rounded-2xl p-4 border border-purple-100/70">
                          <small className="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant mb-1.5">
                            {activeExamCat?.detailLabels?.eligibility || "Eligibility"}
                          </small>{" "}
                          <b className="text-sm text-on-surface font-semibold leading-snug block">
                            {activeExam.eligibility}
                          </b>
                        </div>
                      </div>
                      <div className="flex items-center gap-3.5 mt-6 flex-wrap">
                        <strong className="font-serif text-4xl font-bold text-primary">
                          {(activeExam as any).displayCount || activeExam.count.toLocaleString()}
                        </strong>
                        <span className="text-sm text-on-surface-variant font-medium">
                          {activeExamCat?.detailLabels?.countSuffix || "colleges accept"} {activeExam.short}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-6">
                        {((activeExam as any).links?.length
                          ? (activeExam as any).links
                          : [{ text: "View colleges", url: categoryRoute }]
                        ).map((lk: any, idx: number) => (
                          <Link
                            key={idx}
                            href={lk.url || categoryRoute}
                            className={
                              idx === 0
                                ? "px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-secondary-container text-white hover:-translate-y-0.5 hover:shadow-lg transition-all"
                                : "px-5 py-3 rounded-xl text-xs sm:text-sm font-bold bg-white text-primary border border-purple-200 hover:bg-surface-container-low transition-all"
                            }
                          >
                            {lk.text}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
