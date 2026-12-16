"use client";

import React, { useState, useId, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "../lib/api";
import {
  readPreference,
  savePreference,
  clearPreference,
  type CategoryLabel,
} from "../lib/preferences";

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation?: (location: string, category?: string) => void;
  initialCategory?: string;
}

interface LocationItem {
  id: string;
  name: string;
  count: string;
  slug: string;
  img?: string;
  icon?: string;
  iconColor?: string;
  iconBg?: string;
  tag?: string;
}

export default function LocationModal({
  isOpen,
  onClose,
  onSelectLocation,
  initialCategory = "Boarding Schools",
}: LocationModalProps) {
  const router = useRouter();
  const searchInputId = useId();
  const [selectedCategory, setSelectedCategory] = useState<CategoryLabel>(
    (initialCategory as CategoryLabel) || "Boarding Schools"
  );
  const [browseTab, setBrowseTab] = useState<"states" | "cities">("states");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<LocationItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(20);
  const [liveByCat, setLiveByCat] = useState<Record<string, { states: LocationItem[]; cities: LocationItem[] }>>({});
  const [loadingFacets, setLoadingFacets] = useState(false);
  const fetchedCatsRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialCategory) {
      setSelectedCategory(initialCategory as CategoryLabel);
    }
    const pref = readPreference();
    if (pref) {
      if (!initialCategory) setSelectedCategory(pref.category);
      if (pref.kind === "city") setBrowseTab("cities");
      else if (pref.kind === "state") setBrowseTab("states");
    }
  }, [isOpen, initialCategory]);

  useEffect(() => {
    setVisibleCount(20);
  }, [selectedCategory, browseTab, searchQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const catKey = selectedCategory.toLowerCase().includes("engineering")
      ? "engineering"
      : selectedCategory.toLowerCase().includes("management")
      ? "management"
      : "boarding";
    if (fetchedCatsRef.current[catKey]) return;
    let alive = true;
    setLoadingFacets(true);
    const url =
      catKey === "boarding"
        ? `${API_URL}/boarding-schools/facets/`
        : `${API_URL}/colleges/facets/?section=${catKey}`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive || !data) return;
        const toSlug = (s: string) =>
          s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const rawStates: string[] = Array.isArray(data.states) ? data.states.map(String) : [];
        const rawCities: string[] = Array.isArray(data.cities) ? data.cities.map(String) : [];
        const stateItems: LocationItem[] = rawStates
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name) => ({
            id: toSlug(name),
            name,
            count: "",
            slug: toSlug(name),
          }));
        const cityItems: LocationItem[] = rawCities
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name) => ({
            id: toSlug(name),
            name,
            count: "",
            slug: toSlug(name),
          }));
        fetchedCatsRef.current[catKey] = true;
        setLiveByCat((prev) => ({
          ...prev,
          [catKey]: { states: stateItems, cities: cityItems },
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoadingFacets(false);
      });
    return () => {
      alive = false;
    };
  }, [isOpen, selectedCategory]);

  if (!isOpen) return null;

  const categories: CategoryLabel[] = [
    "Boarding Schools",
    "Management (MBA)",
    "Engineering (B.Tech)",
  ];

  const statesData: LocationItem[] = [
    {
      id: "uttarakhand",
      name: "Uttarakhand",
      count: "640+ Inst.",
      slug: "uttarakhand",
      img: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=300&q=80",
      tag: "Dehradun & Mussoorie Hub",
    },
    {
      id: "maharashtra",
      name: "Maharashtra",
      count: "1,840+ Inst.",
      slug: "maharashtra",
      img: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=300&q=80",
      tag: "Pune & Mumbai Hub",
    },
    {
      id: "karnataka",
      name: "Karnataka",
      count: "1,420+ Inst.",
      slug: "karnataka",
      img: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=300&q=80",
      tag: "Bengaluru Tech Hub",
    },
    {
      id: "tamil-nadu",
      name: "Tamil Nadu",
      count: "1,290+ Inst.",
      slug: "tamil-nadu",
      img: "https://images.unsplash.com/photo-1588416936097-41850ab3d86d?auto=format&fit=crop&w=300&q=80",
      tag: "Chennai & Ooty Hub",
    },
    {
      id: "delhi-ncr",
      name: "Delhi NCR",
      count: "1,180+ Inst.",
      slug: "delhi-ncr",
      icon: "account_balance",
      iconColor: "#5b2a86",
      iconBg: "#f3e8ff",
      tag: "National Capital Region",
    },
    {
      id: "uttar-pradesh",
      name: "Uttar Pradesh",
      count: "1,950+ Inst.",
      slug: "uttar-pradesh",
      icon: "temple_hindu",
      iconColor: "#b45309",
      iconBg: "#fef3c7",
      tag: "Noida & Lucknow Hub",
    },
    {
      id: "telangana",
      name: "Telangana",
      count: "890+ Inst.",
      slug: "telangana",
      icon: "domain",
      iconColor: "#1d4ed8",
      iconBg: "#dbeafe",
      tag: "Hyderabad Tech Hub",
    },
    {
      id: "west-bengal",
      name: "West Bengal",
      count: "760+ Inst.",
      slug: "west-bengal",
      icon: "forest",
      iconColor: "#047857",
      iconBg: "#d1fae5",
      tag: "Kolkata & Darjeeling",
    },
    {
      id: "himachal",
      name: "Himachal",
      count: "520+ Inst.",
      slug: "himachal",
      icon: "landscape",
      iconColor: "#854d0e",
      iconBg: "#fef9c3",
      tag: "Shimla & Kasauli",
    },
    {
      id: "goa",
      name: "Goa",
      count: "180+ Inst.",
      slug: "goa",
      icon: "surfing",
      iconColor: "#6b21a8",
      iconBg: "#f5d0fe",
      tag: "Coastal Institutes",
    },
    {
      id: "rajasthan",
      name: "Rajasthan",
      count: "910+ Inst.",
      slug: "rajasthan",
      icon: "fort",
      iconColor: "#c2410c",
      iconBg: "#ffedd5",
      tag: "Jaipur & Kota Hub",
    },
    {
      id: "kerala",
      name: "Kerala",
      count: "740+ Inst.",
      slug: "kerala",
      icon: "waves",
      iconColor: "#4338ca",
      iconBg: "#e0e7ff",
      tag: "Kochi & Trivandrum",
    },
    {
      id: "gujarat",
      name: "Gujarat",
      count: "890+ Inst.",
      slug: "gujarat",
      icon: "sunny",
      iconColor: "#b45309",
      iconBg: "#fef3c7",
      tag: "Ahmedabad & Gandhinagar",
    },
    {
      id: "punjab",
      name: "Punjab",
      count: "630+ Inst.",
      slug: "punjab",
      icon: "agriculture",
      iconColor: "#9d174d",
      iconBg: "#fce7f3",
      tag: "Chandigarh Tricity",
    },
    {
      id: "assam-ne",
      name: "Assam & NE",
      count: "410+ Inst.",
      slug: "assam",
      icon: "park",
      iconColor: "#065f46",
      iconBg: "#d1fae5",
      tag: "Guwahati & Shillong",
    },
    {
      id: "madhya-pradesh",
      name: "Madhya Pradesh",
      count: "790+ Inst.",
      slug: "madhya-pradesh",
      icon: "explore",
      iconColor: "#374151",
      iconBg: "#f3f4f6",
      tag: "Indore & Bhopal Hub",
    },
  ];

  const citiesData: LocationItem[] = [
    {
      id: "pune",
      name: "Pune",
      count: "840+ Inst.",
      slug: "pune",
      img: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=300&q=80",
      tag: "Oxford of the East",
    },
    {
      id: "dehradun",
      name: "Dehradun",
      count: "480+ Inst.",
      slug: "dehradun",
      img: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=300&q=80",
      tag: "Boarding School Capital",
    },
    {
      id: "bengaluru",
      name: "Bengaluru",
      count: "910+ Inst.",
      slug: "bengaluru",
      img: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=300&q=80",
      tag: "Silicon Valley of India",
    },
    {
      id: "mumbai",
      name: "Mumbai",
      count: "720+ Inst.",
      slug: "mumbai",
      img: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=300&q=80",
      tag: "Financial & Media Hub",
    },
    {
      id: "delhi",
      name: "Delhi",
      count: "650+ Inst.",
      slug: "delhi",
      icon: "account_balance",
      iconColor: "#5b2a86",
      iconBg: "#f3e8ff",
      tag: "Premier Central Faculties",
    },
    {
      id: "hyderabad",
      name: "Hyderabad",
      count: "530+ Inst.",
      slug: "hyderabad",
      icon: "domain",
      iconColor: "#1d4ed8",
      iconBg: "#dbeafe",
      tag: "Cyberabad & Management",
    },
    {
      id: "chennai",
      name: "Chennai",
      count: "490+ Inst.",
      slug: "chennai",
      icon: "science",
      iconColor: "#047857",
      iconBg: "#d1fae5",
      tag: "Premier Engineering",
    },
    {
      id: "kolkata",
      name: "Kolkata",
      count: "410+ Inst.",
      slug: "kolkata",
      icon: "school",
      iconColor: "#b45309",
      iconBg: "#fef3c7",
      tag: "Academic Heritage Hub",
    },
    {
      id: "jaipur",
      name: "Jaipur",
      count: "350+ Inst.",
      slug: "jaipur",
      icon: "fort",
      iconColor: "#c2410c",
      iconBg: "#ffedd5",
      tag: "Pink City & Tech Cluster",
    },
    {
      id: "ahmedabad",
      name: "Ahmedabad",
      count: "380+ Inst.",
      slug: "ahmedabad",
      icon: "currency_rupee",
      iconColor: "#854d0e",
      iconBg: "#fef9c3",
      tag: "IIM & Management Hub",
    },
    {
      id: "mussoorie",
      name: "Mussoorie",
      count: "190+ Inst.",
      slug: "mussoorie",
      icon: "landscape",
      iconColor: "#065f46",
      iconBg: "#d1fae5",
      tag: "Heritage Residential",
    },
    {
      id: "ooty",
      name: "Ooty",
      count: "160+ Inst.",
      slug: "ooty",
      icon: "park",
      iconColor: "#047857",
      iconBg: "#d1fae5",
      tag: "Nilgiris Boarding Hub",
    },
    {
      id: "panchgani",
      name: "Panchgani",
      count: "140+ Inst.",
      slug: "panchgani",
      icon: "filter_hdr",
      iconColor: "#4338ca",
      iconBg: "#e0e7ff",
      tag: "Western Ghats Residential",
    },
    {
      id: "chandigarh",
      name: "Chandigarh",
      count: "290+ Inst.",
      slug: "chandigarh",
      icon: "architecture",
      iconColor: "#9d174d",
      iconBg: "#fce7f3",
      tag: "Tricity Education Center",
    },
    {
      id: "indore",
      name: "Indore",
      count: "280+ Inst.",
      slug: "indore",
      icon: "menu_book",
      iconColor: "#374151",
      iconBg: "#f3f4f6",
      tag: "IIT & IIM Twin Hub",
    },
    {
      id: "coimbatore",
      name: "Coimbatore",
      count: "310+ Inst.",
      slug: "coimbatore",
      icon: "precision_manufacturing",
      iconColor: "#1d4ed8",
      iconBg: "#dbeafe",
      tag: "Textile & Tech Cluster",
    },
  ];

  const activeCatKey = selectedCategory.toLowerCase().includes("engineering")
    ? "engineering"
    : selectedCategory.toLowerCase().includes("management")
    ? "management"
    : "boarding";
  const activeStatesList = liveByCat[activeCatKey]?.states?.length ? liveByCat[activeCatKey].states : statesData;
  const activeCitiesList = liveByCat[activeCatKey]?.cities?.length ? liveByCat[activeCatKey].cities : citiesData;
  const currentList = browseTab === "states" ? activeStatesList : activeCitiesList;

  const filteredList = currentList.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      (item.tag && item.tag.toLowerCase().includes(q))
    );
  });
  const visibleList = filteredList.slice(0, visibleCount);

  const handleApply = (itemOverride?: LocationItem) => {
    const itemToApply = itemOverride || selectedItem;
    if (itemToApply) {
      savePreference({
        category: selectedCategory,
        location: itemToApply.name,
        kind: browseTab === "states" ? "state" : "city",
      });
      if (onSelectLocation) {
        onSelectLocation(itemToApply.name, selectedCategory);
      }
      onClose();
      const singularPrefix = selectedCategory.toLowerCase().includes("engineering")
        ? "engineering-college"
        : selectedCategory.toLowerCase().includes("management")
        ? "management-college"
        : "boarding-school";

      if (browseTab === "states") {
        router.push(`/${singularPrefix}-available-in-${itemToApply.slug}`);
      } else {
        router.push(`/${singularPrefix}-in-${itemToApply.slug}`);
      }
    } else {
      savePreference({
        category: selectedCategory,
        location: "",
      });
      if (onSelectLocation) {
        onSelectLocation("All India", selectedCategory);
      }
      onClose();
    }
  };

  const handleClear = () => {
    setSelectedItem(null);
    setSearchQuery("");
    clearPreference();
    if (onSelectLocation) {
      onSelectLocation("All India", selectedCategory);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-fade-in">
      <div
        className="bg-white rounded-[28px] shadow-2xl max-w-4xl w-full border border-purple-100 overflow-hidden relative flex flex-col max-h-[92vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="px-6 md:px-8 pt-6 md:pt-7 pb-4 border-b border-purple-50 flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-secondary-container text-2xl md:text-3xl">
                explore
              </span>
              <h3 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                Where are you looking for institutes?
              </h3>
            </div>
            <p className="text-xs md:text-sm text-slate-500 mt-1 pl-9 leading-relaxed">
              Select your preferred institute category and explore top states or educational hubs across India.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all flex-shrink-0 cursor-pointer"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* MODAL BODY */}
        <div className="px-6 md:px-8 py-5 overflow-y-auto flex-1 space-y-5">
          {/* CATEGORY PILLS & SEARCH INPUT ROW */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Category Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs md:text-sm font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? "bg-[#430d6e] text-white shadow-md shadow-purple-900/20"
                        : "bg-white border border-slate-200 text-slate-700 hover:border-purple-300 hover:bg-purple-50/30"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                        isSelected
                          ? "border-amber-400 bg-amber-400"
                          : "border-slate-300 bg-transparent"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#430d6e]"></span>
                      )}
                    </span>
                    <span>{cat.replace(/\s*\([^)]*\)/g, "")}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Search Input */}
            <div className="relative min-w-[220px] lg:w-64">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">
                search
              </span>
              <label htmlFor={searchInputId} className="sr-only">
                Search city, state or hub
              </label>
              <input
                id={searchInputId}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, state or hub..."
                className="w-full bg-slate-50 border border-slate-200 focus:border-purple-600 focus:bg-white text-xs md:text-sm text-slate-800 rounded-full pl-9 pr-8 py-2 outline-none transition-all placeholder:text-slate-400"
              />
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-secondary-container text-base">
                my_location
              </span>
            </div>
          </div>

          {/* TABS */}
          <div className="flex items-center justify-between pt-1 flex-wrap gap-3">
            <div className="inline-flex bg-slate-100 p-1 rounded-full text-xs font-bold">
              <button
                type="button"
                onClick={() => setBrowseTab("states")}
                className={`px-4 py-1.5 rounded-full transition-all cursor-pointer ${
                  browseTab === "states"
                    ? "bg-[#f0e3ff] text-[#430d6e] shadow-sm font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All States ({activeStatesList.length})
              </button>
              <button
                type="button"
                onClick={() => setBrowseTab("cities")}
                className={`px-4 py-1.5 rounded-full transition-all cursor-pointer ${
                  browseTab === "cities"
                    ? "bg-[#f0e3ff] text-[#430d6e] shadow-sm font-bold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Cities ({activeCitiesList.length})
              </button>
            </div>
          </div>

          {/* CARDS GRID */}
          {loadingFacets && !liveByCat[activeCatKey] && (
            <div className="text-xs text-slate-500 font-medium">Loading live locations...</div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-2">
            {visibleList.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const fallbackIcons: Record<string, string> = {
                uttarakhand: "landscape",
                maharashtra: "location_city",
                karnataka: "memory",
                "tamil-nadu": "temple_hindu",
                "delhi-ncr": "account_balance",
                "uttar-pradesh": "fort",
                pune: "school",
                mumbai: "apartment",
                bengaluru: "hub",
                dehradun: "forest",
                delhi: "account_balance",
                hyderabad: "domain",
                chennai: "beach_access",
              };
              const iconName = item.icon || fallbackIcons[item.id] || "location_on";
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedItem(item);
                    handleApply(item);
                  }}
                  className={`group rounded-2xl p-2.5 transition-all duration-200 cursor-pointer flex items-center gap-3 border ${
                    isSelected
                      ? "bg-purple-100/90 border-[#430d6e] ring-2 ring-purple-600/20 shadow-md"
                      : "bg-[#fbf7fd] hover:bg-purple-50/70 border-purple-100/70 hover:border-purple-300 shadow-sm hover:shadow"
                  }`}
                >
                  {/* State / City Icon */}
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-200"
                    style={{
                      backgroundColor: item.iconBg || "#f3e8ff",
                      color: item.iconColor || "#5b2a86",
                    }}
                  >
                    <span className="material-symbols-outlined text-2xl">{iconName}</span>
                  </div>

                  {/* Name only */}
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-primary truncate transition-colors">
                      {item.name}
                    </h4>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredList.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 20)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-purple-50 hover:bg-purple-100 text-[#430d6e] border border-purple-200 text-xs font-bold transition cursor-pointer"
              >
                <span>Show 20 More</span>
                <span className="text-slate-500 font-semibold">({filteredList.length - visibleCount} remaining)</span>
              </button>
            </div>
          )}

          {filteredList.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <span className="material-symbols-outlined text-4xl mb-2 text-slate-300 block">
                search_off
              </span>
              <p className="text-sm font-semibold">No states or cities matched &quot;{searchQuery}&quot;</p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-2 text-xs text-primary font-bold hover:underline"
              >
                Clear Search
              </button>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 md:px-8 py-4 bg-slate-50/80 border-t border-purple-50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Pick a state or city to explore verified campuses, courses, and admission details.</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => handleApply()}
              className="bg-[#430d6e] hover:bg-[#5b2a86] text-white text-xs md:text-sm font-bold px-6 py-2.5 rounded-xl shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Confirm Location</span>
              <span className="material-symbols-outlined text-base">check</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
