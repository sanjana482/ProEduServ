'use client';

import React, { useEffect, useState } from 'react';
import { aqApi as api } from '../../lib/aqApi';
import { RichTextEditor } from './RichTextEditor';

export const OneShotAndCommStudio: React.FC<{
  mode: 'one-shot-seo' | 'email-broadcast';
  onNotify: (msg: string) => void;
}> = ({ mode, onNotify }) => {
  const [busy, setBusy] = useState(false);

  // One-Shot SEO + Category Numbers + Basic Settings
  const [seoTpl, setSeoTpl] = useState({
    listingTitleTemplate: 'Best {category} in {location} {year} | ProEduServ',
    listingDescTemplate: 'Compare {count}+ verified {category} in {location} by fees, rankings, placements and reviews.',
    institutionTitleTemplate: '{name}, {city} – Fees, Courses, Admissions {year}',
    institutionDescTemplate: '{name} in {city}: check fee structure, courses, cutoffs, placements and reviews on ProEduServ.',
  });
  const [catContacts, setCatContacts] = useState({
    engineeringPhone: '+91 91723 93083',
    managementPhone: '+91 91723 93083',
    medicalPhone: '+91 91723 93083',
    boardingPhone: '+91 91723 93083',
    dayPhone: '+91 91723 93083',
    playPhone: '+91 91723 93083',
    listingCallNumber: '+91 91723 93083',
    listingWhatsappNumber: '9172393083',
    domainName: 'ProEduServ',
    gstPercent: 18,
    toEmail: 'hello@proeduserv.in',
    fromEmail: 'noreply@proeduserv.in',
    leadEmail: 'leads@proeduserv.in',
  });

  const [palette, setPalette] = useState({
    primary: '#4F1D85',
    secondary: '#0A5C91',
    accent: '#EC0E58',
    navbarBg: '#FFFFFF',
    footerBg: '#0B2A47',
    buttonBg: '#4F1D85',
    buttonText: '#FFFFFF',
    pageBg: '#FFFFFF',
  });

  // Email Templates + Broadcast
  const [templates, setTemplates] = useState<Record<string, any>>({});
  const [activeTplKey, setActiveTplKey] = useState('institution_registration');
  const [bcSegment, setBcSegment] = useState<'all' | 'owners' | 'parents'>('all');
  const [bcState, setBcState] = useState('');
  const [bcCity, setBcCity] = useState('');
  const [bcTplKey, setBcTplKey] = useState('');

  useEffect(() => {
    api.get('/superadmin/site-config/').then((res: any) => {
      if (res?.one_shot_seo) setSeoTpl((p) => ({ ...p, ...res.one_shot_seo }));
      if (res?.category_contacts) setCatContacts((p) => ({ ...p, ...res.category_contacts }));
      if (res?.color_palette) setPalette((p) => ({ ...p, ...res.color_palette }));
    }).catch(() => {});
    api.get('/superadmin/email-templates/').then((res: any) => {
      if (res?.templates) {
        setTemplates(res.templates);
        const ks = Object.keys(res.templates);
        if (ks.length > 0 && !res.templates[activeTplKey]) setActiveTplKey(ks[0]);
      }
    }).catch(() => {});
  }, []);

  const saveOneShot = async () => {
    setBusy(true);
    try {
      await api.post('/superadmin/site-config/', { key: 'one_shot_seo', value: seoTpl });
      await api.post('/superadmin/site-config/', { key: 'category_contacts', value: catContacts });
      await api.post('/superadmin/site-config/', { key: 'color_palette', value: palette });
      onNotify('One-Shot SEO, Category Helplines & Website Colour Palette saved!');
    } catch (e: any) {
      onNotify(e?.message || 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  const saveTemplates = async () => {
    setBusy(true);
    try {
      await api.post('/superadmin/email-templates/', { templates });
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
      onNotify(`Broadcast sent to ${res?.sent ?? 0} recipients!`);
    } catch (e: any) {
      onNotify(e?.message || 'Broadcast failed');
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'one-shot-seo') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">One-Shot Default SEO Templates</h2>
          <p className="text-xs text-slate-500 mt-1">Change once to apply across all listing and institution pages without custom overrides.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Listing SEO Title Template</label>
              <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={seoTpl.listingTitleTemplate}
                onChange={(e) => setSeoTpl({ ...seoTpl, listingTitleTemplate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Institution SEO Title Template</label>
              <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={seoTpl.institutionTitleTemplate}
                onChange={(e) => setSeoTpl({ ...seoTpl, institutionTitleTemplate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Listing Meta Description Template</label>
              <textarea rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={seoTpl.listingDescTemplate}
                onChange={(e) => setSeoTpl({ ...seoTpl, listingDescTemplate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Institution Meta Description Template</label>
              <textarea rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={seoTpl.institutionDescTemplate}
                onChange={(e) => setSeoTpl({ ...seoTpl, institutionDescTemplate: e.target.value })} />
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] font-bold uppercase text-slate-500 mb-1">Live Google Search Preview (One-Shot)</div>
            <div className="text-base font-bold text-blue-800">
              {seoTpl.listingTitleTemplate.replace('{category}', 'Engineering Colleges').replace('{location}', 'Maharashtra').replace('{year}', '2027-28')}
            </div>
            <div className="text-xs text-emerald-700">https://proeduserv.in/engineering-colleges/maharashtra</div>
            <div className="text-xs text-slate-600 mt-1">
              {seoTpl.listingDescTemplate.replace('{category}', 'Engineering Colleges').replace('{location}', 'Maharashtra').replace('{count}', '450')}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900">Category-wise Contact Numbers, Tax &amp; Email Settings</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Engineering Helpline', 'engineeringPhone'],
              ['Management Helpline', 'managementPhone'],
              ['Medical Helpline', 'medicalPhone'],
              ['Boarding School Helpline', 'boardingPhone'],
              ['Day School Helpline', 'dayPhone'],
              ['Play School Helpline', 'playPhone'],
              ['Listing Page Call Number', 'listingCallNumber'],
              ['Listing Page WhatsApp', 'listingWhatsappNumber'],
              ['Footer Domain Name', 'domainName'],
              ['From Email', 'fromEmail'],
              ['To Email', 'toEmail'],
              ['Lead Email', 'leadEmail'],
            ].map(([lbl, k]) => (
              <div key={k}>
                <label className="block text-xs font-bold uppercase text-slate-600 mb-1">{lbl}</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={(catContacts as any)[k] || ''}
                  onChange={(e) => setCatContacts({ ...catContacts, [k]: e.target.value })} />
              </div>
            ))}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Tax / GST (%)</label>
              <input type="number" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={catContacts.gstPercent}
                onChange={(e) => setCatContacts({ ...catContacts, gstPercent: Number(e.target.value) })} />
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Website Colour Palette</h3>
                <p className="text-xs text-slate-500">Change live brand, navbar, footer, button &amp; background colours across ProEduServ.</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                {[
                  ['Royal Purple', { primary: '#4F1D85', secondary: '#0A5C91', accent: '#EC0E58', navbarBg: '#FFFFFF', footerBg: '#0B2A47', buttonBg: '#4F1D85', buttonText: '#FFFFFF', pageBg: '#FFFFFF' }],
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
                  <input type="color" value={(palette as any)[k]} onChange={(e) => setPalette({ ...palette, [k]: e.target.value })}
                    className="h-8 w-8 rounded border cursor-pointer" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase text-slate-500">{lbl}</div>
                    <input className="w-full text-xs font-mono outline-none" value={(palette as any)[k]}
                      onChange={(e) => setPalette({ ...palette, [k]: e.target.value })} />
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
      </div>
    );
  }

  const cur = templates[activeTplKey] || {};
  const bcTpl = bcTplKey ? templates[bcTplKey] : null;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Email Templates (Rich Text Editor + Preview)</h2>
            <p className="text-xs text-slate-500">Registration, Approval, Rejection, Plan Purchase, Enquiry &amp; Broadcast Promo templates.</p>
          </div>
          <button type="button" onClick={() => {
            const k = prompt('New template key:')?.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
            if (!k || templates[k]) return;
            setTemplates((p) => ({ ...p, [k]: { name: k, event: 'Custom', recipient: 'All', subject: '', body: '<p></p>', enabled: true } }));
            setActiveTplKey(k);
          }} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold">+ Add Template</button>
        </div>

        <div className="grid gap-4 md:grid-cols-[240px_1fr]">
          <div className="space-y-1.5">
            {Object.keys(templates).map((k) => (
              <button key={k} type="button" onClick={() => setActiveTplKey(k)}
                className={`w-full text-left rounded-lg px-3 py-2 text-xs font-bold border ${activeTplKey === k ? 'bg-purple-50 border-purple-300 text-purple-900' : 'bg-white border-slate-200 text-slate-700'}`}>
                <div>{templates[k]?.name || k}</div>
                <div className="text-[10px] font-normal text-slate-500">{templates[k]?.recipient}</div>
              </button>
            ))}
          </div>
          <div className="space-y-3">
            <input className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold" placeholder="Subject" value={cur.subject || ''}
              onChange={(e) => setTemplates((p) => ({ ...p, [activeTplKey]: { ...cur, subject: e.target.value } }))} />
            <RichTextEditor value={cur.body || ''} onChange={(val: string) => setTemplates((p) => ({ ...p, [activeTplKey]: { ...cur, body: val } }))} />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-bold uppercase text-slate-500 mb-1">Live Email Preview</div>
              <div className="text-xs font-bold text-slate-800 mb-2">Subject: {(cur.subject || '').replace('{name}', 'Rajesh')}</div>
              <div className="rounded-lg bg-white p-3 text-xs border border-slate-200" dangerouslySetInnerHTML={{ __html: (cur.body || '').replace(/\{name\}/g, 'Rajesh') }} />
            </div>
            <div className="flex justify-end">
              <button type="button" disabled={busy} onClick={saveTemplates} className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white">
                {busy ? 'Saving...' : 'Save Email Templates'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900">Broadcast (Promotion Emails)</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Audience</label>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={bcSegment} onChange={(e) => setBcSegment(e.target.value as any)}>
              <option value="all">Both (Owners + Parents/Students)</option>
              <option value="owners">Institution Owners Only</option>
              <option value="parents">Parents / Students Only</option>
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
            <label className="block text-xs font-bold uppercase text-slate-600 mb-1">Select Template (Required)</label>
            <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={bcTplKey} onChange={(e) => setBcTplKey(e.target.value)}>
              <option value="">-- Choose Template --</option>
              {Object.keys(templates).map((k) => <option key={k} value={k}>{templates[k]?.name || k}</option>)}
            </select>
          </div>
        </div>
        {bcTpl && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <strong>Preview:</strong> {bcTpl.subject}
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <button type="button" disabled={busy || !bcTplKey} onClick={sendBroadcast}
            className="rounded-xl bg-[#EC0E58] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {busy ? 'Sending...' : 'Send Broadcast'}
          </button>
        </div>
      </div>
    </div>
  );
};
