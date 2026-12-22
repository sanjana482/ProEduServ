export interface RichFaqItem {
  question: string;
  answer: string;
}

function cleanStr(v: any): string {
  return typeof v === "string" ? v.trim() : v !== null && v !== undefined ? String(v).trim() : "";
}

export function formatInstituteWithLocation(name: string, city?: any, state?: any): string {
  const n = cleanStr(name) || "Institute";
  const c = cleanStr(city);
  const s = cleanStr(state);
  const parts = [
    c && !n.toLowerCase().includes(c.toLowerCase()) ? c : "",
    s && !n.toLowerCase().includes(s.toLowerCase()) ? s : "",
  ].filter(Boolean);
  if (parts.length === 0) return n;
  return `${n}, ${parts.join(", ")}`;
}

export function buildBoardingSchoolFaqs(school: any): RichFaqItem[] {
  const rawName = cleanStr(school?.name) || "this Boarding School";
  const city = cleanStr(school?.city);
  const state = cleanStr(school?.state);
  const fullName = formatInstituteWithLocation(rawName, city, state);

  const boardsList = Array.isArray(school?.boards)
    ? school.boards.map((b: any) => cleanStr(b?.board || b)).filter(Boolean)
    : [];
  const boardsText = boardsList.length > 0 ? boardsList.join(", ") : cleanStr(school?.affiliation_board) || "CBSE / ICSE / IB";
  const grades = cleanStr(school?.grades_offered) || "Class 1 to Class 12";
  const bType = cleanStr(school?.boarding_type).toLowerCase().includes("full")
    ? "Boarding School"
    : cleanStr(school?.boarding_type) || "Boarding School";
  const minFee = Number(school?.annual_fee_min_inr || 0);
  const maxFee = Number(school?.annual_fee_max_inr || 0);
  const feeRange =
    minFee > 0 && maxFee > 0
      ? `₹${minFee.toLocaleString("en-IN")} to ₹${maxFee.toLocaleString("en-IN")}`
      : minFee > 0
      ? `from ₹${minFee.toLocaleString("en-IN")}`
      : "competitive residential tuition and hostel brackets";
  const ratio = cleanStr(school?.student_teacher_ratio) || "dedicated small-batch mentoring";

  const defaults: RichFaqItem[] = [
    {
      question: `What curriculum and grades does ${fullName} offer?`,
      answer: `${fullName} follows the ${boardsText} curriculum across ${grades} with structured academic prep and co-curricular mentoring.`,
    },
    {
      question: `What is the annual boarding and tuition fee at ${fullName}?`,
      answer: `The indicative annual residential fee at ${fullName} ranges around ${feeRange} depending on grade level, boarding category, and hostel inclusions.`,
    },
    {
      question: `Are hostel, dining, and medical care facilities available at ${fullName}?`,
      answer: `Yes, ${fullName} operates as a ${bType} campus with supervised student dormitories, nutritious dining halls, 24/7 pastoral wardens, and on-campus medical care.`,
    },
    {
      question: `What is the admission process and eligibility for ${fullName}?`,
      answer: `Admissions at ${fullName} typically involve submitting the registration enquiry form, an age-appropriate aptitude assessment or interaction, and document verification for grades ${grades}.`,
    },
    {
      question: `What sports, laboratories, and student-teacher ratio are offered at ${fullName}?`,
      answer: `${fullName} provides ${ratio}, modern science and computer labs, outdoor sports fields, indoor games, library access, and supervised evening study hours.`,
    },
    {
      question: `How can parents connect with an admission counsellor for ${fullName}?`,
      answer: `Parents can request a free callback using the ProEduServ Advisory Desk on this page to compare fees, seat availability, and admission dates for ${fullName}.`,
    },
    {
      question: `What safety, security, and pastoral care measures are in place at ${fullName}?`,
      answer: `${fullName} maintains 24/7 campus security, CCTV surveillance in common zones, dedicated housemasters/wardens, and structured student wellness support.`,
    },
    {
      question: `Does ${fullName} offer scholarships, sibling concessions, or financial aid?`,
      answer: `Select merit scholarships, academic excellence waivers, or sibling fee concessions may be available at ${fullName} subject to annual management policy.`,
    },
    {
      question: `What is the daily routine, weekend schedule, and parent visit policy at ${fullName}?`,
      answer: `Boarders at ${fullName} follow a balanced schedule of morning PT, classes, afternoon sports, evening supervised prep, and scheduled parent visitation or weekend exeats.`,
    },
    {
      question: `Which documents are required during admission at ${fullName}?`,
      answer: `Parents typically submit the student's birth certificate, previous 2 years' academic transcripts, transfer certificate (TC), passport-size photos, and medical fitness certificate.`,
    },
  ];

  const existing: RichFaqItem[] = Array.isArray(school?.faqs)
    ? school.faqs
        .filter((f: any) => cleanStr(f?.question) && cleanStr(f?.answer))
        .map((f: any) => {
          let q = cleanStr(f.question);
          let a = cleanStr(f.answer);
          if (city || state) {
            const loc = [city, state].filter(Boolean).join(", ");
            if (q.includes(rawName) && !q.includes(loc)) q = q.replace(rawName, fullName);
            if (a.includes(rawName) && !a.includes(loc)) a = a.replace(rawName, fullName);
          }
          return { question: q, answer: a };
        })
    : [];

  if (existing.length === 0) return defaults;
  const merged = [...existing];
  for (const d of defaults) {
    if (merged.length >= 10) break;
    const key = d.question.slice(0, 28).toLowerCase();
    if (!merged.some((x) => x.question.toLowerCase().includes(key))) {
      merged.push(d);
    }
  }
  return merged;
}

