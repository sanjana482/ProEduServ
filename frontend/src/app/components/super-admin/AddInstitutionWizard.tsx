'use client';
import React, { useState } from 'react';
import { aqApi as api } from '../../lib/aqApi';

type ImportMode = 'form' | 'excel' | 'csv' | 'json';

export const AddInstitutionWizard: React.FC<{
  onSaved: (msg: string, createdSlug?: string, createdKind?: string) => Promise<void>;
}> = ({ onSaved }) => {
  // Step 0: Mode Selector
  const [instMode, setInstMode] = useState<'college' | 'boarding_school'>('college');
  const [sections, setSections] = useState<string[]>(['engineering']);
  const [importMode, setImportMode] = useState<ImportMode>('form');
  const [activeTab, setActiveTab] = useState<number>(1);
  const [addToFeatured, setAddToFeatured] = useState(true);
  const [featuredBadge, setFeaturedBadge] = useState('Featured');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<number>(0);
  const [saveStage, setSaveStage] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [err, setErr] = useState('');

  // Basic + Location + KPIs + SEO
  const [basic, setBasic] = useState({
    name: '',
    popular_name: '',
    slug: '',
    streams: 'Engineering',
    specialties: '',
    institution_type: 'Autonomous',
    ownership: 'Private',
    established_year: '',
    affiliation: '',
    accreditation: '',
    description: '',
    campus_description: '',
    country: 'India',
    state: '',
    city: '',
    locality: '',
    address: '',
    pincode: '',
    latitude: '',
    longitude: '',
    website: '',
    phone: '',
    email: '',
    logo_url: '',
    cover_image_url: '',
    // Boarding School fields
    boards: 'CBSE',
    boarding_type: 'Full Boarding',
    gender_type: 'Co-ed',
    grades_offered: 'Class IV to XII',
    medium_of_instruction: 'English',
    annual_fee_min_inr: '',
    annual_fee_max_inr: '',
    // Placements KPIs
    highest_package_lpa: '',
    average_package_lpa: '',
    median_package_lpa: '',
    placement_percent: '',
    // SEO & Publish
    status: 'published',
    is_verified: true,
    seo_title: '',
    seo_description: '',
    source_url: '',
  });

  // Repeater lists
  const [highlights, setHighlights] = useState<any[]>([]);
  const [hlDraft, setHlDraft] = useState({ label: '', value: '' });

  const [courses, setCourses] = useState<any[]>([]);
  const [cDraft, setCDraft] = useState({
    degree: '',
    specialization: '',
    display_name: '',
    level: 'UG',
    stream: 'Engineering',
    duration: '',
    seats: '',
    eligibility: '',
    exams_accepted: '',
    fee_min_inr: '',
    fee_max_inr: '',
    fee_period: 'per_year',
    fee_raw_text: '',
  });

  const [fees, setFees] = useState<any[]>([]);
  const [fDraft, setFDraft] = useState({
    fee_type: 'tuition',
    label: '',
    category: 'All',
    period: 'per_year',
    duration_years: '',
    amount_min_inr: '',
    amount_max_inr: '',
    annual_fee_min_inr: '',
    total_fee_min_inr: '',
    raw_text: '',
  });

  const [exams, setExams] = useState<any[]>([]);
  const [exDraft, setExDraft] = useState({ exam: '', event: '', date_text: '' });

  const [dates, setDates] = useState<any[]>([]);
  const [dtDraft, setDtDraft] = useState({
    date_type: 'admission',
    event: '',
    date_text: '',
    year: '',
    course: '',
    exam: '',
    status: 'upcoming',
    heading: '',
  });

  const [cutoffs, setCutoffs] = useState<any[]>([]);
  const [ctDraft, setCtDraft] = useState({
    exam: '',
    year: '',
    round: '',
    course: '',
    quota: 'AI',
    category: 'General',
    gender: 'Gender-Neutral',
    opening_rank: '',
    closing_rank: '',
    metric_type: 'rank',
    metric_label: '',
  });

  const [placements, setPlacements] = useState<any[]>([]);
  const [pDraft, setPDraft] = useState({
    year: '',
    course: 'Overall',
    highest_package_lpa: '',
    average_package_lpa: '',
    median_package_lpa: '',
    placement_percent: '',
    students_placed: '',
    recruiters_count: '',
  });
  const [recruitersText, setRecruitersText] = useState('');

  const [rankings, setRankings] = useState<any[]>([]);
  const [rkDraft, setRkDraft] = useState({ agency: 'NIRF', year: '', category: 'Overall', rank: '' });

  const [scholarships, setScholarships] = useState<any[]>([]);
  const [scDraft, setScDraft] = useState({ name: '', amount_raw: '', eligibility: '', details: '' });

  const [facilities, setFacilities] = useState<any[]>([]);
  const [facDraft, setFacDraft] = useState({ facility: '', description: '' });

  const [faqs, setFaqs] = useState<any[]>([]);
  const [fqDraft, setFqDraft] = useState({ question: '', answer: '' });

  const [contacts, setContacts] = useState<any[]>([]);
  const [conDraft, setConDraft] = useState({ type: 'phone', value: '', role: 'admissions' });

  const [socials, setSocials] = useState({
    instagram: '',
    linkedin: '',
    youtube: '',
    twitter: '',
    facebook: '',
  });

  const [documents, setDocuments] = useState<any[]>([]);
  const [docDraft, setDocDraft] = useState({ title: '', url: '' });

  const [images, setImages] = useState<any[]>([]);
  const [imgDraft, setImgDraft] = useState({ kind: 'gallery', url: '' });

  const slugify = (val: string) =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const handleSubmitAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setSaving(true);
    setSaveProgress(8);
    setSaveStage('Preparing payload...');
    let progressTimer: ReturnType<typeof setInterval> | null = null;
    const startProcessingTimer = (startPct: number, maxPct: number, stage: string) => {
      setSaveStage(stage);
      if (progressTimer) clearInterval(progressTimer);
      progressTimer = setInterval(() => {
        setSaveProgress((prev) => {
          const base = Math.max(prev, startPct);
          if (base >= maxPct) return maxPct;
          const step = base < 65 ? 4 : base < 85 ? 2 : 1;
          return Math.min(maxPct, base + step);
        });
      }, 280);
    };
    try {
      const targetSec = instMode === 'boarding_school' ? 'boarding_school' : sections[0] || 'engineering';

      if (importMode === 'form') {
        if (!basic.name.trim() || !basic.city.trim() || !basic.state.trim()) {
          setErr('Official Name, State, and City are required.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        startProcessingTimer(15, 92, 'Saving institution to PostgreSQL...');
        const payload: any = {
          ...basic,
          section: targetSec,
          sections: instMode === 'boarding_school' ? ['boarding_school'] : sections,
          add_to_featured: addToFeatured,
          featured_badge: featuredBadge,
          highlights,
          courses,
          fees,
          entrance_exams: exams,
          important_dates: dates,
          cutoffs,
          placements,
          recruiters: recruitersText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          rankings,
          scholarships,
          facilities,
          faqs,
          contacts,
          social_links: Object.fromEntries(Object.entries(socials).filter(([, v]) => v.trim())),
          documents,
          images,
        };
        const res = await api.post('/auth/universal-import/', payload);
        if (progressTimer) clearInterval(progressTimer);
        setSaveProgress(100);
        setSaveStage('Saved to PostgreSQL (100%)');
        await onSaved(res.data.message || 'Institution saved!', slugify(basic.slug || `${basic.name}-${basic.city}`), instMode);
      } else if (importMode === 'json') {
        let rawText = jsonText.trim();
        if (uploadFile) {
          setSaveStage(`Reading ${uploadFile.name}...`);
          rawText = await uploadFile.text();
        }
        if (!rawText) {
          setErr('Please choose a JSON file or paste JSON data.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        const parsed = JSON.parse(rawText);
        const allRows: any[] = Array.isArray(parsed)
          ? parsed
          : parsed?.colleges || parsed?.rows || [parsed];

        if (allRows.length > 25) {
          const batchSize = 25;
          let importedCol = 0;
          let importedSch = 0;
          for (let i = 0; i < allRows.length; i += batchSize) {
            const batch = allRows.slice(i, i + batchSize);
            const doneBefore = i;
            setSaveStage(`Saving ${doneBefore} / ${allRows.length} institutions to PostgreSQL...`);
            const res = await api.post('/auth/universal-import/', {
              section: targetSec,
              add_to_featured: addToFeatured,
              featured_badge: featuredBadge,
              data: batch,
            });
            importedCol += res.data?.colleges_count || 0;
            importedSch += res.data?.boarding_schools_count || 0;
            const doneNow = Math.min(allRows.length, i + batch.length);
            setSaveProgress(Math.round((doneNow / allRows.length) * 100));
            setSaveStage(`Saved ${doneNow} / ${allRows.length} institutions (${Math.round((doneNow / allRows.length) * 100)}%)`);
          }
          setSaveProgress(100);
          await onSaved(`Imported ${importedCol} college(s) and ${importedSch} boarding school(s).`);
          setJsonText('');
          setUploadFile(null);
          setPreviewRows([]);
        } else {
          startProcessingTimer(15, 92, `Importing ${allRows.length} JSON record(s) to PostgreSQL...`);
          const res = await api.post('/auth/universal-import/', {
            section: targetSec,
            add_to_featured: addToFeatured,
            featured_badge: featuredBadge,
            data: allRows,
          });
          if (progressTimer) clearInterval(progressTimer);
          setSaveProgress(100);
          setSaveStage('Imported to PostgreSQL (100%)');
          await onSaved(res.data.message || 'JSON imported!');
          setJsonText('');
          setUploadFile(null);
          setPreviewRows([]);
        }
      } else {
        if (!uploadFile) {
          setErr('Please choose a file to upload.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        setSaveStage(`Uploading ${uploadFile.name}...`);
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('section', targetSec);
        fd.append('add_to_featured', String(addToFeatured));
        fd.append('featured_badge', featuredBadge);
        const res = await api.post('/auth/universal-import/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (ev: any) => {
            if (ev.total) {
              const uploadPct = Math.round((ev.loaded / ev.total) * 45);
              setSaveProgress(Math.max(8, uploadPct));
              if (ev.loaded >= ev.total) {
                startProcessingTimer(48, 94, 'Processing & saving records to PostgreSQL...');
              }
            }
          },
        });
        if (progressTimer) clearInterval(progressTimer);
        setSaveProgress(100);
        setSaveStage('Import complete (100%)');
        await onSaved(res.data.message || 'File imported!');
        setUploadFile(null);
      }
    } catch (error: any) {
      if (progressTimer) clearInterval(progressTimer);
      setErr(error.response?.data?.error || 'Save/import failed. Check required fields.');
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      setSaving(false);
    }
  };

  const tabTitles = [
    [1, '1. Basic & Identity'],
    [2, '2. Location & Contact'],
    [3, '3. Highlights'],
    [4, '4. Courses'],
    [5, '5. Fee Structure'],
    [6, '6. Exams & Dates'],
    [7, '7. Cutoffs'],
    [8, '8. Placements'],
    [9, '9. Rankings, Scholarships, Facilities & FAQs'],
    [10, '10. Contacts, Socials, Docs & SEO'],
  ] as const;

  const inp = 'bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600';

  return (
    <div className="bg-white border border-primary-container/15 rounded-2xl p-6 shadow-sm space-y-6 max-w-full overflow-x-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Add New School / College</h2>
          <p className="text-sm text-slate-500">
            Step 0: Choose Engineering / Management or Boarding School, then enter 10-Tab Form or upload Excel, CSV, or JSON.
          </p>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(['form', 'excel', 'csv', 'json'] as ImportMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setImportMode(m)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold uppercase ${
                importMode === m ? 'bg-primary text-white' : 'bg-surface-container-low border border-primary-container/20 text-primary'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* STEP 0: TOP SELECTOR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-surface-container-low/60 border border-primary-container/20 rounded-xl p-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold uppercase text-primary">Step 0 — Institution Type</div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                checked={instMode === 'college'}
                onChange={() => setInstMode('college')}
              />
              College (Eng / Mgmt)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                checked={instMode === 'boarding_school'}
                onChange={() => setInstMode('boarding_school')}
              />
              Boarding School
            </label>
          </div>
        </div>

        {instMode === 'college' ? (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase text-primary">College Sections</div>
            <div className="flex gap-4 text-sm">
              {['engineering', 'management'].map((sec) => (
                <label key={sec} className="flex items-center gap-1.5 capitalize cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sections.includes(sec)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...new Set([...sections, sec])]
                        : sections.filter((x) => x !== sec);
                      setSections(next.length ? next : [sec]);
                    }}
                  />
                  {sec}
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase text-primary">Schema Mode</div>
            <div className="text-sm text-primary font-medium">Boarding Schools (Gurukul Gateway)</div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={addToFeatured} onChange={(e) => setAddToFeatured(e.target.checked)} />
            Pin to Homepage Featured
          </label>
          {addToFeatured && (
            <input
              value={featuredBadge}
              onChange={(e) => setFeaturedBadge(e.target.value)}
              placeholder="Badge"
              className="w-28 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
          )}
        </div>
      </div>

      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>}

      <form onSubmit={handleSubmitAll} className="space-y-5">
        {importMode === 'form' && (
          <>
            <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
              {tabTitles.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    activeTab === id ? 'bg-primary text-white' : 'bg-slate-100 text-slate-700 hover:bg-surface-container-low'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Official Name *"
                  value={basic.name}
                  onChange={(e) => setBasic({ ...basic, name: e.target.value, slug: basic.slug || slugify(e.target.value) })}
                  className={inp}
                />
                <input placeholder="Popular / Short Name" value={basic.popular_name} onChange={(e) => setBasic({ ...basic, popular_name: e.target.value })} className={inp} />
                <input placeholder="URL Slug *" value={basic.slug} onChange={(e) => setBasic({ ...basic, slug: e.target.value })} className={inp} />
                {instMode === 'college' ? (
                  <>
                    <input placeholder="Streams * (Engineering, Management)" value={basic.streams} onChange={(e) => setBasic({ ...basic, streams: e.target.value })} className={inp} />
                    <input placeholder="Specialties (AI & ML, Finance)" value={basic.specialties} onChange={(e) => setBasic({ ...basic, specialties: e.target.value })} className={inp} />
                    <select value={basic.institution_type} onChange={(e) => setBasic({ ...basic, institution_type: e.target.value })} className={inp}>
                      <option value="University">University</option>
                      <option value="Autonomous">Autonomous</option>
                      <option value="Affiliated College">Affiliated College</option>
                      <option value="Deemed">Deemed</option>
                      <option value="Institute of National Importance">Institute of National Importance</option>
                    </select>
                    <input placeholder="Affiliation" value={basic.affiliation} onChange={(e) => setBasic({ ...basic, affiliation: e.target.value })} className={inp} />
                    <input placeholder="Accreditation (NAAC A+, NBA, AICTE)" value={basic.accreditation} onChange={(e) => setBasic({ ...basic, accreditation: e.target.value })} className={inp} />
                  </>
                ) : (
                  <>
                    <input placeholder="Boards (CBSE, ICSE, IB)" value={basic.boards} onChange={(e) => setBasic({ ...basic, boards: e.target.value })} className={inp} />
                    <select value={basic.boarding_type} onChange={(e) => setBasic({ ...basic, boarding_type: e.target.value })} className={inp}>
                      <option value="Full Boarding">Full Boarding</option>
                      <option value="Day Boarding">Day Boarding</option>
                      <option value="Weekly Boarding">Weekly Boarding</option>
                    </select>
                    <select value={basic.gender_type} onChange={(e) => setBasic({ ...basic, gender_type: e.target.value })} className={inp}>
                      <option value="Co-ed">Co-ed</option>
                      <option value="Boys Only">Boys Only</option>
                      <option value="Girls Only">Girls Only</option>
                    </select>
                    <input placeholder="Grades Offered (Class IV to XII)" value={basic.grades_offered} onChange={(e) => setBasic({ ...basic, grades_offered: e.target.value })} className={inp} />
                    <input placeholder="Annual Fee Min (INR)" value={basic.annual_fee_min_inr} onChange={(e) => setBasic({ ...basic, annual_fee_min_inr: e.target.value })} className={inp} />
                  </>
                )}
                <select value={basic.ownership} onChange={(e) => setBasic({ ...basic, ownership: e.target.value })} className={inp}>
                  <option value="Private">Private</option>
                  <option value="Government">Government</option>
                  <option value="Public-Private">Public-Private</option>
                </select>
                <input type="number" placeholder="Established Year (e.g. 1960)" value={basic.established_year} onChange={(e) => setBasic({ ...basic, established_year: e.target.value })} className={inp} />
                <textarea placeholder="About / Overview *" value={basic.description} onChange={(e) => setBasic({ ...basic, description: e.target.value })} className={`md:col-span-3 h-24 ${inp}`} />
                <textarea placeholder="Campus Description" value={basic.campus_description} onChange={(e) => setBasic({ ...basic, campus_description: e.target.value })} className={`md:col-span-3 h-20 ${inp}`} />
              </div>
            )}

            {activeTab === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input required placeholder="Country *" value={basic.country} onChange={(e) => setBasic({ ...basic, country: e.target.value })} className={inp} />
                <input required placeholder="State *" value={basic.state} onChange={(e) => setBasic({ ...basic, state: e.target.value })} className={inp} />
                <input required placeholder="City *" value={basic.city} onChange={(e) => setBasic({ ...basic, city: e.target.value })} className={inp} />
                <input placeholder="Locality" value={basic.locality} onChange={(e) => setBasic({ ...basic, locality: e.target.value })} className={inp} />
                <input placeholder="Pincode (6 digits)" value={basic.pincode} onChange={(e) => setBasic({ ...basic, pincode: e.target.value })} className={inp} />
                <input placeholder="Official Website URL" value={basic.website} onChange={(e) => setBasic({ ...basic, website: e.target.value })} className={inp} />
                <textarea placeholder="Full Address" value={basic.address} onChange={(e) => setBasic({ ...basic, address: e.target.value })} className={`md:col-span-3 h-16 ${inp}`} />
                <input placeholder="Latitude" value={basic.latitude} onChange={(e) => setBasic({ ...basic, latitude: e.target.value })} className={inp} />
                <input placeholder="Longitude" value={basic.longitude} onChange={(e) => setBasic({ ...basic, longitude: e.target.value })} className={inp} />
                <input placeholder="Primary Phone" value={basic.phone} onChange={(e) => setBasic({ ...basic, phone: e.target.value })} className={inp} />
                <input placeholder="Primary Email" value={basic.email} onChange={(e) => setBasic({ ...basic, email: e.target.value })} className={inp} />
                <input placeholder="Logo URL" value={basic.logo_url} onChange={(e) => setBasic({ ...basic, logo_url: e.target.value })} className={inp} />
                <input placeholder="Cover Banner URL" value={basic.cover_image_url} onChange={(e) => setBasic({ ...basic, cover_image_url: e.target.value })} className={inp} />
              </div>
            )}

            {activeTab === 3 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Label (e.g. campus_size, avg_fee)" value={hlDraft.label} onChange={(e) => setHlDraft({ ...hlDraft, label: e.target.value })} className={inp} />
                  <input placeholder="Value (e.g. 295 Acres)" value={hlDraft.value} onChange={(e) => setHlDraft({ ...hlDraft, value: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (hlDraft.label) { setHighlights([...highlights, hlDraft]); setHlDraft({ label: '', value: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Highlight Row</button>
                </div>
                {highlights.map((h, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-surface-container-low/50 border border-primary-container/15 rounded-lg text-xs">
                    <span><strong>{h.label}:</strong> {h.value}</span>
                    <button type="button" onClick={() => setHighlights(highlights.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 4 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Degree * (B.Tech, MBA)" value={cDraft.degree} onChange={(e) => setCDraft({ ...cDraft, degree: e.target.value })} className={inp} />
                  <input placeholder="Specialization" value={cDraft.specialization} onChange={(e) => setCDraft({ ...cDraft, specialization: e.target.value })} className={inp} />
                  <input placeholder="Display Name" value={cDraft.display_name} onChange={(e) => setCDraft({ ...cDraft, display_name: e.target.value })} className={inp} />
                  <select value={cDraft.level} onChange={(e) => setCDraft({ ...cDraft, level: e.target.value })} className={inp}>
                    <option value="UG">UG</option><option value="PG">PG</option><option value="PG Diploma">PG Diploma</option><option value="Integrated">Integrated</option><option value="Doctorate">Doctorate</option>
                  </select>
                  <select value={cDraft.stream} onChange={(e) => setCDraft({ ...cDraft, stream: e.target.value })} className={inp}>
                    <option value="Engineering">Engineering</option><option value="Management">Management</option>
                  </select>
                  <input placeholder="Duration (4 Years)" value={cDraft.duration} onChange={(e) => setCDraft({ ...cDraft, duration: e.target.value })} className={inp} />
                  <input placeholder="Seats" value={cDraft.seats} onChange={(e) => setCDraft({ ...cDraft, seats: e.target.value })} className={inp} />
                  <input placeholder="Exams Accepted (JEE Main, CAT)" value={cDraft.exams_accepted} onChange={(e) => setCDraft({ ...cDraft, exams_accepted: e.target.value })} className={inp} />
                  <input placeholder="Fee Raw Text (₹1.31L/yr)" value={cDraft.fee_raw_text} onChange={(e) => setCDraft({ ...cDraft, fee_raw_text: e.target.value })} className={inp} />
                  <textarea placeholder="Admission Eligibility Criteria" value={cDraft.eligibility} onChange={(e) => setCDraft({ ...cDraft, eligibility: e.target.value })} className={`md:col-span-2 h-16 ${inp}`} />
                  <button type="button" onClick={() => { if (cDraft.degree) { setCourses([...courses, cDraft]); setCDraft({ ...cDraft, degree: '', specialization: '', display_name: '', eligibility: '', fee_raw_text: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer h-fit w-fit">+ Add Course Row</button>
                </div>
                {courses.map((c, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-surface-container-low/50 border border-primary-container/15 rounded-lg text-xs">
                    <span><strong>{c.display_name || c.degree}</strong> ({c.level} · {c.duration})</span>
                    <button type="button" onClick={() => setCourses(courses.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 5 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <select value={fDraft.fee_type} onChange={(e) => setFDraft({ ...fDraft, fee_type: e.target.value })} className={inp}>
                    <option value="tuition">tuition</option><option value="hostel">hostel</option><option value="mess">mess</option><option value="security_deposit">security_deposit</option><option value="application">application</option><option value="exam">exam</option><option value="other">other</option>
                  </select>
                  <input placeholder="Label * (B.Tech)" value={fDraft.label} onChange={(e) => setFDraft({ ...fDraft, label: e.target.value })} className={inp} />
                  <input placeholder="Category (All)" value={fDraft.category} onChange={(e) => setFDraft({ ...fDraft, category: e.target.value })} className={inp} />
                  <input placeholder="Annual Fee Min (INR)" value={fDraft.annual_fee_min_inr} onChange={(e) => setFDraft({ ...fDraft, annual_fee_min_inr: e.target.value })} className={inp} />
                  <input placeholder="Total Fee Min (INR)" value={fDraft.total_fee_min_inr} onChange={(e) => setFDraft({ ...fDraft, total_fee_min_inr: e.target.value })} className={inp} />
                  <input placeholder="Raw Text" value={fDraft.raw_text} onChange={(e) => setFDraft({ ...fDraft, raw_text: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (fDraft.label) { setFees([...fees, fDraft]); setFDraft({ ...fDraft, label: '', raw_text: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Fee Row</button>
                </div>
                {fees.map((f, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-surface-container-low/50 border border-primary-container/15 rounded-lg text-xs">
                    <span><strong>{f.label}</strong> ({f.fee_type}) — {f.raw_text || f.annual_fee_min_inr}</span>
                    <button type="button" onClick={() => setFees(fees.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 6 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Exam (JEE Main, CAT)" value={exDraft.exam} onChange={(e) => setExDraft({ ...exDraft, exam: e.target.value })} className={inp} />
                  <input placeholder="Event" value={exDraft.event} onChange={(e) => setExDraft({ ...exDraft, event: e.target.value })} className={inp} />
                  <input placeholder="Date Text" value={exDraft.date_text} onChange={(e) => setExDraft({ ...exDraft, date_text: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (exDraft.exam) { setExams([...exams, exDraft]); setExDraft({ exam: '', event: '', date_text: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Exam</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                  <input placeholder="Important Date Event" value={dtDraft.event} onChange={(e) => setDtDraft({ ...dtDraft, event: e.target.value })} className={inp} />
                  <input placeholder="Date Text" value={dtDraft.date_text} onChange={(e) => setDtDraft({ ...dtDraft, date_text: e.target.value })} className={inp} />
                  <select value={dtDraft.status} onChange={(e) => setDtDraft({ ...dtDraft, status: e.target.value })} className={inp}>
                    <option value="upcoming">upcoming</option><option value="ongoing">ongoing</option><option value="closed">closed</option>
                  </select>
                  <button type="button" onClick={() => { if (dtDraft.event) { setDates([...dates, dtDraft]); setDtDraft({ ...dtDraft, event: '', date_text: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Date</button>
                </div>
              </div>
            )}

            {activeTab === 7 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Exam" value={ctDraft.exam} onChange={(e) => setCtDraft({ ...ctDraft, exam: e.target.value })} className={inp} />
                  <input placeholder="Year" value={ctDraft.year} onChange={(e) => setCtDraft({ ...ctDraft, year: e.target.value })} className={inp} />
                  <input placeholder="Round" value={ctDraft.round} onChange={(e) => setCtDraft({ ...ctDraft, round: e.target.value })} className={inp} />
                  <input placeholder="Course" value={ctDraft.course} onChange={(e) => setCtDraft({ ...ctDraft, course: e.target.value })} className={inp} />
                  <input placeholder="Category" value={ctDraft.category} onChange={(e) => setCtDraft({ ...ctDraft, category: e.target.value })} className={inp} />
                  <input placeholder="Opening Rank" value={ctDraft.opening_rank} onChange={(e) => setCtDraft({ ...ctDraft, opening_rank: e.target.value })} className={inp} />
                  <input placeholder="Closing Rank" value={ctDraft.closing_rank} onChange={(e) => setCtDraft({ ...ctDraft, closing_rank: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (ctDraft.exam) { setCutoffs([...cutoffs, ctDraft]); setCtDraft({ ...ctDraft, course: '', opening_rank: '', closing_rank: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Cutoff</button>
                </div>
                {cutoffs.map((c, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-surface-container-low/50 border border-primary-container/15 rounded-lg text-xs">
                    <span>{c.exam} {c.year} · {c.course} ({c.category}) — {c.closing_rank}</span>
                    <button type="button" onClick={() => setCutoffs(cutoffs.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 8 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Highest Package (LPA)" value={basic.highest_package_lpa} onChange={(e) => setBasic({ ...basic, highest_package_lpa: e.target.value })} className={inp} />
                  <input placeholder="Average Package (LPA)" value={basic.average_package_lpa} onChange={(e) => setBasic({ ...basic, average_package_lpa: e.target.value })} className={inp} />
                  <input placeholder="Median Package (LPA)" value={basic.median_package_lpa} onChange={(e) => setBasic({ ...basic, median_package_lpa: e.target.value })} className={inp} />
                  <input placeholder="Placement %" value={basic.placement_percent} onChange={(e) => setBasic({ ...basic, placement_percent: e.target.value })} className={inp} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Year (2025)" value={pDraft.year} onChange={(e) => setPDraft({ ...pDraft, year: e.target.value })} className={inp} />
                  <input placeholder="Course" value={pDraft.course} onChange={(e) => setPDraft({ ...pDraft, course: e.target.value })} className={inp} />
                  <input placeholder="Highest LPA" value={pDraft.highest_package_lpa} onChange={(e) => setPDraft({ ...pDraft, highest_package_lpa: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (pDraft.year) { setPlacements([...placements, pDraft]); setPDraft({ ...pDraft, year: '', highest_package_lpa: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Placement</button>
                </div>
                <input placeholder="Top Recruiters (comma-separated: Google, Microsoft, Apple)" value={recruitersText} onChange={(e) => setRecruitersText(e.target.value)} className={`w-full ${inp}`} />
              </div>
            )}

            {activeTab === 9 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Ranking Agency (NIRF)" value={rkDraft.agency} onChange={(e) => setRkDraft({ ...rkDraft, agency: e.target.value })} className={inp} />
                  <input placeholder="Year" value={rkDraft.year} onChange={(e) => setRkDraft({ ...rkDraft, year: e.target.value })} className={inp} />
                  <input placeholder="Rank" value={rkDraft.rank} onChange={(e) => setRkDraft({ ...rkDraft, rank: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (rkDraft.rank) { setRankings([...rankings, rkDraft]); setRkDraft({ ...rkDraft, rank: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Ranking</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Scholarship Name" value={scDraft.name} onChange={(e) => setScDraft({ ...scDraft, name: e.target.value })} className={inp} />
                  <input placeholder="Amount" value={scDraft.amount_raw} onChange={(e) => setScDraft({ ...scDraft, amount_raw: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (scDraft.name) { setScholarships([...scholarships, scDraft]); setScDraft({ name: '', amount_raw: '', eligibility: '', details: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Scholarship</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Facility (Library, Hostel)" value={facDraft.facility} onChange={(e) => setFacDraft({ ...facDraft, facility: e.target.value })} className={inp} />
                  <input placeholder="Description (optional)" value={facDraft.description} onChange={(e) => setFacDraft({ ...facDraft, description: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (facDraft.facility) { setFacilities([...facilities, facDraft]); setFacDraft({ facility: '', description: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Facility</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="FAQ Question" value={fqDraft.question} onChange={(e) => setFqDraft({ ...fqDraft, question: e.target.value })} className={inp} />
                  <input placeholder="FAQ Answer" value={fqDraft.answer} onChange={(e) => setFqDraft({ ...fqDraft, answer: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (fqDraft.question) { setFaqs([...faqs, fqDraft]); setFqDraft({ question: '', answer: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add FAQ</button>
                </div>
              </div>
            )}

            {activeTab === 10 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <select value={conDraft.type} onChange={(e) => setConDraft({ ...conDraft, type: e.target.value })} className={inp}>
                    <option value="phone">phone</option><option value="email">email</option>
                  </select>
                  <input placeholder="Phone / Email Value" value={conDraft.value} onChange={(e) => setConDraft({ ...conDraft, value: e.target.value })} className={inp} />
                  <input placeholder="Role (admissions)" value={conDraft.role} onChange={(e) => setConDraft({ ...conDraft, role: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (conDraft.value) { setContacts([...contacts, conDraft]); setConDraft({ ...conDraft, value: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Contact</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Instagram URL" value={socials.instagram} onChange={(e) => setSocials({ ...socials, instagram: e.target.value })} className={inp} />
                  <input placeholder="LinkedIn URL" value={socials.linkedin} onChange={(e) => setSocials({ ...socials, linkedin: e.target.value })} className={inp} />
                  <input placeholder="YouTube URL" value={socials.youtube} onChange={(e) => setSocials({ ...socials, youtube: e.target.value })} className={inp} />
                  <input placeholder="Twitter/X URL" value={socials.twitter} onChange={(e) => setSocials({ ...socials, twitter: e.target.value })} className={inp} />
                  <input placeholder="Facebook URL" value={socials.facebook} onChange={(e) => setSocials({ ...socials, facebook: e.target.value })} className={inp} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Brochure Title" value={docDraft.title} onChange={(e) => setDocDraft({ ...docDraft, title: e.target.value })} className={inp} />
                  <input placeholder="Brochure PDF URL" value={docDraft.url} onChange={(e) => setDocDraft({ ...docDraft, url: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (docDraft.url) { setDocuments([...documents, docDraft]); setDocDraft({ title: '', url: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Document</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <select value={imgDraft.kind} onChange={(e) => setImgDraft({ ...imgDraft, kind: e.target.value })} className={inp}>
                    <option value="gallery">gallery</option><option value="cover">cover</option><option value="logo">logo</option>
                  </select>
                  <input placeholder="Image URL" value={imgDraft.url} onChange={(e) => setImgDraft({ ...imgDraft, url: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (imgDraft.url) { setImages([...images, imgDraft]); setImgDraft({ kind: 'gallery', url: '' }); } }} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer w-fit">+ Add Image</button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <select value={basic.status} onChange={(e) => setBasic({ ...basic, status: e.target.value })} className={inp}>
                    <option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm px-2">
                    <input type="checkbox" checked={basic.is_verified} onChange={(e) => setBasic({ ...basic, is_verified: e.target.checked })} />
                    Verified Institution
                  </label>
                  <input placeholder="SEO Title Override" value={basic.seo_title} onChange={(e) => setBasic({ ...basic, seo_title: e.target.value })} className={inp} />
                  <input placeholder="Source URL" value={basic.source_url} onChange={(e) => setBasic({ ...basic, source_url: e.target.value })} className={inp} />
                  <textarea placeholder="Meta Description Override" value={basic.seo_description} onChange={(e) => setBasic({ ...basic, seo_description: e.target.value })} className={`md:col-span-2 h-16 ${inp}`} />
                </div>
              </div>
            )}
          </>
        )}

        {(importMode === 'excel' || importMode === 'csv') && (
          <div className="p-8 border-2 border-dashed border-primary-container/20 rounded-xl text-center bg-surface-container-low/40">
            <input type="file" accept={importMode === 'excel' ? '.xlsx,.xls,.xlsm' : '.csv'} onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="text-sm" />
          </div>
        )}

        {importMode === 'json' && (
          <div className="space-y-3">
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0] || null;
                setUploadFile(file);
                if (file) {
                  try {
                    const parsed = JSON.parse(await file.text());
                    const arr = Array.isArray(parsed) ? parsed : parsed?.colleges || parsed?.rows || [parsed];
                    setPreviewRows(arr);
                  } catch {
                    setPreviewRows([]);
                  }
                } else {
                  setPreviewRows([]);
                }
              }}
              className="text-sm"
            />
            <textarea
              value={jsonText}
              onChange={(e) => {
                const val = e.target.value;
                setJsonText(val);
                try {
                  const parsed = JSON.parse(val);
                  const arr = Array.isArray(parsed) ? parsed : parsed?.colleges || parsed?.rows || [parsed];
                  setPreviewRows(arr);
                } catch {
                  setPreviewRows([]);
                }
              }}
              placeholder='[{"name": "Example", "city": "Pune", "state": "Maharashtra"}]'
              className={`w-full h-36 font-mono text-xs ${inp}`}
            />
          </div>
        )}

        {showPreview && (
          <div className="bg-slate-50 border border-primary-container/20 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-primary">
                Preview Before Saving ({importMode === 'form' ? 1 : previewRows.length || (uploadFile ? 1 : 0)} record(s))
              </h4>
              <button type="button" onClick={() => setShowPreview(false)} className="text-xs text-slate-500 hover:underline">
                Close Preview
              </button>
            </div>
            {importMode === 'form' ? (
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                <div className="font-semibold text-sm text-slate-900">{basic.name || 'Untitled Institution'}</div>
                <div className="text-slate-500">
                  {[basic.city, basic.state, basic.country].filter(Boolean).join(', ') || 'Location not set'} ·{' '}
                  {instMode === 'boarding_school' ? 'Boarding School' : sections.join(', ')}
                </div>
                <div className="text-slate-600 pt-1">
                  Highlights: {highlights.length} · Courses: {courses.length} · Fees: {fees.length} · Cutoffs: {cutoffs.length} · Placements: {placements.length} · Facilities: {facilities.length}
                </div>
              </div>
            ) : previewRows.length > 0 ? (
              <div className="overflow-x-auto max-h-60 border border-slate-200 rounded-lg bg-white">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Location</th>
                      <th className="py-2 px-3">Courses</th>
                      <th className="py-2 px-3">Fees</th>
                      <th className="py-2 px-3">Cutoffs</th>
                      <th className="py-2 px-3">Facilities</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {previewRows.slice(0, 10).map((r, i) => (
                      <tr key={i}>
                        <td className="py-1.5 px-3 font-medium text-slate-900">{r.name || r.Name || '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">
                          {[r.city || r.City, r.state || r.State].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.courses) ? r.courses.length : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.fees) ? r.fees.length : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.cutoffs) ? r.cutoffs.length : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.facilities) ? r.facilities.length : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {previewRows.length > 10 && (
                  <div className="p-2 text-[11px] text-slate-500 text-center bg-slate-50">
                    Showing first 10 of {previewRows.length} institutions ready for batched import.
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                {uploadFile
                  ? `File "${uploadFile.name}" (${Math.round(uploadFile.size / 1024)} KB) is ready to upload.`
                  : 'Enter form fields or upload a JSON/CSV/Excel file to preview.'}
              </p>
            )}
          </div>
        )}

        {saving && (
          <div className="bg-surface-container-low border border-primary-container/20 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-primary">
              <span>{saveStage || 'Saving to PostgreSQL...'}</span>
              <span className="tabular-nums text-primary">{saveProgress}%</span>
            </div>
            <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary-container transition-all duration-300 rounded-full"
                style={{ width: `${saveProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs"
          >
            {showPreview ? 'Hide Preview' : 'Preview Before Saving'}
          </button>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-xs py-2.5 px-4 transition cursor-pointer">
            {saving ? `Saving to PostgreSQL... ${saveProgress}%` : 'Save & Publish to PostgreSQL →'}
          </button>
        </div>
      </form>
    </div>
  );
};

