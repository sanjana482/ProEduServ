"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Cookie,
  Globe,
  GraduationCap,
  Headphones,
  LayoutList,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { aqApi as api } from "../../lib/aqApi";
import {
  DEFAULT_HOMEPAGE_CMS,
  deepMergeCms,
  type HomepageCmsData,
} from "../../lib/homepageCms";
import { invalidateHomepageCmsCache } from "../../lib/useHomepageCms";
import { DefaultField } from "./DefaultField";

export type WebsiteBuilderTab =
  | "footer-builder"
  | "counselling-modal"
  | "cookie-banner"
  | "entrance-exams"
  | "master-locations";

function reorder<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const copy = [...arr];
  const [it] = copy.splice(from, 1);
  copy.splice(to, 0, it);
  return copy;
}

export const WebsiteCmsSections: React.FC<{
  tab: WebsiteBuilderTab;
  onNotify: (msg: string) => void;
}> = ({ tab, onNotify }) => {
  const [data, setData] = useState<HomepageCmsData>(DEFAULT_HOMEPAGE_CMS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeExamCatIdx, setActiveExamCatIdx] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get("/superadmin/site-config/")
      .then((res) => {
        if (!active) return;
        setData(deepMergeCms(DEFAULT_HOMEPAGE_CMS, res.data?.homepage_cms || {}));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const saveCms = async (next: HomepageCmsData = data, label = "Settings") => {
    setSaving(true);
    try {
      await api.post("/superadmin/site-config/", { key: "homepage_cms", value: next });
      invalidateHomepageCmsCache();
      onNotify(`${label} saved and published!`);
    } catch (err: any) {
      onNotify(err?.response?.data?.error || `Failed to save ${label}.`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white rounded-2xl p-8 text-center text-sm text-primary font-semibold">Loading Builder...</div>;
  }

  // 1. FOOTER BUILDER (Option A Expandable Rows + Bottom Bar)
  if (tab === "footer-builder") {
    const f = data.footer;
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <LayoutList className="w-5 h-5 text-[#fc6a1f]" /> Footer Builder (Expandable Rows &amp; Bottom Bar)
            </h2>
            <p className="text-xs text-slate-500">
              Add unlimited expandable rows (Management, Engineering, Boarding Schools, Entrance Exams...), groups, link patterns, and Auto/Manual city &amp; state sources.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const next = { ...data, footer: structuredClone(DEFAULT_HOMEPAGE_CMS.footer) };
                setData(next);
                saveCms(next, "Footer");
              }}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold text-slate-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={() => saveCms(data, "Footer Builder")}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Footer"}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-primary">Option A — Expandable Directory Rows ({f.rows.length})</h3>
            <button
              type="button"
              onClick={() =>
                setData({
                  ...data,
                  footer: {
                    ...f,
                    rows: [
                      ...f.rows,
                      {
                        icon: "school",
                        title: "New Directory Row",
                        subtitle: "Explore by city or state",
                        visible: true,
                        defaultOpen: false,
                        groups: [{ label: "By city", tag: "", visible: true, pattern: "{category} in {item}", source: "auto", autoKind: "city", categoryRoute: "/boarding-schools", items: [] }],
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-purple-100 px-3 py-1.5 font-bold text-primary cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Row
            </button>
          </div>

          {f.rows.map((row, rIdx) => (
            <div key={rIdx} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-start">
                <DefaultField label="Icon" value={row.icon} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.rows[rIdx]?.icon} onChange={(v) => { const rows = [...f.rows]; rows[rIdx] = { ...row, icon: v }; setData({ ...data, footer: { ...f, rows } }); }} />
                <div className="md:col-span-2">
                  <DefaultField label="Row Title" value={row.title} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.rows[rIdx]?.title} onChange={(v) => { const rows = [...f.rows]; rows[rIdx] = { ...row, title: v }; setData({ ...data, footer: { ...f, rows } }); }} />
                </div>
                <DefaultField label="Subtitle" value={row.subtitle} defaultValue={DEFAULT_HOMEPAGE_CMS.footer.rows[rIdx]?.subtitle} onChange={(v) => { const rows = [...f.rows]; rows[rIdx] = { ...row, subtitle: v }; setData({ ...data, footer: { ...f, rows } }); }} />
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1 font-semibold">
                    <input type="checkbox" checked={row.visible} onChange={(e) => { const rows = [...f.rows]; rows[rIdx] = { ...row, visible: e.target.checked }; setData({ ...data, footer: { ...f, rows } }); }} />
                    Show
                  </label>
                  <label className="flex items-center gap-1 font-semibold">
                    <input type="checkbox" checked={row.defaultOpen} onChange={(e) => { const rows = [...f.rows]; rows[rIdx] = { ...row, defaultOpen: e.target.checked }; setData({ ...data, footer: { ...f, rows } }); }} />
                    Open
                  </label>
                </div>
                <div className="flex justify-end gap-1">
                  <button type="button" onClick={() => setData({ ...data, footer: { ...f, rows: reorder(f.rows, rIdx, rIdx - 1) } })} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setData({ ...data, footer: { ...f, rows: reorder(f.rows, rIdx, rIdx + 1) } })} className="p-1 rounded border bg-white cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                  <button type="button" onClick={() => setData({ ...data, footer: { ...f, rows: f.rows.filter((_, i) => i !== rIdx) } })} className="p-1 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              </div>

              <div className="pl-3 border-l-2 border-purple-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600">Groups inside &ldquo;{row.title}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => {
                      const rows = [...f.rows];
                      rows[rIdx] = {
                        ...row,
                        groups: [...row.groups, { label: "By state", tag: "", visible: true, pattern: "{category} in {item}", source: "manual", items: [] }],
                      };
                      setData({ ...data, footer: { ...f, rows } });
                    }}
                    className="text-[11px] font-bold text-primary cursor-pointer"
                  >
                    + Add Group
                  </button>
                </div>
                {row.groups.map((grp, gIdx) => (
                  <div key={gIdx} className="rounded-lg border bg-white p-3 space-y-2">
                    <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-center">
                      <input value={grp.label} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, label: e.target.value }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} placeholder="Group Label" className="rounded border px-2 py-1" />
                      <input value={grp.tag} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, tag: e.target.value }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} placeholder="Tag (UG/PG)" className="rounded border px-2 py-1" />
                      <input value={grp.pattern} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, pattern: e.target.value }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} placeholder="Pattern ({category} in {item})" className="rounded border px-2 py-1" />
                      <select value={grp.source} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, source: e.target.value as any }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} className="rounded border px-2 py-1 font-semibold">
                        <option value="auto">Auto (Master Locations)</option>
                        <option value="manual">Manual Items</option>
                      </select>
                      <label className="flex items-center gap-1 font-semibold">
                        <input type="checkbox" checked={grp.visible} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, visible: e.target.checked }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} />
                        Show
                      </label>
                      <button type="button" onClick={() => { const rows = [...f.rows]; rows[rIdx] = { ...row, groups: row.groups.filter((_, i) => i !== gIdx) }; setData({ ...data, footer: { ...f, rows } }); }} className="justify-self-end p-1 rounded border border-rose-200 text-rose-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                    {grp.source === "manual" && (
                      <div className="space-y-1.5 pt-1">
                        {grp.items.map((it, iIdx) => (
                          <div key={iIdx} className="flex gap-2 items-center">
                            <input value={it.name} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; const items = [...grp.items]; items[iIdx] = { ...it, name: e.target.value }; groups[gIdx] = { ...grp, items }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} placeholder="Name" className="flex-1 rounded border px-2 py-1" />
                            <input value={it.slug} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; const items = [...grp.items]; items[iIdx] = { ...it, slug: e.target.value }; groups[gIdx] = { ...grp, items }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} placeholder="/url" className="flex-1 rounded border px-2 py-1" />
                            <label className="flex items-center gap-1"><input type="checkbox" checked={it.visible} onChange={(e) => { const rows = [...f.rows]; const groups = [...row.groups]; const items = [...grp.items]; items[iIdx] = { ...it, visible: e.target.checked }; groups[gIdx] = { ...grp, items }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} /> Show</label>
                            <button type="button" onClick={() => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, items: grp.items.filter((_, i) => i !== iIdx) }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                          </div>
                        ))}
                        <button type="button" onClick={() => { const rows = [...f.rows]; const groups = [...row.groups]; groups[gIdx] = { ...grp, items: [...grp.items, { name: "New Item", slug: "/", visible: true }] }; rows[rIdx] = { ...row, groups }; setData({ ...data, footer: { ...f, rows } }); }} className="text-[11px] font-bold text-primary cursor-pointer">+ Add Item</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-4 border-t grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={f.bottomBar?.copyright || ""} onChange={(e) => setData({ ...data, footer: { ...f, bottomBar: { ...f.bottomBar, copyright: e.target.value } } })} placeholder="Bottom Bar Copyright (auto year)" className="rounded-lg border px-3 py-2" />
            <input value={f.bottomBar?.backToTop || ""} onChange={(e) => setData({ ...data, footer: { ...f, bottomBar: { ...f.bottomBar, backToTop: e.target.value } } })} placeholder="Back to top label" className="rounded-lg border px-3 py-2" />
            <input value={f.bottomBar?.cookieSettingsLabel || ""} onChange={(e) => setData({ ...data, footer: { ...f, bottomBar: { ...f.bottomBar, cookieSettingsLabel: e.target.value } } })} placeholder="Cookie settings link label" className="rounded-lg border px-3 py-2" />
          </div>
        </div>
      </div>
    );
  }

  // 2. COUNSELLING MODAL BUILDER
  if (tab === "counselling-modal") {
    const cm = data.counsellingModal;
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <Headphones className="w-5 h-5 text-[#fc6a1f]" /> &ldquo;Talk to a Counselor&rdquo; Modal Builder
            </h2>
            <p className="text-xs text-slate-500">
              Control header, gradient colors, fields, city dropdown, category options, privacy consent, spam protection, and auto-open timing.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { const next = { ...data, counsellingModal: structuredClone(DEFAULT_HOMEPAGE_CMS.counsellingModal) }; setData(next); saveCms(next, "Counselling Modal"); }} className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold text-slate-600 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
            <button type="button" onClick={() => saveCms(data, "Counselling Modal")} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] px-4 py-2 text-xs font-bold text-white cursor-pointer"><Save className="w-3.5 h-3.5" /> Save Modal</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DefaultField label="Badge Text" value={cm.badge.text} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.badge.text} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, badge: { ...cm.badge, text: v } } })} />
            <DefaultField label="Badge Icon" value={cm.badge.icon} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.badge.icon} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, badge: { ...cm.badge, icon: v } } })} />
            <label className="flex items-center gap-2 font-bold self-center">
              <input type="checkbox" checked={cm.badge.visible} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, badge: { ...cm.badge, visible: e.target.checked } } })} /> Show Badge
            </label>
            <DefaultField label="Modal Title" value={cm.title} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.title} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, title: v } })} />
            <div className="md:col-span-2">
              <DefaultField label="Subtitle" value={cm.subtitle} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.subtitle} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, subtitle: v } })} />
            </div>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600 block">Header Gradient Start</span>
              <input type="color" value={cm.colors[0] || "#2a0f6b"} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, colors: [e.target.value, cm.colors[1]] } })} className="h-9 w-full rounded border" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600 block">Header Gradient End</span>
              <input type="color" value={cm.colors[1] || "#5b2a86"} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, colors: [cm.colors[0], e.target.value] } })} className="h-9 w-full rounded border" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600 block">Button Color</span>
              <input type="color" value={cm.buttonColor || "#fc6a1f"} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, buttonColor: e.target.value } })} className="h-9 w-full rounded border" />
            </label>
          </div>

          <div className="pt-3 border-t space-y-2">
            <span className="font-bold text-primary block">Form Fields</span>
            {cm.fields.map((fld, idx) => (
              <div key={fld.key} className="rounded-xl border p-3 bg-slate-50 grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
                <span className="font-bold text-primary uppercase">{fld.key}</span>
                <input value={fld.placeholder} onChange={(e) => { const fields = [...cm.fields]; fields[idx] = { ...fld, placeholder: e.target.value }; setData({ ...data, counsellingModal: { ...cm, fields } }); }} placeholder="Placeholder" className="rounded border bg-white px-2 py-1" />
                <select value={fld.type} onChange={(e) => { const fields = [...cm.fields]; fields[idx] = { ...fld, type: e.target.value as any }; setData({ ...data, counsellingModal: { ...cm, fields } }); }} className="rounded border bg-white px-2 py-1">
                  <option value="text">Text</option>
                  <option value="tel">Phone</option>
                  <option value="email">Email</option>
                  <option value="city_select">City Dropdown (Master Locations)</option>
                  <option value="select">Category Select</option>
                  <option value="textarea">Textarea</option>
                </select>
                <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={fld.required} onChange={(e) => { const fields = [...cm.fields]; fields[idx] = { ...fld, required: e.target.checked }; setData({ ...data, counsellingModal: { ...cm, fields } }); }} /> Required</label>
                <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={fld.visible} onChange={(e) => { const fields = [...cm.fields]; fields[idx] = { ...fld, visible: e.target.checked }; setData({ ...data, counsellingModal: { ...cm, fields } }); }} /> Show</label>
                {fld.key === "category" ? (
                  <input value={(fld.options || []).join(", ")} onChange={(e) => { const fields = [...cm.fields]; fields[idx] = { ...fld, options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }; setData({ ...data, counsellingModal: { ...cm, fields } }); }} placeholder="Options comma-separated" className="rounded border bg-white px-2 py-1" />
                ) : (
                  <input value={fld.errorMessage || ""} onChange={(e) => { const fields = [...cm.fields]; fields[idx] = { ...fld, errorMessage: e.target.value }; setData({ ...data, counsellingModal: { ...cm, fields } }); }} placeholder="Validation Error Message" className="rounded border bg-white px-2 py-1" />
                )}
              </div>
            ))}
          </div>

          <div className="pt-3 border-t grid grid-cols-1 md:grid-cols-3 gap-3">
            <DefaultField label="Submit Button Text" value={cm.buttonText} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.buttonText} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, buttonText: v } })} />
            <DefaultField label="Consent / Privacy Note" value={cm.privacyNote} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.privacyNote} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, privacyNote: v } })} />
            <DefaultField label="Privacy Link" value={cm.privacyLink} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.privacyLink} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, privacyLink: v } })} />
            <DefaultField label="Success Title" value={cm.success.title} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.success.title} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, success: { ...cm.success, title: v } } })} />
            <DefaultField label="Success Message" value={cm.success.message} defaultValue={DEFAULT_HOMEPAGE_CMS.counsellingModal.success.message} onChange={(v) => setData({ ...data, counsellingModal: { ...cm, success: { ...cm.success, message: v } } })} />
            <input type="number" value={cm.success.autoCloseSeconds} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, success: { ...cm.success, autoCloseSeconds: Number(e.target.value) } } })} placeholder="Auto Close (sec)" className="rounded-lg border px-3 py-2" />
            <input value={cm.notifyEmail} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, notifyEmail: e.target.value } })} placeholder="Notification Email" className="rounded-lg border px-3 py-2" />
            <input value={cm.whatsappNumber} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, whatsappNumber: e.target.value } })} placeholder="WhatsApp Number (optional)" className="rounded-lg border px-3 py-2" />
            <input type="number" value={cm.autoOpenSeconds} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, autoOpenSeconds: Number(e.target.value) } })} placeholder="Auto-open after X sec (0 = off)" className="rounded-lg border px-3 py-2" />
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={cm.saveToEnquiries} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, saveToEnquiries: e.target.checked } })} /> Save Lead to Enquiries</label>
            <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={cm.honeypotEnabled} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, honeypotEnabled: e.target.checked } })} /> Spam Honeypot</label>
            <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={cm.duplicateWarning} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, duplicateWarning: e.target.checked } })} /> Duplicate Mobile Warning</label>
            <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={cm.leadSource} onChange={(e) => setData({ ...data, counsellingModal: { ...cm, leadSource: e.target.checked } })} /> Track Page &amp; Category Lead Source</label>
          </div>
        </div>
      </div>
    );
  }

  // 3. COOKIE BANNER & CONSENT
  if (tab === "cookie-banner") {
    const cb = data.cookieBanner;
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <Cookie className="w-5 h-5 text-[#fc6a1f]" /> Cookie Banner &amp; DPDP Consent Controls
            </h2>
            <p className="text-xs text-slate-500">
              Manage banner text, position, colors, reappear days, Customize categories, and consent recording.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { const next = { ...data, cookieBanner: structuredClone(DEFAULT_HOMEPAGE_CMS.cookieBanner) }; setData(next); saveCms(next, "Cookie Banner"); }} className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold text-slate-600 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
            <button type="button" onClick={() => saveCms(data, "Cookie Banner")} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] px-4 py-2 text-xs font-bold text-white cursor-pointer"><Save className="w-3.5 h-3.5" /> Save Banner</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4 text-xs">
          <div className="flex flex-wrap gap-4 items-center">
            <label className="flex items-center gap-2 font-bold text-primary"><input type="checkbox" checked={cb.enabled} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, enabled: e.target.checked } })} /> Enable Cookie Banner</label>
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={cb.closeButton.visible} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, closeButton: { ...cb.closeButton, visible: e.target.checked } } })} /> Show Close (X)</label>
            <select value={cb.closeButton.onCloseAction} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, closeButton: { ...cb.closeButton, onCloseAction: e.target.value as any } } })} className="rounded border px-2.5 py-1">
              <option value="essential">Close = Save Essential Only</option>
              <option value="ask_later">Close = Ask Again Next Visit</option>
            </select>
            <select value={cb.position} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, position: e.target.value as any } })} className="rounded border px-2.5 py-1">
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
            </select>
            <label className="flex items-center gap-1.5 font-semibold">Reappear (days): <input type="number" value={cb.reappearDays} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, reappearDays: Number(e.target.value) } })} className="w-20 rounded border px-2 py-1" /></label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <DefaultField label="Banner Title" value={cb.title} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.title} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, title: v } })} />
            <DefaultField label="Privacy Link Text" value={cb.privacyText} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.privacyText} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, privacyText: v } })} />
            <DefaultField label="Privacy URL" value={cb.privacyLink} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.privacyLink} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, privacyLink: v } })} />
            <div className="md:col-span-3">
              <DefaultField multiline rows={2} label="Banner Description" value={cb.description} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.description} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, description: v } })} />
            </div>
            <DefaultField label="Button 1 (Accept All)" value={cb.buttons.acceptAll} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.buttons.acceptAll} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, buttons: { ...cb.buttons, acceptAll: v } } })} />
            <DefaultField label="Button 2 (Essential Only)" value={cb.buttons.essentialOnly} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.buttons.essentialOnly} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, buttons: { ...cb.buttons, essentialOnly: v } } })} />
            <DefaultField label="Button 3 (Customize)" value={cb.buttons.customize} defaultValue={DEFAULT_HOMEPAGE_CMS.cookieBanner.buttons.customize} onChange={(v) => setData({ ...data, cookieBanner: { ...cb, buttons: { ...cb.buttons, customize: v } } })} />
            <label className="space-y-1"><span className="font-semibold block">Banner BG</span><input type="color" value={cb.colors.bg} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, colors: { ...cb.colors, bg: e.target.value } } })} className="h-8 w-full rounded border" /></label>
            <label className="space-y-1"><span className="font-semibold block">Text Color</span><input type="color" value={cb.colors.text} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, colors: { ...cb.colors, text: e.target.value } } })} className="h-8 w-full rounded border" /></label>
            <label className="space-y-1"><span className="font-semibold block">Primary Button</span><input type="color" value={cb.colors.button} onChange={(e) => setData({ ...data, cookieBanner: { ...cb, colors: { ...cb.colors, button: e.target.value } } })} className="h-8 w-full rounded border" /></label>
          </div>

          <div className="pt-3 border-t space-y-2">
            <span className="font-bold text-primary block">Customize Panel Categories</span>
            {cb.categories.map((cat, idx) => (
              <div key={cat.key} className="rounded-xl border p-3 bg-slate-50 grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                <span className="font-bold text-primary uppercase">{cat.key}</span>
                <input value={cat.title} onChange={(e) => { const categories = [...cb.categories]; categories[idx] = { ...cat, title: e.target.value }; setData({ ...data, cookieBanner: { ...cb, categories } }); }} placeholder="Title" className="rounded border bg-white px-2 py-1" />
                <input value={cat.description} onChange={(e) => { const categories = [...cb.categories]; categories[idx] = { ...cat, description: e.target.value }; setData({ ...data, cookieBanner: { ...cb, categories } }); }} placeholder="Description" className="md:col-span-2 rounded border bg-white px-2 py-1" />
                <div className="flex gap-3">
                  <label className="flex items-center gap-1 font-semibold"><input type="checkbox" disabled={cat.locked} checked={cat.locked || cat.defaultOn} onChange={(e) => { const categories = [...cb.categories]; categories[idx] = { ...cat, defaultOn: e.target.checked }; setData({ ...data, cookieBanner: { ...cb, categories } }); }} /> Default ON</label>
                  {cat.locked && <span className="text-[10px] font-bold text-emerald-700">Locked</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. ENTRANCE EXAMS (Category-wise)
  if (tab === "entrance-exams") {
    const cats = data.examExplorer.categories;
    const cat = cats[activeExamCatIdx] || cats[0];
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-primary flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#fc6a1f]" /> Entrance Exam Explorer (Category-Wise)
            </h2>
            <p className="text-xs text-slate-500">
              Separate headings, tabs, detail labels, and verified exams for Management, Engineering, Boarding Schools, or custom categories.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => { const next = { ...data, examExplorer: structuredClone(DEFAULT_HOMEPAGE_CMS.examExplorer) }; setData(next); saveCms(next, "Entrance Exams"); }} className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold text-slate-600 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
            <button type="button" onClick={() => saveCms(data, "Entrance Exams")} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] px-4 py-2 text-xs font-bold text-white cursor-pointer"><Save className="w-3.5 h-3.5" /> Save Exams</button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {cats.map((c, idx) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setActiveExamCatIdx(idx)}
                className={`rounded-xl px-4 py-2 font-bold cursor-pointer ${activeExamCatIdx === idx ? "bg-primary text-white" : "bg-surface-container text-primary"}`}
              >
                {c.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const newCat = {
                  key: `cat-${Date.now()}`,
                  label: "New Category",
                  headingText: "Explore {category}",
                  headingHighlight: "By Entrance Exam",
                  subtext: "Pick an exam to inspect participating institutions.",
                  tabs: ["All", "National", "State"],
                  detailLabels: { acceptedBy: "Accepted By", subjects: "Subjects", eligibility: "Eligibility", countSuffix: "institutes accept" },
                  exams: [],
                };
                setData({ ...data, examExplorer: { categories: [...cats, newCat] } });
                setActiveExamCatIdx(cats.length);
              }}
              className="rounded-xl border border-dashed border-primary px-3 py-2 font-bold text-primary cursor-pointer"
            >
              + Add Category
            </button>
          </div>

          {cat && (
            <div className="space-y-4 pt-2 border-t">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <DefaultField label="Category Label" value={cat.label} defaultValue={DEFAULT_HOMEPAGE_CMS.examExplorer.categories[activeExamCatIdx]?.label} onChange={(v) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, label: v }; setData({ ...data, examExplorer: { categories: next } }); }} />
                <DefaultField label="Heading Text (use {category})" value={cat.headingText} defaultValue={DEFAULT_HOMEPAGE_CMS.examExplorer.categories[activeExamCatIdx]?.headingText} onChange={(v) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, headingText: v }; setData({ ...data, examExplorer: { categories: next } }); }} />
                <input value={cat.headingHighlight} onChange={(e) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, headingHighlight: e.target.value }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Italic Highlight" className="rounded-lg border px-3 py-2" />
                <input value={cat.tabs.join(", ")} onChange={(e) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, tabs: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Tabs (comma separated)" className="rounded-lg border px-3 py-2" />
                <input value={cat.detailLabels.subjects} onChange={(e) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, detailLabels: { ...cat.detailLabels, subjects: e.target.value } }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Subjects / Test Pattern Label" className="rounded-lg border px-3 py-2" />
                <input value={cat.detailLabels.eligibility} onChange={(e) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, detailLabels: { ...cat.detailLabels, eligibility: e.target.value } }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Eligibility Label" className="rounded-lg border px-3 py-2" />
                <textarea value={cat.subtext} onChange={(e) => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, subtext: e.target.value }; setData({ ...data, examExplorer: { categories: next } }); }} rows={2} placeholder="Subtext" className="md:col-span-3 rounded-lg border px-3 py-2" />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-primary">Exams in {cat.label} ({cat.exams.length})</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...cats];
                    next[activeExamCatIdx] = {
                      ...cat,
                      exams: [
                        ...cat.exams,
                        {
                          code: "NEW",
                          name: "New Entrance Exam",
                          tab: cat.tabs.find((t) => t !== "All") || "National",
                          conductedBy: "",
                          acceptedBy: "",
                          subjects: "",
                          eligibility: "",
                          count: "100",
                          auto: true,
                          color: "#5b2a86",
                          colorTo: "#8f5de8",
                          links: [{ text: "View colleges", url: "/engineering-colleges" }],
                          visible: true,
                        },
                      ],
                    };
                    setData({ ...data, examExplorer: { categories: next } });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-purple-100 px-3 py-1 font-bold text-primary cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add Exam
                </button>
              </div>

              {cat.exams.map((ex, eIdx) => (
                <div key={eIdx} className="rounded-xl border p-3 bg-slate-50 space-y-2">
                  <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-center">
                    <input maxLength={8} value={ex.code} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, code: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Code (max 8)" className="rounded border bg-white px-2 py-1 font-bold" />
                    <input value={ex.name} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, name: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Full Name" className="md:col-span-2 rounded border bg-white px-2 py-1" />
                    <select value={ex.tab} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, tab: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} className="rounded border bg-white px-2 py-1 font-semibold">
                      {cat.tabs.filter((t) => t !== "All").map((lv) => (
                        <option key={lv} value={lv}>{lv}</option>
                      ))}
                    </select>
                    <input type="color" value={ex.color || "#5b2a86"} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, color: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} className="h-7 w-full rounded border" />
                    <div className="flex items-center justify-end gap-1.5">
                      <label className="flex items-center gap-1"><input type="checkbox" checked={ex.visible} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, visible: e.target.checked }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} /> Show</label>
                      <button type="button" onClick={() => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, exams: reorder(cat.exams, eIdx, eIdx - 1) }; setData({ ...data, examExplorer: { categories: next } }); }} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                      <button type="button" onClick={() => { const next = [...cats]; next[activeExamCatIdx] = { ...cat, exams: cat.exams.filter((_, i) => i !== eIdx) }; setData({ ...data, examExplorer: { categories: next } }); }} className="p-1 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <input value={ex.conductedBy} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, conductedBy: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Conducted By" className="rounded border bg-white px-2 py-1" />
                    <input value={ex.acceptedBy} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, acceptedBy: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder={cat.detailLabels.acceptedBy} className="rounded border bg-white px-2 py-1" />
                    <div className="flex items-center gap-2">
                      <input value={ex.count} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, count: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder="Count" className="flex-1 rounded border bg-white px-2 py-1" />
                      <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={ex.auto} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, auto: e.target.checked }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} /> Auto DB</label>
                    </div>
                    <input value={ex.subjects} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, subjects: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder={cat.detailLabels.subjects} className="rounded border bg-white px-2 py-1" />
                    <input value={ex.eligibility} onChange={(e) => { const next = [...cats]; const exams = [...cat.exams]; exams[eIdx] = { ...ex, eligibility: e.target.value }; next[activeExamCatIdx] = { ...cat, exams }; setData({ ...data, examExplorer: { categories: next } }); }} placeholder={cat.detailLabels.eligibility} className="md:col-span-2 rounded border bg-white px-2 py-1" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 5. MASTER LOCATIONS
  const locs = data.locations || [];
  const toggleFlag = (idx: number, field: "showIn" | "showOn", val: string) => {
    const next = [...locs];
    const cur = next[idx];
    const arr = cur[field] || [];
    next[idx] = {
      ...cur,
      [field]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val],
    };
    setData({ ...data, locations: next });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-primary-container/15 p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-primary flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#fc6a1f]" /> Master Locations (Cities &amp; States)
          </h2>
          <p className="text-xs text-slate-500">
            Single source of truth for Footer By City, Homepage, Hero Location Selector, and Counselor Modal Preferred City dropdown.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() =>
              setData({
                ...data,
                locations: [
                  {
                    city: "New City",
                    state: "India",
                    slug: "new-city",
                    image: "",
                    showIn: ["boarding"],
                    showOn: ["footer", "homepage", "hero", "modal"],
                    featured: false,
                    order: locs.length + 1,
                    count: "10+",
                    auto: true,
                    active: true,
                  },
                  ...locs,
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-xl bg-purple-100 px-3 py-2 text-xs font-bold text-primary cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add City
          </button>
          <button type="button" onClick={() => saveCms(data, "Master Locations")} disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-[#fc6a1f] px-4 py-2 text-xs font-bold text-white cursor-pointer">
            <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Locations"}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-3 text-xs">
        {locs.map((loc, idx) => (
          <div key={`${loc.slug}-${idx}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2 items-center">
              <input value={loc.city} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, city: e.target.value }; setData({ ...data, locations: next }); }} placeholder="City Name" className="rounded border bg-white px-2 py-1 font-bold" />
              <input value={loc.state} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, state: e.target.value }; setData({ ...data, locations: next }); }} placeholder="State" className="rounded border bg-white px-2 py-1" />
              <input value={loc.slug} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, slug: e.target.value }; setData({ ...data, locations: next }); }} placeholder="Slug" className="rounded border bg-white px-2 py-1" />
              <input value={loc.count} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, count: e.target.value }; setData({ ...data, locations: next }); }} placeholder="Manual Count" className="rounded border bg-white px-2 py-1" />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={loc.auto} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, auto: e.target.checked }; setData({ ...data, locations: next }); }} /> Auto DB</label>
                <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={loc.active} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, active: e.target.checked }; setData({ ...data, locations: next }); }} /> Active</label>
                <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={loc.featured} onChange={(e) => { const next = [...locs]; next[idx] = { ...loc, featured: e.target.checked }; setData({ ...data, locations: next }); }} /> Popular</label>
              </div>
              <div className="flex justify-end gap-1">
                <button type="button" onClick={() => setData({ ...data, locations: reorder(locs, idx, idx - 1) })} className="p-1 rounded border bg-white cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                <button type="button" onClick={() => setData({ ...data, locations: reorder(locs, idx, idx + 1) })} className="p-1 rounded border bg-white cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                <button type="button" onClick={() => setData({ ...data, locations: locs.filter((_, i) => i !== idx) })} className="p-1 rounded border border-rose-200 text-rose-600 bg-white cursor-pointer"><Trash2 className="w-3 h-3" /></button>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-[11px] text-slate-600 pt-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-primary">Show In:</span>
                {["boarding", "day", "management", "engineering"].map((s) => (
                  <label key={s} className="flex items-center gap-1 capitalize cursor-pointer">
                    <input type="checkbox" checked={(loc.showIn || []).includes(s)} onChange={() => toggleFlag(idx, "showIn", s)} /> {s}
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-primary">Show On:</span>
                {["footer", "homepage", "hero", "modal"].map((s) => (
                  <label key={s} className="flex items-center gap-1 capitalize cursor-pointer">
                    <input type="checkbox" checked={(loc.showOn || []).includes(s)} onChange={() => toggleFlag(idx, "showOn", s)} /> {s}
                  </label>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