export function buildCollegeFaqs(college: any): RichFaqItem[] {
  const rawName = cleanStr(college?.name) || "this College";
  const city = cleanStr(college?.city);
  const state = cleanStr(college?.state);
  const fullName = formatInstituteWithLocation(rawName, city, state);

  const rawCourses = Array.isArray(college?.courses) ? college.courses : [];
  const courseNames = rawCourses
    .slice(0, 4)
    .map((c: any) => cleanStr(c?.display_name || c?.degree || c?.name))
    .filter(Boolean);
  const coursesText =
    courseNames.length > 0 ? courseNames.join(", ") : "undergraduate and postgraduate degree programmes";

  const examsArr = Array.isArray(college?.entrance_exams)
    ? college.entrance_exams.map((e: any) => cleanStr(e?.name || e?.exam || e)).filter(Boolean)
    : [];
  const examsText = examsArr.length > 0 ? examsArr.slice(0, 5).join(", ") : "national and state-level entrance exams";

  const feesArr = Array.isArray(college?.fees) ? college.fees : [];
  const nums = feesArr
    .map((f: any) => Number(f?.annual_fee_inr || f?.total_fee_inr || 0))
    .filter((n: number) => n > 0);
  const low = nums.length ? Math.min(...nums) : Number(college?.min_fee_inr || 0);
  const high = nums.length ? Math.max(...nums) : Number(college?.max_fee_inr || 0);
  const feeText =
    low > 0
      ? `from ₹${low.toLocaleString("en-IN")}${high && high !== low ? ` to ₹${high.toLocaleString("en-IN")}` : ""} annually`
      : "structured semester and annual tuition brackets";

  const avgPkg = cleanStr(college?.average_package_lpa);
  const hiPkg = cleanStr(college?.highest_package_lpa);
  const placementText =
    avgPkg || hiPkg
      ? `${avgPkg ? `an average package around ₹${avgPkg} LPA` : ""}${avgPkg && hiPkg ? " and " : ""}${hiPkg ? `highest offers reaching ₹${hiPkg} LPA` : ""}`
      : "active campus placement drives with leading corporate recruiters and internship support";

  const defaults: RichFaqItem[] = [
    {
      question: `What courses and specialisations are offered at ${fullName}?`,
      answer: `${fullName} offers ${coursesText} with approved intake, semester-based curricula, and practical industry labs.`,
    },
    {
      question: `What is the tuition fee structure and scholarship support at ${fullName}?`,
      answer: `Indicative tuition fees at ${fullName} range ${feeText}, with merit-based and category scholarship options depending on programme eligibility.`,
    },
    {
      question: `Which entrance exams and cutoffs are accepted for admission at ${fullName}?`,
      answer: `Admissions at ${fullName} consider ${examsText}, qualifying board percentage, and counselling rank cutoffs as per statutory norms.`,
    },
    {
      question: `How are campus placements and career outcomes at ${fullName}?`,
      answer: `${fullName} reports ${placementText}, backed by training and placement cell mentoring and alumni networks.`,
    },
    {
      question: `Are hostel, library, and campus facilities available at ${fullName}?`,
      answer: `${fullName} features smart classrooms, central library, computer & research labs, hostel accommodation options, and student activity centres.`,
    },
    {
      question: `How can students apply and get free counselling for ${fullName}?`,
      answer: `Use the ProEduServ Advisory Desk or Enquire form on this page to verify eligibility, updated fee schedule, and admission timelines for ${fullName}.`,
    },
    {
      question: `Is ${fullName} approved by AICTE, UGC, or accredited by NAAC/NBA?`,
      answer: `${fullName} adheres to applicable statutory regulatory norms (AICTE/UGC/State University affiliation) with programme-level quality benchmarks and academic audits.`,
    },
    {
      question: `What documents are required for admission and counselling at ${fullName}?`,
      answer: `Applicants typically need Class 10 & 12 mark sheets, entrance exam scorecard/admit card, transfer/migration certificate, ID proof, and category certificates if applicable.`,
    },
    {
      question: `Are internships, industry projects, and skill certifications part of the curriculum at ${fullName}?`,
      answer: `Yes, students at ${fullName} participate in mandatory summer internships, live industry projects, hackathons, and career-readiness workshops.`,
    },
    {
      question: `How is campus connectivity and student life at ${fullName}?`,
      answer: `Located in ${[city, state].filter(Boolean).join(", ") || "a well-connected academic hub"}, ${fullName} offers technical clubs, cultural fests, sports facilities, and convenient transport links.`,
    },
  ];

  const existing: RichFaqItem[] = Array.isArray(college?.faqs)
    ? college.faqs
        .filter((f: any) => cleanStr(f?.question) && cleanStr(f?.answer))
        .map((f: any) => {
          let q = cleanStr(f.question);
          let a = cleanStr(f.answer);
          if (city || state) {
            const loc = [city, state].filter(Boolean).join(", ");
            if (q.includes(rawName) && !q.includes(loc)) q = q.replace(rawName, fullName);
            if (a.includes(rawName) && !a.includes(loc)) a = a.replace(rawName, fullName);
          }
          return { question: q, answer: a };
        })
    : [];

  if (existing.length === 0) return defaults;
  const merged = [...existing];
  for (const d of defaults) {
    if (merged.length >= 10) break;
    const key = d.question.slice(0, 28).toLowerCase();
    if (!merged.some((x) => x.question.toLowerCase().includes(key))) {
      merged.push(d);
    }
  }
  return merged;
}
