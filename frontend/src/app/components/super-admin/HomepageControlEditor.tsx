"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { aqApi as api } from "../../lib/aqApi";
import { API_URL, resolveMediaOriginUrl } from "../../lib/api";
import {
  DEFAULT_HOMEPAGE_CMS,
  BOARDING_EXPLORER_FOOTER_COLUMN,
  DEFAULT_ABOVE_FOOTER_HTML,
  DEFAULT_CATEGORY_HELPLINES,
  DEFAULT_PROFILE_ADVISORY,
  DEFAULT_LISTING_INTRO_HTML,
  DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML,
  DEFAULT_STYLE,
  deepMergeCms,
  type AdvisoryProfileConfig,
  type HomepageCmsData,
  type PickedInstitutionCard,
  type SectionStyle,
} from "../../lib/homepageCms";
import { invalidateHomepageCmsCache } from "../../lib/useHomepageCms";
// PES_WORD_EDITOR_AND_HELPLINES_V14
import { DefaultField } from "./DefaultField";
import { RichTextEditor } from "./RichTextEditor";

const ADVISORY_INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi NCR",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];
// PES_ADVISORY_EDITOR_V18
const MATERIAL_ICONS = [
  "school",
  "memory",
  "business_center",
  "verified",
  "workspace_premium",
  "bolt",
  "home",
  "compare_arrows",
  "person",
  "login",
  "add_business",
  "domain_verification",
  "tune",
  "bookmark_added",
  "support_agent",
  "trending_up",
  "groups",
  "science",
  "rocket_launch",
  "payments",
  "sports_cricket",
  "location_city",
  "apartment",
  "landscape",
  "account_balance",
  "castle",
  "menu_book",
  "hub",
  "verified_user",
  "security",
];

const FONT_OPTIONS = [
  "",
  "'Plus Jakarta Sans', sans-serif",
  "'EB Garamond', serif",
  "Georgia, serif",
  "Inter, sans-serif",
  "system-ui, sans-serif",
];

