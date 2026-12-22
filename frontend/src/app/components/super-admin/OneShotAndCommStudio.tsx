'use client';

import React, { useEffect, useState } from 'react';
import { aqApi as api } from '../../lib/aqApi';
import { API_URL } from '../../lib/api';
import { DefaultField } from './DefaultField';
// PES_3_CATEGORY_CONTACTS_V15
import { RichTextEditor } from './RichTextEditor';
import { invalidateHomepageCmsCache } from '../../lib/useHomepageCms';

const DEFAULT_SEO_TPL = {
  h1Template: 'Top {category} in {location} ({year})',
  listingTitleTemplate: 'Best {category} in {location} {year} | ProEduServ',
  listingDescTemplate: 'Compare {count}+ verified {category} in {location} by fees, rankings, placements and reviews.',
  institutionTitleTemplate: '{name}, {city} – Fees, Courses, Admissions {year}',
  institutionDescTemplate: '{name} in {city}: check fee structure, courses, cutoffs, placements and reviews on ProEduServ.',
  aboutHeading: 'About {category} in {location}',
  aboutBody: 'Explore verified {category} in {location} with transparent fee structures, infrastructure, academic outcomes, and admission timelines.',
  highlightsHeading: 'Key Highlights of {category} in {location}',
  highlights: [
    'Verified campus profiles with transparent annual fee structures',
    'Direct admission enquiry & free expert counselling support',
    'Compare ratings, reviews, facilities, and academic outcomes side by side',
  ],
  faqHeading: 'FAQs about {category} in {location}',
  faqs: [
    { q: 'How do I choose the best {category} in {location}?', a: 'Compare fees, accreditation/board, student reviews, and campus facilities on ProEduServ.' },
    { q: 'Is admission counselling free on ProEduServ?', a: 'Yes, 100% free unbiased counselling is available for parents and students.' },
  ],
  topCount: 10,
  visibility: {
    showTop: true,
    showAbout: true,
    showHighlights: true,
    showFaqs: true,
    showReviews: true,
    showFilters: true,
  },
};

const DEFAULT_CAT_CONTACTS = {
  boardingPhone: '+91 88289 12891',
  engineeringPhone: '+91 88289 12891',
  managementPhone: '+91 88289 12891',
  footerEmail: 'counselor@proeduserv.com',
  domainName: 'ProEduServ',
  gstPercent: 18,
  toEmail: 'hello@proeduserv.in',
  fromEmail: 'noreply@proeduserv.in',
  leadEmail: 'leads@proeduserv.in',
  siteUrl: 'https://www.proeduserv.com',
};

const DEFAULT_PALETTE = {
  primary: '#4F1D85',
  secondary: '#0A5C91',
  accent: '#EC0E58',
  navbarBg: '#FFFFFF',
  footerBg: '#0B2A47',
  buttonBg: '#4F1D85',
  buttonText: '#FFFFFF',
  pageBg: '#FFFFFF',
};

