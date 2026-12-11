'use client';
import React, { useState } from 'react';
import { aqApi as api } from '../../lib/aqApi';

interface FieldSpec {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'textarea' | 'select';
  options?: string[];
  placeholder?: string;
}

const ChildRepeater: React.FC<{
  title: string;
  endpoint: string;
  fkField: 'college' | 'school';
  parentId: number;
  rows: any[];
  fields: FieldSpec[];
  onRefresh: () => Promise<void>;
}> = ({ title, endpoint, fkField, parentId, rows, fields, onRefresh }) => {
  const emptyDraft = fields.reduce((acc, f) => ({ ...acc, [f.key]: '' }), {} as Record<string, any>);
  const [draft, setDraft] = useState<Record<string, any>>(emptyDraft);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const startEdit = (row: any) => {
    const next: Record<string, any> = {};
    for (const f of fields) {
      const val = row[f.key];
      if (Array.isArray(val)) {
        next[f.key] = val.join(', ');
      } else {
        next[f.key] = val ?? '';
      }
    }
    setDraft(next);
    setEditingId(row.id);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(emptyDraft);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, any> = { [fkField]: parentId };
      for (const f of fields) {
        const val = draft[f.key];
        if (val !== '' && val !== undefined && val !== null) {
          if (f.key === 'exams_accepted') {
            payload[f.key] = String(val).split(',').map((s) => s.trim()).filter(Boolean);
          } else {
            payload[f.key] = f.type === 'number' ? Number(val) : val;
          }
        }
      }
      if (editingId !== null) {
        await api.patch(`${endpoint}${editingId}/`, payload);
        setEditingId(null);
      } else {
        await api.post(endpoint, payload);
      }
      setDraft(emptyDraft);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.delete(`${endpoint}${id}/`);
    if (editingId === id) cancelEdit();
    await onRefresh();
  };

  return (
    <div className="bg-white shadow-sm border border-primary-container/15 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-primary">
          {title} ({rows.length})
        </h4>
        {editingId !== null && (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-medium">
            Editing Row #{editingId}
          </span>
        )}
      </div>

      {rows.length > 0 && (
        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-100 rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-primary-container/15">
              <tr>
                {fields.slice(0, 6).map((f) => (
                  <th key={f.key} className="py-2 px-2.5 whitespace-nowrap">{f.label}</th>
                ))}
                <th className="py-2 px-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r) => (
                <tr key={r.id} className={editingId === r.id ? 'bg-surface-container-low/70' : 'hover:bg-slate-50/70'}>
                  {fields.slice(0, 6).map((f) => (
                    <td key={f.key} className="py-1.5 px-2.5 text-slate-900 max-w-[200px] truncate">
                      {Array.isArray(r[f.key]) ? r[f.key].join(', ') : String(r[f.key] ?? '—')}
                    </td>
                  ))}
                  <td className="py-1.5 px-2.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      className="text-primary hover:underline font-medium"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="text-red-600 hover:underline font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
        {fields.map((f) =>
          f.type === 'select' ? (
            <select
              key={f.key}
              value={draft[f.key]}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value="">{f.label}</option>
              {(f.options || []).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : f.type === 'textarea' ? (
            <textarea
              key={f.key}
              placeholder={f.placeholder || f.label}
              value={draft[f.key]}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 h-10"
            />
          ) : (
            <input
              key={f.key}
              type={f.type || 'text'}
              placeholder={f.placeholder || f.label}
              value={draft[f.key]}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
            />
          )
        )}
        <div className="flex items-center gap-2">
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs py-1.5 px-3 w-fit">
            {saving ? 'Saving...' : editingId !== null ? 'Save Changes' : '+ Add Row'}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={cancelEdit}
              className="px-3 py-1.5 rounded-lg text-xs border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export const InstitutionRepeaterEditor: React.FC<{
  kind: 'college' | 'boarding_school';
  item: any;
  onChange: (updated: any) => void;
  onRefresh: () => Promise<void>;
  onSaveBasic: (e: React.FormEvent) => Promise<void>;
  onClose: () => void;
}> = ({ kind, item, onChange, onRefresh, onSaveBasic, onClose }) => {
  const [tab, setTab] = useState<string>('basic');

  const extractDegreeKey = (rawLabel: string) => {
    const s = String(rawLabel || '').trim();
    if (!s) return 'Other Programmes';
    const upper = s.toUpperCase();
    if (/^B\.?\s*TECH\b|^BACHELOR OF TECHNOLOGY/.test(upper)) return 'B.Tech';
    if (/^M\.?\s*TECH\b|^MASTER OF TECHNOLOGY/.test(upper)) return 'M.Tech';
    if (/^BBA\b/.test(upper)) return 'BBA';
    if (/^MBA\b|^PGDM\b/.test(upper)) return 'MBA / PGDM';
    if (/^PGPBA\b/.test(upper)) return 'PGPBA';
    if (/^PGPEM\b/.test(upper)) return 'PGPEM';
    if (/^PGPEX\b/.test(upper)) return 'PGPEX';
    if (/^EPGP\b/.test(upper)) return 'EPGP';
    if (/^PGP\b/.test(upper)) return 'PGP';
    if (/^PH\.?\s*D\b|^DOCTOR OF PHILOSOPHY/.test(upper)) return 'Ph.D';
    return s.split(/[(:–-]/)[0].trim() || s;
  };

  const inr = (v: any) => (v !== null && v !== undefined && v !== '' ? `₹${Number(v).toLocaleString('en-IN')}` : '—');

  const collegeTabs = [
    ['basic', '1. Basic & Location'],
    ['highlights', '2. Highlights'],
    ['courses', '3. Courses'],
    ['fees', '4. Fees'],
    ['exams-dates', '5. Exams & Dates'],
    ['cutoffs', '6. Cutoffs'],
    ['placements', '7. Placements & Recruiters'],
    ['rankings', '8. Rankings, Scholarships & FAQs'],
    ['campus', '9. Facilities, Contacts & Media'],
    ['seo', '10. Workflow & SEO'],
    ['show-data', 'Show Data (Tables)'],
  ];

  const schoolTabs = [
    ['basic', '1. Basic & Curriculum'],
    ['fees', '2. Fees'],
    ['campus', '3. Facilities & Contacts'],
    ['rankings', '4. Socials, FAQs & Images'],
    ['seo', '5. Workflow & SEO'],
    ['show-data', 'Show Data (Tables)'],
  ];

  const tabs = kind === 'college' ? collegeTabs : schoolTabs;
  const previewUrl = `/${kind === 'college' ? 'college' : 'boarding-school'}/${item.slug}`;

  return (
    <div className="bg-white border border-primary-container/30 rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <span className="text-xs text-primary uppercase">
            {kind === 'college' ? 'College 10-Tab Editor' : 'Boarding School Editor'}
          </span>
          <h3 className="text-xl font-semibold text-slate-900">{item.name}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab(tab === 'show-data' ? 'fees' : 'show-data')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
              tab === 'show-data'
                ? 'bg-primary border-primary-container text-white'
                : 'bg-surface-container-low border-primary-container/20 text-primary hover:bg-surface-container'
            }`}
          >
            {tab === 'show-data' ? 'Back to Editor' : 'Show Data (Tables)'}
          </button>
          <a href={previewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs py-1.5 px-3">
            Preview Public Profile ↗
          </a>
          <button
            type="button"
            onClick={async () => {
              await api.patch(`/${kind === 'college' ? 'colleges' : 'boarding-schools'}/${item.id}/`, { status: 'archived' });
              await onRefresh();
            }}
            className="px-3 py-1.5 rounded-lg text-xs bg-amber-50 border border-amber-200 text-amber-700"
          >
            Archive
          </button>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs bg-red-50 border border-red-200 text-red-700">
            Close
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              tab === id ? 'bg-primary text-white' : 'bg-white shadow-sm border border-primary-container/15 text-slate-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'basic' && (
        <form onSubmit={onSaveBasic} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {kind === 'college' ? (
            <div className="md:col-span-3 flex flex-wrap items-center gap-4 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <span className="text-xs text-primary font-semibold uppercase">Sections *:</span>
              {['engineering', 'management'].map((sec) => {
                const checked = (item.sections || []).includes(sec);
                return (
                  <label key={sec} className="flex items-center gap-1.5 capitalize cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const prev = Array.isArray(item.sections) ? item.sections : [];
                        const next = e.target.checked ? [...new Set([...prev, sec])] : prev.filter((x: string) => x !== sec);
                        onChange({ ...item, sections: next });
                      }}
                    />
                    {sec}
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="md:col-span-3 flex flex-wrap items-center gap-4 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <span className="text-xs text-primary font-semibold uppercase">Boards:</span>
              {['CBSE', 'ICSE', 'ISC', 'IB', 'IGCSE', 'State Board'].map((brd) => {
                const checked = (item.boards || []).includes(brd);
                return (
                  <label key={brd} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const prev = Array.isArray(item.boards) ? item.boards : [];
                        const next = e.target.checked ? [...new Set([...prev, brd])] : prev.filter((x: string) => x !== brd);
                        onChange({ ...item, boards: next });
                      }}
                    />
                    {brd}
                  </label>
                );
              })}
            </div>
          )}

          <input value={item.name || ''} onChange={(e) => onChange({ ...item, name: e.target.value })} placeholder="Name *" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.popular_name || ''} onChange={(e) => onChange({ ...item, popular_name: e.target.value })} placeholder="Popular Name" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.slug || ''} onChange={(e) => onChange({ ...item, slug: e.target.value })} placeholder="URL Slug *" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.canonical_key || ''} onChange={(e) => onChange({ ...item, canonical_key: e.target.value })} placeholder="Canonical Key *" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.country || 'India'} onChange={(e) => onChange({ ...item, country: e.target.value })} placeholder="Country *" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.state || ''} onChange={(e) => onChange({ ...item, state: e.target.value })} placeholder="State *" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.city || ''} onChange={(e) => onChange({ ...item, city: e.target.value })} placeholder="City *" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.locality || ''} onChange={(e) => onChange({ ...item, locality: e.target.value })} placeholder="Locality" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.pincode || ''} onChange={(e) => onChange({ ...item, pincode: e.target.value })} placeholder="Pincode (6 digits)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.address || ''} onChange={(e) => onChange({ ...item, address: e.target.value })} placeholder="Full Street Address" className="md:col-span-3 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.latitude || ''} onChange={(e) => onChange({ ...item, latitude: e.target.value })} placeholder="Latitude" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.longitude || ''} onChange={(e) => onChange({ ...item, longitude: e.target.value })} placeholder="Longitude" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.website || ''} onChange={(e) => onChange({ ...item, website: e.target.value })} placeholder="Official Website" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.phone || ''} onChange={(e) => onChange({ ...item, phone: e.target.value })} placeholder="Phone" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.email || ''} onChange={(e) => onChange({ ...item, email: e.target.value })} placeholder="Email" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.ownership || ''} onChange={(e) => onChange({ ...item, ownership: e.target.value })} placeholder="Ownership (Government / Private)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.established_year || ''} onChange={(e) => onChange({ ...item, established_year: e.target.value })} placeholder="Established Year" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          {kind === 'college' ? (
            <>
              <input value={item.institution_type || ''} onChange={(e) => onChange({ ...item, institution_type: e.target.value })} placeholder="Institution Type" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.affiliation || ''} onChange={(e) => onChange({ ...item, affiliation: e.target.value })} placeholder="Affiliation" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input
                value={Array.isArray(item.streams) ? item.streams.join(', ') : item.streams || ''}
                onChange={(e) => onChange({ ...item, streams: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                placeholder="Streams (Engineering, Management)"
                className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                value={Array.isArray(item.accreditation) ? item.accreditation.join(', ') : item.accreditation || ''}
                onChange={(e) => onChange({ ...item, accreditation: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                placeholder="Accreditation (NAAC A+, NBA, AICTE)"
                className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                value={Array.isArray(item.specialties) ? item.specialties.join(', ') : item.specialties || ''}
                onChange={(e) => onChange({ ...item, specialties: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                placeholder="Specialties (AI & ML, Finance)"
                className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </>
          ) : (
            <>
              <input
                value={Array.isArray(item.boards) ? item.boards.join(', ') : item.boards || ''}
                onChange={(e) => onChange({ ...item, boards: e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean) })}
                placeholder="Boards (CBSE, ICSE, IB)"
                className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <input value={item.boarding_type || ''} onChange={(e) => onChange({ ...item, boarding_type: e.target.value })} placeholder="Boarding Type (Full Residential / Day Boarding)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.gender_type || ''} onChange={(e) => onChange({ ...item, gender_type: e.target.value })} placeholder="Gender Type (Co-ed / Boys / Girls)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.grades_offered || ''} onChange={(e) => onChange({ ...item, grades_offered: e.target.value })} placeholder="Grades Offered (Class 1 - Class 12)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.min_grade || ''} onChange={(e) => onChange({ ...item, min_grade: e.target.value })} placeholder="Min Grade" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.max_grade || ''} onChange={(e) => onChange({ ...item, max_grade: e.target.value })} placeholder="Max Grade" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.medium_of_instruction || 'English'} onChange={(e) => onChange({ ...item, medium_of_instruction: e.target.value })} placeholder="Medium of Instruction" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.campus_area_acres || ''} onChange={(e) => onChange({ ...item, campus_area_acres: e.target.value })} placeholder="Campus Area (Acres)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.student_teacher_ratio || ''} onChange={(e) => onChange({ ...item, student_teacher_ratio: e.target.value })} placeholder="Student-Teacher Ratio (e.g. 12:1)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.total_students || ''} onChange={(e) => onChange({ ...item, total_students: e.target.value })} placeholder="Total Students" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.annual_fee_min_inr || ''} onChange={(e) => onChange({ ...item, annual_fee_min_inr: e.target.value })} placeholder="Annual Fee Min (INR)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.annual_fee_max_inr || ''} onChange={(e) => onChange({ ...item, annual_fee_max_inr: e.target.value })} placeholder="Annual Fee Max (INR)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={item.admission_fee_inr || ''} onChange={(e) => onChange({ ...item, admission_fee_inr: e.target.value })} placeholder="Admission Fee (INR)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </>
          )}
          <input value={item.logo_url || ''} onChange={(e) => onChange({ ...item, logo_url: e.target.value })} placeholder="Logo URL" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <input value={item.cover_image_url || ''} onChange={(e) => onChange({ ...item, cover_image_url: e.target.value })} placeholder="Cover Image URL" className="md:col-span-2 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-amber-900 mb-1">Extra reviews (Admin boost)</label>
              <input
                type="number"
                min={0}
                value={item.extra_reviews ?? 0}
                onChange={(e) => onChange({ ...item, extra_reviews: Number(e.target.value) || 0 })}
                placeholder="e.g. 50"
                className="w-full bg-white shadow-sm border border-amber-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-amber-900 mb-1">Manual rating (Admin, 0–5, blank = auto)</label>
              <input
                type="number"
                min={0}
                max={5}
                step="0.1"
                value={item.manual_rating ?? ''}
                onChange={(e) => onChange({ ...item, manual_rating: e.target.value === '' ? null : Number(e.target.value) })}
                placeholder={`Default: ${item.rating ?? 4.5}`}
                className="w-full bg-white shadow-sm border border-amber-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-amber-900 mb-1">Extra views (Admin boost)</label>
              <input
                type="number"
                min={0}
                value={item.extra_views ?? 0}
                onChange={(e) => onChange({ ...item, extra_views: Number(e.target.value) || 0 })}
                placeholder="e.g. 1200"
                className="w-full bg-white shadow-sm border border-amber-300 rounded-lg px-3 py-2 text-sm"
              />
              <p className="text-[11px] text-amber-800 mt-1">
                Real views: {Number(item.view_count ?? 0).toLocaleString('en-IN')} · Shown to public: {(Number(item.view_count ?? 0) + Number(item.extra_views ?? 0)).toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <textarea value={item.description || ''} onChange={(e) => onChange({ ...item, description: e.target.value })} placeholder="Overview Description *" className="md:col-span-3 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm h-20" />
          {kind === 'college' && (
            <textarea value={item.campus_description || ''} onChange={(e) => onChange({ ...item, campus_description: e.target.value })} placeholder="Campus Description" className="md:col-span-3 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm h-16" />
          )}
          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-xs py-2.5 px-4 transition cursor-pointer">Save Basic Info</button>
          </div>
        </form>
      )}

      {tab === 'highlights' && kind === 'college' && (
        <ChildRepeater
          title="College Highlights"
          endpoint="/highlights/"
          fkField="college"
          parentId={item.id}
          rows={item.highlights || []}
          onRefresh={onRefresh}
          fields={[
            { key: 'label', label: 'Label (e.g. campus_size)' },
            { key: 'value', label: 'Value (e.g. 295 Acres)' },
          ]}
        />
      )}

      {tab === 'courses' && kind === 'college' && (
        <ChildRepeater
          title="Courses & Eligibility"
          endpoint="/courses/"
          fkField="college"
          parentId={item.id}
          rows={item.courses || []}
          onRefresh={onRefresh}
          fields={[
            { key: 'degree', label: 'Degree (B.Tech, MBA)' },
            { key: 'specialization', label: 'Specialization' },
            { key: 'display_name', label: 'Display Name' },
            { key: 'level', label: 'Level', type: 'select', options: ['UG', 'PG', 'PG Diploma', 'Integrated', 'Doctorate'] },
            { key: 'stream', label: 'Stream', type: 'select', options: ['Engineering', 'Management'] },
            { key: 'duration', label: 'Duration (e.g. 4 Years)' },
            { key: 'seats', label: 'Seats', type: 'number' },
            { key: 'exams_accepted', label: 'Exams Accepted (JEE Main, CAT)' },
            { key: 'fee_min_inr', label: 'Fee Min (INR)', type: 'number' },
            { key: 'fee_max_inr', label: 'Fee Max (INR)', type: 'number' },
            { key: 'fee_period', label: 'Fee Period', type: 'select', options: ['per_year', 'total', 'per_semester'] },
            { key: 'fee_raw_text', label: 'Fee Text (e.g. ₹1.31L/yr)' },
            { key: 'eligibility', label: 'Eligibility Criteria', type: 'textarea' },
          ]}
        />
      )}

      {tab === 'fees' && (
        <ChildRepeater
          title={kind === 'college' ? 'Complete Fee Structure' : 'Boarding School Fee Structure'}
          endpoint={kind === 'college' ? '/fees/' : '/boarding-school-fees/'}
          fkField={kind === 'college' ? 'college' : 'school'}
          parentId={item.id}
          rows={item.fees || []}
          onRefresh={onRefresh}
          fields={
            kind === 'college'
              ? [
                  { key: 'fee_type', label: 'Fee Type', type: 'select', options: ['tuition', 'hostel', 'mess', 'security_deposit', 'application', 'exam', 'registration', 'other'] },
                  { key: 'label', label: 'Label (e.g. B.Tech)' },
                  { key: 'category', label: 'Category (All, General)' },
                  { key: 'period', label: 'Period', type: 'select', options: ['per_year', 'total', 'per_semester', 'one_time', 'per_year_and_total'] },
                  { key: 'duration_years', label: 'Duration (Years)', type: 'number' },
                  { key: 'amount_min_inr', label: 'Amount Min (INR)', type: 'number' },
                  { key: 'amount_max_inr', label: 'Amount Max (INR)', type: 'number' },
                  { key: 'annual_fee_min_inr', label: 'Annual Fee Min (INR)', type: 'number' },
                  { key: 'annual_fee_max_inr', label: 'Annual Fee Max (INR)', type: 'number' },
                  { key: 'total_fee_min_inr', label: 'Total Fee Min (INR)', type: 'number' },
                  { key: 'total_fee_max_inr', label: 'Total Fee Max (INR)', type: 'number' },
                  { key: 'raw_text', label: 'Raw Fee Text' },
                ]
              : [
                  { key: 'fee_type', label: 'Fee Type', type: 'select', options: ['tuition', 'boarding', 'admission', 'caution_deposit'] },
                  { key: 'grade_group', label: 'Grade Group (Primary, Middle, Senior)' },
                  { key: 'boarding_type', label: 'Boarding Type' },
                  { key: 'period', label: 'Period', type: 'select', options: ['per_year', 'one_time'] },
                  { key: 'amount_min_inr', label: 'Amount Min (INR)', type: 'number' },
                  { key: 'amount_max_inr', label: 'Amount Max (INR)', type: 'number' },
                  { key: 'raw_text', label: 'Raw Fee Text' },
                ]
          }
        />
      )}

      {tab === 'exams-dates' && kind === 'college' && (
        <div className="space-y-4">
          <ChildRepeater
            title="Entrance Exams Accepted"
            endpoint="/entrance-exams/"
            fkField="college"
            parentId={item.id}
            rows={item.entrance_exams || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'exam', label: 'Exam (JEE Main, CAT)' },
              { key: 'event', label: 'Event (Exam Date)' },
              { key: 'date_text', label: 'Date Text (Jan 2026)' },
            ]}
          />
          <ChildRepeater
            title="Important Admission Dates"
            endpoint="/important-dates/"
            fkField="college"
            parentId={item.id}
            rows={item.important_dates || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'date_type', label: 'Date Type', type: 'select', options: ['admission', 'exam', 'entrance', 'other'] },
              { key: 'event', label: 'Event Name' },
              { key: 'date_text', label: 'Date Text' },
              { key: 'year', label: 'Year', type: 'number' },
              { key: 'course', label: 'Course' },
              { key: 'exam', label: 'Exam' },
              { key: 'status', label: 'Status', type: 'select', options: ['upcoming', 'ongoing', 'closed'] },
              { key: 'heading', label: 'Heading' },
            ]}
          />
        </div>
      )}

      {tab === 'cutoffs' && kind === 'college' && (
        <ChildRepeater
          title="Cutoffs"
          endpoint="/cutoffs/"
          fkField="college"
          parentId={item.id}
          rows={item.cutoffs || []}
          onRefresh={onRefresh}
          fields={[
            { key: 'exam', label: 'Exam (JEE Main, KCET, CAT)' },
            { key: 'year', label: 'Year', type: 'number' },
            { key: 'round', label: 'Round (Round 1)' },
            { key: 'course', label: 'Course' },
            { key: 'quota', label: 'Quota (AI, HS, OS)' },
            { key: 'category', label: 'Category (General, OBC-NCL, SC)' },
            { key: 'gender', label: 'Gender (Gender-Neutral, Female-only)' },
            { key: 'opening_rank', label: 'Opening Rank', type: 'number' },
            { key: 'closing_rank', label: 'Closing Rank / Score', type: 'number' },
            { key: 'metric_type', label: 'Metric Type', type: 'select', options: ['rank', 'percentile', 'marks'] },
            { key: 'metric_label', label: 'Metric Label' },
            { key: 'source_table', label: 'Source Table' },
          ]}
        />
      )}

      {tab === 'placements' && kind === 'college' && (
        <div className="space-y-4">
          <form onSubmit={onSaveBasic} className="bg-white shadow-sm border border-primary-container/15 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input value={item.highest_package_lpa || ''} onChange={(e) => onChange({ ...item, highest_package_lpa: e.target.value })} placeholder="Highest Package (LPA)" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.average_package_lpa || ''} onChange={(e) => onChange({ ...item, average_package_lpa: e.target.value })} placeholder="Average Package (LPA)" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.median_package_lpa || ''} onChange={(e) => onChange({ ...item, median_package_lpa: e.target.value })} placeholder="Median Package (LPA)" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.placement_percent || ''} onChange={(e) => onChange({ ...item, placement_percent: e.target.value })} placeholder="Placement %" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <div className="md:col-span-4 flex justify-end">
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs">Save KPI Summary</button>
            </div>
          </form>
          <ChildRepeater
            title="Year & Course-wise Placements"
            endpoint="/placements/"
            fkField="college"
            parentId={item.id}
            rows={item.placements || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'year', label: 'Year (2025)' },
              { key: 'course', label: 'Course (Overall)' },
              { key: 'highest_package_lpa', label: 'Highest LPA', type: 'number' },
              { key: 'average_package_lpa', label: 'Average LPA', type: 'number' },
              { key: 'median_package_lpa', label: 'Median LPA', type: 'number' },
              { key: 'placement_percent', label: 'Placed %', type: 'number' },
              { key: 'students_placed', label: 'Students Placed', type: 'number' },
              { key: 'recruiters_count', label: 'Recruiters Count', type: 'number' },
            ]}
          />
          <ChildRepeater
            title="Top Recruiters"
            endpoint="/recruiters/"
            fkField="college"
            parentId={item.id}
            rows={item.recruiters || []}
            onRefresh={onRefresh}
            fields={[{ key: 'company_name', label: 'Company Name (e.g. Google, Microsoft)' }]}
          />
        </div>
      )}

      {tab === 'rankings' && (
        <div className="space-y-4">
          {kind === 'college' ? (
            <>
              <ChildRepeater
                title="Rankings"
                endpoint="/rankings/"
                fkField="college"
                parentId={item.id}
                rows={item.rankings || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'agency', label: 'Agency (NIRF, IIRF)' },
                  { key: 'year', label: 'Year', type: 'number' },
                  { key: 'category', label: 'Category (Overall, Engineering)' },
                  { key: 'rank', label: 'Rank', type: 'number' },
                ]}
              />
              <ChildRepeater
                title="Scholarships"
                endpoint="/scholarships/"
                fkField="college"
                parentId={item.id}
                rows={item.scholarships || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'name', label: 'Scholarship Name' },
                  { key: 'amount_raw', label: 'Amount (e.g. Rs 50,000)' },
                  { key: 'eligibility', label: 'Eligibility', type: 'textarea' },
                  { key: 'details', label: 'Full Details', type: 'textarea' },
                ]}
              />
              <ChildRepeater
                title="FAQs"
                endpoint="/faqs/"
                fkField="college"
                parentId={item.id}
                rows={item.faqs || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'question', label: 'Question' },
                  { key: 'answer', label: 'Answer', type: 'textarea' },
                ]}
              />
            </>
          ) : (
            <>
              <ChildRepeater
                title="Social Links"
                endpoint="/boarding-school-social-links/"
                fkField="school"
                parentId={item.id}
                rows={item.social_links || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'platform', label: 'Platform (instagram, linkedin)' },
                  { key: 'url', label: 'URL' },
                ]}
              />
              <ChildRepeater
                title="FAQs"
                endpoint="/boarding-school-faqs/"
                fkField="school"
                parentId={item.id}
                rows={item.faqs || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'question', label: 'Question' },
                  { key: 'answer', label: 'Answer', type: 'textarea' },
                ]}
              />
              <ChildRepeater
                title="Gallery Images"
                endpoint="/boarding-school-images/"
                fkField="school"
                parentId={item.id}
                rows={item.images || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'kind', label: 'Kind', type: 'select', options: ['gallery', 'campus', 'hostel', 'sports', 'cover'] },
                  { key: 'url', label: 'Image URL' },
                ]}
              />
            </>
          )}
        </div>
      )}

      {tab === 'campus' && (
        <div className="space-y-4">
          <ChildRepeater
            title="Facilities"
            endpoint={kind === 'college' ? '/facilities/' : '/boarding-school-facilities/'}
            fkField={kind === 'college' ? 'college' : 'school'}
            parentId={item.id}
            rows={item.facilities || []}
            onRefresh={onRefresh}
            fields={[
              { key: 'facility', label: 'Facility Name (e.g. Library, Hostel)' },
              { key: 'description', label: 'Description (optional)' },
            ]}
          />
          <ChildRepeater
            title="Contacts"
            endpoint={kind === 'college' ? '/contacts/' : '/boarding-school-contacts/'}
            fkField={kind === 'college' ? 'college' : 'school'}
            parentId={item.id}
            rows={item.contacts || []}
            onRefresh={onRefresh}
            fields={
              kind === 'college'
                ? [
                    { key: 'type', label: 'Type', type: 'select', options: ['phone', 'email'] },
                    { key: 'value', label: 'Value' },
                    { key: 'role', label: 'Role (general, admissions, placement)' },
                    { key: 'source', label: 'Source' },
                  ]
                : [
                    { key: 'type', label: 'Type', type: 'select', options: ['phone', 'email'] },
                    { key: 'value', label: 'Value' },
                    { key: 'role', label: 'Role (admissions, principal, general)' },
                  ]
            }
          />
          {kind === 'college' && (
            <>
              <ChildRepeater
                title="Social Links"
                endpoint="/social-links/"
                fkField="college"
                parentId={item.id}
                rows={item.social_links || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'platform', label: 'Platform (instagram, linkedin, youtube, twitter)' },
                  { key: 'url', label: 'URL' },
                ]}
              />
              <ChildRepeater
                title="Documents / Brochures"
                endpoint="/documents/"
                fkField="college"
                parentId={item.id}
                rows={item.documents || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'title', label: 'Title (Brochure PDF)' },
                  { key: 'url', label: 'PDF URL' },
                ]}
              />
              <ChildRepeater
                title="Gallery Images"
                endpoint="/images/"
                fkField="college"
                parentId={item.id}
                rows={item.images || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'kind', label: 'Kind', type: 'select', options: ['gallery', 'cover', 'logo'] },
                  { key: 'url', label: 'Image URL' },
                ]}
              />
              <ChildRepeater
                title="Sources (Admin Audit)"
                endpoint="/college-sources/"
                fkField="college"
                parentId={item.id}
                rows={item.sources || []}
                onRefresh={onRefresh}
                fields={[
                  { key: 'source_name', label: 'Source Name' },
                  { key: 'source_url', label: 'Source URL' },
                ]}
              />
            </>
          )}
        </div>
      )}

      {tab === 'seo' && (
        <form onSubmit={onSaveBasic} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={item.status || 'published'} onChange={(e) => onChange({ ...item, status: e.target.value })} className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <option value="published">Status: Published</option>
              <option value="draft">Status: Draft</option>
              <option value="archived">Status: Archived</option>
            </select>
            <label className="flex items-center gap-2 text-sm px-2">
              <input type="checkbox" checked={Boolean(item.is_verified)} onChange={(e) => onChange({ ...item, is_verified: e.target.checked })} />
              Verified Institution
            </label>
            <input value={item.seo_title || ''} onChange={(e) => onChange({ ...item, seo_title: e.target.value })} placeholder="SEO Title Override (<= 65 chars)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.canonical_url || ''} onChange={(e) => onChange({ ...item, canonical_url: e.target.value })} placeholder="Canonical URL" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.focus_keyword || ''} onChange={(e) => onChange({ ...item, focus_keyword: e.target.value })} placeholder="Focus Keyword" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.meta_robots || 'index, follow'} onChange={(e) => onChange({ ...item, meta_robots: e.target.value })} placeholder="Meta Robots (index, follow)" className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <input value={item.image_alt_text || ''} onChange={(e) => onChange({ ...item, image_alt_text: e.target.value })} placeholder="Image Alt Text" className="md:col-span-2 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <textarea value={item.seo_description || ''} onChange={(e) => onChange({ ...item, seo_description: e.target.value })} placeholder="Meta Description Override (<= 155 chars)" className="md:col-span-2 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm h-16" />
          </div>
          {kind === 'college' && (item.data_warnings || []).length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold uppercase text-amber-700">Data Warnings (Read-Only)</div>
              {item.data_warnings.map((w: any, idx: number) => (
                <div key={idx} className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                  {typeof w === 'string' ? w : JSON.stringify(w)}
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end">
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-xs py-2.5 px-4 transition cursor-pointer">Save Workflow &amp; SEO</button>
          </div>
        </form>
      )}

      {tab === 'show-data' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-container-low border border-primary-container/20 rounded-xl p-4">
            <div>
              <h4 className="text-sm font-semibold text-primary">
                Structured Public Tables Preview — {item.popular_name || item.name}
              </h4>
              <p className="text-xs text-primary mt-0.5">
                Each degree, hostel &amp; mess room type, and additional cost is separated into its own table exactly as shown on the public profile.
              </p>
            </div>
            <div className="flex gap-2">
              {kind === 'college' && (
                <button type="button" onClick={() => setTab('courses')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs py-1.5 px-3">
                  Edit Courses
                </button>
              )}
              <button type="button" onClick={() => setTab('fees')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs py-1.5 px-3">
                Edit Fees
              </button>
            </div>
          </div>

          {/* Degree-wise Courses Tables */}
          {kind === 'college' && (item.courses || []).length > 0 && (() => {
            const byDeg: Record<string, any[]> = {};
            for (const c of item.courses || []) {
              const k = extractDegreeKey(c.degree || c.display_name || 'Other Programmes');
              if (!byDeg[k]) byDeg[k] = [];
              byDeg[k].push(c);
            }
            return Object.entries(byDeg).sort(([a], [b]) => a.localeCompare(b)).map(([deg, rows]) => (
              <div key={`c-${deg}`} className="bg-white border border-primary-container/20 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h5 className="text-sm font-semibold text-slate-900">{deg} Programmes ({rows.length})</h5>
                  <button type="button" onClick={() => setTab('courses')} className="text-xs text-primary hover:underline">
                    Manage in Courses Tab →
                  </button>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Programme / Specialization</th>
                        <th className="py-2 px-3">Level</th>
                        <th className="py-2 px-3">Duration</th>
                        <th className="py-2 px-3">Seats</th>
                        <th className="py-2 px-3">Exams</th>
                        <th className="py-2 px-3 text-right">Tuition Fee</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rows.map((c: any) => (
                        <tr key={c.id}>
                          <td className="py-2 px-3 font-medium text-slate-900">{c.display_name || c.degree}</td>
                          <td className="py-2 px-3 text-slate-600">{c.level || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{c.duration || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{c.seats || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{Array.isArray(c.exams_accepted) ? c.exams_accepted.join(', ') : (c.exams_accepted || '—')}</td>
                          <td className="py-2 px-3 text-right font-semibold text-primary">{c.fee_raw_text || inr(c.fee_min_inr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ));
          })()}

          {/* Fee Structure Tables */}
          {(item.fees || []).length > 0 && (() => {
            const fees = item.fees || [];
            const degreeTuition: Record<string, any[]> = {};
            const hostelRows: any[] = [];
            const messRows: any[] = [];
            const additionalCosts: any[] = [];

            for (const f of fees) {
              const ft = String(f.fee_type || 'other').toLowerCase();
              if (ft === 'tuition' || ft === 'boarding') {
                const k = extractDegreeKey(f.label || f.grade_group || 'Other Programmes');
                if (!degreeTuition[k]) degreeTuition[k] = [];
                degreeTuition[k].push(f);
              } else if (ft === 'hostel') {
                hostelRows.push(f);
              } else if (ft === 'mess') {
                messRows.push(f);
              } else {
                additionalCosts.push(f);
              }
            }

            const roomRegex = /\b(single|double|triple|four|shared|sharing|dorm|ac|non-ac)\b/i;
            const roomMap: Record<string, { roomType: string; hostelMin: number | null; hostelRaw: string; messMin: number | null; messRaw: string }> = {};
            const generalHostelMess: any[] = [];

            for (const r of hostelRows) {
              const label = String(r.label || '').trim();
              if (roomRegex.test(label)) {
                const k = label.toLowerCase();
                if (!roomMap[k]) roomMap[k] = { roomType: label, hostelMin: null, hostelRaw: '', messMin: null, messRaw: '' };
                roomMap[k].hostelMin = r.annual_fee_min_inr || r.amount_min_inr || null;
                roomMap[k].hostelRaw = r.raw_text || inr(r.annual_fee_min_inr || r.amount_min_inr);
              } else {
                generalHostelMess.push(r);
              }
            }
            for (const r of messRows) {
              const label = String(r.label || '').trim();
              if (roomRegex.test(label)) {
                const k = label.toLowerCase();
                if (!roomMap[k]) roomMap[k] = { roomType: label, hostelMin: null, hostelRaw: '', messMin: null, messRaw: '' };
                roomMap[k].messMin = r.annual_fee_min_inr || r.amount_min_inr || null;
                roomMap[k].messRaw = r.raw_text || inr(r.annual_fee_min_inr || r.amount_min_inr);
              } else {
                generalHostelMess.push(r);
              }
            }
            const roomSharingRows = Object.values(roomMap);

            return (
              <div className="space-y-4">
                {Object.entries(degreeTuition).sort(([a], [b]) => a.localeCompare(b)).map(([deg, rows]) => (
                  <div key={`f-${deg}`} className="bg-white border border-primary-container/20 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-900">
                        {item.popular_name || item.name} {deg} Fee Structure ({rows.length})
                      </h5>
                      <button type="button" onClick={() => setTab('fees')} className="text-xs text-primary hover:underline">
                        Edit / Add in Fees Tab →
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Programme / Label</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Duration / Period</th>
                            <th className="py-2 px-3 text-right">Annual Fee (INR)</th>
                            <th className="py-2 px-3 text-right">Total / Published Fee</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {rows.map((f: any) => (
                            <tr key={f.id}>
                              <td className="py-2 px-3 font-medium text-slate-900">{f.label || f.grade_group}</td>
                              <td className="py-2 px-3 text-slate-600">{f.category || 'All'}</td>
                              <td className="py-2 px-3 text-slate-600">
                                {[f.duration_years ? `${f.duration_years} yrs` : null, f.period?.replace(/_/g, ' ')].filter(Boolean).join(' · ') || '—'}
                              </td>
                              <td className="py-2 px-3 text-right text-slate-900">{inr(f.annual_fee_min_inr || f.amount_min_inr)}</td>
                              <td className="py-2 px-3 text-right font-semibold text-primary">{f.raw_text || inr(f.total_fee_min_inr || f.amount_max_inr)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                {(roomSharingRows.length > 0 || generalHostelMess.length > 0) && (
                  <div className="bg-white border border-primary-container/20 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-900">
                        {item.popular_name || item.name} Fee Structure — Hostel &amp; Mess Fees
                      </h5>
                      <button type="button" onClick={() => setTab('fees')} className="text-xs text-primary hover:underline">
                        Edit / Add in Fees Tab →
                      </button>
                    </div>
                    {roomSharingRows.length > 0 && (
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="py-2 px-3">Room Type</th>
                              <th className="py-2 px-3 text-right">Hostel Fees (INR)</th>
                              <th className="py-2 px-3 text-right">Mess Fees (INR)</th>
                              <th className="py-2 px-3 text-right">Total Annual Cost (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {roomSharingRows.map((r) => (
                              <tr key={r.roomType}>
                                <td className="py-2 px-3 font-medium text-slate-900">{r.roomType}</td>
                                <td className="py-2 px-3 text-right text-slate-700">{r.hostelRaw || '—'}</td>
                                <td className="py-2 px-3 text-right text-slate-700">{r.messRaw || '—'}</td>
                                <td className="py-2 px-3 text-right font-semibold text-primary">
                                  {r.hostelMin && r.messMin ? inr(r.hostelMin + r.messMin) : inr(r.hostelMin || r.messMin)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {generalHostelMess.length > 0 && (
                      <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="py-2 px-3">Hostel / Mess Component</th>
                              <th className="py-2 px-3">Type</th>
                              <th className="py-2 px-3 text-right">Estimated Amount (INR)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {generalHostelMess.map((f: any) => (
                              <tr key={f.id}>
                                <td className="py-2 px-3 font-medium text-slate-900">{f.label}</td>
                                <td className="py-2 px-3 text-slate-600 capitalize">{f.fee_type}</td>
                                <td className="py-2 px-3 text-right font-semibold text-primary">{f.raw_text || inr(f.amount_min_inr)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {additionalCosts.length > 0 && (
                  <div className="bg-white border border-primary-container/20 rounded-xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="text-sm font-semibold text-slate-900">
                        {item.popular_name || item.name} Fee Structure — Additional Costs
                      </h5>
                      <button type="button" onClick={() => setTab('fees')} className="text-xs text-primary hover:underline">
                        Edit / Add in Fees Tab →
                      </button>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Cost Type</th>
                            <th className="py-2 px-3">Category / Period</th>
                            <th className="py-2 px-3 text-right">Estimated Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {additionalCosts.map((f: any) => (
                            <tr key={f.id}>
                              <td className="py-2 px-3 font-medium text-slate-900">{f.label || f.fee_type}</td>
                              <td className="py-2 px-3 text-slate-600">
                                {[f.category && f.category !== 'All' ? f.category : null, f.period?.replace(/_/g, ' ')].filter(Boolean).join(' · ') || 'Standard'}
                              </td>
                              <td className="py-2 px-3 text-right font-semibold text-primary">{f.raw_text || inr(f.amount_min_inr)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