function reorderList<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const StyleBlock: React.FC<{
  style?: SectionStyle;
  onChange: (next: SectionStyle) => void;
}> = ({ style = {}, onChange }) => {
  const [open, setOpen] = useState(false);
  const s = { ...DEFAULT_STYLE, ...style };
  return (
    <div className="rounded-xl border border-purple-200/70 bg-purple-50/40 p-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 text-xs font-bold text-primary cursor-pointer"
      >
        <Palette className="w-3.5 h-3.5 text-[#fc6a1f]" />
        <span>Section Style (Colors, Fonts, Size &amp; Weight)</span>
        {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
      </button>
      {open && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 text-[11px]">
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Heading Color</span>
            <input type="color" value={s.headingColor || "#35115c"} onChange={(e) => onChange({ ...s, headingColor: e.target.value })} className="h-8 w-full rounded border cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Subtext Color</span>
            <input type="color" value={s.subtextColor || "#4b5563"} onChange={(e) => onChange({ ...s, subtextColor: e.target.value })} className="h-8 w-full rounded border cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Background</span>
            <input type="color" value={s.bgColor || "#ffffff"} onChange={(e) => onChange({ ...s, bgColor: e.target.value })} className="h-8 w-full rounded border cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Button Color</span>
            <input type="color" value={s.buttonColor || "#35115c"} onChange={(e) => onChange({ ...s, buttonColor: e.target.value })} className="h-8 w-full rounded border cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Button Text</span>
            <input type="color" value={s.buttonTextColor || "#ffffff"} onChange={(e) => onChange({ ...s, buttonTextColor: e.target.value })} className="h-8 w-full rounded border cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Badge Color</span>
            <input type="color" value={s.badgeColor || "#fc6a1f"} onChange={(e) => onChange({ ...s, badgeColor: e.target.value })} className="h-8 w-full rounded border cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Heading Font</span>
            <select value={s.headingFont || ""} onChange={(e) => onChange({ ...s, headingFont: e.target.value })} className="h-8 w-full rounded border bg-white px-2">
              {FONT_OPTIONS.map((f) => (
                <option key={f || "default"} value={f}>{f ? f.split(",")[0].replace(/'/g, "") : "Default Theme"}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Body Font</span>
            <select value={s.bodyFont || ""} onChange={(e) => onChange({ ...s, bodyFont: e.target.value })} className="h-8 w-full rounded border bg-white px-2">
              {FONT_OPTIONS.map((f) => (
                <option key={f || "default"} value={f}>{f ? f.split(",")[0].replace(/'/g, "") : "Default Theme"}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Font Size</span>
            <input value={s.fontSize || ""} onChange={(e) => onChange({ ...s, fontSize: e.target.value })} placeholder="e.g. 16px" className="h-8 w-full rounded border bg-white px-2" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-600 block">Font Weight</span>
            <select value={s.fontWeight || ""} onChange={(e) => onChange({ ...s, fontWeight: e.target.value })} className="h-8 w-full rounded border bg-white px-2">
              <option value="">Default</option>
              <option value="400">Normal (400)</option>
              <option value="600">SemiBold (600)</option>
              <option value="700">Bold (700)</option>
              <option value="800">ExtraBold (800)</option>
            </select>
          </label>
        </div>
      )}
    </div>
  );
};

const IconOrImageField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("vv_portal_token") || localStorage.getItem("proeduserv_token") || ""
          : "";
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`${API_URL}/portal/school/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.url) {
          onChange(data.url);
          return;
        }
      }
      const reader = new FileReader();
      reader.onload = () => onChange(String(reader.result || ""));
      reader.readAsDataURL(file);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1">
      <span className="text-[11px] font-semibold text-slate-600 block">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Material icon (e.g. school) or image URL"
          className="flex-1 min-w-[140px] rounded-lg border px-2.5 py-1.5 text-xs bg-white"
        />
        <select
          value={MATERIAL_ICONS.includes(value) ? value : ""}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="rounded-lg border px-2 py-1.5 text-xs bg-white"
        >
          <option value="">Pick Icon</option>
          {MATERIAL_ICONS.map((ic) => (
            <option key={ic} value={ic}>{ic}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-[11px] font-bold text-primary cursor-pointer hover:bg-purple-100">
          <Upload className="w-3 h-3" />
          <span>{uploading ? "..." : "Upload"}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }}
          />
        </label>
      </div>
    </div>
  );
};

const InstitutionPickerBlock: React.FC<{
  items: PickedInstitutionCard[];
  onChange: (next: PickedInstitutionCard[]) => void;
}> = ({ items, onChange }) => {
  const [cat, setCat] = useState<"boarding" | "management" | "engineering">("boarding");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PickedInstitutionCard[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => items.some((it) => it.id === id)));
  }, [items]);

  const allSelected = items.length > 0 && selectedIds.length === items.length;
  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds([]);
    else setSelectedIds(items.map((it) => it.id));
  };
  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const handleRemoveSelected = () => {
    if (selectedIds.length === 0) return;
    const selSet = new Set(selectedIds);
    onChange(items.filter((it) => !selSet.has(it.id)));
    setSelectedIds([]);
    setExpandedIdx(null);
  };

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get(`/superadmin/institutions-picker/?category=${cat}&q=${encodeURIComponent(q)}`);
        if (active) {
          const list = res.data?.results || [];
          setResults(list);
          if (list.length > 0) setSelectedId(list[0].id);
        }
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [cat, q]);

  const handleAdd = () => {
    const found = results.find((r) => r.id === selectedId);
    if (!found) return;
    if (items.some((x) => x.id === found.id)) return;
    onChange([...items, { ...found, buttonText: "View Profile" }]);
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="text-xs font-bold text-primary">
        Pick Institutions (Boarding School / Management / Engineering) &rarr; Search &rarr; + Add
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value as any)}
          className="rounded-lg border bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="boarding">Boarding School</option>
          <option value="management">Management (MBA)</option>
          <option value="engineering">Engineering (B.Tech)</option>
        </select>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Type school or college name..."
            className="w-full rounded-lg border bg-white pl-8 pr-3 py-2 text-xs"
          />
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="rounded-lg border bg-white px-3 py-2 text-xs"
        >
          {searching ? (
            <option>Searching...</option>
          ) : results.length === 0 ? (
            <option value="">No matching {cat} found</option>
          ) : (
            results.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.city || r.state})
              </option>
            ))
          )}
        </select>
        <button
          type="button"
          onClick={handleAdd}
          disabled={!selectedId}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#fc6a1f] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500">No institutions manually added yet. Switch mode to Manual to show picked cards, or leave Auto.</p>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs">
            <label className="inline-flex items-center gap-2 font-bold text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="h-4 w-4 accent-primary cursor-pointer"
              />
              <span>Select All ({items.length})</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleRemoveSelected}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Selected ({selectedIds.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Clear all ${items.length} picked institutions?`)) {
                    onChange([]);
                    setSelectedIds([]);
                    setExpandedIdx(null);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white hover:bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All ({items.length})</span>
              </button>
            </div>
          </div>
          {items.map((item, idx) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) {
                  onChange(reorderList(items, dragIdx, idx));
                }
                setDragIdx(null);
              }}
              className="rounded-xl border bg-white p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => toggleSelectOne(item.id)}
                    className="h-4 w-4 accent-primary cursor-pointer"
                  />
                  <GripVertical className="w-4 h-4 text-slate-400 cursor-grab" />
                  <span className="font-bold text-primary">{item.name}</span>
                  <span className="text-slate-500">{[item.city, item.state].filter(Boolean).join(", ")}</span>
                  <span className="rounded-full bg-purple-100 text-primary px-2 py-0.5 text-[10px] font-bold">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => onChange(reorderList(items, idx, idx - 1))} className="p-1 rounded border hover:bg-slate-50 cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => onChange(reorderList(items, idx, idx + 1))} className="p-1 rounded border hover:bg-slate-50 cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)} className="rounded border px-2 py-1 text-[11px] font-semibold text-primary cursor-pointer">
                    {expandedIdx === idx ? "Hide Fields" : "Edit Card Fields"}
                  </button>
                  <button type="button" onClick={() => onChange(items.filter((_, i) => i !== idx))} className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {expandedIdx === idx && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t text-xs">
                  <input value={item.name} onChange={(e) => { const next = [...items]; next[idx] = { ...item, name: e.target.value }; onChange(next); }} placeholder="Name" className="rounded border px-2.5 py-1.5" />
                  <input value={item.category} onChange={(e) => { const next = [...items]; next[idx] = { ...item, category: e.target.value }; onChange(next); }} placeholder="Category Tag" className="rounded border px-2.5 py-1.5" />
                  <input value={item.badge || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, badge: e.target.value }; onChange(next); }} placeholder="Badge (Estd / NIRF)" className="rounded border px-2.5 py-1.5" />
                  <input value={item.rating} type="number" step="0.1" onChange={(e) => { const next = [...items]; next[idx] = { ...item, rating: Number(e.target.value) }; onChange(next); }} placeholder="Rating" className="rounded border px-2.5 py-1.5" />
                  <input value={item.reviews || 0} type="number" onChange={(e) => { const next = [...items]; next[idx] = { ...item, reviews: Number(e.target.value) }; onChange(next); }} placeholder="Reviews Count" className="rounded border px-2.5 py-1.5" />
                  <input value={item.image || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, image: e.target.value }; onChange(next); }} placeholder="Image URL" className="rounded border px-2.5 py-1.5" />
                  <input value={item.metric1Label || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, metric1Label: e.target.value }; onChange(next); }} placeholder="Metric 1 Label (e.g. Annual Fee)" className="rounded border px-2.5 py-1.5" />
                  <input value={item.metric1Value || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, metric1Value: e.target.value }; onChange(next); }} placeholder="Metric 1 Value" className="rounded border px-2.5 py-1.5" />
                  <input value={item.metric2Label || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, metric2Label: e.target.value }; onChange(next); }} placeholder="Metric 2 Label (e.g. Pastoral Ratio)" className="rounded border px-2.5 py-1.5" />
                  <input value={item.metric2Value || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, metric2Value: e.target.value }; onChange(next); }} placeholder="Metric 2 Value" className="rounded border px-2.5 py-1.5" />
                  <input value={item.buttonText || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, buttonText: e.target.value }; onChange(next); }} placeholder="Button Text" className="rounded border px-2.5 py-1.5" />
                  <input value={item.link || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, link: e.target.value }; onChange(next); }} placeholder="Link (/college/slug)" className="rounded border px-2.5 py-1.5" />
                  <textarea value={item.description || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...item, description: e.target.value }; onChange(next); }} placeholder="Short Description" rows={2} className="sm:col-span-3 rounded border px-2.5 py-1.5" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const HomepageControlEditor: React.FC<{ onNotify: (msg: string) => void }> = ({ onNotify }) => {
  const [data, setData] = useState<HomepageCmsData>(DEFAULT_HOMEPAGE_CMS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // PES_ABOVE_FOOTER_EDITOR_V13
  const [openKey, setOpenKey] = useState<string>("hero");
  const [aboveFooterPreview, setAboveFooterPreview] = useState(false);
  const [introEditCat, setIntroEditCat] = useState<"boarding" | "engineering" | "management">("boarding");
  const [belowEditCat, setBelowEditCat] = useState<"boarding" | "engineering" | "management">("boarding");
  const [selectedInfoSlug, setSelectedInfoSlug] = useState<string>("about");
  const [advisoryScope, setAdvisoryScope] = useState<"default" | "boarding" | "engineering" | "management" | "state">("boarding");
  const [advisoryStateCat, setAdvisoryStateCat] = useState<"boarding" | "engineering" | "management" | "all">("boarding");
  const [advisoryStateName, setAdvisoryStateName] = useState<string>("Uttarakhand");
  const [advisoryPhotoUploading, setAdvisoryPhotoUploading] = useState(false);
  const [blogPosts, setBlogPosts] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/superadmin/site-config/"),
      api.get("/blogs/").catch(() => ({ data: { results: [] } })),
    ])
      .then(([scRes, blogRes]) => {
        if (!active) return;
        const saved = scRes.data?.homepage_cms || {};
        setData(deepMergeCms(DEFAULT_HOMEPAGE_CMS, saved));
        setBlogPosts(blogRes.data?.results || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveAll = async (nextData: HomepageCmsData = data, label = "Homepage CMS") => {
    setSaving(true);
    try {
      await api.post("/superadmin/site-config/", { key: "homepage_cms", value: nextData });
      // Keep home_seo & contact_settings in sync as well
      await Promise.all([
        api.post("/superadmin/site-config/", {
          key: "home_seo",
          value: { seo_title: nextData.seo.title, seo_description: nextData.seo.description },
        }),
        // PES_UNIFIED_FOOTER_HELPLINE_SYNC_V15
        api.post("/superadmin/site-config/", {
          key: "contact_settings",
          value: {
            support_phone: nextData.categoryHelplines?.boarding?.phone || nextData.footer.helpline,
            boarding_phone: nextData.categoryHelplines?.boarding?.phone || nextData.footer.helpline,
            engineering_phone: nextData.categoryHelplines?.engineering?.phone || nextData.footer.helpline,
            management_phone: nextData.categoryHelplines?.management?.phone || nextData.footer.helpline,
            support_email: nextData.footer.email,
          },
        }),
      ]);
      invalidateHomepageCmsCache();
      onNotify(`${label} saved and published!`);
    } catch (err: any) {
      onNotify(err?.response?.data?.error || "Failed to save Homepage CMS.");
    } finally {
      setSaving(false);
    }
  };

  const resetSection = <K extends keyof HomepageCmsData>(key: K, label: string) => {
    const next = { ...data, [key]: structuredClone(DEFAULT_HOMEPAGE_CMS[key]) };
    setData(next);
    saveAll(next, `${label} reset to default`);
  };

  const toggleVisible = <K extends keyof HomepageCmsData>(key: K) => {
    const cur: any = data[key];
    const curStyle = cur?.style || {};
    const nextVisible = curStyle.visible === false;
    const next = {
      ...data,
      [key]: { ...cur, style: { ...curStyle, visible: nextVisible } },
    };
    setData(next);
  };

  const renderCard = (
    key: keyof HomepageCmsData,
    title: string,
    subtitle: string,
    body: React.ReactNode
  ) => {
    const isOpen = openKey === String(key);
    const cur: any = data[key];
    const isVisible = cur?.style?.visible !== false;

    return (
      <div key={String(key)} className="bg-white rounded-2xl border border-primary-container/15 shadow-sm overflow-hidden">
        <div
          onClick={() => setOpenKey(isOpen ? "" : String(key))}
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 cursor-pointer hover:bg-purple-50/40 transition"
        >
          <div className="flex items-center gap-2.5">
            {isOpen ? <ChevronDown className="w-4 h-4 text-primary" /> : <ChevronRight className="w-4 h-4 text-primary" />}
            <div>
              <h3 className="text-sm font-bold text-primary">{title}</h3>
              <p className="text-[11px] text-slate-500">{subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => toggleVisible(key)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                isVisible ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "bg-slate-100 text-slate-500 border border-slate-200"
              }`}
            >
              {isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {isVisible ? "Shown" : "Hidden"}
            </button>
            <button
              type="button"
              onClick={() => resetSection(key, title)}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
            <button
              type="button"
              onClick={() => saveAll(data, title)}
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1 text-[11px] font-bold text-white cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3 h-3" /> Save
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="border-t border-slate-100 p-5 space-y-4">
            {body}
            {cur?.style && (
              <StyleBlock
                style={cur.style}
                onChange={(st) => setData({ ...data, [key]: { ...cur, style: st } })}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return <div className="bg-white rounded-2xl p-8 text-center text-sm text-primary font-semibold">Loading Homepage Control...</div>;
  }

  const infoSlugs = Object.keys(data.infoPages || {});

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-primary-container/15 p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-primary">Edit Homepage, Navbar, Footer, Listing &amp; Login Content</h2>
          <p className="text-xs text-slate-500">
            All sections come pre-filled with your current live defaults. Show/Hide, Reorder, Style, or Reset any section anytime.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border border-primary px-4 py-2 text-xs font-bold text-primary hover:bg-purple-50"
          >
            Live Preview &nearr;
          </a>
          <button
            type="button"
            onClick={() => saveAll(data, "All Homepage Sections")}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save & Publish All"}
          </button>
        </div>
      </div>

      {/* 1. NAVBAR & MOBILE NAV */}
      {renderCard(
        "navbar",
        "1. Navbar & Mobile Bottom Nav",
        "Logo text, menu items, dropdown items, counselor button, and 4 mobile nav links",
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DefaultField label="Logo Text" value={data.navbar.logo} defaultValue={DEFAULT_HOMEPAGE_CMS.navbar.logo} onChange={(v) => setData({ ...data, navbar: { ...data.navbar, logo: v } })} />
            <DefaultField label="Counselor Button Text" value={data.navbar.ctaText} defaultValue={DEFAULT_HOMEPAGE_CMS.navbar.ctaText} onChange={(v) => setData({ ...data, navbar: { ...data.navbar, ctaText: v } })} />
            <DefaultField label="Counselor Button Link" value={data.navbar.ctaLink} defaultValue={DEFAULT_HOMEPAGE_CMS.navbar.ctaLink} onChange={(v) => setData({ ...data, navbar: { ...data.navbar, ctaLink: v } })} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-primary">Desktop Menu Items</span>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    navbar: { ...data.navbar, items: [...data.navbar.items, { label: "New Link", link: "/", visible: true }] },
                  })
                }
                className="inline-flex items-center gap-1 rounded bg-purple-100 px-2.5 py-1 font-bold text-primary cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Menu Item
              </button>
            </div>
            {data.navbar.items.map((item, idx) => (
              <div key={idx} className="rounded-xl border p-3 space-y-2 bg-slate-50/50">
                <div className="flex flex-wrap items-center gap-2">
                  <input value={item.label} onChange={(e) => { const next = [...data.navbar.items]; next[idx] = { ...item, label: e.target.value }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} placeholder="Label" className="rounded border bg-white px-2.5 py-1.5 flex-1" />
                  <input value={item.link} onChange={(e) => { const next = [...data.navbar.items]; next[idx] = { ...item, link: e.target.value }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} placeholder="Link" className="rounded border bg-white px-2.5 py-1.5 flex-1" />
                  <label className="flex items-center gap-1 font-semibold">
                    <input type="checkbox" checked={item.visible !== false} onChange={(e) => { const next = [...data.navbar.items]; next[idx] = { ...item, visible: e.target.checked }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} />
                    Show
                  </label>
                  <button type="button" onClick={() => setData({ ...data, navbar: { ...data.navbar, items: reorderList(data.navbar.items, idx, idx - 1) } })} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setData({ ...data, navbar: { ...data.navbar, items: reorderList(data.navbar.items, idx, idx + 1) } })} className="p-1 rounded border bg-white cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setData({ ...data, navbar: { ...data.navbar, items: data.navbar.items.filter((_, i) => i !== idx) } })} className="p-1 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
                {Array.isArray(item.children) && item.children.length > 0 && (
                  <div className="pl-4 border-l-2 border-purple-200 space-y-2">
                    {item.children.map((ch, cIdx) => (
                      <div key={cIdx} className="grid grid-cols-1 md:grid-cols-4 gap-2">
                        <input value={ch.icon} onChange={(e) => { const next = [...data.navbar.items]; const chs = [...(item.children || [])]; chs[cIdx] = { ...ch, icon: e.target.value }; next[idx] = { ...item, children: chs }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} placeholder="Icon" className="rounded border bg-white px-2 py-1" />
                        <input value={ch.title} onChange={(e) => { const next = [...data.navbar.items]; const chs = [...(item.children || [])]; chs[cIdx] = { ...ch, title: e.target.value }; next[idx] = { ...item, children: chs }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} placeholder="Title" className="rounded border bg-white px-2 py-1" />
                        <input value={ch.subtitle} onChange={(e) => { const next = [...data.navbar.items]; const chs = [...(item.children || [])]; chs[cIdx] = { ...ch, subtitle: e.target.value }; next[idx] = { ...item, children: chs }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} placeholder="Subtitle" className="rounded border bg-white px-2 py-1" />
                        <input value={ch.link} onChange={(e) => { const next = [...data.navbar.items]; const chs = [...(item.children || [])]; chs[cIdx] = { ...ch, link: e.target.value }; next[idx] = { ...item, children: chs }; setData({ ...data, navbar: { ...data.navbar, items: next } }); }} placeholder="Link" className="rounded border bg-white px-2 py-1" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 border-t space-y-2">
            <span className="font-bold text-primary block">Mobile Bottom Nav (4 items)</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {data.mobileNav.items.map((m, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-1.5 rounded border p-2 bg-slate-50">
                  <input value={m.label} onChange={(e) => { const next = [...data.mobileNav.items]; next[idx] = { ...m, label: e.target.value }; setData({ ...data, mobileNav: { ...data.mobileNav, items: next } }); }} placeholder="Label" className="rounded border bg-white px-2 py-1" />
                  <input value={m.icon} onChange={(e) => { const next = [...data.mobileNav.items]; next[idx] = { ...m, icon: e.target.value }; setData({ ...data, mobileNav: { ...data.mobileNav, items: next } }); }} placeholder="Icon" className="rounded border bg-white px-2 py-1" />
                  <input value={m.link} onChange={(e) => { const next = [...data.mobileNav.items]; next[idx] = { ...m, link: e.target.value }; setData({ ...data, mobileNav: { ...data.mobileNav, items: next } }); }} placeholder="Link" className="rounded border bg-white px-2 py-1" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. HERO SECTION (Text, Search, Stats, Image + Floating Badges) */}
      {renderCard(
        "hero",
        "2. Hero Section (Text, Search Bar, Stats, Image & Floating Cards)",
        "Hero badge, H1, subtitle, search placeholder, 4 hero stats (Auto DB / Manual), image upload & 3 floating badges",
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <DefaultField label="Hero Badge" maxLength={55} value={data.hero.badge} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.badge} onChange={(v) => setData({ ...data, hero: { ...data.hero, badge: v } })} />
            <DefaultField label="Hero H1 Title" maxLength={75} value={data.hero.title} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.title} onChange={(v) => setData({ ...data, hero: { ...data.hero, title: v } })} />
            <div className="md:col-span-2">
              <DefaultField multiline rows={2} maxLength={220} label="Hero Subtitle" value={data.hero.subtitle} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.subtitle} onChange={(v) => setData({ ...data, hero: { ...data.hero, subtitle: v } })} />
            </div>
            <DefaultField label="Search Placeholder" maxLength={70} value={data.hero.searchPlaceholder} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.searchPlaceholder} onChange={(v) => setData({ ...data, hero: { ...data.hero, searchPlaceholder: v } })} />
            <DefaultField label="Location Button Label" maxLength={30} value={data.hero.locationLabel} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.locationLabel} onChange={(v) => setData({ ...data, hero: { ...data.hero, locationLabel: v } })} />
            <IconOrImageField label="Hero Campus Image" value={data.hero.image} onChange={(v) => setData({ ...data, hero: { ...data.hero, image: v } })} />
            <div className="grid grid-cols-2 gap-2">
              <DefaultField label="Tour Card Title" maxLength={40} value={data.hero.tourCard.title} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.tourCard.title} onChange={(v) => setData({ ...data, hero: { ...data.hero, tourCard: { ...data.hero.tourCard, title: v } } })} />
              <DefaultField label="Tour Card Subtitle" maxLength={50} value={data.hero.tourCard.subtitle} defaultValue={DEFAULT_HOMEPAGE_CMS.hero.tourCard.subtitle} onChange={(v) => setData({ ...data, hero: { ...data.hero, tourCard: { ...data.hero.tourCard, subtitle: v } } })} />
            </div>
          </div>

          <div className="pt-3 border-t space-y-2">
            <span className="font-bold text-primary block">Floating Badges (3 Cards)</span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {data.hero.floatingBadges.map((b, idx) => (
                <div key={idx} className="rounded-xl border p-2.5 bg-slate-50 space-y-1.5">
                  <IconOrImageField label={`Badge ${idx + 1} Icon`} value={b.icon} onChange={(v) => { const next = [...data.hero.floatingBadges]; next[idx] = { ...b, icon: v }; setData({ ...data, hero: { ...data.hero, floatingBadges: next } }); }} />
                  <input value={b.title} onChange={(e) => { const next = [...data.hero.floatingBadges]; next[idx] = { ...b, title: e.target.value }; setData({ ...data, hero: { ...data.hero, floatingBadges: next } }); }} placeholder="Title" className="w-full rounded border bg-white px-2 py-1" />
                  <input value={b.subtitle} onChange={(e) => { const next = [...data.hero.floatingBadges]; next[idx] = { ...b, subtitle: e.target.value }; setData({ ...data, hero: { ...data.hero, floatingBadges: next } }); }} placeholder="Subtitle" className="w-full rounded border bg-white px-2 py-1" />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t space-y-2">
            <span className="font-bold text-primary block">Hero Stats (4 Counters — Auto DB Count or Manual)</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {data.heroStats.items.map((st, idx) => (
                <div key={idx} className="rounded-xl border p-2.5 bg-slate-50 flex flex-wrap items-center gap-2">
                  <input value={st.value} onChange={(e) => { const next = [...data.heroStats.items]; next[idx] = { ...st, value: e.target.value }; setData({ ...data, heroStats: { ...data.heroStats, items: next } }); }} placeholder="Value" className="w-24 rounded border bg-white px-2 py-1" />
                  <input value={st.label} onChange={(e) => { const next = [...data.heroStats.items]; next[idx] = { ...st, label: e.target.value }; setData({ ...data, heroStats: { ...data.heroStats, items: next } }); }} placeholder="Label" className="flex-1 rounded border bg-white px-2 py-1" />
                  <label className="flex items-center gap-1 font-semibold">
                    <input type="checkbox" checked={Boolean(st.auto)} onChange={(e) => { const next = [...data.heroStats.items]; next[idx] = { ...st, auto: e.target.checked }; setData({ ...data, heroStats: { ...data.heroStats, items: next } }); }} />
                    Auto DB
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. INSTITUTIONAL SECTORS */}
      {renderCard(
        "sectors",
        "3. Institutional Sectors",
        "3 Sector cards (Boarding Schools, Management MBA, Engineering B.Tech) with tags, 3 chips & links",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Section Label" value={data.sectors.label} defaultValue={DEFAULT_HOMEPAGE_CMS.sectors.label} onChange={(v) => setData({ ...data, sectors: { ...data.sectors, label: v } })} />
            <DefaultField label="Heading" value={data.sectors.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.sectors.heading} onChange={(v) => setData({ ...data, sectors: { ...data.sectors, heading: v } })} />
            <DefaultField label="Subtext" value={data.sectors.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.sectors.subtext} onChange={(v) => setData({ ...data, sectors: { ...data.sectors, subtext: v } })} />
          </div>
          {data.sectors.cards.map((c, idx) => (
            <div key={idx} className="rounded-xl border p-3 bg-slate-50 space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input value={c.number} onChange={(e) => { const next = [...data.sectors.cards]; next[idx] = { ...c, number: e.target.value }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} placeholder="01" className="rounded border bg-white px-2.5 py-1.5" />
                <input value={c.title} onChange={(e) => { const next = [...data.sectors.cards]; next[idx] = { ...c, title: e.target.value }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} placeholder="Title" className="rounded border bg-white px-2.5 py-1.5" />
                <input value={c.buttonText} onChange={(e) => { const next = [...data.sectors.cards]; next[idx] = { ...c, buttonText: e.target.value }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} placeholder="Button Text" className="rounded border bg-white px-2.5 py-1.5" />
                <input value={c.link} onChange={(e) => { const next = [...data.sectors.cards]; next[idx] = { ...c, link: e.target.value }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} placeholder="Link" className="rounded border bg-white px-2.5 py-1.5" />
              </div>
              <textarea value={c.description} onChange={(e) => { const next = [...data.sectors.cards]; next[idx] = { ...c, description: e.target.value }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} rows={2} placeholder="Description" className="w-full rounded border bg-white px-2.5 py-1.5" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {c.chips.map((ch, cIdx) => (
                  <div key={cIdx} className="flex gap-1">
                    <input value={ch.icon} onChange={(e) => { const next = [...data.sectors.cards]; const chs = [...c.chips]; chs[cIdx] = { ...ch, icon: e.target.value }; next[idx] = { ...c, chips: chs }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} placeholder="Icon" className="w-24 rounded border bg-white px-2 py-1" />
                    <input value={ch.text} onChange={(e) => { const next = [...data.sectors.cards]; const chs = [...c.chips]; chs[cIdx] = { ...ch, text: e.target.value }; next[idx] = { ...c, chips: chs }; setData({ ...data, sectors: { ...data.sectors, cards: next } }); }} placeholder="Chip Text" className="flex-1 rounded border bg-white px-2 py-1" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. BROWSE BY STATE */}
      {renderCard(
        "states",
        "4. Browse Institutes by State",
        "State cards repeater (Auto DB counts or manual override), cities, slug, icon/image & directory button",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.states.label} defaultValue={DEFAULT_HOMEPAGE_CMS.states.label} onChange={(v) => setData({ ...data, states: { ...data.states, label: v } })} />
            <DefaultField label="Heading" value={data.states.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.states.heading} onChange={(v) => setData({ ...data, states: { ...data.states, heading: v } })} />
            <DefaultField label="Subtext" value={data.states.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.states.subtext} onChange={(v) => setData({ ...data, states: { ...data.states, subtext: v } })} />
            <div className="md:col-span-2">
              <DefaultField label="Directory Button Text" value={data.states.buttonText} defaultValue={DEFAULT_HOMEPAGE_CMS.states.buttonText} onChange={(v) => setData({ ...data, states: { ...data.states, buttonText: v } })} />
            </div>
            <DefaultField label="Directory Button Link" value={data.states.buttonLink} defaultValue={DEFAULT_HOMEPAGE_CMS.states.buttonLink} onChange={(v) => setData({ ...data, states: { ...data.states, buttonLink: v } })} />
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setData({ ...data, states: { ...data.states, items: [...data.states.items, { name: "New State", count: "100+", auto: true, cities: "", slug: "new-state", image: "location_city" }] } })}
              className="inline-flex items-center gap-1 rounded bg-purple-100 px-3 py-1 font-bold text-primary cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add State Card
            </button>
          </div>
          {data.states.items.map((st, idx) => (
            <div key={idx} className="grid grid-cols-2 md:grid-cols-7 gap-2 rounded-xl border p-2.5 bg-slate-50 items-center">
              <input value={st.name} onChange={(e) => { const next = [...data.states.items]; next[idx] = { ...st, name: e.target.value }; setData({ ...data, states: { ...data.states, items: next } }); }} placeholder="State Name" className="rounded border bg-white px-2 py-1" />
              <input value={st.slug} onChange={(e) => { const next = [...data.states.items]; next[idx] = { ...st, slug: e.target.value }; setData({ ...data, states: { ...data.states, items: next } }); }} placeholder="Slug" className="rounded border bg-white px-2 py-1" />
              <input value={st.cities} onChange={(e) => { const next = [...data.states.items]; next[idx] = { ...st, cities: e.target.value }; setData({ ...data, states: { ...data.states, items: next } }); }} placeholder="Cities" className="rounded border bg-white px-2 py-1" />
              <input value={st.count} onChange={(e) => { const next = [...data.states.items]; next[idx] = { ...st, count: e.target.value }; setData({ ...data, states: { ...data.states, items: next } }); }} placeholder="Manual Count" className="rounded border bg-white px-2 py-1" />
              <input value={st.image} onChange={(e) => { const next = [...data.states.items]; next[idx] = { ...st, image: e.target.value }; setData({ ...data, states: { ...data.states, items: next } }); }} placeholder="Icon/Image" className="rounded border bg-white px-2 py-1" />
              <label className="flex items-center gap-1 font-semibold">
                <input type="checkbox" checked={Boolean(st.auto)} onChange={(e) => { const next = [...data.states.items]; next[idx] = { ...st, auto: e.target.checked }; setData({ ...data, states: { ...data.states, items: next } }); }} />
                Auto DB
              </label>
              <div className="flex gap-1 justify-end">
                <button type="button" onClick={() => setData({ ...data, states: { ...data.states, items: reorderList(data.states.items, idx, idx - 1) } })} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                <button type="button" onClick={() => setData({ ...data, states: { ...data.states, items: data.states.items.filter((_, i) => i !== idx) } })} className="p-1 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3 h-3" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 5. FEATURED COLLEGES / SCHOOLS */}
      {renderCard(
        "featured",
        "5. Featured Institutions (Boarding / Management / Engineering)",
        "Feature any Boarding School, MBA, or Engineering college using the Category + Search + Add picker",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <DefaultField label="Label" value={data.featured.label} defaultValue={DEFAULT_HOMEPAGE_CMS.featured.label} onChange={(v) => setData({ ...data, featured: { ...data.featured, label: v } })} />
            <DefaultField label="Heading" value={data.featured.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.featured.heading} onChange={(v) => setData({ ...data, featured: { ...data.featured, heading: v } })} />
            <DefaultField label="Badge" value={data.featured.badge} defaultValue={DEFAULT_HOMEPAGE_CMS.featured.badge} onChange={(v) => setData({ ...data, featured: { ...data.featured, badge: v } })} />
            <select value={data.featured.mode} onChange={(e) => setData({ ...data, featured: { ...data.featured, mode: e.target.value as any } })} className="rounded-lg border px-3 py-2 font-semibold self-start mt-5">
              <option value="auto">Auto (Database Featured)</option>
              <option value="manual">Manual (Use Picked List Below)</option>
            </select>
            <select
              value={data.featured.cardSize || 'normal'}
              onChange={(e) => setData({ ...data, featured: { ...data.featured, cardSize: e.target.value as any } })}
              title="Size of the cards in the Featured strip on listing pages"
              className="rounded-lg border px-3 py-2 font-semibold self-start mt-5"
            >
              <option value="normal">Listing cards: Normal size</option>
              <option value="compact">Listing cards: Compact (smaller)</option>
            </select>
          </div>
          <InstitutionPickerBlock items={data.featured.items} onChange={(items) => setData({ ...data, featured: { ...data.featured, mode: items.length > 0 ? ("manual" as const) : data.featured.mode, items } })} />
          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => saveAll(data, "Featured Institutions")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#430d6e] hover:bg-[#35115c] text-white font-bold px-4 py-2 text-xs shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? "Saving..." : "Save & Publish Featured"}</span>
            </button>
          </div>
        </div>
      )}

      {/* 6. FOR INSTITUTIONS CTA */}
      {renderCard(
        "institutionCta",
        "6. For Institutions CTA",
        "Tag, heading, description, Button 1 + Button 2",
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <IconOrImageField label="CTA Icon" value={data.institutionCta.icon} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, icon: v } })} />
          <DefaultField label="Tag" value={data.institutionCta.tag} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.tag} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, tag: v } })} />
          <div className="md:col-span-2">
            <DefaultField label="Heading" value={data.institutionCta.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.heading} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, heading: v } })} />
          </div>
          <div className="md:col-span-2">
            <DefaultField multiline rows={2} label="Description" value={data.institutionCta.description} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.description} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, description: v } })} />
          </div>
          <DefaultField label="Button 1 Text" value={data.institutionCta.button1.text} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.button1.text} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, button1: { ...data.institutionCta.button1, text: v } } })} />
          <DefaultField label="Button 1 Link" value={data.institutionCta.button1.link} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.button1.link} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, button1: { ...data.institutionCta.button1, link: v } } })} />
          <DefaultField label="Button 2 Text" value={data.institutionCta.button2.text} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.button2.text} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, button2: { ...data.institutionCta.button2, text: v } } })} />
          <DefaultField label="Button 2 Link" value={data.institutionCta.button2.link} defaultValue={DEFAULT_HOMEPAGE_CMS.institutionCta.button2.link} onChange={(v) => setData({ ...data, institutionCta: { ...data.institutionCta, button2: { ...data.institutionCta.button2, link: v } } })} />
        </div>
      )}

      {/* 7. HOW PROEDUSERV WORKS */}
      {renderCard(
        "howItWorks",
        "7. How ProEduServ Works",
        "4-step repeater (step label, icon, title, description, chip)",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.howItWorks.label} defaultValue={DEFAULT_HOMEPAGE_CMS.howItWorks.label} onChange={(v) => setData({ ...data, howItWorks: { ...data.howItWorks, label: v } })} />
            <DefaultField label="Heading" value={data.howItWorks.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.howItWorks.heading} onChange={(v) => setData({ ...data, howItWorks: { ...data.howItWorks, heading: v } })} />
            <DefaultField label="Subtext" value={data.howItWorks.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.howItWorks.subtext} onChange={(v) => setData({ ...data, howItWorks: { ...data.howItWorks, subtext: v } })} />
          </div>
          {data.howItWorks.steps.map((st, idx) => (
            <div key={idx} className="rounded-xl border p-3 bg-slate-50 grid grid-cols-1 md:grid-cols-4 gap-2">
              <input value={st.stepLabel} onChange={(e) => { const next = [...data.howItWorks.steps]; next[idx] = { ...st, stepLabel: e.target.value }; setData({ ...data, howItWorks: { ...data.howItWorks, steps: next } }); }} placeholder="Step Label" className="rounded border bg-white px-2 py-1.5" />
              <input value={st.icon} onChange={(e) => { const next = [...data.howItWorks.steps]; next[idx] = { ...st, icon: e.target.value }; setData({ ...data, howItWorks: { ...data.howItWorks, steps: next } }); }} placeholder="Icon" className="rounded border bg-white px-2 py-1.5" />
              <input value={st.title} onChange={(e) => { const next = [...data.howItWorks.steps]; next[idx] = { ...st, title: e.target.value }; setData({ ...data, howItWorks: { ...data.howItWorks, steps: next } }); }} placeholder="Title" className="rounded border bg-white px-2 py-1.5" />
              <input value={st.chip} onChange={(e) => { const next = [...data.howItWorks.steps]; next[idx] = { ...st, chip: e.target.value }; setData({ ...data, howItWorks: { ...data.howItWorks, steps: next } }); }} placeholder="Chip" className="rounded border bg-white px-2 py-1.5" />
              <textarea value={st.description} onChange={(e) => { const next = [...data.howItWorks.steps]; next[idx] = { ...st, description: e.target.value }; setData({ ...data, howItWorks: { ...data.howItWorks, steps: next } }); }} rows={2} placeholder="Description" className="md:col-span-4 rounded border bg-white px-2 py-1.5" />
            </div>
          ))}
        </div>
      )}

      {/* 8. RECOMMENDED SCHOOLS & COLLEGES */}
      {renderCard(
        "recommended",
        "8. Recommended Schools & Colleges",
        "Text, button, and Boarding/Management/Engineering picker with direct profile links",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.recommended.label} defaultValue={DEFAULT_HOMEPAGE_CMS.recommended.label} onChange={(v) => setData({ ...data, recommended: { ...data.recommended, label: v } })} />
            <DefaultField label="Heading" value={data.recommended.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.recommended.heading} onChange={(v) => setData({ ...data, recommended: { ...data.recommended, heading: v } })} />
            <DefaultField label="Subtext" value={data.recommended.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.recommended.subtext} onChange={(v) => setData({ ...data, recommended: { ...data.recommended, subtext: v } })} />
            <DefaultField label="Button Text" value={data.recommended.buttonText} defaultValue={DEFAULT_HOMEPAGE_CMS.recommended.buttonText} onChange={(v) => setData({ ...data, recommended: { ...data.recommended, buttonText: v } })} />
            <DefaultField label="Button Link" value={data.recommended.buttonLink} defaultValue={DEFAULT_HOMEPAGE_CMS.recommended.buttonLink} onChange={(v) => setData({ ...data, recommended: { ...data.recommended, buttonLink: v } })} />
            <select value={data.recommended.mode} onChange={(e) => setData({ ...data, recommended: { ...data.recommended, mode: e.target.value as any } })} className="rounded-lg border px-3 py-2 font-semibold self-start mt-5">
              <option value="auto">Auto (Database Recommended)</option>
              <option value="manual">Manual (Picked List)</option>
            </select>
          </div>
          <InstitutionPickerBlock items={data.recommended.items} onChange={(items) => setData({ ...data, recommended: { ...data.recommended, mode: items.length > 0 ? ("manual" as const) : data.recommended.mode, items } })} />
        </div>
      )}

      {/* 9. BLOG / GUIDES */}
      {renderCard(
        "blog",
        "9. Blog / Guides",
        "Pulls real published blogs from DB (linking to /blog/slug) or pick specific posts",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.blog.label} defaultValue={DEFAULT_HOMEPAGE_CMS.blog.label} onChange={(v) => setData({ ...data, blog: { ...data.blog, label: v } })} />
            <DefaultField label="Heading" value={data.blog.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.blog.heading} onChange={(v) => setData({ ...data, blog: { ...data.blog, heading: v } })} />
            <DefaultField label="Link Text" value={data.blog.linkText} defaultValue={DEFAULT_HOMEPAGE_CMS.blog.linkText} onChange={(v) => setData({ ...data, blog: { ...data.blog, linkText: v } })} />
            <DefaultField label="Link URL (/blog)" value={data.blog.link} defaultValue={DEFAULT_HOMEPAGE_CMS.blog.link} onChange={(v) => setData({ ...data, blog: { ...data.blog, link: v } })} />
            <select value={data.blog.mode} onChange={(e) => setData({ ...data, blog: { ...data.blog, mode: e.target.value as any } })} className="rounded-lg border px-3 py-2 font-semibold self-start mt-5">
              <option value="auto">Auto (Latest Published Blogs)</option>
              <option value="manual">Manual (Select Posts Below)</option>
            </select>
          </div>
          {blogPosts.length > 0 && (
            <div className="rounded-xl border p-3 bg-slate-50 space-y-1.5">
              <span className="font-bold text-primary block">Published Blogs in Database ({blogPosts.length})</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {blogPosts.map((bp: any) => {
                  const checked = data.blog.postSlugs.includes(bp.slug);
                  return (
                    <label key={bp.slug} className="flex items-center gap-2 rounded border bg-white px-2.5 py-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...data.blog.postSlugs, bp.slug]
                            : data.blog.postSlugs.filter((s) => s !== bp.slug);
                          setData({ ...data, blog: { ...data.blog, postSlugs: next } });
                        }}
                      />
                      <span className="truncate font-medium">{bp.title}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 10. ENGINEERING BRANCH EXPLORER */}
      {renderCard(
        "branchExplorer",
        "10. Engineering Branch Explorer",
        "Tabs + 12+ branch cards (name, tab, trending toggle, count, Avg CTC, link)",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.branchExplorer.label} defaultValue={DEFAULT_HOMEPAGE_CMS.branchExplorer.label} onChange={(v) => setData({ ...data, branchExplorer: { ...data.branchExplorer, label: v } })} />
            <DefaultField label="Heading" value={data.branchExplorer.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.branchExplorer.heading} onChange={(v) => setData({ ...data, branchExplorer: { ...data.branchExplorer, heading: v } })} />
            <DefaultField label="Subtext" value={data.branchExplorer.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.branchExplorer.subtext} onChange={(v) => setData({ ...data, branchExplorer: { ...data.branchExplorer, subtext: v } })} />
            <div className="md:col-span-2">
              <DefaultField label="Tabs (comma separated)" value={data.branchExplorer.tabs.join(", ")} defaultValue={DEFAULT_HOMEPAGE_CMS.branchExplorer.tabs.join(", ")} onChange={(v) => setData({ ...data, branchExplorer: { ...data.branchExplorer, tabs: v.split(",").map((s) => s.trim()).filter(Boolean) } })} />
            </div>
            <DefaultField label="Button Text" value={data.branchExplorer.buttonText} defaultValue={DEFAULT_HOMEPAGE_CMS.branchExplorer.buttonText} onChange={(v) => setData({ ...data, branchExplorer: { ...data.branchExplorer, buttonText: v } })} />
          </div>
          {data.branchExplorer.branches.map((br, idx) => (
            <div key={idx} className="grid grid-cols-2 md:grid-cols-6 gap-2 rounded-xl border p-2 bg-slate-50 items-center">
              <input value={br.name} onChange={(e) => { const next = [...data.branchExplorer.branches]; next[idx] = { ...br, name: e.target.value }; setData({ ...data, branchExplorer: { ...data.branchExplorer, branches: next } }); }} placeholder="Branch Name" className="rounded border bg-white px-2 py-1" />
              <input value={br.tab} onChange={(e) => { const next = [...data.branchExplorer.branches]; next[idx] = { ...br, tab: e.target.value }; setData({ ...data, branchExplorer: { ...data.branchExplorer, branches: next } }); }} placeholder="Tab" className="rounded border bg-white px-2 py-1" />
              <input value={br.count} onChange={(e) => { const next = [...data.branchExplorer.branches]; next[idx] = { ...br, count: e.target.value }; setData({ ...data, branchExplorer: { ...data.branchExplorer, branches: next } }); }} placeholder="Colleges Count" className="rounded border bg-white px-2 py-1" />
              <input value={br.avgCtc} onChange={(e) => { const next = [...data.branchExplorer.branches]; next[idx] = { ...br, avgCtc: e.target.value }; setData({ ...data, branchExplorer: { ...data.branchExplorer, branches: next } }); }} placeholder="Avg CTC" className="rounded border bg-white px-2 py-1" />
              <label className="flex items-center gap-1 font-semibold">
                <input type="checkbox" checked={br.trending} onChange={(e) => { const next = [...data.branchExplorer.branches]; next[idx] = { ...br, trending: e.target.checked }; setData({ ...data, branchExplorer: { ...data.branchExplorer, branches: next } }); }} />
                Trending
              </label>
              <button type="button" onClick={() => setData({ ...data, branchExplorer: { ...data.branchExplorer, branches: data.branchExplorer.branches.filter((_, i) => i !== idx) } })} className="p-1 rounded border border-rose-200 text-rose-600 bg-white justify-self-end cursor-pointer"><Trash2 className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      )}

      {/* 11. FEES PLANNER */}
      {renderCard(
        "feesPlanner",
        "11. Fees Planner",
        "Slider min/max/default, toggle labels, fee bands repeater & disclaimer",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.feesPlanner.label} defaultValue={DEFAULT_HOMEPAGE_CMS.feesPlanner.label} onChange={(v) => setData({ ...data, feesPlanner: { ...data.feesPlanner, label: v } })} />
            <DefaultField label="Heading" value={data.feesPlanner.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.feesPlanner.heading} onChange={(v) => setData({ ...data, feesPlanner: { ...data.feesPlanner, heading: v } })} />
            <DefaultField label="Subtext" value={data.feesPlanner.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.feesPlanner.subtext} onChange={(v) => setData({ ...data, feesPlanner: { ...data.feesPlanner, subtext: v } })} />
            <DefaultField label="Total Toggle" value={data.feesPlanner.totalToggleLabel} defaultValue={DEFAULT_HOMEPAGE_CMS.feesPlanner.totalToggleLabel} onChange={(v) => setData({ ...data, feesPlanner: { ...data.feesPlanner, totalToggleLabel: v } })} />
            <DefaultField label="Per Year Toggle" value={data.feesPlanner.perYearToggleLabel} defaultValue={DEFAULT_HOMEPAGE_CMS.feesPlanner.perYearToggleLabel} onChange={(v) => setData({ ...data, feesPlanner: { ...data.feesPlanner, perYearToggleLabel: v } })} />
            <DefaultField label="Helper Text" value={data.feesPlanner.helperText} defaultValue={DEFAULT_HOMEPAGE_CMS.feesPlanner.helperText} onChange={(v) => setData({ ...data, feesPlanner: { ...data.feesPlanner, helperText: v } })} />
          </div>
          {data.feesPlanner.bands.map((b, idx) => (
            <div key={idx} className="grid grid-cols-2 md:grid-cols-5 gap-2 rounded-xl border p-2 bg-slate-50 items-center">
              <input value={b.label} onChange={(e) => { const next = [...data.feesPlanner.bands]; next[idx] = { ...b, label: e.target.value }; setData({ ...data, feesPlanner: { ...data.feesPlanner, bands: next } }); }} placeholder="Range Label" className="rounded border bg-white px-2 py-1" />
              <input value={b.count} onChange={(e) => { const next = [...data.feesPlanner.bands]; next[idx] = { ...b, count: e.target.value }; setData({ ...data, feesPlanner: { ...data.feesPlanner, bands: next } }); }} placeholder="Count / Tag" className="rounded border bg-white px-2 py-1" />
              <input value={b.note} onChange={(e) => { const next = [...data.feesPlanner.bands]; next[idx] = { ...b, note: e.target.value }; setData({ ...data, feesPlanner: { ...data.feesPlanner, bands: next } }); }} placeholder="Note" className="rounded border bg-white px-2 py-1" />
              <input value={b.link} onChange={(e) => { const next = [...data.feesPlanner.bands]; next[idx] = { ...b, link: e.target.value }; setData({ ...data, feesPlanner: { ...data.feesPlanner, bands: next } }); }} placeholder="Link" className="rounded border bg-white px-2 py-1" />
              <label className="flex items-center gap-1 font-semibold">
                <input type="checkbox" checked={b.popular} onChange={(e) => { const next = [...data.feesPlanner.bands]; next[idx] = { ...b, popular: e.target.checked }; setData({ ...data, feesPlanner: { ...data.feesPlanner, bands: next } }); }} />
                Popular
              </label>
            </div>
          ))}
          <textarea value={data.feesPlanner.disclaimer} onChange={(e) => setData({ ...data, feesPlanner: { ...data.feesPlanner, disclaimer: e.target.value } })} rows={2} placeholder="Disclaimer" className="w-full rounded-lg border px-3 py-2" />
        </div>
      )}

      {/* 12. ENTRANCE EXAM EXPLORER */}
      {renderCard(
        "exams",
        "12. Entrance Exam Explorer",
        "Exam tabs and cards (code, full name, level, conducting body, accepted by, subjects, eligibility & links)",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.exams.label} defaultValue={DEFAULT_HOMEPAGE_CMS.exams.label} onChange={(v) => setData({ ...data, exams: { ...data.exams, label: v } })} />
            <DefaultField label="Heading" value={data.exams.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.exams.heading} onChange={(v) => setData({ ...data, exams: { ...data.exams, heading: v } })} />
            <DefaultField label="Subtext" value={data.exams.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.exams.subtext} onChange={(v) => setData({ ...data, exams: { ...data.exams, subtext: v } })} />
          </div>
          {data.exams.items.map((ex, idx) => (
            <div key={idx} className="rounded-xl border p-3 bg-slate-50 grid grid-cols-1 md:grid-cols-3 gap-2">
              <input value={ex.code} onChange={(e) => { const next = [...data.exams.items]; next[idx] = { ...ex, code: e.target.value }; setData({ ...data, exams: { ...data.exams, items: next } }); }} placeholder="Code" className="rounded border bg-white px-2 py-1" />
              <input value={ex.name} onChange={(e) => { const next = [...data.exams.items]; next[idx] = { ...ex, name: e.target.value }; setData({ ...data, exams: { ...data.exams, items: next } }); }} placeholder="Full Name" className="rounded border bg-white px-2 py-1" />
              <input value={ex.level} onChange={(e) => { const next = [...data.exams.items]; next[idx] = { ...ex, level: e.target.value }; setData({ ...data, exams: { ...data.exams, items: next } }); }} placeholder="Level" className="rounded border bg-white px-2 py-1" />
              <input value={ex.conductedBy} onChange={(e) => { const next = [...data.exams.items]; next[idx] = { ...ex, conductedBy: e.target.value }; setData({ ...data, exams: { ...data.exams, items: next } }); }} placeholder="Conducting Body" className="rounded border bg-white px-2 py-1" />
              <input value={ex.acceptedBy} onChange={(e) => { const next = [...data.exams.items]; next[idx] = { ...ex, acceptedBy: e.target.value }; setData({ ...data, exams: { ...data.exams, items: next } }); }} placeholder="Accepted By" className="rounded border bg-white px-2 py-1" />
              <input value={ex.count} onChange={(e) => { const next = [...data.exams.items]; next[idx] = { ...ex, count: e.target.value }; setData({ ...data, exams: { ...data.exams, items: next } }); }} placeholder="Count" className="rounded border bg-white px-2 py-1" />
            </div>
          ))}
        </div>
      )}

      {/* 13. HIGHEST RATED */}
      {renderCard(
        "highestRated",
        "13. Highest Rated Schools & Colleges",
        "Auto top-rated from DB or Manual Pick with direct profile links",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <DefaultField label="Label" value={data.highestRated.label} defaultValue={DEFAULT_HOMEPAGE_CMS.highestRated.label} onChange={(v) => setData({ ...data, highestRated: { ...data.highestRated, label: v } })} />
            <DefaultField label="Heading" value={data.highestRated.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.highestRated.heading} onChange={(v) => setData({ ...data, highestRated: { ...data.highestRated, heading: v } })} />
            <DefaultField label="Rating Badge" value={data.highestRated.ratingBadge} defaultValue={DEFAULT_HOMEPAGE_CMS.highestRated.ratingBadge} onChange={(v) => setData({ ...data, highestRated: { ...data.highestRated, ratingBadge: v } })} />
            <select value={data.highestRated.mode} onChange={(e) => setData({ ...data, highestRated: { ...data.highestRated, mode: e.target.value as any } })} className="rounded-lg border px-3 py-2 font-semibold self-start mt-5">
              <option value="auto">Auto (Top Rated DB)</option>
              <option value="manual">Manual (Picked List)</option>
            </select>
          </div>
          <InstitutionPickerBlock items={data.highestRated.items} onChange={(items) => setData({ ...data, highestRated: { ...data.highestRated, items } })} />
        </div>
      )}

      {/* 14. COUNSELLING CTA (Homepage + Listing Page) */}
      {renderCard(
        "counsellingCta",
        "14. Counselling CTA (Homepage + Listing Pages)",
        "Editable heading, description, buttons & form placeholders for both Homepage and Listing pages",
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <DefaultField label="Homepage CTA Label" value={data.counsellingCta.label} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.label} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, label: v } })} />
            <DefaultField label="Homepage CTA Heading" value={data.counsellingCta.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.heading} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, heading: v } })} />
            <div className="md:col-span-2">
              <DefaultField multiline rows={2} label="Homepage CTA Description" value={data.counsellingCta.description} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.description} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, description: v } })} />
            </div>
            <DefaultField label="Button 1 Text" value={data.counsellingCta.button1.text} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.button1.text} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, button1: { ...data.counsellingCta.button1, text: v } } })} />
            <DefaultField label="Button 1 Link" value={data.counsellingCta.button1.link} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.button1.link} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, button1: { ...data.counsellingCta.button1, link: v } } })} />
            <DefaultField label="Button 2 Text" value={data.counsellingCta.button2.text} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.button2.text} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, button2: { ...data.counsellingCta.button2, text: v } } })} />
            <DefaultField label="Button 2 Link" value={data.counsellingCta.button2.link} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingCta.button2.link} onChange={(v) => setData({ ...data, counsellingCta: { ...data.counsellingCta, button2: { ...data.counsellingCta.button2, link: v } } })} />
          </div>

          <div className="pt-3 border-t space-y-2">
            <span className="font-bold text-primary block">Listing Page Counselling CTA &amp; Form</span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <DefaultField label="Badge" value={data.listingCta.badge} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.badge} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, badge: v } })} />
              <DefaultField label="Heading" value={data.listingCta.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.heading} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, heading: v } })} />
              <DefaultField label="Submit Button Text" value={data.listingCta.buttonText} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.buttonText} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, buttonText: v } })} />
              <DefaultField label="Name Placeholder" value={data.listingCta.namePlaceholder} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.namePlaceholder} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, namePlaceholder: v } })} />
              <DefaultField label="Phone Placeholder" value={data.listingCta.phonePlaceholder} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.phonePlaceholder} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, phonePlaceholder: v } })} />
              <DefaultField label="Email Placeholder" value={data.listingCta.emailPlaceholder} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.emailPlaceholder} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, emailPlaceholder: v } })} />
              <div className="md:col-span-3">
                <DefaultField multiline rows={2} label="Listing CTA Description" value={data.listingCta.description} defaultValue={DEFAULT_HOMEPAGE_CMS.listingCta.description} onChange={(v) => setData({ ...data, listingCta: { ...data.listingCta, description: v } })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 15. FAQ */}
      {renderCard(
        "faq",
        "15. FAQ Section",
        "Label, heading, subtext & question/answer repeater",
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Label" value={data.faq.label} defaultValue={DEFAULT_HOMEPAGE_CMS.faq.label} onChange={(v) => setData({ ...data, faq: { ...data.faq, label: v } })} />
            <DefaultField label="Heading" value={data.faq.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.faq.heading} onChange={(v) => setData({ ...data, faq: { ...data.faq, heading: v } })} />
            <DefaultField label="Subtext" value={data.faq.subtext} defaultValue={DEFAULT_HOMEPAGE_CMS.faq.subtext} onChange={(v) => setData({ ...data, faq: { ...data.faq, subtext: v } })} />
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => setData({ ...data, faq: { ...data.faq, items: [...data.faq.items, { question: "", answer: "" }] } })} className="inline-flex items-center gap-1 rounded bg-purple-100 px-3 py-1 font-bold text-primary cursor-pointer">
              <Plus className="w-3 h-3" /> Add FAQ
            </button>
          </div>
          {data.faq.items.map((f, idx) => (
            <div key={idx} className="rounded-xl border p-3 bg-slate-50 space-y-2">
              <div className="flex gap-2">
                <input value={f.question} onChange={(e) => { const next = [...data.faq.items]; next[idx] = { ...f, question: e.target.value }; setData({ ...data, faq: { ...data.faq, items: next } }); }} placeholder="Question" className="flex-1 rounded border bg-white px-2.5 py-1.5" />
                <button type="button" onClick={() => setData({ ...data, faq: { ...data.faq, items: data.faq.items.filter((_, i) => i !== idx) } })} className="p-1.5 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
              <textarea value={f.answer} onChange={(e) => { const next = [...data.faq.items]; next[idx] = { ...f, answer: e.target.value }; setData({ ...data, faq: { ...data.faq, items: next } }); }} rows={2} placeholder="Answer" className="w-full rounded border bg-white px-2.5 py-1.5" />
            </div>
          ))}
        </div>
      )}

      {/* 15B. ABOVE-FOOTER EDITORIAL CONTENT */}
      {renderCard(
        "aboveFooter",
        "15B. Above-Footer Editorial Content (SEO Guide)",
        "Long-form ProEduServ editorial guide rendered right above the Footer — edit HTML or preview live",
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.aboveFooter?.visible !== false}
                  onChange={(e) =>
                    setData({
                      ...data,
                      aboveFooter: {
                        ...(data.aboveFooter || DEFAULT_HOMEPAGE_CMS.aboveFooter),
                        visible: e.target.checked,
                      },
                    })
                  }
                />
                Show Section Above Footer
              </label>
              <select
                value={data.aboveFooter?.placement || "homepage"}
                onChange={(e) =>
                  setData({
                    ...data,
                    aboveFooter: {
                      ...(data.aboveFooter || DEFAULT_HOMEPAGE_CMS.aboveFooter),
                      placement: e.target.value as "homepage" | "all",
                    },
                  })
                }
                className="rounded-lg border bg-white px-2.5 py-1.5 font-semibold text-slate-700"
              >
                <option value="homepage">Homepage Only (Above Footer)</option>
                <option value="all">All Public Pages (Above Footer)</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAboveFooterPreview((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 font-bold text-primary cursor-pointer"
              >
                {aboveFooterPreview ? "Edit HTML" : "Live Preview"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    aboveFooter: {
                      ...(data.aboveFooter || DEFAULT_HOMEPAGE_CMS.aboveFooter),
                      htmlContent: DEFAULT_ABOVE_FOOTER_HTML,
                    },
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Default
              </button>
            </div>
          </div>

          {aboveFooterPreview ? (
            <div className="rounded-xl border border-purple-200 bg-[#faf5ff] p-4 max-h-96 overflow-y-auto">
              <div
                className="prose prose-sm max-w-none text-slate-700"
                dangerouslySetInnerHTML={{
                  __html: data.aboveFooter?.htmlContent || DEFAULT_ABOVE_FOOTER_HTML,
                }}
              />
            </div>
          ) : (
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">
                MS-Word Style Visual Designer (No coding required — format text, colors, lists, tables, or insert Card/Banner design blocks)
              </label>
              <RichTextEditor
                value={data.aboveFooter?.htmlContent ?? DEFAULT_ABOVE_FOOTER_HTML}
                onChange={(html) =>
                  setData({
                    ...data,
                    aboveFooter: {
                      ...(data.aboveFooter || DEFAULT_HOMEPAGE_CMS.aboveFooter),
                      htmlContent: html,
                    },
                  })
                }
                showDesignBlocks={true}
              />
            </div>
          )}
        </div>
      )}

      {/* 15C. CATEGORY ADMISSION HELPLINES & LISTING EDITORIAL GUIDES */}
      {renderCard(
        "listingEditorial",
        "15C. Category Helplines & Listing Page Guides ({state} / {city})",
        "Manage Boarding/Engineering/Management call numbers (Listing + Profile Call button) & edit both Listing Guides visually like MS Word",
        <div className="space-y-6 text-xs">
          {/* PART A: 3 Category Helpline Numbers */}
          <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4 space-y-3">
            <div>
              <h4 className="font-bold text-sm text-primary">
                1. Category-Wise Admission Helpline Numbers (Listing Page + School/College Profile Call Button)
              </h4>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Yahan jo number dalenge, wahi Boarding, Engineering aur Management listing pages + unke school/college profile pages ke Call button par dikhega.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(
                [
                  { id: "boarding", title: "Boarding Schools Helpline" },
                  { id: "engineering", title: "Engineering Colleges Helpline" },
                  { id: "management", title: "Management / MBA Helpline" },
                ] as const
              ).map((catItem) => {
                const cur = data.categoryHelplines?.[catItem.id] || DEFAULT_CATEGORY_HELPLINES[catItem.id];
                const updateHelpline = (patch: Partial<typeof cur>) =>
                  setData({
                    ...data,
                    categoryHelplines: {
                      ...(data.categoryHelplines || DEFAULT_HOMEPAGE_CMS.categoryHelplines),
                      [catItem.id]: { ...cur, ...patch },
                    },
                  });
                return (
                  <div key={catItem.id} className="rounded-xl border border-purple-200 bg-white p-3 space-y-2">
                    <div className="font-bold text-primary">{catItem.title}</div>
                    <input
                      value={cur.label}
                      onChange={(e) => updateHelpline({ label: e.target.value })}
                      placeholder="Helpline Title"
                      className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    />
                    <input
                      value={cur.phone}
                      onChange={(e) => updateHelpline({ phone: e.target.value })}
                      placeholder="+91 88289 12891"
                      className="w-full rounded-lg border border-orange-300 px-2.5 py-1.5 text-xs font-bold text-primary"
                    />
                    <input
                      value={cur.callButtonText}
                      onChange={(e) => updateHelpline({ callButtonText: e.target.value })}
                      placeholder="Profile Call Button Label"
                      className="w-full rounded-lg border px-2.5 py-1.5 text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* PART B: Listing Page Top Guide (Below Hero, Above Search Bar) */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/25 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-primary">
                  2. Listing Top Guide (Hero Section ke niche, Search Bar ke upar)
                </h4>
                <p className="text-[11px] text-slate-600">
                  Use <code>{`{state}`}</code> or <code>{`{city}`}</code> for automatic location name, and <code>{`{phone}`}</code> for the category helpline number.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.listingEditorial?.introEnabled !== false}
                    onChange={(e) =>
                      setData({
                        ...data,
                        listingEditorial: {
                          ...(data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial),
                          introEnabled: e.target.checked,
                        },
                      })
                    }
                  />
                  Show Above Search
                </label>
                <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(data.listingEditorial?.introDefaultExpanded)}
                    onChange={(e) =>
                      setData({
                        ...data,
                        listingEditorial: {
                          ...(data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial),
                          introDefaultExpanded: e.target.checked,
                        },
                      })
                    }
                  />
                  Open Expanded by Default
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(["boarding", "engineering", "management"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setIntroEditCat(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                      introEditCat === cat
                        ? "bg-primary text-white shadow-xs"
                        : "bg-white border border-purple-200 text-primary hover:bg-purple-50"
                    }`}
                  >
                    {cat === "boarding" ? "Boarding Schools" : cat === "engineering" ? "Engineering Colleges" : "Management Colleges"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const base = data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial;
                  setData({
                    ...data,
                    listingEditorial: {
                      ...base,
                      introByCategory: {
                        ...(base.introByCategory || DEFAULT_LISTING_INTRO_HTML),
                        [introEditCat]: DEFAULT_LISTING_INTRO_HTML[introEditCat],
                      },
                    },
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1.5 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset {introEditCat} Default
              </button>
            </div>

            <RichTextEditor
              key={`intro-${introEditCat}`}
              value={
                data.listingEditorial?.introByCategory?.[introEditCat] ??
                DEFAULT_LISTING_INTRO_HTML[introEditCat]
              }
              onChange={(html) => {
                const base = data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial;
                setData({
                  ...data,
                  listingEditorial: {
                    ...base,
                    introByCategory: {
                      ...(base.introByCategory || DEFAULT_LISTING_INTRO_HTML),
                      [introEditCat]: html,
                    },
                  },
                });
              }}
              showDesignBlocks={true}
              showPlaceholderPills={true}
            />
          </div>

          {/* PART C: Detailed Guide Below Key Highlights */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/25 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-primary">
                  3. Listing Detailed Guide (Key Highlights section ke niche)
                </h4>
                <p className="text-[11px] text-slate-600">
                  Key Highlights ke niche poora guide show hota hai. Word toolbar se heading, points, boxes aur colors edit karein.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.listingEditorial?.highlightsBelowEnabled !== false}
                  onChange={(e) =>
                    setData({
                      ...data,
                      listingEditorial: {
                        ...(data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial),
                        highlightsBelowEnabled: e.target.checked,
                      },
                    })
                  }
                />
                Show Below Key Highlights
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(["boarding", "engineering", "management"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBelowEditCat(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                      belowEditCat === cat
                        ? "bg-primary text-white shadow-xs"
                        : "bg-white border border-purple-200 text-primary hover:bg-purple-50"
                    }`}
                  >
                    {cat === "boarding" ? "Boarding Schools" : cat === "engineering" ? "Engineering Colleges" : "Management Colleges"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  const base = data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial;
                  setData({
                    ...data,
                    listingEditorial: {
                      ...base,
                      highlightsBelowByCategory: {
                        ...(base.highlightsBelowByCategory || DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML),
                        [belowEditCat]: DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML[belowEditCat],
                      },
                    },
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg border bg-white px-2.5 py-1.5 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset {belowEditCat} Default
              </button>
            </div>

            <RichTextEditor
              key={`below-${belowEditCat}`}
              value={
                data.listingEditorial?.highlightsBelowByCategory?.[belowEditCat] ??
                DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML[belowEditCat]
              }
              onChange={(html) => {
                const base = data.listingEditorial || DEFAULT_HOMEPAGE_CMS.listingEditorial;
                setData({
                  ...data,
                  listingEditorial: {
                    ...base,
                    highlightsBelowByCategory: {
                      ...(base.highlightsBelowByCategory || DEFAULT_LISTING_HIGHLIGHTS_BELOW_HTML),
                      [belowEditCat]: html,
                    },
                  },
                });
              }}
              showDesignBlocks={true}
              showPlaceholderPills={true}
            />
          </div>
        </div>
      )}

      {/* 16. FOOTER & DYNAMIC INFO PAGES */}
      {renderCard(
        "footer",
        "16. Footer & Dynamic Info Pages (About, Privacy, Terms, Careers, Grievance...)",
        "Logo, helpline, email, 5 columns repeater, auto-year copyright + edit content of each dedicated footer page",
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <DefaultField label="Logo" value={data.footer.logo} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.logo} onChange={(v) => setData({ ...data, footer: { ...data.footer, logo: v } })} />
            <DefaultField
              label="Boarding Schools Helpline (Footer / Listing / Profile)"
              value={data.categoryHelplines?.boarding?.phone ?? data.footer.helpline}
              defaultValue={DEFAULT_CATEGORY_HELPLINES.boarding.phone}
              onChange={(v) =>
                setData({
                  ...data,
                  footer: { ...data.footer, helpline: v },
                  categoryHelplines: {
                    ...(data.categoryHelplines || DEFAULT_HOMEPAGE_CMS.categoryHelplines),
                    boarding: {
                      ...(data.categoryHelplines?.boarding || DEFAULT_CATEGORY_HELPLINES.boarding),
                      phone: v,
                    },
                  },
                })
              }
            />
            <DefaultField label="Footer Support Email" value={data.footer.email} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.email} onChange={(v) => setData({ ...data, footer: { ...data.footer, email: v } })} />
            <DefaultField
              label="Engineering Colleges Helpline (Footer / Listing / Profile)"
              value={data.categoryHelplines?.engineering?.phone ?? DEFAULT_CATEGORY_HELPLINES.engineering.phone}
              defaultValue={DEFAULT_CATEGORY_HELPLINES.engineering.phone}
              onChange={(v) =>
                setData({
                  ...data,
                  categoryHelplines: {
                    ...(data.categoryHelplines || DEFAULT_HOMEPAGE_CMS.categoryHelplines),
                    engineering: {
                      ...(data.categoryHelplines?.engineering || DEFAULT_CATEGORY_HELPLINES.engineering),
                      phone: v,
                    },
                  },
                })
              }
            />
            <DefaultField
              label="Management / MBA Helpline (Footer / Listing / Profile)"
              value={data.categoryHelplines?.management?.phone ?? DEFAULT_CATEGORY_HELPLINES.management.phone}
              defaultValue={DEFAULT_CATEGORY_HELPLINES.management.phone}
              onChange={(v) =>
                setData({
                  ...data,
                  categoryHelplines: {
                    ...(data.categoryHelplines || DEFAULT_HOMEPAGE_CMS.categoryHelplines),
                    management: {
                      ...(data.categoryHelplines?.management || DEFAULT_CATEGORY_HELPLINES.management),
                      phone: v,
                    },
                  },
                })
              }
            />
            <div className="md:col-span-3">
              <DefaultField multiline rows={2} label="Footer Description" value={data.footer.description} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.description} onChange={(v) => setData({ ...data, footer: { ...data.footer, description: v } })} />
            </div>
            <div className="md:col-span-3">
              <DefaultField label="Copyright" value={data.footer.copyright} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.copyright} onChange={(v) => setData({ ...data, footer: { ...data.footer, copyright: v } })} />
            </div>
            <div className="md:col-span-3">
              <DefaultField multiline rows={2} label="Disclaimer" value={data.footer.disclaimer} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.disclaimer} onChange={(v) => setData({ ...data, footer: { ...data.footer, disclaimer: v } })} />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-primary block">Footer Columns ({data.footer.columns.length})</span>
              <div className="flex items-center gap-2">
                {!data.footer.columns.some((c) => c.title.toLowerCase().includes("explore boarding")) && (
                  <button
                    type="button"
                    onClick={() =>
                      setData({
                        ...data,
                        footer: {
                          ...data.footer,
                          columns: [BOARDING_EXPLORER_FOOTER_COLUMN, ...data.footer.columns],
                        },
                      })
                    }
                    className="rounded-lg bg-purple-100 px-2.5 py-1 text-[11px] font-bold text-primary cursor-pointer"
                  >
                    + Restore Explore Boarding Schools Column
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.footer.columns.map((col, cIdx) => (
                <div key={cIdx} className="rounded-xl border p-3 bg-slate-50 space-y-2">
                  <input value={col.title} onChange={(e) => { const next = [...data.footer.columns]; next[cIdx] = { ...col, title: e.target.value }; setData({ ...data, footer: { ...data.footer, columns: next } }); }} placeholder="Column Title" className="w-full rounded border bg-white px-2.5 py-1.5 font-bold" />
                  {col.links.map((lk, lIdx) => (
                    <div key={lIdx} className="flex gap-1.5">
                      <input value={lk.label} onChange={(e) => { const next = [...data.footer.columns]; const lks = [...col.links]; lks[lIdx] = { ...lk, label: e.target.value }; next[cIdx] = { ...col, links: lks }; setData({ ...data, footer: { ...data.footer, columns: next } }); }} placeholder="Label" className="flex-1 rounded border bg-white px-2 py-1" />
                      <input value={lk.url} onChange={(e) => { const next = [...data.footer.columns]; const lks = [...col.links]; lks[lIdx] = { ...lk, url: e.target.value }; next[cIdx] = { ...col, links: lks }; setData({ ...data, footer: { ...data.footer, columns: next } }); }} placeholder="/url" className="flex-1 rounded border bg-white px-2 py-1" />
                      <button type="button" onClick={() => { const next = [...data.footer.columns]; next[cIdx] = { ...col, links: col.links.filter((_, i) => i !== lIdx) }; setData({ ...data, footer: { ...data.footer, columns: next } }); }} className="p-1 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={() => { const next = [...data.footer.columns]; next[cIdx] = { ...col, links: [...col.links, { label: "New Link", url: "/" }] }; setData({ ...data, footer: { ...data.footer, columns: next } }); }} className="text-[11px] font-bold text-primary cursor-pointer">+ Add Link</button>
                </div>
              ))}
            </div>
          </div>

          {infoSlugs.length > 0 && (
            <div className="space-y-2 pt-3 border-t">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-primary">Edit Dedicated Footer Info Page Content</span>
                <select value={selectedInfoSlug} onChange={(e) => setSelectedInfoSlug(e.target.value)} className="rounded-lg border bg-white px-3 py-1.5 font-semibold">
                  {infoSlugs.map((sl) => (
                    <option key={sl} value={sl}>/{sl}</option>
                  ))}
                </select>
              </div>
              {data.infoPages[selectedInfoSlug] && (
                <div className="rounded-xl border p-3 bg-purple-50/40 space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input value={data.infoPages[selectedInfoSlug].badge} onChange={(e) => setData({ ...data, infoPages: { ...data.infoPages, [selectedInfoSlug]: { ...data.infoPages[selectedInfoSlug], badge: e.target.value } } })} placeholder="Badge" className="rounded border bg-white px-2.5 py-1.5" />
                    <input value={data.infoPages[selectedInfoSlug].title} onChange={(e) => setData({ ...data, infoPages: { ...data.infoPages, [selectedInfoSlug]: { ...data.infoPages[selectedInfoSlug], title: e.target.value } } })} placeholder="Page Title" className="rounded border bg-white px-2.5 py-1.5" />
                    <input value={data.infoPages[selectedInfoSlug].subtitle} onChange={(e) => setData({ ...data, infoPages: { ...data.infoPages, [selectedInfoSlug]: { ...data.infoPages[selectedInfoSlug], subtitle: e.target.value } } })} placeholder="Subtitle" className="md:col-span-2 rounded border bg-white px-2.5 py-1.5" />
                    <textarea value={data.infoPages[selectedInfoSlug].body} onChange={(e) => setData({ ...data, infoPages: { ...data.infoPages, [selectedInfoSlug]: { ...data.infoPages[selectedInfoSlug], body: e.target.value } } })} rows={4} placeholder="Page Content" className="md:col-span-2 rounded border bg-white px-2.5 py-1.5" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 17. LOGIN PAGE COPY */}
      {renderCard(
        "loginPage",
        "17. Login & Register Page Copy",
        "Dynamic badge, heading, subtitle & role labels shown on /login",
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <DefaultField label="Login Badge" value={data.loginPage.badge} defaultValue={DEFAULT_HOMEPAGE_CMS.loginPage.badge} onChange={(v) => setData({ ...data, loginPage: { ...data.loginPage, badge: v } })} />
          <DefaultField label="Login Heading" value={data.loginPage.heading} defaultValue={DEFAULT_HOMEPAGE_CMS.loginPage.heading} onChange={(v) => setData({ ...data, loginPage: { ...data.loginPage, heading: v } })} />
          <div className="md:col-span-2">
            <DefaultField multiline rows={2} label="Login Subtitle" value={data.loginPage.subtitle} defaultValue={DEFAULT_HOMEPAGE_CMS.loginPage.subtitle} onChange={(v) => setData({ ...data, loginPage: { ...data.loginPage, subtitle: v } })} />
          </div>
          <DefaultField label="Parent Tab Label" value={data.loginPage.parentLabel} defaultValue={DEFAULT_HOMEPAGE_CMS.loginPage.parentLabel} onChange={(v) => setData({ ...data, loginPage: { ...data.loginPage, parentLabel: v } })} />
          <DefaultField label="School Tab Label" value={data.loginPage.schoolLabel} defaultValue={DEFAULT_HOMEPAGE_CMS.loginPage.schoolLabel} onChange={(v) => setData({ ...data, loginPage: { ...data.loginPage, schoolLabel: v } })} />
        </div>
      )}

      {/* 18. SEO / META */}
      {renderCard(
        "seo",
        "18. Homepage SEO / Meta",
        "Meta title, description, keywords, OG image & Twitter image",
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="md:col-span-2">
            <DefaultField label="SEO Meta Title" value={data.seo.title} defaultValue={DEFAULT_HOMEPAGE_CMS.seo.title} onChange={(v) => setData({ ...data, seo: { ...data.seo, title: v } })} />
          </div>
          <div className="md:col-span-2">
            <DefaultField multiline rows={2} label="SEO Meta Description" value={data.seo.description} defaultValue={DEFAULT_HOMEPAGE_CMS.seo.description} onChange={(v) => setData({ ...data, seo: { ...data.seo, description: v } })} />
          </div>
          <div className="md:col-span-2">
            <DefaultField label="Keywords (comma separated)" value={data.seo.keywords.join(", ")} defaultValue={DEFAULT_HOMEPAGE_CMS.seo.keywords.join(", ")} onChange={(v) => setData({ ...data, seo: { ...data.seo, keywords: v.split(",").map((s) => s.trim()).filter(Boolean) } })} />
          </div>
          <IconOrImageField label="OG Image URL" value={data.seo.ogImage} onChange={(v) => setData({ ...data, seo: { ...data.seo, ogImage: v } })} />
          <IconOrImageField label="Twitter Image URL" value={data.seo.twitterImage} onChange={(v) => setData({ ...data, seo: { ...data.seo, twitterImage: v } })} />
        </div>
      )}

      {/* 19. PROFILE COUNSELLOR ADVISORY CARD (Category & State-wise) */}
      {(() => {
        const pa = data.profileAdvisory || DEFAULT_PROFILE_ADVISORY;
        const activeStateKey = `${advisoryStateCat}::${advisoryStateName.trim()}`;
        const existingStateKeys = Object.keys(pa.byState || {});

        const currentValues: Partial<AdvisoryProfileConfig> =
          advisoryScope === "default"
            ? pa.defaultProfile
            : advisoryScope === "state"
            ? pa.byState?.[activeStateKey] || {}
            : pa.byCategory?.[advisoryScope] || {};

        const fallbackRef: AdvisoryProfileConfig =
          advisoryScope === "default"
            ? DEFAULT_PROFILE_ADVISORY.defaultProfile
            : advisoryScope === "state"
            ? {
                ...DEFAULT_PROFILE_ADVISORY.defaultProfile,
                ...(advisoryStateCat !== "all" ? DEFAULT_PROFILE_ADVISORY.byCategory[advisoryStateCat] : {}),
              }
            : {
                ...DEFAULT_PROFILE_ADVISORY.defaultProfile,
                ...DEFAULT_PROFILE_ADVISORY.byCategory[advisoryScope],
              };

        const patchAdvisoryField = (patch: Partial<AdvisoryProfileConfig>) => {
          const cur = data.profileAdvisory || DEFAULT_PROFILE_ADVISORY;
          if (advisoryScope === "default") {
            setData({
              ...data,
              profileAdvisory: { ...cur, defaultProfile: { ...cur.defaultProfile, ...patch } },
            });
          } else if (advisoryScope === "state") {
            const stKey = `${advisoryStateCat}::${advisoryStateName.trim() || "India"}`;
            setData({
              ...data,
              profileAdvisory: {
                ...cur,
                byState: {
                  ...(cur.byState || {}),
                  [stKey]: { ...(cur.byState?.[stKey] || {}), ...patch },
                },
              },
            });
          } else {
            setData({
              ...data,
              profileAdvisory: {
                ...cur,
                byCategory: {
                  ...cur.byCategory,
                  [advisoryScope]: { ...(cur.byCategory?.[advisoryScope] || {}), ...patch },
                },
              },
            });
          }
        };

        const handleAdvisoryPhotoUpload = async (file: File) => {
          setAdvisoryPhotoUploading(true);
          try {
            const token =
              typeof window !== "undefined"
                ? localStorage.getItem("aq_access_token") || localStorage.getItem("vv_portal_token") || localStorage.getItem("proeduserv_token") || ""
                : "";
            const form = new FormData();
            form.append("file", file);
            const res = await fetch(`${API_URL}/superadmin/upload-media/`, {
              method: "POST",
              headers: token ? { Authorization: `Bearer ${token}` } : {},
              body: form,
            });
            const d = await res.json().catch(() => ({}));
            if (res.ok && d?.url) {
              patchAdvisoryField({ counsellorPhoto: d.url });
              onNotify("Counsellor photo uploaded! Click 'Save & Publish Advisory Card' to publish.");
              return;
            }
            onNotify(d?.error || d?.detail || `Photo upload failed (${res.status}).`);
          } catch {
            onNotify("Photo upload failed. Please check your connection and try again.");
          } finally {
            setAdvisoryPhotoUploading(false);
          }
        };

        const bulletsArr = Array.isArray(currentValues.bullets)
          ? currentValues.bullets
          : advisoryScope === "state"
          ? []
          : fallbackRef.bullets;

        return renderCard(
          "profileAdvisory",
          "19. Profile Counsellor Advisory Card (Category & State-Wise)",
          "Control Counsellor Photo, Name, Role, Bullets, Form Copy & Helpline globally, per Category, or per State",
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-200 bg-purple-50/50 p-3">
              <label className="inline-flex items-center gap-2 font-bold text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={pa.enabled !== false}
                  onChange={(e) =>
                    setData({
                      ...data,
                      profileAdvisory: { ...pa, enabled: e.target.checked },
                    })
                  }
                />
                <span>Show Advisory Card on Boarding School &amp; College Profiles</span>
              </label>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "boarding", label: "Boarding Schools" },
                    { id: "engineering", label: "Engineering" },
                    { id: "management", label: "Management" },
                    { id: "state", label: "State-Wise Overrides" },
                    { id: "default", label: "Global Default" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdvisoryScope(tab.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                      advisoryScope === tab.id
                        ? "bg-[#430d6e] text-white shadow-xs"
                        : "bg-white border border-purple-200 text-[#35115c] hover:bg-purple-100"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {advisoryScope === "state" && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-3">
                <div className="font-bold text-[#35115c]">
                  State-Wise Override (Higher priority than Category &amp; Global Default)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-1">Category Scope</span>
                    <select
                      value={advisoryStateCat}
                      onChange={(e) => setAdvisoryStateCat(e.target.value as any)}
                      className="w-full rounded-lg border bg-white px-2.5 py-2 font-semibold"
                    >
                      <option value="boarding">Boarding Schools</option>
                      <option value="engineering">Engineering Colleges</option>
                      <option value="management">Management Colleges</option>
                      <option value="all">All Categories in State</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 mb-1">State / UT Name</span>
                    <select
                      value={ADVISORY_INDIAN_STATES.includes(advisoryStateName) ? advisoryStateName : ""}
                      onChange={(e) => e.target.value && setAdvisoryStateName(e.target.value)}
                      className="w-full rounded-lg border bg-white px-2.5 py-2 font-semibold"
                    >
                      {ADVISORY_INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {existingStateKeys.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-600 block">
                      Active State Overrides ({existingStateKeys.length}) — click to edit:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {existingStateKeys.map((k) => {
                        const [catPart, ...stParts] = k.split("::");
                        const stLabel = stParts.join("::") || k;
                        return (
                          <div
                            key={k}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                              k === activeStateKey ? "border-[#430d6e] bg-purple-100 text-[#35115c]" : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (catPart === "boarding" || catPart === "engineering" || catPart === "management" || catPart === "all") {
                                  setAdvisoryStateCat(catPart);
                                }
                                setAdvisoryStateName(stLabel);
                              }}
                              className="font-bold cursor-pointer"
                            >
                              {catPart.toUpperCase()} · {stLabel}
                            </button>
                            <button
                              type="button"
                              title="Remove override"
                              onClick={() => {
                                const nextStates = { ...(pa.byState || {}) };
                                delete nextStates[k];
                                setData({
                                  ...data,
                                  profileAdvisory: { ...pa, byState: nextStates },
                                });
                              }}
                              className="text-rose-600 hover:text-rose-800 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Counsellor Photo + Live Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-wrap items-center gap-4">
              <div className="w-16 h-16 rounded-full border-2 border-[#430d6e] bg-gradient-to-br from-[#fc6a1f] to-[#5b2a86] text-white font-serif font-bold text-lg flex items-center justify-center overflow-hidden shrink-0">
                {currentValues.counsellorPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveMediaOriginUrl(currentValues.counsellorPhoto)}
                    alt={currentValues.counsellorName || "Advisor"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>
                    {(currentValues.counsellorName || fallbackRef.counsellorName || "AS")
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase() || "")
                      .join("")}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-[220px] space-y-1.5">
                <span className="text-[11px] font-bold text-slate-700 block">
                  Counsellor Photo URL / Upload {advisoryScope === "state" ? `(Leave blank to inherit)` : ""}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={currentValues.counsellorPhoto || ""}
                    onChange={(e) => patchAdvisoryField({ counsellorPhoto: e.target.value })}
                    placeholder="https://... or click Upload Photo"
                    className="flex-1 min-w-[180px] rounded-lg border bg-white px-2.5 py-1.5 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-bold text-primary cursor-pointer hover:bg-purple-100">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{advisoryPhotoUploading ? "Uploading..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) handleAdvisoryPhotoUpload(f);
                      }}
                    />
                  </label>
                  {currentValues.counsellorPhoto && (
                    <button
                      type="button"
                      onClick={() => patchAdvisoryField({ counsellorPhoto: "" })}
                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-rose-600 font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <DefaultField
                label="Counsellor Name"
                value={currentValues.counsellorName || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.counsellorName}
                placeholder={fallbackRef.counsellorName}
                onChange={(v) => patchAdvisoryField({ counsellorName: v })}
              />
              <DefaultField
                label="Counsellor Designation / Role"
                value={currentValues.counsellorRole || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.counsellorRole}
                placeholder={fallbackRef.counsellorRole}
                onChange={(v) => patchAdvisoryField({ counsellorRole: v })}
              />
              <DefaultField
                label="Brand Header Tag"
                value={currentValues.brandTag || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.brandTag}
                placeholder={fallbackRef.brandTag}
                onChange={(v) => patchAdvisoryField({ brandTag: v })}
              />
              <DefaultField
                label="Online Badge Label"
                value={currentValues.onlineStatus || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.onlineStatus}
                placeholder={fallbackRef.onlineStatus}
                onChange={(v) => patchAdvisoryField({ onlineStatus: v })}
              />
              <DefaultField
                label="Stat 1 Value (e.g. 2,500+)"
                value={currentValues.stat1Value || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.stat1Value}
                placeholder={fallbackRef.stat1Value}
                onChange={(v) => patchAdvisoryField({ stat1Value: v })}
              />
              <DefaultField
                label="Stat 1 Label (e.g. Parents Guided)"
                value={currentValues.stat1Label || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.stat1Label}
                placeholder={fallbackRef.stat1Label}
                onChange={(v) => patchAdvisoryField({ stat1Label: v })}
              />
              <DefaultField
                label="Stat 2 Value (e.g. 4.8)"
                value={currentValues.stat2Value || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.stat2Value}
                placeholder={fallbackRef.stat2Value}
                onChange={(v) => patchAdvisoryField({ stat2Value: v })}
              />
              <DefaultField
                label="Stat 2 Label (e.g. Rating)"
                value={currentValues.stat2Label || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.stat2Label}
                placeholder={fallbackRef.stat2Label}
                onChange={(v) => patchAdvisoryField({ stat2Label: v })}
              />
              <div className="md:col-span-2">
                <DefaultField
                  label="Form Heading"
                  value={currentValues.formTitle || ""}
                  defaultValue={advisoryScope === "state" ? "" : fallbackRef.formTitle}
                  placeholder={fallbackRef.formTitle}
                  onChange={(v) => patchAdvisoryField({ formTitle: v })}
                />
              </div>
              <div className="md:col-span-2">
                <DefaultField
                  label="Form Subtitle"
                  value={currentValues.formSubtitle || ""}
                  defaultValue={advisoryScope === "state" ? "" : fallbackRef.formSubtitle}
                  placeholder={fallbackRef.formSubtitle}
                  onChange={(v) => patchAdvisoryField({ formSubtitle: v })}
                />
              </div>
              <DefaultField
                label="CTA Button Text"
                value={currentValues.ctaText || ""}
                defaultValue={advisoryScope === "state" ? "" : fallbackRef.ctaText}
                placeholder={fallbackRef.ctaText}
                onChange={(v) => patchAdvisoryField({ ctaText: v })}
              />
              <DefaultField
                label="Optional Helpline Override (e.g. +91 98...)"
                value={currentValues.helplinePhone || ""}
                defaultValue=""
                placeholder="Uses Category Helpline if empty"
                onChange={(v) => patchAdvisoryField({ helplinePhone: v })}
              />
              <div className="md:col-span-2">
                <DefaultField
                  multiline
                  rows={3}
                  label="Left Panel Bullet Points (one per line)"
                  value={bulletsArr.join("\n")}
                  defaultValue={advisoryScope === "state" ? "" : fallbackRef.bullets.join("\n")}
                  placeholder={fallbackRef.bullets.join("\n")}
                  onChange={(v) =>
                    patchAdvisoryField({
                      bullets: v
                        .split(/\r?\n/)
                        .map((x) => x.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
              <div className="md:col-span-2">
                <DefaultField
                  label="Class / Course Dropdown Options (comma separated)"
                  value={(Array.isArray(currentValues.selectOptions) ? currentValues.selectOptions : advisoryScope === "state" ? [] : fallbackRef.selectOptions).join(", ")}
                  defaultValue={advisoryScope === "state" ? "" : fallbackRef.selectOptions.join(", ")}
                  placeholder={fallbackRef.selectOptions.join(", ")}
                  onChange={(v) =>
                    patchAdvisoryField({
                      selectOptions: v
                        .split(",")
                        .map((x) => x.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            </div>

            {/* Profile Page Disclaimer (Global across School & College Profiles) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <DefaultField
                multiline
                rows={3}
                label="Profile Page Disclaimer (Shown at bottom of School & College Profile Pages)"
                value={pa.profileDisclaimer ?? DEFAULT_PROFILE_ADVISORY.profileDisclaimer ?? ""}
                defaultValue={DEFAULT_PROFILE_ADVISORY.profileDisclaimer ?? ""}
                placeholder={DEFAULT_PROFILE_ADVISORY.profileDisclaimer ?? ""}
                onChange={(v) =>
                  setData({
                    ...data,
                    profileAdvisory: { ...pa, profileDisclaimer: v },
                  })
                }
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveAll(data, "Profile Advisory Card & Disclaimer")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#430d6e] hover:bg-[#35115c] text-white font-bold px-4 py-2.5 text-xs shadow-sm cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Saving..." : "Save & Publish Advisory Card"}</span>
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
