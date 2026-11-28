export interface CityHub {
  name: string;
  count: string;
  icon: string;
  slug: string;
}

export interface StateMetadata {
  title: string;
  regionTag: string;
  totalInstitutes: string;
  boardingCount: string;
  mbaCount: string;
  engCount: string;
  feeRange: string;
  cities: CityHub[];
}

export const STATE_DATA_MAP: Record<string, StateMetadata> = {
  maharashtra: {
    title: "Maharashtra",
    regionTag: "Western India Educational Hub • Mumbai, Pune, Nagpur, Nashik",
    totalInstitutes: "1,840+",
    boardingCount: "185",
    mbaCount: "620+",
    engCount: "780+",
    feeRange: "₹1.4L - ₹24L",
    cities: [
      { name: "Pune", count: "640+ Institutes", icon: "location_city", slug: "pune" },
      { name: "Mumbai", count: "580+ Institutes", icon: "apartment", slug: "mumbai" },
      { name: "Nagpur", count: "210+ Institutes", icon: "hub", slug: "nagpur" },
      { name: "Nashik", count: "160+ Institutes", icon: "park", slug: "nashik" },
      { name: "Panchgani", count: "45+ Boarding", icon: "landscape", slug: "panchgani" },
      { name: "Kolhapur", count: "130+ Institutes", icon: "account_balance", slug: "kolhapur" },
    ],
  },
  uttarakhand: {
    title: "Uttarakhand",
    regionTag: "Himalayan Boarding & Tech Hub • Dehradun, Mussoorie, Roorkee, Nainital",
    totalInstitutes: "640+",
    boardingCount: "140+",
    mbaCount: "95+",
    engCount: "180+",
    feeRange: "₹1.8L - ₹18L",
    cities: [
      { name: "Dehradun", count: "310+ Institutes", icon: "school", slug: "dehradun" },
      { name: "Mussoorie", count: "65+ Boarding", icon: "landscape", slug: "mussoorie" },
      { name: "Nainital", count: "55+ Boarding", icon: "forest", slug: "nainital" },
      { name: "Roorkee", count: "85+ Tech Inst.", icon: "memory", slug: "roorkee" },
      { name: "Haridwar", count: "70+ Institutes", icon: "temple_hindu", slug: "haridwar" },
      { name: "Haldwani", count: "55+ Institutes", icon: "location_city", slug: "haldwani" },
    ],
  },
  karnataka: {
    title: "Karnataka",
    regionTag: "South India Silicon Valley • Bengaluru, Mangalore, Mysuru, Manipal",
    totalInstitutes: "1,420+",
    boardingCount: "115",
    mbaCount: "410+",
    engCount: "640+",
    feeRange: "₹1.5L - ₹25L",
    cities: [
      { name: "Bangalore", count: "780+ Institutes", icon: "memory", slug: "bengaluru" },
      { name: "Mangalore", count: "180+ Institutes", icon: "waves", slug: "mangalore" },
      { name: "Mysuru", count: "190+ Institutes", icon: "account_balance", slug: "mysuru" },
      { name: "Manipal", count: "95+ Institutes", icon: "school", slug: "manipal" },
      { name: "Hubli-Dharwad", count: "110+ Institutes", icon: "hub", slug: "hubli" },
      { name: "Belagavi", count: "65+ Institutes", icon: "domain", slug: "belagavi" },
    ],
  },
  "tamil-nadu": {
    title: "Tamil Nadu",
    regionTag: "Southern Academic Corridor • Chennai, Coimbatore, Ooty, Vellore",
    totalInstitutes: "1,290+",
    boardingCount: "95",
    mbaCount: "380+",
    engCount: "610+",
    feeRange: "₹1.2L - ₹19L",
    cities: [
      { name: "Chennai", count: "540+ Institutes", icon: "apartment", slug: "chennai" },
      { name: "Coimbatore", count: "290+ Institutes", icon: "precision_manufacturing", slug: "coimbatore" },
      { name: "Ooty", count: "45+ Boarding", icon: "landscape", slug: "ooty" },
      { name: "Vellore", count: "110+ Institutes", icon: "school", slug: "vellore" },
      { name: "Tiruchirappalli", count: "120+ Institutes", icon: "hub", slug: "trichy" },
      { name: "Madurai", count: "130+ Institutes", icon: "temple_hindu", slug: "madurai" },
    ],
  },
  rajasthan: {
    title: "Rajasthan",
    regionTag: "Heritage Boarding & Engineering Hub • Jaipur, Ajmer, Pilani, Kota",
    totalInstitutes: "910+",
    boardingCount: "120+",
    mbaCount: "210+",
    engCount: "390+",
    feeRange: "₹1.6L - ₹14L",
    cities: [
      { name: "Jaipur", count: "340+ Institutes", icon: "fort", slug: "jaipur" },
      { name: "Ajmer", count: "75+ Boarding", icon: "school", slug: "ajmer" },
      { name: "Pilani", count: "45+ Tech Inst.", icon: "memory", slug: "pilani" },
      { name: "Kota", count: "180+ Institutes", icon: "hub", slug: "kota" },
      { name: "Udaipur", count: "140+ Institutes", icon: "landscape", slug: "udaipur" },
      { name: "Jodhpur", count: "130+ Institutes", icon: "account_balance", slug: "jodhpur" },
    ],
  },
  "delhi-ncr": {
    title: "Delhi NCR",
    regionTag: "National Capital Academic Hub • New Delhi, Gurugram, Noida, Faridabad",
    totalInstitutes: "1,180+",
    boardingCount: "45",
    mbaCount: "480+",
    engCount: "420+",
    feeRange: "₹1.2L - ₹26L",
    cities: [
      { name: "New Delhi", count: "460+ Institutes", icon: "account_balance", slug: "new-delhi" },
      { name: "Gurugram", count: "280+ Institutes", icon: "apartment", slug: "gurugram" },
      { name: "Noida", count: "240+ Institutes", icon: "memory", slug: "noida" },
      { name: "Faridabad", count: "110+ Institutes", icon: "domain", slug: "faridabad" },
      { name: "Ghaziabad", count: "90+ Institutes", icon: "hub", slug: "ghaziabad" },
    ],
  },
  "himachal-pradesh": {
    title: "Himachal Pradesh",
    regionTag: "Legacy Hill Boarding & Tech Hub • Shimla, Kasauli, Solan, Mandi",
    totalInstitutes: "520+",
    boardingCount: "90+",
    mbaCount: "65+",
    engCount: "120+",
    feeRange: "₹1.8L - ₹12L",
    cities: [
      { name: "Shimla", count: "140+ Institutes", icon: "landscape", slug: "shimla" },
      { name: "Kasauli", count: "45+ Boarding", icon: "school", slug: "kasauli" },
      { name: "Solan", count: "85+ Institutes", icon: "forest", slug: "solan" },
      { name: "Mandi", count: "75+ Tech Inst.", icon: "memory", slug: "mandi" },
      { name: "Dharamshala", count: "65+ Institutes", icon: "park", slug: "dharamshala" },
    ],
  },
  "uttar-pradesh": {
    title: "Uttar Pradesh",
    regionTag: "North India Academic Belt • Noida, Lucknow, Kanpur, Varanasi",
    totalInstitutes: "1,950+",
    boardingCount: "95",
    mbaCount: "540+",
    engCount: "780+",
    feeRange: "₹1.1L - ₹20L",
    cities: [
      { name: "Lucknow", count: "420+ Institutes", icon: "account_balance", slug: "lucknow" },
      { name: "Greater Noida", count: "380+ Institutes", icon: "memory", slug: "greater-noida" },
      { name: "Kanpur", count: "260+ Institutes", icon: "school", slug: "kanpur" },
      { name: "Varanasi", count: "240+ Institutes", icon: "temple_hindu", slug: "varanasi" },
      { name: "Agra", count: "190+ Institutes", icon: "fort", slug: "agra" },
      { name: "Prayagraj", count: "210+ Institutes", icon: "hub", slug: "prayagraj" },
    ],
  },
  telangana: {
    title: "Telangana",
    regionTag: "Deccan Tech & Management Hub • Hyderabad, Warangal, Secunderabad",
    totalInstitutes: "890+",
    boardingCount: "60",
    mbaCount: "280+",
    engCount: "410+",
    feeRange: "₹1.3L - ₹25L",
    cities: [
      { name: "Hyderabad", count: "680+ Institutes", icon: "apartment", slug: "hyderabad" },
      { name: "Warangal", count: "120+ Institutes", icon: "memory", slug: "warangal" },
      { name: "Secunderabad", count: "90+ Institutes", icon: "school", slug: "secunderabad" },
    ],
  },
  "west-bengal": {
    title: "West Bengal",
    regionTag: "Eastern Academic & Heritage Hub • Kolkata, Darjeeling, Kharagpur",
    totalInstitutes: "760+",
    boardingCount: "85",
    mbaCount: "190+",
    engCount: "340+",
    feeRange: "₹1.1L - ₹22L",
    cities: [
      { name: "Kolkata", count: "480+ Institutes", icon: "apartment", slug: "kolkata" },
      { name: "Darjeeling", count: "55+ Boarding", icon: "landscape", slug: "darjeeling" },
      { name: "Kharagpur", count: "65+ Tech Inst.", icon: "memory", slug: "kharagpur" },
      { name: "Siliguri", count: "85+ Institutes", icon: "forest", slug: "siliguri" },
      { name: "Durgapur", count: "75+ Institutes", icon: "hub", slug: "durgapur" },
    ],
  },
};

export function getStateMetadata(slug: string): StateMetadata {
  const normalized = slug.toLowerCase();
  // Handle common aliases like "himachal" -> "himachal-pradesh"
  const aliasMap: Record<string, string> = {
    himachal: "himachal-pradesh",
    delhi: "delhi-ncr",
  };
  const key = aliasMap[normalized] || normalized;

  if (STATE_DATA_MAP[key]) {
    return STATE_DATA_MAP[key];
  }

  const fallbackTitle = slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    title: fallbackTitle,
    regionTag: `${fallbackTitle} Educational Hub • Accredited Campuses`,
    totalInstitutes: "450+",
    boardingCount: "45",
    mbaCount: "120+",
    engCount: "180+",
    feeRange: "₹1.2L - ₹18L",
    cities: [
      { name: `${fallbackTitle} Central`, count: "180+ Institutes", icon: "location_city", slug: `${normalized}-central` },
      { name: `${fallbackTitle} North`, count: "120+ Institutes", icon: "hub", slug: `${normalized}-north` },
      { name: `${fallbackTitle} South`, count: "95+ Institutes", icon: "school", slug: `${normalized}-south` },
    ],
  };
}