export const OneShotAndCommStudio: React.FC<{
  mode: 'one-shot-seo' | 'email-broadcast';
  onNotify: (msg: string) => void;
}> = ({ mode, onNotify }) => {
  const [busy, setBusy] = useState(false);

  // A1. One-Shot Default SEO Templates
  const [seoTpl, setSeoTpl] = useState<any>(DEFAULT_SEO_TPL);
  const [catContacts, setCatContacts] = useState<any>(DEFAULT_CAT_CONTACTS);
  const [palette, setPalette] = useState<any>(DEFAULT_PALETTE);
  const [viewLimit, setViewLimit] = useState<number>(5);
  const [viewMeta, setViewMeta] = useState<{ updated_at?: string | null; updated_by?: string }>({});
  const [previewTab, setPreviewTab] = useState<'google' | 'page'>('google');

  // A2. State / City wise Manual Override
  const [ovCategory, setOvCategory] = useState('boarding-schools');
  const [ovState, setOvState] = useState('');
  const [ovCity, setOvCity] = useState('');
  const [ovPath, setOvPath] = useState('/boarding-schools');
  const [savedPaths, setSavedPaths] = useState<string[]>([]);
  const [ovForm, setOvForm] = useState<any>({
    h1: '',
    metaTitle: '',
    metaDescription: '',
    aboutHeading: '',
    aboutBody: '',
    highlightsHeading: '',
    highlights: [] as string[],
    topCount: '',
    faqHeading: '',
    faqs: [] as { q: string; a: string }[],
    visibility: {
      showTop: 'inherit',
      showAbout: 'inherit',
      showHighlights: 'inherit',
      showFaqs: 'inherit',
      showReviews: 'inherit',
      showFilters: 'inherit',
    },
  });

  // Email Templates + Broadcast
  const [templates, setTemplates] = useState<Record<string, any>>({});
  const [emailLogoUrl, setEmailLogoUrl] = useState('');
  const [emailSiteUrl, setEmailSiteUrl] = useState('https://pro-edu-serv-one.vercel.app');
  const [tplFromEmail, setTplFromEmail] = useState('');
  const [tplToEmail, setTplToEmail] = useState('');
  const [tplLeadEmail, setTplLeadEmail] = useState('');
  const [logoUploading, setLogoUploading] = useState(false);
  const [activeTplKey, setActiveTplKey] = useState('institution_registration');
  const [bcSegment, setBcSegment] = useState<'all' | 'owners' | 'parents'>('all');
  const [bcState, setBcState] = useState('');
  const [bcCity, setBcCity] = useState('');
  const [bcTplKey, setBcTplKey] = useState('');

  useEffect(() => {
    api.get('/superadmin/site-config/').then((res: any) => {
      const _d = res?.data || res;
      if (_d?.one_shot_seo) setSeoTpl((p: any) => ({ ...p, ..._d.one_shot_seo, visibility: { ...DEFAULT_SEO_TPL.visibility, ...(_d.one_shot_seo.visibility || {}) } }));
      const _ch = _d?.homepage_cms?.categoryHelplines || {};
      const _ftr = _d?.homepage_cms?.footer || {};
      const _cs = _d?.contact_settings || {};
      const _cc = _d?.category_contacts || {};
      setCatContacts((p: any) => ({
        ...p,
        ..._cc,
        boardingPhone: _cc.boardingPhone || _ch?.boarding?.phone || _cs.boarding_phone || p.boardingPhone,
        engineeringPhone: _cc.engineeringPhone || _ch?.engineering?.phone || _cs.engineering_phone || p.engineeringPhone,
        managementPhone: _cc.managementPhone || _ch?.management?.phone || _cs.management_phone || p.managementPhone,
        footerEmail: _cc.footerEmail || _ftr?.email || _cs.support_email || p.footerEmail,
      }));
      if (_d?.color_palette) setPalette((p: any) => ({ ...p, ..._d.color_palette }));
    }).catch(() => {});
    api.get('/superadmin/listing-override/').then((res: any) => {
      const _d = res?.data || res;
      if (Array.isArray(_d?.allPaths)) setSavedPaths(_d.allPaths);
    }).catch(() => {});
    api.get('/superadmin/view-count-settings/').then((res: any) => {
      const _d = res?.data || res;
      if (_d?.ip_daily_limit !== undefined) {
        setViewLimit(Number(_d.ip_daily_limit));
        setViewMeta({ updated_at: _d.updated_at, updated_by: _d.updated_by });
      }
    }).catch(() => {});
    api.get('/superadmin/email-templates/').then((res: any) => {
      const _d = res?.data || res;
      if (_d?.emailLogoUrl) setEmailLogoUrl(_d.emailLogoUrl);
      if (_d?.siteUrl) setEmailSiteUrl(_d.siteUrl);
      if (_d?.fromEmail) setTplFromEmail(_d.fromEmail);
      if (_d?.toEmail) setTplToEmail(_d.toEmail);
      if (_d?.leadEmail) setTplLeadEmail(_d.leadEmail);
      if (_d?.templates) {
        setTemplates(_d.templates);
        const ks = Object.keys(_d.templates);
        if (ks.length > 0 && !_d.templates[activeTplKey]) setActiveTplKey(ks[0]);
      }
    }).catch(() => {});
  }, []);

  const buildPath = (cat: string, st: string, ct: string) => {
    const slugify = (s: string) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const parts = [`/${cat}`];
    if (slugify(st)) parts.push(slugify(st));
    if (slugify(ct)) parts.push(slugify(ct));
    return parts.join('/');
  };

  const loadOverrideForPath = async (targetPath: string) => {
    const norm = targetPath.trim().replace(/\/+$/, '') || '/';
    setOvPath(norm);
    try {
      const res: any = await api.get(`/superadmin/listing-override/?path=${encodeURIComponent(norm)}`);
      if (res?.override) {
        setOvForm({
          h1: res.override.h1 || '',
          metaTitle: res.override.metaTitle || '',
          metaDescription: res.override.metaDescription || '',
          aboutHeading: res.override.aboutHeading || '',
          aboutBody: res.override.aboutBody || '',
          highlightsHeading: res.override.highlightsHeading || '',
          highlights: Array.isArray(res.override.highlights) ? res.override.highlights : [],
          topCount: res.override.topCount || '',
          faqHeading: res.override.faqHeading || '',
          faqs: Array.isArray(res.override.faqs) ? res.override.faqs : [],
          visibility: {
            showTop: 'inherit',
            showAbout: 'inherit',
            showHighlights: 'inherit',
            showFaqs: 'inherit',
            showReviews: 'inherit',
            showFilters: 'inherit',
            ...(res.override.visibility || {}),
          },
        });
        onNotify(`Loaded override for ${norm}`);
      } else {
        setOvForm({
          h1: '',
          metaTitle: '',
          metaDescription: '',
          aboutHeading: '',
          aboutBody: '',
          highlightsHeading: '',
          highlights: [],
          topCount: '',
          faqHeading: '',
          faqs: [],
          visibility: { showTop: 'inherit', showAbout: 'inherit', showHighlights: 'inherit', showFaqs: 'inherit', showReviews: 'inherit', showFilters: 'inherit' },
        });
        onNotify(`No manual override for ${norm} yet — inheriting One-Shot defaults.`);
      }
    } catch {
      onNotify('Failed to load override.');
    }
  };

  const saveOverride = async () => {
    setBusy(true);
    try {
      const res: any = await api.post('/superadmin/listing-override/', { path: ovPath, override: ovForm });
      if (Array.isArray(res?.allPaths)) setSavedPaths(res.allPaths);
      onNotify(`Saved State/City override for ${ovPath}!`);
    } catch (e: any) {
      onNotify(e?.message || 'Failed to save override');
    } finally {
      setBusy(false);
    }
  };

  const deleteOverride = async () => {
    setBusy(true);
    try {
      const res: any = await api.delete(`/superadmin/listing-override/`, { data: { path: ovPath } });
      if (Array.isArray(res?.allPaths)) setSavedPaths(res.allPaths);
      await loadOverrideForPath(ovPath);
      onNotify(`Removed manual override for ${ovPath}.`);
    } catch {
      onNotify('Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const saveViewCountSettings = async () => {
    setBusy(true);
    try {
      const res: any = await api.post('/superadmin/view-count-settings/', { ip_daily_limit: viewLimit });
      if (res?.ip_daily_limit !== undefined) {
        setViewLimit(Number(res.ip_daily_limit));
        setViewMeta({ updated_at: res.updated_at, updated_by: res.updated_by });
      }
      onNotify(`View Count Settings saved (Daily IP Limit: ${res?.ip_daily_limit ?? viewLimit})!`);
    } catch (e: any) {
      onNotify(e?.response?.data?.error || e?.message || 'Failed to save View Count Settings');
    } finally {
      setBusy(false);
    }
  };

  const saveOneShot = async () => {
    setBusy(true);
    try {
      await api.post('/superadmin/site-config/', { key: 'one_shot_seo', value: seoTpl });
      await api.post('/superadmin/site-config/', { key: 'category_contacts', value: catContacts });
      await api.post('/superadmin/site-config/', { key: 'color_palette', value: palette });
      invalidateHomepageCmsCache();
      onNotify('One-Shot SEO Templates, Category Helplines, Footer Email & Colour Palette saved and synced everywhere!');
    } catch (e: any) {
      onNotify(e?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const saveTemplates = async () => {
    setBusy(true);
    try {
      await api.post('/superadmin/email-templates/', { templates, emailLogoUrl, siteUrl: emailSiteUrl, fromEmail: tplFromEmail, toEmail: tplToEmail, leadEmail: tplLeadEmail });
      onNotify('Email Templates saved!');
    } catch (e: any) {
      onNotify(e?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const sendBroadcast = async () => {
    if (!bcTplKey) {
      onNotify('Please select an email template before sending!');
      return;
    }
    setBusy(true);
    try {
      const res: any = await api.post('/superadmin/broadcast/', {
        segment: bcSegment,
        state: bcState,
        city: bcCity,
        template_key: bcTplKey,
      });
      const _d = res?.data || res;
      onNotify(_d?.message || `Broadcast sent to ${_d?.sent ?? 0} recipient(s)!`);
    } catch (e: any) {
      onNotify(e?.message || 'Broadcast failed');
    } finally {
      setBusy(false);
    }
  };

  const renderSample = (str: string) =>
    String(str || '')
      .replace(/\{category\}|\{type\}/g, ovCategory === 'boarding-schools' ? 'Boarding Schools' : ovCategory === 'management-colleges' ? 'Management Colleges' : 'Engineering Colleges')
      .replace(/\{location\}/g, [ovCity, ovState].filter(Boolean).join(', ') || 'India')
      .replace(/\{state\}/g, ovState || 'Maharashtra')
      .replace(/\{city\}/g, ovCity || 'Pune')
      .replace(/\{count\}/g, '450')
      .replace(/\{year\}/g, '2027-28')
      .replace(/\{name\}/g, 'Sample Campus');

  if (mode === 'one-shot-seo') {
    return (
      <div className="space-y-6">
        {/* A. DEFAULT SEO TEMPLATES (ONE-SHOT APPLY) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">A. Default SEO Templates (One-Shot Apply)</h2>
              <p className="text-xs text-slate-500 mt-1">
                Placeholders: <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{category}'}</code>{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{location}'}</code>{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{state}'}</code>{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{city}'}</code>{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{count}'}</code>{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{year}'}</code>{' '}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">{'{name}'}</code>
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPreviewTab(previewTab === 'google' ? 'page' : 'google')}
                className="rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-[#4F1D85] cursor-pointer">
                Preview: {previewTab === 'google' ? 'Google SERP' : 'Page Content'}
              </button>
              <button type="button" disabled={busy} onClick={saveOneShot}
                className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white cursor-pointer">
                {busy ? 'Applying...' : 'One-Shot Apply All'}
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <DefaultField label="Listing H1 Template" value={seoTpl.h1Template} defaultValue={DEFAULT_SEO_TPL.h1Template} onChange={(v) => setSeoTpl({ ...seoTpl, h1Template: v })} />
            <DefaultField label="Listing Google SEO Title Template" value={seoTpl.listingTitleTemplate} defaultValue={DEFAULT_SEO_TPL.listingTitleTemplate} onChange={(v) => setSeoTpl({ ...seoTpl, listingTitleTemplate: v })} />
            <DefaultField multiline rows={2} label="Listing Google Meta Description Template" value={seoTpl.listingDescTemplate} defaultValue={DEFAULT_SEO_TPL.listingDescTemplate} onChange={(v) => setSeoTpl({ ...seoTpl, listingDescTemplate: v })} />
            <DefaultField label="Institution SEO Title Template" value={seoTpl.institutionTitleTemplate} defaultValue={DEFAULT_SEO_TPL.institutionTitleTemplate} onChange={(v) => setSeoTpl({ ...seoTpl, institutionTitleTemplate: v })} />
            <div className="md:col-span-2">
              <DefaultField multiline rows={2} label="Institution Meta Description Template" value={seoTpl.institutionDescTemplate} defaultValue={DEFAULT_SEO_TPL.institutionDescTemplate} onChange={(v) => setSeoTpl({ ...seoTpl, institutionDescTemplate: v })} />
            </div>
          </div>

          {/* About, Highlights & FAQs Templates */}
          <div className="pt-4 border-t border-slate-200 grid gap-4 md:grid-cols-2">
            <DefaultField label="About Section Heading Template" value={seoTpl.aboutHeading} defaultValue={DEFAULT_SEO_TPL.aboutHeading} onChange={(v) => setSeoTpl({ ...seoTpl, aboutHeading: v })} />
            <DefaultField label="Highlights Section Heading Template" value={seoTpl.highlightsHeading} defaultValue={DEFAULT_SEO_TPL.highlightsHeading} onChange={(v) => setSeoTpl({ ...seoTpl, highlightsHeading: v })} />
            <div className="md:col-span-2">
              <DefaultField multiline rows={3} label="Default About Body Template" value={seoTpl.aboutBody} defaultValue={DEFAULT_SEO_TPL.aboutBody} onChange={(v) => setSeoTpl({ ...seoTpl, aboutBody: v })} />
            </div>
          </div>

          {/* Highlights Repeater */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Default Highlights ({(seoTpl.highlights || []).length})</span>
              <button type="button" onClick={() => setSeoTpl({ ...seoTpl, highlights: [...(seoTpl.highlights || []), ''] })}
                className="rounded-lg bg-purple-100 px-2.5 py-1 font-bold text-[#4F1D85] cursor-pointer">+ Add Highlight</button>
            </div>
            {(seoTpl.highlights || []).map((hl: string, idx: number) => (
              <div key={idx} className="flex gap-2 items-start">
                <DefaultField value={hl} defaultValue={DEFAULT_SEO_TPL.highlights[idx]} onChange={(v) => {
                  const arr = [...(seoTpl.highlights || [])]; arr[idx] = v; setSeoTpl({ ...seoTpl, highlights: arr });
                }} />
                <button type="button" onClick={() => setSeoTpl({ ...seoTpl, highlights: (seoTpl.highlights || []).filter((_: any, i: number) => i !== idx) })}
                  className="rounded border border-rose-200 bg-white px-2.5 py-2 text-rose-600 font-bold cursor-pointer">×</button>
              </div>
            ))}
          </div>

          {/* FAQs Repeater */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="w-full mb-1 text-[11px] text-purple-700 bg-purple-50 border border-purple-200 rounded-lg px-2.5 py-1.5">Placeholders auto-apply to every state/city FAQ: <code>{"{location}"}</code>, <code>{"{state}"}</code>, <code>{"{city}"}</code>, <code>{"{type}"}</code>, <code>{"{category}"}</code>, <code>{"{count}"}</code>, <code>{"{year}"}</code></div>
              <DefaultField label="FAQs Section Heading Template" value={seoTpl.faqHeading} defaultValue={DEFAULT_SEO_TPL.faqHeading} onChange={(v) => setSeoTpl({ ...seoTpl, faqHeading: v })} />
              <button type="button" onClick={() => setSeoTpl({ ...seoTpl, faqs: [...(seoTpl.faqs || []), { q: '', a: '' }] })}
                className="rounded-lg bg-purple-100 px-2.5 py-1 font-bold text-[#4F1D85] cursor-pointer shrink-0">+ Add FAQ</button>
            </div>
            {(seoTpl.faqs || []).map((fq: any, idx: number) => (
              <div key={idx} className="rounded-lg border bg-white p-3 space-y-2">
                <div className="flex gap-2">
                  <DefaultField label={`Question #${idx + 1}`} value={fq.q} defaultValue={DEFAULT_SEO_TPL.faqs[idx]?.q} onChange={(v) => {
                    const arr = [...(seoTpl.faqs || [])]; arr[idx] = { ...fq, q: v }; setSeoTpl({ ...seoTpl, faqs: arr });
                  }} />
                  <button type="button" onClick={() => setSeoTpl({ ...seoTpl, faqs: (seoTpl.faqs || []).filter((_: any, i: number) => i !== idx) })}
                    className="rounded border border-rose-200 px-2.5 py-1 text-rose-600 font-bold self-start mt-5 cursor-pointer">Remove</button>
                </div>
                <DefaultField multiline rows={2} label="Answer" value={fq.a} defaultValue={DEFAULT_SEO_TPL.faqs[idx]?.a} onChange={(v) => {
                  const arr = [...(seoTpl.faqs || [])]; arr[idx] = { ...fq, a: v }; setSeoTpl({ ...seoTpl, faqs: arr });
                }} />
              </div>
            ))}
          </div>

          {/* Show or Hide Page Parts */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3 border-b border-slate-200">
              <div>
                <div className="font-bold text-slate-800">Top Ranked Institutions Count on Listing Pages</div>
                <div className="text-[11px] text-slate-500">Choose how many top institutions appear (e.g. Top 5, Top 10, Top 15, Top 20).</div>
              </div>
              <div className="flex items-center gap-2">
                {[5, 10, 15, 20].map((n) => (
                  <button key={n} type="button" onClick={() => setSeoTpl({ ...seoTpl, topCount: n })}
                    className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${Number(seoTpl.topCount || 10) === n ? "bg-[#4F1D85] text-white" : "bg-white border border-slate-300 text-slate-700"}`}>Top {n}</button>
                ))}
                <input type="number" min={1} max={50} value={seoTpl.topCount || 10}
                  onChange={(e) => setSeoTpl({ ...seoTpl, topCount: Math.max(1, Math.min(50, Number(e.target.value) || 10)) })}
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-bold" />
              </div>
            </div>
            <div className="font-bold text-slate-800 mb-2">Show or Hide a Part of the Listing Page (Global Default)</div>
            <div className="flex flex-wrap gap-4">
              {[
                ['showTop', 'Top Ranked Cards'],
                ['showAbout', 'About Section'],
                ['showHighlights', 'Highlights'],
                ['showFaqs', 'FAQs Block'],
                ['showReviews', 'Reviews'],
                ['showFilters', 'Sidebar Filters'],
              ].map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input type="checkbox" checked={seoTpl.visibility?.[k] !== false}
                    onChange={(e) => setSeoTpl({ ...seoTpl, visibility: { ...(seoTpl.visibility || {}), [k]: e.target.checked } })} />
                  {lbl}
                </label>
              ))}
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4">
            <div className="text-[11px] font-bold uppercase text-[#4F1D85] mb-2">
              Live Preview ({previewTab === 'google' ? 'Google SERP' : 'Below-Listing Page Blocks'})
            </div>
            {previewTab === 'google' ? (
              <div>
                <div className="text-base font-bold text-blue-800">{renderSample(seoTpl.listingTitleTemplate)}</div>
                <div className="text-xs text-emerald-700">https://proeduserv.in/{ovCategory}</div>
                <div className="text-xs text-slate-600 mt-1">{renderSample(seoTpl.listingDescTemplate)}</div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="font-bold text-sm text-slate-900">{renderSample(seoTpl.h1Template)}</div>
                {seoTpl.visibility?.showAbout !== false && (
                  <div><strong>{renderSample(seoTpl.aboutHeading)}:</strong> {renderSample(seoTpl.aboutBody)}</div>
                )}
                {seoTpl.visibility?.showHighlights !== false && (
                  <ul className="list-disc pl-5 text-slate-700">
                    {(seoTpl.highlights || []).map((h: string, i: number) => <li key={i}>{renderSample(h)}</li>)}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

        {/* A2. STATE / CITY WISE MANUAL OVERRIDE */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">A2. State / City Wise Manual Override</h2>
              <p className="text-xs text-slate-500">Pick Category + State / City (or enter URL) to override Google SEO, About, Highlights, FAQs &amp; Show/Hide for that specific page.</p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-4 text-xs items-end">
            <div>
              <label className="block font-bold text-slate-600 mb-1">Category</label>
              <select value={ovCategory} onChange={(e) => { setOvCategory(e.target.value); setOvPath(buildPath(e.target.value, ovState, ovCity)); }}
                className="w-full rounded-lg border px-3 py-2 bg-white font-semibold">
                <option value="boarding-schools">Boarding Schools</option>
                <option value="engineering-colleges">Engineering Colleges</option>
                <option value="management-colleges">Management Colleges</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">State (optional)</label>
              <input value={ovState} onChange={(e) => { setOvState(e.target.value); setOvPath(buildPath(ovCategory, e.target.value, ovCity)); }}
                placeholder="e.g. Maharashtra" className="w-full rounded-lg border px-3 py-2" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">City (optional)</label>
              <input value={ovCity} onChange={(e) => { setOvCity(e.target.value); setOvPath(buildPath(ovCategory, ovState, e.target.value)); }}
                placeholder="e.g. Pune" className="w-full rounded-lg border px-3 py-2" />
            </div>
            <div className="flex gap-2">
              <input value={ovPath} onChange={(e) => setOvPath(e.target.value)} placeholder="/boarding-schools/uttarakhand" className="flex-1 rounded-lg border px-3 py-2 font-mono" />
              <button type="button" onClick={() => loadOverrideForPath(ovPath)}
                className="rounded-lg bg-slate-800 px-3 py-2 font-bold text-white cursor-pointer shrink-0">Load</button>
            </div>
          </div>

          {savedPaths.length > 0 && (
            <div className="flex flex-wrap gap-1.5 items-center text-[11px]">
              <span className="font-bold text-slate-500">Quick Select Saved URLs:</span>
              {savedPaths.map((p) => (
                <button key={p} type="button" onClick={() => loadOverrideForPath(p)}
                  className={`rounded-full px-2.5 py-0.5 font-mono border cursor-pointer ${ovPath === p ? 'bg-[#4F1D85] text-white border-[#4F1D85]' : 'bg-slate-50 text-slate-700 hover:bg-purple-50'}`}>
                  {p}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2 text-xs">
            <DefaultField label="Override H1" value={ovForm.h1} defaultValue={renderSample(seoTpl.h1Template)} onChange={(v) => setOvForm({ ...ovForm, h1: v })} />
            <DefaultField label="Override Google SEO Title" value={ovForm.metaTitle} defaultValue={renderSample(seoTpl.listingTitleTemplate)} onChange={(v) => setOvForm({ ...ovForm, metaTitle: v })} />
            <div className="md:col-span-2">
              <DefaultField multiline rows={2} label="Override Google Meta Description" value={ovForm.metaDescription} defaultValue={renderSample(seoTpl.listingDescTemplate)} onChange={(v) => setOvForm({ ...ovForm, metaDescription: v })} />
            </div>
            <DefaultField label="Override About Heading" value={ovForm.aboutHeading} defaultValue={renderSample(seoTpl.aboutHeading)} onChange={(v) => setOvForm({ ...ovForm, aboutHeading: v })} />
            <DefaultField label="Override Highlights Heading" value={ovForm.highlightsHeading} defaultValue={renderSample(seoTpl.highlightsHeading)} onChange={(v) => setOvForm({ ...ovForm, highlightsHeading: v })} />
            <div className="md:col-span-2">
              <DefaultField multiline rows={3} label="Override About Body" value={ovForm.aboutBody} defaultValue={renderSample(seoTpl.aboutBody)} onChange={(v) => setOvForm({ ...ovForm, aboutBody: v })} />
            </div>
          </div>

          {/* Override Highlights & FAQs */}
          <div className="grid gap-4 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold">Override Highlights</span>
                <button type="button" onClick={() => setOvForm({ ...ovForm, highlights: [...(ovForm.highlights || []), ''] })}
                  className="rounded bg-purple-100 px-2 py-0.5 font-bold text-[#4F1D85] cursor-pointer">+ Add</button>
              </div>
              {(ovForm.highlights || []).map((h: string, i: number) => (
                <div key={i} className="flex gap-1.5">
                  <input value={h} onChange={(e) => { const arr = [...ovForm.highlights]; arr[i] = e.target.value; setOvForm({ ...ovForm, highlights: arr }); }}
                    placeholder="Highlight bullet..." className="flex-1 rounded border bg-white px-2 py-1" />
                  <button type="button" onClick={() => setOvForm({ ...ovForm, highlights: ovForm.highlights.filter((_: any, idx: number) => idx !== i) })}
                    className="text-rose-600 font-bold px-2 cursor-pointer">×</button>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold">Override FAQs</span>
                <button type="button" onClick={() => setOvForm({ ...ovForm, faqs: [...(ovForm.faqs || []), { q: '', a: '' }] })}
                  className="rounded bg-purple-100 px-2 py-0.5 font-bold text-[#4F1D85] cursor-pointer">+ Add FAQ</button>
              </div>
              {(ovForm.faqs || []).map((fq: any, i: number) => (
                <div key={i} className="rounded border bg-white p-2 space-y-1">
                  <div className="flex gap-1.5">
                    <input value={fq.q} onChange={(e) => { const arr = [...ovForm.faqs]; arr[i] = { ...fq, q: e.target.value }; setOvForm({ ...ovForm, faqs: arr }); }}
                      placeholder="Question" className="flex-1 rounded border px-2 py-1" />
                    <button type="button" onClick={() => setOvForm({ ...ovForm, faqs: ovForm.faqs.filter((_: any, idx: number) => idx !== i) })}
                      className="text-rose-600 font-bold px-2 cursor-pointer">×</button>
                  </div>
                  <textarea value={fq.a} onChange={(e) => { const arr = [...ovForm.faqs]; arr[i] = { ...fq, a: e.target.value }; setOvForm({ ...ovForm, faqs: arr }); }}
                    rows={2} placeholder="Answer" className="w-full rounded border px-2 py-1" />
                </div>
              ))}
            </div>
          </div>

          {/* Override Show/Hide */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 mb-3 pb-2 border-b border-slate-200 text-xs">
              <label className="font-bold text-slate-700">Override Top List Count (blank = inherit default):</label>
              <input type="number" min={1} max={50} placeholder={String(seoTpl.topCount || 10)} value={ovForm.topCount || ''}
                onChange={(e) => setOvForm({ ...ovForm, topCount: e.target.value ? Math.max(1, Math.min(50, Number(e.target.value))) : '' })}
                className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold" />
            </div>
            <div className="font-bold text-slate-700 mb-2">Show / Hide Parts for {ovPath}</div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {[
                ['showTop', 'Top Ranked'],
                ['showAbout', 'About'],
                ['showHighlights', 'Highlights'],
                ['showFaqs', 'FAQs'],
                ['showReviews', 'Reviews'],
                ['showFilters', 'Filters'],
              ].map(([k, lbl]) => (
                <label key={k} className="space-y-1">
                  <span className="block text-[10px] font-bold uppercase text-slate-500">{lbl}</span>
                  <select value={ovForm.visibility?.[k] || 'inherit'}
                    onChange={(e) => setOvForm({ ...ovForm, visibility: { ...ovForm.visibility, [k]: e.target.value } })}
                    className="w-full rounded border bg-white px-2 py-1">
                    <option value="inherit">Inherit</option>
                    <option value="show">Show</option>
                    <option value="hide">Hide</option>
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={deleteOverride}
              className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 cursor-pointer">
              Reset Override
            </button>
            <button type="button" disabled={busy} onClick={saveOverride}
              className="rounded-xl bg-[#4F1D85] px-5 py-2 text-xs font-bold text-white cursor-pointer">
              Save State/City Override
            </button>
          </div>
        </div>

        {/* CATEGORY NUMBERS, TAX, EMAIL & PALETTE */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">Category-wise Contact Numbers, Tax &amp; Email Settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['1. Boarding Schools Helpline (Listing, Profile & Footer)', 'boardingPhone'],
              ['2. Engineering Colleges Helpline (Listing, Profile & Footer)', 'engineeringPhone'],
              ['3. Management / MBA Helpline (Listing, Profile & Footer)', 'managementPhone'],
              ['Footer Admissions / Support Email', 'footerEmail'],
              ['Footer Domain Name', 'domainName'],
              ['From Email (Outgoing Sender)', 'fromEmail'],
              ['To Email (Admin Alerts: Registration & Edits)', 'toEmail'],
              ['Lead Email (Parent Enquiries & Leads)', 'leadEmail'],
              ['Website Base URL (Used in Email Links)', 'siteUrl'],
            ].map(([lbl, k]) => (
              <DefaultField
                key={k}
                label={lbl}
                value={catContacts[k]}
                defaultValue={(DEFAULT_CAT_CONTACTS as any)[k]}
                onChange={(v) => setCatContacts({ ...catContacts, [k]: v })}
              />
            ))}
            <DefaultField
              type="number"
              label="Tax / GST (%)"
              value={catContacts.gstPercent}
              defaultValue={DEFAULT_CAT_CONTACTS.gstPercent}
              onChange={(v) => setCatContacts({ ...catContacts, gstPercent: Number(v) })}
            />
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Website Colour Palette</h3>
                <p className="text-xs text-slate-500">Change live brand, navbar, footer, button &amp; background colours across ProEduServ.</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                {[
                  ['Royal Purple', DEFAULT_PALETTE],
                  ['Ocean Blue', { primary: '#0A5C91', secondary: '#0795DC', accent: '#EC0E58', navbarBg: '#FFFFFF', footerBg: '#0B2A47', buttonBg: '#0A5C91', buttonText: '#FFFFFF', pageBg: '#FFFFFF' }],
                  ['Emerald Academic', { primary: '#065F46', secondary: '#047857', accent: '#D97706', navbarBg: '#FFFFFF', footerBg: '#064E3B', buttonBg: '#065F46', buttonText: '#FFFFFF', pageBg: '#F8FAFC' }],
                ].map(([name, preset]: any) => (
                  <button key={name} type="button" onClick={() => setPalette(preset)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-bold hover:bg-slate-100">
                    {name}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              {[
                ['Primary Colour', 'primary'],
                ['Secondary Colour', 'secondary'],
                ['Accent Colour', 'accent'],
                ['Navbar Bg', 'navbarBg'],
                ['Footer Bg', 'footerBg'],
                ['Button Bg', 'buttonBg'],
                ['Button Text', 'buttonText'],
                ['Page Bg', 'pageBg'],
              ].map(([lbl, k]) => (
                <div key={k} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2">
                  <input type="color" value={palette[k]} onChange={(e) => setPalette({ ...palette, [k]: e.target.value })}
                    className="h-8 w-8 rounded border cursor-pointer" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase text-slate-500">{lbl}</div>
                    <input className="w-full text-xs font-mono outline-none" value={palette[k]}
                      onChange={(e) => setPalette({ ...palette, [k]: e.target.value })} />
                    <div className="text-[10px] text-slate-400">Default: {(DEFAULT_PALETTE as any)[k]}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <button type="button" disabled={busy} onClick={saveOneShot}
              className="rounded-xl bg-[#4F1D85] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90">
              {busy ? 'Saving...' : 'Save One-Shot SEO & Category Settings'}
            </button>
          </div>
        </div>

        {/* VIEW COUNT SETTINGS */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">View Count Settings (IP Daily Limit)</h2>
              <p className="text-xs text-slate-500">Control how many times per day a single IP increments views on institution &amp; blog pages (1 – 1000).</p>
            </div>
            <button type="button" disabled={busy} onClick={saveViewCountSettings}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer">
              Save View Count Settings
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 items-start">
            <DefaultField
              type="number"
              label="Daily Per-IP View Limit (1–1000)"
              value={viewLimit}
              defaultValue={5}
              onChange={(v) => setViewLimit(Number(v) || 5)}
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <div><strong>Last Updated:</strong> {viewMeta.updated_at ? new Date(viewMeta.updated_at).toLocaleString() : 'Default (not yet saved)'}</div>
              {viewMeta.updated_by && <div><strong>Updated By:</strong> {viewMeta.updated_by}</div>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // EMAIL TEMPLATES + BROADCAST
  const rawActiveTpl = templates[activeTplKey] || { name: activeTplKey, subject: '', bodyHtml: '' };
  const activeTpl = { ...rawActiveTpl, bodyHtml: rawActiveTpl.bodyHtml || rawActiveTpl.body || '' };
  const rawBcTpl = bcTplKey ? templates[bcTplKey] : null;
  const bcTpl = rawBcTpl ? { ...rawBcTpl, bodyHtml: rawBcTpl.bodyHtml || rawBcTpl.body || '' } : null;
  const buildEmailPreviewDoc = (rawHtml: string) => {
    const filled = String(rawHtml || '')
      .replace(/\{\{?name\}?\}/g, 'Rajesh Sharma')
      .replace(/\{\{?institution\}?\}/g, 'St. Xavier Public School')
      .replace(/\{\{?school_name\}?\}/g, 'St. Xavier Public School')
      .replace(/\{\{?city\}?\}/g, 'Pune');
    if (/<!doctype|<html/i.test(filled)) return filled;
    return `<!DOCTYPE html><html><body style="margin:0;padding:18px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:14px;line-height:1.6;color:#1e293b;background:#ffffff;">${filled}</body></html>`;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Email Templates (Rich Word Editor)</h2>
            <p className="text-xs text-slate-500">Edit automated notifications for Registration, Approval, Rejection, Plan Purchase &amp; Enquiries.</p>
          </div>
          <button type="button" disabled={busy} onClick={saveTemplates}
            className="rounded-xl bg-[#4F1D85] px-4 py-2 text-xs font-bold text-white">
            Save All Email Templates
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-purple-200 bg-purple-50/60 p-3.5">
          <label className="block text-xs font-bold uppercase text-[#4F1D85] mb-1.5">
            Email Header Logo (Displayed in all outgoing email templates instead of plain text)
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              placeholder="Upload logo image or paste https://... logo URL"
              value={emailLogoUrl}
              onChange={(e) => setEmailLogoUrl(e.target.value)}
            />
            <label className="cursor-pointer rounded-lg border border-[#4F1D85] bg-white px-3 py-2 text-xs font-bold text-[#4F1D85] hover:bg-purple-50">
              {logoUploading ? 'Uploading...' : 'Upload Logo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setLogoUploading(true);
                  try {
                    const fd = new FormData();
                    fd.append('file', f);
                    const token = typeof window !== 'undefined' ? (localStorage.getItem('superadmin_token') || localStorage.getItem('token') || '') : '';
                    const r = await fetch(`${API_URL}/portal/school/upload`, {
                      method: 'POST',
                      headers: token ? { Authorization: `Bearer ${token}` } : {},
                      body: fd,
                    });
                    const j = await r.json();
                    const url = j?.url || j?.file_url || '';
                    if (url) {
                      setEmailLogoUrl(url);
                      await api.post('/superadmin/email-templates/', { templates, emailLogoUrl: url });
                      onNotify('Email header logo uploaded and saved!');
                    } else {
                      onNotify(j?.error || 'Could not upload logo. You can also paste an image URL.');
                    }
                  } catch {
                    onNotify('Upload failed — you can also paste an https:// logo URL.');
                  } finally {
                    setLogoUploading(false);
                  }
                }}
              />
            </label>
            {emailLogoUrl && /^(https?:\/\/|\/)/i.test(emailLogoUrl.trim()) && (
              <img src={emailLogoUrl.trim()} alt="Email Logo Preview" className="h-9 rounded-md border border-slate-300 bg-white px-2 py-1 object-contain" />
            )}
          </div>
          <div className="mt-3 pt-3 border-t border-purple-200/70 grid gap-2 sm:grid-cols-4">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#4F1D85] mb-1">Website Base URL (Email Links)</label>
              <input className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" value={emailSiteUrl} onChange={(e) => setEmailSiteUrl(e.target.value)} placeholder="https://pro-edu-serv-one.vercel.app" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#4F1D85] mb-1">From Email (Sender Domain)</label>
              <input className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" value={tplFromEmail} onChange={(e) => setTplFromEmail(e.target.value)} placeholder="noreply@yourdomain.com" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#4F1D85] mb-1">To Email (Admin Alerts)</label>
              <input className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" value={tplToEmail} onChange={(e) => setTplToEmail(e.target.value)} placeholder="admin@yourdomain.com" />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#4F1D85] mb-1">Lead Email (Enquiries)</label>
              <input className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs" value={tplLeadEmail} onChange={(e) => setTplLeadEmail(e.target.value)} placeholder="leads@yourdomain.com" />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {Object.keys(templates).map((k) => (
            <button key={k} type="button" onClick={() => setActiveTplKey(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold border ${activeTplKey === k ? 'bg-[#4F1D85] text-white border-[#4F1D85]' : 'bg-white text-slate-700 border-slate-300'}`}>
              {templates[k]?.name || k}
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Subject</label>
              <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={activeTpl.subject || ''}
                onChange={(e) => setTemplates({ ...templates, [activeTplKey]: { ...activeTpl, subject: e.target.value } })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Email Body</label>
              <RichTextEditor value={activeTpl.bodyHtml || ''}
                onChange={(v) => setTemplates({ ...templates, [activeTplKey]: { ...activeTpl, bodyHtml: v, body: v } })} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] font-bold uppercase text-slate-500 mb-2">Live Email Preview</div>
            <div className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">
              Subject: {activeTpl.subject || '(No subject)'}
            </div>
            <div className="prose prose-sm max-w-none bg-white rounded-lg p-4 border border-slate-200">
              {emailLogoUrl && /^(https?:\/\/|\/)/i.test(emailLogoUrl.trim()) && (
                <div className="mb-3 rounded-lg bg-gradient-to-r from-[#2d0a4e] to-[#6b21a8] p-3">
                  <img src={emailLogoUrl.trim()} alt="Email Header Logo" className="h-10 rounded bg-white/95 px-2 py-1 object-contain" />
                </div>
              )}
              {/<!doctype|<html/i.test(activeTpl.bodyHtml || '') ? (
                <iframe
                  title="Live Email Template Preview"
                  srcDoc={buildEmailPreviewDoc(activeTpl.bodyHtml || '')}
                  sandbox="allow-same-origin"
                  className="w-full h-[460px] rounded-lg border border-slate-200 bg-[#f5f0fb]"
                />
              ) : (
                <div dangerouslySetInnerHTML={{ __html: activeTpl.bodyHtml || '' }} />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900">Broadcast Promotion Emails</h2>
        <p className="text-xs text-slate-500 mt-1">Select a template first, filter by Owner / Parent / State / City, and send.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Audience</label>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={bcSegment} onChange={(e) => setBcSegment(e.target.value as any)}>
              <option value="all">Both (Owners &amp; Parents)</option>
              <option value="owners">School / College Owners</option>
              <option value="parents">Parents &amp; Students</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">State Filter (Optional)</label>
            <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g. Maharashtra" value={bcState} onChange={(e) => setBcState(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">City Filter (Optional)</label>
            <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g. Pune" value={bcCity} onChange={(e) => setBcCity(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Select Template *</label>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={bcTplKey} onChange={(e) => setBcTplKey(e.target.value)}>
              <option value="">-- Choose template --</option>
              {Object.keys(templates).map((k) => (
                <option key={k} value={k}>{templates[k]?.name || k}</option>
              ))}
            </select>
          </div>
        </div>
        {bcTpl && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] font-bold uppercase text-slate-500 mb-1">Broadcast Subject Preview</div>
            <div className="text-sm font-bold text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 mb-3">
              {String(bcTpl.subject || '(No subject)').replace(/\{\{?name\}?\}/g, 'Rajesh Sharma').replace(/\{\{?institution\}?\}/g, 'St. Xavier Public School')}
            </div>
            <div className="text-[11px] font-bold uppercase text-slate-500 mb-1.5">Live Broadcast Email Preview</div>
            <iframe
              title="Broadcast Email Preview"
              srcDoc={buildEmailPreviewDoc(bcTpl.bodyHtml || '')}
              sandbox="allow-same-origin"
              className="w-full h-[440px] rounded-lg border border-slate-200 bg-[#f5f0fb]"
            />
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <button type="button" disabled={busy || !bcTplKey} onClick={sendBroadcast}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 cursor-pointer">
            {busy ? 'Sending...' : 'Send Broadcast Email'}
          </button>
        </div>
      </div>
    </div>
  );
};
