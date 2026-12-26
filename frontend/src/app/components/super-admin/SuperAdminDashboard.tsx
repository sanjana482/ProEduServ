'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { buildCollegeDetailPath } from '../../lib/urlHelpers';
import Logo from '../Logo';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Home,
  Building2,
  PlusCircle,
  AlertTriangle,
  SearchCheck,
  MessageSquare,
  LogOut,
  ExternalLink,
  Trash2,
  ArrowLeft,
  Mail,
} from 'lucide-react';
import { aqApi as api } from '../../lib/aqApi';
import { InstitutionRepeaterEditor } from './InstitutionRepeaterEditor';
import { AddInstitutionWizard } from './AddInstitutionWizard';
import { SuperAdminEnterpriseTabs, type EnterpriseTabId } from './SuperAdminEnterpriseTabs';
import { HomepageControlEditor } from './HomepageControlEditor';
import { WebsiteCmsSections, type WebsiteBuilderTab } from './WebsiteCmsSections';
import { OneShotAndCommStudio } from './OneShotAndCommStudio';
import { MailboxesManagerTab } from './MailboxesManagerTab';
import { NotificationBell } from '../portal/NotificationBell';

type TabId = 'overview' | 'cms' | 'colleges' | 'edit-institution' | 'review-queue' | 'seo' | 'add-new' | 'leads' | 'one-shot-seo' | 'email-broadcast' | 'mailboxes' | WebsiteBuilderTab | EnterpriseTabId;
type ImportMode = 'form' | 'excel' | 'csv' | 'json';

const SUPER_ADMIN_TAB_KEY = 'pes_superadmin_active_tab';
const SUPER_ADMIN_EDIT_KEY = 'pes_superadmin_edit_target';
const SUPER_ADMIN_ADVANCED_TABS = new Set<string>([
  'review-queue', 'duplicates', 'tickets', 'rankings', 'team', 'master-data', 'logs',
]);
const SUPER_ADMIN_VALID_TABS = new Set<string>([
  'overview', 'cms', 'colleges', 'edit-institution', 'review-queue', 'seo', 'add-new', 'leads',
  'one-shot-seo', 'email-broadcast',
  'footer-builder', 'counselling-modal', 'cookie-banner', 'entrance-exams', 'master-locations',
  'approvals', 'registered-parents', 'reviews-activity', 'institution-enquiries',
  'content', 'landing-pages', 'rankings', 'plans', 'team', 'site-control', 'mailboxes',
  'master-data', 'logs', 'duplicates', 'tickets',
]);

export const SuperAdminDashboard: React.FC = () => {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('overview');
  const [tabHydrated, setTabHydrated] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [showAdvancedTools, setShowAdvancedTools] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [colleges, setColleges] = useState<any[]>([]);
  const [flaggedColleges, setFlaggedColleges] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [featured, setFeatured] = useState<any[]>([]);
  const [recommended, setRecommended] = useState<any[]>([]);
  const [rankings, setRankings] = useState<any[]>([]);
  const [seoPages, setSeoPages] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [cms, setCms] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [brokenReport, setBrokenReport] = useState<any>(null);
  const [checkingLinks, setCheckingLinks] = useState(false);

  // Full-width Institutions Manager & Dedicated Editor
  const [instSearch, setInstSearch] = useState('');
  const [instSectionFilter, setInstSectionFilter] = useState('');
  const [instStatusFilter, setInstStatusFilter] = useState('');
  const [instPage, setInstPage] = useState(1);
  const [instTotal, setInstTotal] = useState(0);
  const [editingCollege, setEditingCollege] = useState<any>(null);
  const [editingSchool, setEditingSchool] = useState<any>(null);
  const [selectedCollegeIds, setSelectedCollegeIds] = useState<number[]>([]);
  const [selectedSchoolIds, setSelectedSchoolIds] = useState<number[]>([]);
  const [lastCreatedLink, setLastCreatedLink] = useState<string>('');
  const [editTab, setEditTab] = useState<'basic' | 'packages' | 'seo' | 'warnings'>('basic');

  // Add New School / College state
  const [importMode, setImportMode] = useState<ImportMode>('form');
  const [targetSection, setTargetSection] = useState<'management' | 'engineering' | 'boarding_school'>('management');
  const [addToFeatured, setAddToFeatured] = useState(true);
  const [featuredBadge, setFeaturedBadge] = useState('Featured');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState('');
  const initialFormData = {
    name: '',
    popular_name: '',
    country: 'India',
    city: '',
    state: '',
    locality: '',
    address: '',
    pincode: '',
    latitude: '',
    longitude: '',
    phone: '',
    email: '',
    website: '',
    streams: '',
    specialties: '',
    institution_type: 'college',
    ownership: 'Private',
    established_year: '',
    affiliation: '',
    accreditation: '',
    rating: '4.5',
    boards: 'CBSE',
    boarding_type: 'Full Boarding',
    gender_type: 'Co-ed',
    grades_offered: 'Class IV to XII',
    medium_of_instruction: 'English',
    annual_fee_min_inr: '',
    annual_fee_max_inr: '',
    degree: '',
    highest_package_lpa: '',
    average_package_lpa: '',
    median_package_lpa: '',
    placement_percent: '',
    logo_url: '',
    cover_image_url: '',
    description: '',
    campus_description: '',
    // Child sections (JSON arrays/objects)
    courses: '',
    fees: '',
    placements: '',
    recruiters: '',
    cutoffs: '',
    rankings: '',
    scholarships: '',
    important_dates: '',
    entrance_exams: '',
    highlights: '',
    facilities: '',
    contacts: '',
    social_links: '',
    documents: '',
    images: '',
    faqs: '',
  };
  const [formData, setFormData] = useState(initialFormData);

  // Showcase (Featured, Top Ranked, Recommended)
  const [showcaseTarget, setShowcaseTarget] = useState<'featured' | 'rankings' | 'recommended'>('featured');
  const [showcaseForm, setShowcaseForm] = useState({
    kind: 'boarding_school',
    institution_id: '',
    section: 'boarding_school',
    badge: 'Featured',
    rank_display: '#1',
    metric_label: 'Overall Score',
    metric_value: '98.5 / 100',
    order: 0,
  });

  // Showcase picker helpers: live search + live list (not limited to the cached homepage aggregate)
  const [showcaseSearch, setShowcaseSearch] = useState('');
  const [showcaseOptions, setShowcaseOptions] = useState<any[]>([]);
  const [showcaseOptionsLoading, setShowcaseOptionsLoading] = useState(false);
  const [showcaseItems, setShowcaseItems] = useState<any[]>([]);
  const [selectedShowcaseIds, setSelectedShowcaseIds] = useState<number[]>([]);
  const [showcaseSaving, setShowcaseSaving] = useState(false);

  // Per-institution SEO editor
  const [seoInstKind, setSeoInstKind] = useState<'college' | 'boarding_school'>('college');
  const [seoInstId, setSeoInstId] = useState('');
  const [seoInstForm, setSeoInstForm] = useState({
    seo_title: '',
    seo_description: '',
    focus_keyword: '',
    canonical_url: '',
    meta_robots: 'index, follow',
    image_alt_text: '',
  });

  const loadAll = async (pageNum = instPage) => {
    try {
      const [sRes, hpRes, cRes, fRes, bRes, instBsRes, lRes, seoRes] = await Promise.all([
        api.get('/auth/dashboard-stats/'),
        api.get('/sections/homepage/'),
        api.get(`/colleges/?page=${pageNum}&page_size=50${instSearch ? `&search=${encodeURIComponent(instSearch)}` : ''}${instSectionFilter && instSectionFilter !== 'boarding_school' ? `&section=${instSectionFilter}` : ''}${instStatusFilter ? `&status=${instStatusFilter}` : ''}`),
        api.get('/colleges/?has_warnings=true&page_size=50'),
        api.get(`/boarding-schools/?page=${pageNum}&page_size=50${instSearch ? `&search=${encodeURIComponent(instSearch)}` : ''}`),
        api.get(`/institutions/?category=boarding&all=true`),
        api.get('/leads/?page_size=100'),
        api.get('/sections/seo-pages/'),
      ]);
      setStats(sRes.data);
      setCms(hpRes.data?.content || null);
      setFeatured(hpRes.data?.featured || []);
      setRecommended(hpRes.data?.recommended || []);
      setRankings(hpRes.data?.rankings || []);
      setColleges(cRes.data?.results || cRes.data || []);
      setInstTotal(cRes.data?.count ?? (cRes.data?.results || cRes.data || []).length);
      setFlaggedColleges(fRes.data?.results || fRes.data || []);
      const bsPrimary = bRes.data?.results || bRes.data || [];
      const bsInst = (instBsRes.data?.results || instBsRes.data || []).filter((x: any) =>
        !instSearch ||
        `${x.name} ${x.city} ${x.state}`.toLowerCase().includes(instSearch.toLowerCase())
      );
      setSchools(bsPrimary.length > 0 ? bsPrimary : bsInst);
      setLeads(lRes.data?.results || lRes.data || []);
      setSeoPages(seoRes.data?.results || seoRes.data || []);
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        router.push('/super-admin/login');
      }
    } finally {
      setInitialLoading(false);
    }
  };

  const handleResolveWarning = async (id: number, markVerified: boolean) => {
    await api.patch(`/colleges/${id}/`, {
      data_warnings: [],
      ...(markVerified ? { is_verified: true } : {}),
    });
    setMsg(markVerified ? 'Warnings cleared & college marked Verified!' : 'Warnings cleared.');
    loadAll();
  };

  const handleSaveCollegeEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollege?.id) return;
    await api.patch(`/colleges/${editingCollege.id}/`, {
      sections: editingCollege.sections || [],
      streams: editingCollege.streams || [],
      name: editingCollege.name,
      popular_name: editingCollege.popular_name,
      slug: editingCollege.slug,
      canonical_key: editingCollege.canonical_key,
      country: editingCollege.country || 'India',
      city: editingCollege.city,
      state: editingCollege.state,
      locality: editingCollege.locality,
      address: editingCollege.address,
      pincode: editingCollege.pincode,
      latitude: editingCollege.latitude || null,
      longitude: editingCollege.longitude || null,
      website: editingCollege.website,
      phone: editingCollege.phone,
      email: editingCollege.email,
      extra_reviews: Number(editingCollege.extra_reviews || 0),
      extra_views: Number(editingCollege.extra_views || 0),
      manual_rating: editingCollege.manual_rating === '' || editingCollege.manual_rating === undefined || editingCollege.manual_rating === null ? null : Number(editingCollege.manual_rating),
      institution_type: editingCollege.institution_type,
      ownership: editingCollege.ownership,
      established_year: editingCollege.established_year || null,
      affiliation: editingCollege.affiliation,
      accreditation: editingCollege.accreditation || [],
      specialties: editingCollege.specialties || [],
      logo_url: editingCollege.logo_url,
      cover_image_url: editingCollege.cover_image_url,
      status: editingCollege.status,
      is_verified: Boolean(editingCollege.is_verified),
      highest_package_lpa: editingCollege.highest_package_lpa || null,
      average_package_lpa: editingCollege.average_package_lpa || null,
      median_package_lpa: editingCollege.median_package_lpa || null,
      placement_percent: editingCollege.placement_percent || null,
      description: editingCollege.description,
      campus_description: editingCollege.campus_description,
      seo_title: editingCollege.seo_title,
      seo_description: editingCollege.seo_description,
      focus_keyword: editingCollege.focus_keyword,
      canonical_url: editingCollege.canonical_url,
      meta_robots: editingCollege.meta_robots,
      image_alt_text: editingCollege.image_alt_text,
    });
    setMsg(`Saved changes for ${editingCollege.name}!`);
    setEditingCollege(null);
    loadAll();
  };

  // Showcase: search the institution dropdown on the server (not just the first 50 rows)
  useEffect(() => {
    if (tab !== 'cms') return;
    let active = true;
    setShowcaseOptionsLoading(true);
    const t = setTimeout(async () => {
      try {
        const p = new URLSearchParams({ page_size: '50' });
        if (showcaseSearch.trim()) p.set('search', showcaseSearch.trim());
        const res = await api.get(`${showcaseForm.kind === 'college' ? '/colleges' : '/boarding-schools'}/?${p.toString()}`);
        if (active) setShowcaseOptions(res.data?.results || res.data || []);
      } catch {
        if (active) setShowcaseOptions([]);
      } finally {
        if (active) setShowcaseOptionsLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, showcaseForm.kind, showcaseSearch]);

  // Showcase: load the real list for the selected tab (Featured / Top Ranked / Recommended)
  useEffect(() => {
    if (tab !== 'cms') return;
    loadShowcaseItems(showcaseTarget);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, showcaseTarget]);

  useEffect(() => {
    if (!localStorage.getItem('aq_access_token')) return;
    const t = setTimeout(async () => {
      const p = new URLSearchParams({ page_size: '50' });
      if (instSearch.trim()) p.set('search', instSearch.trim());
      if (instSectionFilter) p.set('section', instSectionFilter);
      if (instStatusFilter) p.set('status', instStatusFilter);
      const res = await api.get(`/colleges/?${p.toString()}`);
      setColleges(res.data?.results || res.data || []);
    }, 250);
    return () => clearTimeout(t);
  }, [instSearch, instSectionFilter, instStatusFilter]);

  // Restore active Super Admin page/tab from URL ?tab= or sessionStorage on refresh
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const restoreFromLocation = () => {
      const sp = new URLSearchParams(window.location.search);
      const urlTab = (sp.get('tab') || '').trim();
      let savedTab = '';
      try {
        savedTab = sessionStorage.getItem(SUPER_ADMIN_TAB_KEY) || '';
      } catch {
        savedTab = '';
      }
      const chosen = SUPER_ADMIN_VALID_TABS.has(urlTab)
        ? urlTab
        : SUPER_ADMIN_VALID_TABS.has(savedTab)
        ? savedTab
        : 'overview';

      if (SUPER_ADMIN_ADVANCED_TABS.has(chosen)) {
        setShowAdvancedTools(true);
      }

      if (chosen === 'edit-institution') {
        const editKind = sp.get('editKind') || (() => {
          try { return JSON.parse(sessionStorage.getItem(SUPER_ADMIN_EDIT_KEY) || '{}').kind || ''; } catch { return ''; }
        })();
        const editId = sp.get('editId') || (() => {
          try { return String(JSON.parse(sessionStorage.getItem(SUPER_ADMIN_EDIT_KEY) || '{}').id || ''); } catch { return ''; }
        })();
        if (editKind && editId) {
          setTab('edit-institution');
          const endpoint = editKind === 'boarding_school' ? `/boarding-schools/${editId}/` : `/colleges/${editId}/`;
          api.get(endpoint)
            .then((res) => {
              if (editKind === 'boarding_school') {
                setEditingCollege(null);
                setEditingSchool(res.data);
              } else {
                setEditingSchool(null);
                setEditingCollege(res.data);
              }
            })
            .catch(() => {
              setTab('colleges');
            });
        } else {
          setTab('colleges');
        }
      } else {
        setTab(chosen as TabId);
      }
      setTabHydrated(true);
    };

    restoreFromLocation();
    window.addEventListener('popstate', restoreFromLocation);
    return () => window.removeEventListener('popstate', restoreFromLocation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist active tab (and editing institution target) to URL query + sessionStorage
  useEffect(() => {
    if (!tabHydrated || typeof window === 'undefined') return;
    try {
      sessionStorage.setItem(SUPER_ADMIN_TAB_KEY, tab);
    } catch {
      // Ignore storage quota errors
    }
    const sp = new URLSearchParams(window.location.search);
    if (tab === 'overview') {
      sp.delete('tab');
    } else {
      sp.set('tab', tab);
    }

    if (tab === 'edit-institution') {
      const editKind = editingSchool?.id ? 'boarding_school' : editingCollege?.id ? 'college' : '';
      const editId = editingSchool?.id || editingCollege?.id || '';
      if (editKind && editId) {
        sp.set('editKind', editKind);
        sp.set('editId', String(editId));
        try {
          sessionStorage.setItem(SUPER_ADMIN_EDIT_KEY, JSON.stringify({ kind: editKind, id: editId }));
        } catch {
          // Ignore
        }
      }
    } else {
      sp.delete('editKind');
      sp.delete('editId');
      try {
        sessionStorage.removeItem(SUPER_ADMIN_EDIT_KEY);
      } catch {
        // Ignore
      }
    }

    const qs = sp.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [tab, tabHydrated, editingCollege?.id, editingSchool?.id]);

  useEffect(() => {
    if (!localStorage.getItem('aq_access_token')) {
      router.push('/super-admin/login');
      return;
    }
    loadAll();
  }, []);

  const handleUniversalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      if (importMode === 'form') {
        const payload: any = {
          ...formData,
          section: targetSection,
          add_to_featured: addToFeatured,
          featured_badge: featuredBadge,
        };
        const jsonKeys = [
          'courses', 'fees', 'placements', 'cutoffs', 'rankings', 'scholarships',
          'important_dates', 'entrance_exams', 'highlights', 'facilities', 'contacts',
          'social_links', 'documents', 'images', 'faqs',
        ];
        for (const k of jsonKeys) {
          const raw = (formData as any)[k]?.trim();
          if (!raw) {
            delete payload[k];
          } else {
            try {
              payload[k] = JSON.parse(raw);
            } catch {
              setMsg(`Invalid JSON in "${k}" field. Please enter valid JSON or leave blank.`);
              return;
            }
          }
        }
        if (formData.recruiters.trim()) {
          const r = formData.recruiters.trim();
          payload.recruiters = r.startsWith('[')
            ? JSON.parse(r)
            : r.split(',').map((s) => s.trim()).filter(Boolean);
        } else {
          delete payload.recruiters;
        }
        const res = await api.post('/auth/universal-import/', payload);
        setMsg(res.data.message);
        setFormData(initialFormData);
      } else if (importMode === 'json' && !uploadFile) {
        const res = await api.post('/auth/universal-import/', {
          section: targetSection,
          add_to_featured: addToFeatured,
          featured_badge: featuredBadge,
          data: jsonText,
        });
        setMsg(res.data.message);
      } else {
        if (!uploadFile) {
          setMsg('Please choose a file to upload.');
          return;
        }
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('section', targetSection);
        fd.append('add_to_featured', String(addToFeatured));
        fd.append('featured_badge', featuredBadge);
        const res = await api.post('/auth/universal-import/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setMsg(res.data.message);
        setUploadFile(null);
      }
      await loadAll();
    } catch (err: any) {
      setMsg(err.response?.data?.error || 'Import failed.');
    }
  };

  const apiErrorText = (err: any): string => {
    const d = err?.response?.data;
    if (!d) return err?.message || 'Something went wrong.';
    if (typeof d === 'string') return d;
    if (d.detail) return String(d.detail);
    const first = Object.entries(d)[0];
    if (!first) return err?.message || 'Something went wrong.';
    const [k, v] = first as [string, any];
    const text = Array.isArray(v) ? v.join(' ') : String(v);
    return k === 'non_field_errors' ? text : `${k}: ${text}`;
  };

  const loadShowcaseItems = async (target = showcaseTarget) => {
    try {
      const res = await api.get(`/sections/${target}/?page_size=200`);
      setShowcaseItems(res.data?.results || res.data || []);
      setSelectedShowcaseIds([]);
    } catch {
      setShowcaseItems([]);
      setSelectedShowcaseIds([]);
    }
  };

  const handleAddShowcase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showcaseForm.institution_id) {
      setMsg('Please select a school / college first.');
      return;
    }
    // A boarding school always belongs to the boarding_school section.
    const section = showcaseForm.kind === 'boarding_school' ? 'boarding_school' : showcaseForm.section === 'boarding_school' ? 'management' : showcaseForm.section;
    const payload: any = {
      section,
      badge: showcaseForm.badge,
      order: Number(showcaseForm.order) || 0,
      is_active: true,
    };
    if (showcaseForm.kind === 'college') payload.college = Number(showcaseForm.institution_id);
    else payload.boarding_school = Number(showcaseForm.institution_id);

    if (showcaseTarget === 'rankings') {
      payload.rank_display = showcaseForm.rank_display;
      payload.metric_label = showcaseForm.metric_label;
      payload.metric_value = showcaseForm.metric_value;
    }

    setShowcaseSaving(true);
    try {
      await api.post(`/sections/${showcaseTarget}/`, payload);
      setMsg(`✅ Added to ${showcaseTarget === 'rankings' ? 'Top Ranked' : showcaseTarget} showcase!`);
      setShowcaseForm({ ...showcaseForm, institution_id: '' });
      await Promise.all([loadShowcaseItems(), loadAll()]);
    } catch (err: any) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        setMsg('⚠️ Your session expired or you do not have Super Admin permission. Please log in again.');
      } else {
        setMsg(`⚠️ Could not add: ${apiErrorText(err)}`);
      }
    } finally {
      setShowcaseSaving(false);
    }
  };

  const handleRemoveShowcase = async (id: number) => {
    try {
      await api.delete(`/sections/${showcaseTarget}/${id}/`);
      setMsg('Removed from showcase.');
      await Promise.all([loadShowcaseItems(), loadAll()]);
    } catch (err: any) {
      setMsg(`⚠️ Could not remove: ${apiErrorText(err)}`);
    }
  };

  const handleBulkClearShowcase = async (ids?: number[]) => {
    const label = showcaseTarget === 'rankings' ? 'Top Ranked' : showcaseTarget;
    if (!ids?.length && !window.confirm(`Remove ALL items from ${label}? You can re-add your chosen institutions anytime.`)) {
      return;
    }
    setShowcaseSaving(true);
    try {
      const res = await api.post('/superadmin/showcase-clear/', {
        target: showcaseTarget,
        ...(ids && ids.length > 0 ? { ids } : {}),
      });
      setMsg(`✅ Removed ${res.data?.deleted ?? ''} item(s) from ${label}.`);
      await Promise.all([loadShowcaseItems(), loadAll()]);
    } catch (err: any) {
      setMsg(`⚠️ Could not clear ${label}: ${apiErrorText(err)}`);
    } finally {
      setShowcaseSaving(false);
    }
  };

  const handleSaveListingSEO = async (page: any) => {
    await api.patch(`/sections/seo-pages/${page.id}/`, {
      seo_title: page.seo_title,
      seo_description: page.seo_description,
      focus_keyword: page.focus_keyword,
      canonical_url: page.canonical_url,
      meta_robots: page.meta_robots,
    });
    setMsg(`Saved SEO metadata for "${page.page_key}"!`);
  };

  const handleLoadInstSEO = async (kind: 'college' | 'boarding_school', id: string) => {
    setSeoInstKind(kind);
    setSeoInstId(id);
    if (!id) return;
    const res = await api.get(kind === 'college' ? `/colleges/${id}/` : `/boarding-schools/${id}/`);
    setSeoInstForm({
      seo_title: res.data.seo_title || '',
      seo_description: res.data.seo_description || '',
      focus_keyword: res.data.focus_keyword || '',
      canonical_url: res.data.canonical_url || '',
      meta_robots: res.data.meta_robots || 'index, follow',
      image_alt_text: res.data.image_alt_text || '',
    });
  };

  const handleSaveInstSEO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seoInstId) return;
    await api.patch(
      seoInstKind === 'college' ? `/colleges/${seoInstId}/` : `/boarding-schools/${seoInstId}/`,
      seoInstForm
    );
    setMsg('Saved institution SEO & image alt text!');
    loadAll();
  };

  const handleCheckBrokenLinks = async () => {
    setCheckingLinks(true);
    try {
      const res = await api.get('/auth/check-broken-links/');
      setBrokenReport(res.data);
    } finally {
      setCheckingLinks(false);
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cms?.id) return;
    await api.patch(`/sections/content/${cms.id}/`, cms);
    setMsg('Homepage content saved to PostgreSQL!');
    loadAll();
  };

  const logout = () => {
    localStorage.removeItem('aq_access_token');
    localStorage.removeItem('aq_refresh_token');
    router.push('/super-admin/login');
  };

  return (
    <div className="min-h-screen bg-surface text-slate-900">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#2c0949] via-[#430d6e] to-[#5b2a86] text-white px-4 sm:px-6 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRailCollapsed(!railCollapsed)}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold"
            aria-label="Toggle Menu"
          >
            ☰
          </button>
          <Logo animated={false} isDark={true} className="h-8 sm:h-9 w-auto" />
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white font-bold tracking-wide">
            <span className="w-1.5 h-1.5 rounded-full bg-[#fc7129] animate-pulse" />
            Super Admin Console
          </span>
        </div>


        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell darkHeader />
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary-fixed/30 bg-primary-container/60 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-primary-container"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary-fixed/30 bg-primary-container/60 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-primary-container"
          >
            View Live Site ↗
          </a>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary-fixed/30 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-57px)] w-full">
        {/* LEFT COLLAPSIBLE RAIL (240px) — ROYAL BLUE */}
        <aside
          className={`shrink-0 sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto bg-[#260840] text-white flex flex-col justify-between transition-all duration-300 shadow-xl border-r border-white/10 ${
            railCollapsed ? 'w-[68px]' : 'w-[240px]'
          }`}
        >
          <div className="p-3 space-y-1.5">
            <button
              type="button"
              onClick={() => setRailCollapsed(!railCollapsed)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-primary-fixed hover:bg-primary-container border border-primary-container/60 mb-2"
            >
              {!railCollapsed && <span>Workspace Menu</span>}
              <span>{railCollapsed ? '»' : '«'}</span>
            </button>

            {[
              {
                group: 'Core Operations',
                items: [
                  { id: 'overview', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Dashboard' },
                  {
                    id: 'colleges',
                    icon: <Building2 className="w-4 h-4" />,
                    label: `All Institutions (${(stats?.colleges_count ?? colleges.length) + (stats?.boarding_schools_count ?? schools.length)})`,
                  },
                  { id: 'add-new', icon: <PlusCircle className="w-4 h-4" />, label: 'Add School / College' },
                  { id: 'review-queue', icon: <AlertTriangle className="w-4 h-4" />, label: `Review Queue (${flaggedColleges.length})` },
                  { id: 'duplicates', icon: <Building2 className="w-4 h-4" />, label: 'Duplicates Detector' },
                ],
              },
              {
                group: 'Users & Enquiries',
                items: [
                  { id: 'approvals', icon: <AlertTriangle className="w-4 h-4" />, label: 'Owners & Approvals' },
                  { id: 'registered-parents', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Registered Parents' },
                  { id: 'reviews-activity', icon: <MessageSquare className="w-4 h-4" />, label: 'Reviews & Shortlists' },
                  { id: 'institution-enquiries', icon: <MessageSquare className="w-4 h-4" />, label: 'Enquiries (Institution)' },
                  { id: 'leads', icon: <MessageSquare className="w-4 h-4" />, label: `Counselling Leads (${leads.length})` },
                  { id: 'tickets', icon: <MessageSquare className="w-4 h-4" />, label: 'Tickets Inbox' },
                ],
              },
              {
                group: 'Website & Builders',
                items: [
                  { id: 'cms', icon: <Home className="w-4 h-4" />, label: 'Edit Homepage Content' },
                  { id: 'footer-builder', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Footer Builder' },
                  { id: 'counselling-modal', icon: <MessageSquare className="w-4 h-4" />, label: 'Counselling Modal' },
                  { id: 'cookie-banner', icon: <AlertTriangle className="w-4 h-4" />, label: 'Cookie Banner & Consent' },
                  { id: 'entrance-exams', icon: <SearchCheck className="w-4 h-4" />, label: 'Entrance Exams' },
                  { id: 'master-locations', icon: <Building2 className="w-4 h-4" />, label: 'Locations (Master)' },
                  { id: 'content', icon: <Home className="w-4 h-4" />, label: 'Blogs & Articles' },
                  { id: 'landing-pages', icon: <SearchCheck className="w-4 h-4" />, label: 'Listing SEO & About' },
                  { id: 'one-shot-seo', icon: <SearchCheck className="w-4 h-4" />, label: 'One-Shot SEO & Helplines' },
                  { id: 'email-broadcast', icon: <MessageSquare className="w-4 h-4" />, label: 'Email Templates & Broadcast' },
                  { id: 'seo', icon: <SearchCheck className="w-4 h-4" />, label: 'SEO & URLs Manager' },
                  { id: 'rankings', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Rankings Control' },
                ],
              },
              {
                group: 'System & Billing',
                items: [
                  { id: 'plans', icon: <PlusCircle className="w-4 h-4" />, label: 'Plans & Billing' },
                  { id: 'team', icon: <LayoutDashboard className="w-4 h-4" />, label: 'Team & RBAC' },
                  { id: 'site-control', icon: <Home className="w-4 h-4" />, label: 'Site, SMTP & Popup' },
                  { id: 'mailboxes', icon: <Mail className="w-4 h-4" />, label: 'Mailboxes' },
                  { id: 'master-data', icon: <Building2 className="w-4 h-4" />, label: 'Master Data & Synonyms' },
                  { id: 'logs', icon: <AlertTriangle className="w-4 h-4" />, label: 'Logs & Revert' },
                ],
              },
            ].map((sec) => {
              const hiddenIds = new Set(['review-queue', 'duplicates', 'tickets', 'rankings', 'team', 'master-data', 'logs']);
              const visibleItems = showAdvancedTools ? sec.items : sec.items.filter((it) => !hiddenIds.has(it.id));
              if (visibleItems.length === 0) return null;
              return (
              <div key={sec.group} className="space-y-1 pt-2 first:pt-0">
                {!railCollapsed && (
                  <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-purple-300/70 pb-1">
                    {sec.group}
                  </p>
                )}
                {visibleItems.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as TabId)}
                    title={t.label}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-all text-left cursor-pointer ${
                      tab === t.id
                        ? 'bg-white text-[#35115c] shadow-md font-bold border-l-4 border-[#fc7129]'
                        : 'text-purple-100/80 hover:bg-white/10 hover:text-white font-medium'
                    }`}
                  >
                    <span className={`shrink-0 ${tab === t.id ? 'text-[#fc7129]' : ''}`}>{t.icon}</span>
                    {!railCollapsed && <span className="truncate">{t.label}</span>}
                  </button>
                ))}
              </div>
              );
            })}

            {!railCollapsed && (
              <button
                type="button"
                onClick={() => setShowAdvancedTools((v) => !v)}
                className="w-full mt-2 px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-[11px] font-bold text-purple-200 transition cursor-pointer text-left flex items-center justify-between"
              >
                <span>{showAdvancedTools ? 'Hide Advanced Tools' : 'Show Advanced Tools (7)'}</span>
                <span>{showAdvancedTools ? '▴' : '▾'}</span>
              </button>
            )}
          </div>
          {!railCollapsed && (
            <div className="p-4 border-t border-primary-container text-[11px] text-primary-fixed-dim">
              Full-Width Super Admin · PostgreSQL
            </div>
          )}
        </aside>

        {/* FULL-WIDTH MAIN CONTENT AREA */}
        <main key={tab} className="flex-1 min-w-0 p-6 md:p-8 space-y-6 bg-surface animate-fadeIn">
        {initialLoading && (
          <div className="space-y-6 animate-pulse" aria-label="Loading Super Admin workspace">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white border border-primary-container/15 rounded-xl p-5 space-y-3">
                  <div className="h-3 w-28 bg-surface-container rounded" />
                  <div className="h-8 w-16 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
            <div className="bg-white border border-primary-container/15 rounded-2xl p-6 space-y-3">
              <div className="h-5 w-48 bg-surface-container rounded" />
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 w-full bg-slate-100 rounded-lg" />
              ))}
            </div>
          </div>
        )}
        {!initialLoading && (
        <>
        {msg && (
          <div className="p-3.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-blue-800 text-sm flex justify-between items-center shadow-sm">
            <span>{msg}</span>
            <button type="button" onClick={() => setMsg('')} className="text-xs underline font-semibold">Dismiss</button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Hero Executive Banner */}
            <div className="rounded-3xl bg-gradient-to-r from-[#35115c] via-[#4d1b80] to-[#6e2ca8] p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#fc7129]/20 blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div>
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-amber-300 bg-white/10 px-3 py-1 rounded-full mb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    Live Marketplace Control Center
                  </span>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold">Welcome back, Super Admin</h1>
                  <p className="text-xs sm:text-sm text-purple-100 mt-1 max-w-xl">
                    Monitor institutions, approve owner submissions, publish SEO blogs, and manage live enquiries in real time.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('add-new')}
                    className="rounded-xl bg-[#fc7129] hover:bg-[#ea580c] px-4 py-2.5 text-xs font-bold text-white shadow-md transition cursor-pointer"
                  >
                    + Add Institution
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('approvals')}
                    className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                  >
                    Owners &amp; Approvals
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('content')}
                    className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer"
                  >
                    Write Blog
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Colleges', val: stats?.colleges_count ?? '…', accent: 'border-l-purple-600 text-purple-700', target: 'colleges' as TabId },
                { label: 'Management Colleges', val: stats?.management_colleges ?? '…', accent: 'border-l-indigo-600 text-indigo-700', target: 'colleges' as TabId },
                { label: 'Engineering Colleges', val: stats?.engineering_colleges ?? '…', accent: 'border-l-blue-600 text-blue-700', target: 'colleges' as TabId },
                { label: 'Boarding Schools', val: stats?.boarding_schools_count ?? '…', accent: 'border-l-emerald-600 text-emerald-700', target: 'colleges' as TabId },
                { label: 'Featured Showcase', val: stats?.featured_count ?? '…', accent: 'border-l-orange-500 text-orange-600', target: 'cms' as TabId },
                { label: 'Top Ranked Showcase', val: stats?.rankings_count ?? '…', accent: 'border-l-amber-500 text-amber-600', target: 'rankings' as TabId },
                { label: 'Recommended Showcase', val: stats?.recommended_count ?? '…', accent: 'border-l-pink-600 text-pink-600', target: 'cms' as TabId },
                { label: 'Counselling Leads', val: stats?.leads_count ?? '…', accent: 'border-l-rose-600 text-rose-600', target: 'leads' as TabId },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => {
                    if (card.label === 'Boarding Schools') setInstSectionFilter('boarding_school');
                    else if (card.label === 'Management Colleges') setInstSectionFilter('management');
                    else if (card.label === 'Engineering Colleges') setInstSectionFilter('engineering');
                    else if (card.label === 'Total Colleges') setInstSectionFilter('');
                    setTab(card.target);
                  }}
                  className={`text-left bg-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 border border-purple-100 border-l-4 ${card.accent} rounded-2xl p-5 cursor-pointer group`}
                >
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{card.label}</div>
                  <div className="text-3xl font-extrabold mt-2 text-slate-900 tabular-nums group-hover:scale-105 transition-transform origin-left">{card.val}</div>
                </button>
              ))}
            </div>

            {/* Quick Workspace Shortcuts */}
            <div className="bg-white shadow-sm border border-purple-100 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#35115c]">Quick Workspace Shortcuts</h2>
                <span className="text-xs text-slate-500">Jump straight to any module</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { title: 'Add Institution', desc: '10-tab form, Excel/CSV/JSON import', tabId: 'add-new' as TabId, badge: 'Create' },
                  { title: 'Owners & Approvals', desc: 'Approve owners, linked campuses & edits', tabId: 'approvals' as TabId, badge: 'Review' },
                  { title: 'Blogs & Articles', desc: 'Draft, schedule or publish SEO guides', tabId: 'content' as TabId, badge: 'CMS' },
                  { title: 'Listing SEO & About', desc: 'Edit title, meta, about & FAQs per URL', tabId: 'landing-pages' as TabId, badge: 'SEO' },
                ].map((q) => (
                  <button
                    key={q.title}
                    type="button"
                    onClick={() => setTab(q.tabId)}
                    className="text-left rounded-2xl border border-purple-100 bg-[#faf7fd] hover:bg-purple-50 hover:border-primary/30 p-4 transition-all hover:-translate-y-0.5 cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-bold text-[#35115c] group-hover:text-[#fc7129] transition-colors">{q.title}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-100 text-[#430d6e]">{q.badge}</span>
                    </div>
                    <p className="text-xs text-slate-600">{q.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'add-new' && (
          <div className="space-y-4">
            {lastCreatedLink && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex justify-between items-center">
                <span>Saved &amp; live in PostgreSQL!</span>
                <a href={lastCreatedLink} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs py-1.5 px-3">
                  View Public Profile ↗
                </a>
              </div>
            )}
            <AddInstitutionWizard
              onSaved={async (message, slug, kind) => {
                setMsg(message);
                if (slug) {
                  setLastCreatedLink(`/${kind === 'boarding_school' ? 'boarding-school' : 'college'}/${slug}`);
                }
                await loadAll();
              }}
            />
          </div>
        )}

        {tab === 'cms' && (
          <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">Homepage Showcase Manager (Featured · Top Ranked · Recommended)</h2>
              <div className="flex gap-2">
                {(['featured', 'rankings', 'recommended'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setShowcaseTarget(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      showcaseTarget === t ? 'bg-primary text-white' : 'bg-white border border-slate-300 text-slate-500'
                    }`}
                  >
                    {t === 'rankings' ? 'Top Ranked' : t}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddShowcase} className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <select
                value={showcaseForm.kind}
                onChange={(e) => {
                  const kind = e.target.value;
                  setShowcaseSearch('');
                  setShowcaseForm({
                    ...showcaseForm,
                    kind,
                    institution_id: '',
                    section: kind === 'boarding_school' ? 'boarding_school' : showcaseForm.section === 'boarding_school' ? 'management' : showcaseForm.section,
                  });
                }}
                className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="college">College</option>
                <option value="boarding_school">Boarding School</option>
              </select>
              <input
                value={showcaseSearch}
                onChange={(e) => setShowcaseSearch(e.target.value)}
                placeholder="Search name / city…"
                className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <select
                value={showcaseForm.institution_id}
                onChange={(e) => setShowcaseForm({ ...showcaseForm, institution_id: e.target.value })}
                className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">{showcaseOptionsLoading ? 'Searching…' : showcaseOptions.length ? 'Select Institution…' : 'No match found'}</option>
                {showcaseOptions.map((item: any) => (
                  <option key={item.id} value={item.id}>{item.name} ({item.city})</option>
                ))}
              </select>
              {showcaseForm.kind === 'boarding_school' ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-600">Section: Boarding School</div>
              ) : (
                <select value={showcaseForm.section === 'boarding_school' ? 'management' : showcaseForm.section} onChange={(e) => setShowcaseForm({ ...showcaseForm, section: e.target.value })} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="management">Management</option>
                  <option value="engineering">Engineering</option>
                </select>
              )}
              {showcaseTarget === 'rankings' ? (
                <input value={showcaseForm.rank_display} onChange={(e) => setShowcaseForm({ ...showcaseForm, rank_display: e.target.value })} placeholder="Rank (#1)" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              ) : (
                <input value={showcaseForm.badge} onChange={(e) => setShowcaseForm({ ...showcaseForm, badge: e.target.value })} placeholder="Badge" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              )}
              <button type="submit" disabled={showcaseSaving} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer justify-center disabled:opacity-60">
                {showcaseSaving ? 'Adding…' : `+ Add to ${showcaseTarget === 'rankings' ? 'Top Ranked' : showcaseTarget}`}
              </button>
            </form>

            <div className="space-y-2">
              {showcaseItems.length === 0 ? (
                <p className="text-sm text-slate-500">Nothing added to this showcase yet.</p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-200 bg-purple-50/50 px-3 py-2 text-xs">
                  <label className="inline-flex items-center gap-2 font-bold text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showcaseItems.length > 0 && selectedShowcaseIds.length === showcaseItems.length}
                      onChange={() =>
                        setSelectedShowcaseIds(
                          selectedShowcaseIds.length === showcaseItems.length
                            ? []
                            : showcaseItems.map((it: any) => it.id)
                        )
                      }
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    <span>Select All ({showcaseItems.length})</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedShowcaseIds.length > 0 && (
                      <button
                        type="button"
                        disabled={showcaseSaving}
                        onClick={() => handleBulkClearShowcase(selectedShowcaseIds)}
                        className="rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 cursor-pointer disabled:opacity-60"
                      >
                        Remove Selected ({selectedShowcaseIds.length})
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={showcaseSaving}
                      onClick={() => handleBulkClearShowcase()}
                      className="rounded-lg border border-red-300 bg-white hover:bg-red-50 text-red-700 font-bold px-3 py-1.5 cursor-pointer disabled:opacity-60"
                    >
                      Clear All ({showcaseItems.length})
                    </button>
                  </div>
                </div>
              )}
              {showcaseItems.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-200 text-sm">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedShowcaseIds.includes(item.id)}
                      onChange={() =>
                        setSelectedShowcaseIds((prev) =>
                          prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                        )
                      }
                      className="h-4 w-4 accent-primary cursor-pointer"
                    />
                    <div>
                      <strong>{item.college_data?.name || item.boarding_school_data?.name}</strong>{' '}
                      <span className="text-xs text-primary">({item.section} · {item.rank_display || item.badge})</span>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveShowcase(item.id)}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'seo' && (
          <div className="space-y-8">
            {/* Listing Pages SEO */}
            <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold">Listing Page &amp; Homepage SEO Settings</h2>
              <p className="text-xs text-slate-500">
                Controls Custom SEO Title, Meta Description, Focus Keyword, Canonical URL, and Meta Robots for each listing page.
              </p>
              <div className="space-y-4">
                {seoPages.map((p, idx) => (
                  <div key={p.id} className="bg-white p-4 rounded-xl border border-primary-container/15 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-primary uppercase">{p.page_key}</span>
                      <button type="button" onClick={() => handleSaveListingSEO(p)} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs py-1.5 px-3">
                        Save SEO
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <input
                        value={p.seo_title || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, seo_title: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="SEO Title"
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <input
                        value={p.focus_keyword || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, focus_keyword: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="Focus Keyword"
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <select
                        value={p.meta_robots || 'index, follow'}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, meta_robots: e.target.value };
                          setSeoPages(next);
                        }}
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="index, follow">index, follow</option>
                        <option value="noindex, follow">noindex, follow</option>
                        <option value="index, nofollow">index, nofollow</option>
                        <option value="noindex, nofollow">noindex, nofollow</option>
                      </select>
                      <input
                        value={p.seo_description || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, seo_description: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="Meta Description"
                        className="md:col-span-2 bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                      <input
                        value={p.canonical_url || ''}
                        onChange={(e) => {
                          const next = [...seoPages];
                          next[idx] = { ...p, canonical_url: e.target.value };
                          setSeoPages(next);
                        }}
                        placeholder="Custom Canonical URL (optional)"
                        className="bg-white shadow-sm border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Institution SEO & Image Alt Text */}
            <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-4">
              <h2 className="text-xl font-semibold">Institution SEO Title, Meta Description &amp; Image Alt Text</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <select value={seoInstKind} onChange={(e) => handleLoadInstSEO(e.target.value as any, '')} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="college">College</option>
                  <option value="boarding_school">Boarding School</option>
                </select>
                <select value={seoInstId} onChange={(e) => handleLoadInstSEO(seoInstKind, e.target.value)} className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm">
                  <option value="">Select Institution to Edit SEO...</option>
                  {(seoInstKind === 'college' ? colleges : schools).map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>
              {seoInstId && (
                <form onSubmit={handleSaveInstSEO} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input value={seoInstForm.seo_title} onChange={(e) => setSeoInstForm({ ...seoInstForm, seo_title: e.target.value })} placeholder="Custom SEO Title Override" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={seoInstForm.focus_keyword} onChange={(e) => setSeoInstForm({ ...seoInstForm, focus_keyword: e.target.value })} placeholder="Focus Keyword" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={seoInstForm.canonical_url} onChange={(e) => setSeoInstForm({ ...seoInstForm, canonical_url: e.target.value })} placeholder="Canonical URL Override" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <input value={seoInstForm.image_alt_text} onChange={(e) => setSeoInstForm({ ...seoInstForm, image_alt_text: e.target.value })} placeholder="Image Alt Text" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <textarea value={seoInstForm.seo_description} onChange={(e) => setSeoInstForm({ ...seoInstForm, seo_description: e.target.value })} placeholder="Custom Meta Description Override" className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                  <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer w-fit">Save Institution SEO</button>
                </form>
              )}
            </div>

            {/* Broken Link Detection */}
            <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Broken Link Detection</h2>
                  <p className="text-xs text-slate-500">Scans external &amp; media URLs across Colleges and Boarding Schools.</p>
                </div>
                <button type="button" onClick={handleCheckBrokenLinks} disabled={checkingLinks} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-xs py-2.5 px-4 transition cursor-pointer">
                  {checkingLinks ? 'Scanning...' : 'Scan for Broken Links'}
                </button>
              </div>
              {brokenReport && (
                <div className="text-sm space-y-2">
                  <p>Checked {brokenReport.checked} link(s) · Broken: <strong className="text-red-600">{brokenReport.broken_count}</strong></p>
                  {brokenReport.results.map((r: any, i: number) => (
                    <div key={i} className="flex justify-between bg-white p-2.5 rounded-lg border border-slate-200 text-xs">
                      <span>{r.owner} ({r.kind}): {r.url}</span>
                      <span className={r.broken ? 'text-red-600 font-semibold' : 'text-primary'}>
                        {r.broken ? `BROKEN (${r.status})` : `OK (${r.status})`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'cms' && (
          <HomepageControlEditor onNotify={(m) => setMsg(m)} />
        )}

        {tab === 'cms' && cms && (
          <form onSubmit={handleSaveCms} className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-6">
            <h2 className="text-xl font-semibold">Legacy City &amp; Course Image Overrides</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input value={cms.hero_tag || ''} onChange={(e) => setCms({ ...cms, hero_tag: e.target.value })} placeholder="Hero Tag" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <input value={cms.hero_title || ''} onChange={(e) => setCms({ ...cms, hero_title: e.target.value })} placeholder="Hero Title" className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
              <textarea value={cms.hero_subtitle || ''} onChange={(e) => setCms({ ...cms, hero_subtitle: e.target.value })} placeholder="Hero Subtitle" className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            </div>

            {/* Popular Cities Custom Image URLs */}
            <div className="border-t border-slate-200 pt-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Popular Cities — Card Images</h3>
              <p className="text-xs text-slate-500">Set custom image URLs (or /cities/name.jpg) for any city card on the homepage.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from(new Set([
                  'Bengaluru', 'Hyderabad', 'Indore', 'Bhopal', 'Lucknow',
                  'Greater Noida', 'Ghaziabad', 'Meerut', 'Mumbai', 'Delhi',
                  ...Object.keys(cms.city_images || {}),
                ])).map((city) => (
                  <div key={city} className="flex items-center gap-2">
                    <span className="w-32 text-xs font-medium text-slate-700 shrink-0">{city}</span>
                    <input
                      value={(cms.city_images || {})[city] || ''}
                      onChange={(e) =>
                        setCms({
                          ...cms,
                          city_images: { ...(cms.city_images || {}), [city]: e.target.value },
                        })
                      }
                      placeholder="Image URL (optional override)"
                      className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Popular Courses Custom Image URLs */}
            <div className="border-t border-slate-200 pt-5 space-y-3">
              <h3 className="text-base font-semibold text-slate-900">Popular Courses — Card Images</h3>
              <p className="text-xs text-slate-500">Add optional thumbnail/banner image URLs for Popular Course cards on the homepage.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Array.from(new Set([
                  'B.Tech', 'BBA', 'M.Tech', 'PGDM', 'MBA', 'B.E.', 'BCA', 'MCA', 'B.Com',
                  ...Object.keys(cms.course_images || {}),
                ])).map((course) => (
                  <div key={course} className="flex items-center gap-2">
                    <span className="w-32 text-xs font-medium text-slate-700 shrink-0">{course}</span>
                    <input
                      value={(cms.course_images || {})[course] || ''}
                      onChange={(e) =>
                        setCms({
                          ...cms,
                          course_images: { ...(cms.course_images || {}), [course]: e.target.value },
                        })
                      }
                      placeholder="Image URL (optional)"
                      className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-xs py-2.5 px-4 transition cursor-pointer">Save Homepage Content</button>
          </form>
        )}

        {tab === 'edit-institution' && (editingCollege || editingSchool) && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setEditingCollege(null);
                  setEditingSchool(null);
                  setTab('colleges');
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to All Institutions
              </button>
            </div>
            {editingCollege && (
              <InstitutionRepeaterEditor
                kind="college"
                item={editingCollege}
                onChange={setEditingCollege}
                onRefresh={async () => {
                  const res = await api.get(`/colleges/${editingCollege.id}/`);
                  setEditingCollege(res.data);
                  await loadAll();
                }}
                onSaveBasic={handleSaveCollegeEdit}
                onClose={() => {
                  setEditingCollege(null);
                  setTab('colleges');
                }}
              />
            )}
            {editingSchool && (
              <InstitutionRepeaterEditor
                kind="boarding_school"
                item={editingSchool}
                onChange={setEditingSchool}
                onRefresh={async () => {
                  const res = await api.get(`/boarding-schools/${editingSchool.id}/`);
                  setEditingSchool(res.data);
                  await loadAll();
                }}
                onSaveBasic={async (e) => {
                  e.preventDefault();
                  await api.patch(`/boarding-schools/${editingSchool.id}/`, {
                    name: editingSchool.name,
                    popular_name: editingSchool.popular_name,
                    city: editingSchool.city,
                    state: editingSchool.state,
                    locality: editingSchool.locality,
                    address: editingSchool.address,
                    pincode: editingSchool.pincode,
                    website: editingSchool.website,
                    phone: editingSchool.phone,
                    email: editingSchool.email,
                    boards: Array.isArray(editingSchool.boards) ? editingSchool.boards : [],
                    boarding_type: editingSchool.boarding_type,
                    gender_type: editingSchool.gender_type,
                    grades_offered: editingSchool.grades_offered,
                    min_grade: editingSchool.min_grade,
                    max_grade: editingSchool.max_grade,
                    medium_of_instruction: editingSchool.medium_of_instruction,
                    ownership: editingSchool.ownership,
                    established_year: editingSchool.established_year || null,
                    campus_area_acres: editingSchool.campus_area_acres || null,
                    student_teacher_ratio: editingSchool.student_teacher_ratio || '',
                    total_students: editingSchool.total_students || null,
                    annual_fee_min_inr: editingSchool.annual_fee_min_inr || null,
                    annual_fee_max_inr: editingSchool.annual_fee_max_inr || null,
                    admission_fee_inr: editingSchool.admission_fee_inr || null,
                    logo_url: editingSchool.logo_url || '',
                    cover_image_url: editingSchool.cover_image_url || '',
                    extra_reviews: Number(editingSchool.extra_reviews || 0),
                    extra_views: Number(editingSchool.extra_views || 0),
                    manual_rating: editingSchool.manual_rating === '' || editingSchool.manual_rating === undefined || editingSchool.manual_rating === null ? null : Number(editingSchool.manual_rating),
                    description: editingSchool.description,
                    status: editingSchool.status,
                    is_verified: Boolean(editingSchool.is_verified),
                    seo_title: editingSchool.seo_title,
                    seo_description: editingSchool.seo_description,
                    canonical_url: editingSchool.canonical_url,
                  });
                  setMsg(`Saved changes for ${editingSchool.name}!`);
                  await loadAll();
                }}
                onClose={() => {
                  setEditingSchool(null);
                  setTab('colleges');
                }}
              />
            )}
          </div>
        )}

        {tab === 'colleges' && (
          <div className="space-y-6">
            <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    All Institutions ({instSectionFilter === 'boarding_school' ? schools.length : instTotal})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Unified Engineering, Management &amp; Boarding Schools manager.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(selectedCollegeIds.length > 0 || selectedSchoolIds.length > 0) && (
                    <button
                      type="button"
                      onClick={async () => {
                        const totalSel = selectedCollegeIds.length + selectedSchoolIds.length;
                        if (!window.confirm(`Delete ${totalSel} selected institution(s)?`)) return;
                        if (selectedCollegeIds.length > 0) {
                          await api.post('/colleges/bulk-delete/', { ids: selectedCollegeIds });
                        }
                        if (selectedSchoolIds.length > 0) {
                          await api.post('/boarding-schools/bulk-delete/', { ids: selectedSchoolIds });
                        }
                        setSelectedCollegeIds([]);
                        setSelectedSchoolIds([]);
                        setMsg(`Deleted ${totalSel} selected institution(s).`);
                        await loadAll(1);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Selected ({selectedCollegeIds.length + selectedSchoolIds.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const scopeLabel = instSectionFilter ? instSectionFilter.replace('_', ' ') : 'ALL';
                      if (!window.confirm(`WARNING: Permanently delete ALL ${scopeLabel} institutions? This cannot be undone.`)) return;
                      let deleted = 0;
                      if (instSectionFilter === 'boarding_school') {
                        const r = await api.post('/boarding-schools/bulk-delete/', { delete_all: true });
                        deleted += r.data?.deleted || 0;
                      } else if (instSectionFilter === 'engineering' || instSectionFilter === 'management') {
                        const r = await api.post('/colleges/bulk-delete/', { delete_all: true, section: instSectionFilter });
                        deleted += r.data?.deleted || 0;
                      } else {
                        const [r1, r2] = await Promise.all([
                          api.post('/colleges/bulk-delete/', { delete_all: true }),
                          api.post('/boarding-schools/bulk-delete/', { delete_all: true }),
                        ]);
                        deleted += (r1.data?.deleted || 0) + (r2.data?.deleted || 0);
                      }
                      setSelectedCollegeIds([]);
                      setSelectedSchoolIds([]);
                      setMsg(`Bulk deleted ${deleted} institution(s).`);
                      setInstPage(1);
                      await loadAll(1);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 border border-red-200 text-red-700 hover:bg-red-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete All {instSectionFilter ? `(${instSectionFilter.replace('_', ' ')})` : ''}
                  </button>
                  <button type="button" onClick={() => setTab('add-new')} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs">
                    <PlusCircle className="w-3.5 h-3.5" /> Add New School / College
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  value={instSearch}
                  onChange={(e) => setInstSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setInstPage(1);
                      loadAll(1);
                    }
                  }}
                  placeholder="Search name, city, state (Enter)..."
                  className="md:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <select
                  value={instSectionFilter}
                  onChange={(e) => {
                    setInstSectionFilter(e.target.value);
                    setInstPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">All Categories (Eng / Mgmt / Boarding)</option>
                  <option value="engineering">Engineering</option>
                  <option value="management">Management</option>
                  <option value="boarding_school">Boarding School</option>
                </select>
                <div className="flex gap-2">
                  <select
                    value={instStatusFilter}
                    onChange={(e) => setInstStatusFilter(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="">All Statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setInstPage(1);
                      loadAll(1);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs px-3"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {instSectionFilter !== 'boarding_school' ? (
                <div className="space-y-3">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-slate-500 border-b border-primary-container/15">
                        <tr>
                          <th className="py-2 pr-2 w-8">
                            <input
                              type="checkbox"
                              checked={colleges.length > 0 && selectedCollegeIds.length === colleges.length}
                              onChange={(e) => setSelectedCollegeIds(e.target.checked ? colleges.map((c) => c.id) : [])}
                            />
                          </th>
                          <th className="py-2 pr-4">Institution</th>
                          <th className="py-2 pr-4">Location</th>
                          <th className="py-2 pr-4">Category</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {colleges.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="py-2.5 pr-2">
                              <input
                                type="checkbox"
                                checked={selectedCollegeIds.includes(c.id)}
                                onChange={(e) =>
                                  setSelectedCollegeIds(
                                    e.target.checked ? [...selectedCollegeIds, c.id] : selectedCollegeIds.filter((x) => x !== c.id)
                                  )
                                }
                              />
                            </td>
                            <td className="py-2.5 pr-4 font-medium text-slate-900">{c.name}</td>
                            <td className="py-2.5 pr-4 text-slate-600">{c.city}, {c.state}</td>
                            <td className="py-2.5 pr-4 text-xs text-primary capitalize">{(c.sections || []).join(', ') || 'college'}</td>
                            <td className="py-2.5 pr-4 text-xs uppercase text-slate-500">{c.status || 'published'}</td>
                            <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                              <a
                                href={buildCollegeDetailPath(c)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-slate-500 hover:text-primary"
                              >
                                Preview ↗
                              </a>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await api.get(`/colleges/${c.id}/`);
                                  setEditingSchool(null);
                                  setEditingCollege(res.data);
                                  setTab('edit-institution');
                                }}
                                className="text-xs text-primary hover:underline font-medium"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Delete "${c.name}"?`)) return;
                                  await api.delete(`/colleges/${c.id}/`);
                                  setMsg(`Deleted ${c.name}.`);
                                  loadAll(instPage);
                                }}
                                className="text-xs text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-600">
                    <span>
                      Page {instPage} · Showing {colleges.length} of {instTotal} institutions
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={instPage <= 1}
                        onClick={() => {
                          const next = Math.max(1, instPage - 1);
                          setInstPage(next);
                          loadAll(next);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs py-1 px-3 disabled:opacity-40"
                      >
                        ← Prev
                      </button>
                      <button
                        type="button"
                        disabled={instPage * 50 >= instTotal}
                        onClick={() => {
                          const next = instPage + 1;
                          setInstPage(next);
                          loadAll(next);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs py-1 px-3 disabled:opacity-40"
                      >
                        Next →
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {schools.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">No boarding schools added yet.</p>
                  ) : (
                    schools.map((b) => (
                      <div key={`b-${b.id}`} className="flex justify-between items-center bg-white p-3.5 rounded-xl border border-slate-200 text-sm">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={selectedSchoolIds.includes(b.id)}
                            onChange={(e) =>
                              setSelectedSchoolIds(
                                e.target.checked ? [...selectedSchoolIds, b.id] : selectedSchoolIds.filter((x) => x !== b.id)
                              )
                            }
                          />
                          <div>
                            <strong>{b.name}</strong>{' '}
                            <span className="text-slate-500">({b.city}, {b.state} · {(b.boards || []).join(', ')})</span>
                          </div>
                        </div>
                        <div className="space-x-3">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await api.get(`/boarding-schools/${b.id}/`);
                              setEditingCollege(null);
                              setEditingSchool(res.data);
                              setTab('edit-institution');
                            }}
                            className="text-xs text-primary hover:underline font-medium"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Delete "${b.name}"?`)) return;
                              await api.delete(`/boarding-schools/${b.id}/`);
                              loadAll(instPage);
                            }}
                            className="text-xs text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'review-queue' && (
          <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-xl font-semibold">Data Review Queue ({flaggedColleges.length} Flagged)</h2>
              <p className="text-xs text-slate-500">Colleges with `data_warnings` flagged during ingestion. Accept/clear warnings or edit &amp; mark verified.</p>
            </div>
            {flaggedColleges.length === 0 ? (
              <p className="text-sm text-primary">No flagged institutions in the review queue.</p>
            ) : (
              <div className="space-y-3">
                {flaggedColleges.map((c) => (
                  <div key={c.id} className="bg-white border border-amber-500/30 rounded-xl p-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900">{c.name} <span className="text-xs text-slate-500">({c.city}, {c.state})</span></div>
                      <div className="flex flex-wrap gap-1.5">
                        {(c.data_warnings || []).map((w: any, idx: number) => (
                          <span key={idx} className="text-xs px-2.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                            {typeof w === 'string' ? w : JSON.stringify(w)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => handleResolveWarning(c.id, true)} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold px-3.5 py-2 transition cursor-pointer text-xs py-1.5 px-3">
                        Accept &amp; Mark Verified
                      </button>
                      <button type="button" onClick={() => handleResolveWarning(c.id, false)} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-surface-container-low border border-primary-container/20 text-primary hover:bg-surface-container font-semibold px-3.5 py-2 rounded-xl transition cursor-pointer text-xs py-1.5 px-3">
                        Keep &amp; Clear Warning
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api.get(`/colleges/${c.id}/`);
                          setEditingCollege(res.data);
                          setEditTab('warnings');
                          setTab('colleges');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs bg-white shadow-sm border border-slate-300 text-slate-500"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'leads' && (
          <div className="bg-white shadow-sm border border-primary-container/15 rounded-2xl p-6 space-y-2">
            <h2 className="text-xl font-semibold mb-3">Counselling Leads ({leads.length})</h2>
            {/* PES_LEADS_DETAILS_V16 */}
            {leads.map((l) => (
              <div key={l.id} className="bg-white p-3.5 rounded-xl border border-slate-200 text-sm flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div>
                    <strong>{l.name}</strong> · <span className="font-semibold text-[#430d6e]">{l.phone}</span>
                    {l.email ? ` · ${l.email}` : ""}
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="font-semibold text-[#fc6a1f]">{l.stream_interest || "Counselling"}</span>
                    {l.city_preference ? ` · ${l.city_preference}` : ""}
                    {l.message ? ` — ${l.message}` : ""}
                  </div>
                </div>
                <span className="text-xs text-slate-500 shrink-0">{new Date(l.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
        </>
        )}
        {!initialLoading &&
          (['footer-builder', 'counselling-modal', 'cookie-banner', 'entrance-exams', 'master-locations'] as string[]).includes(tab) && (
            <WebsiteCmsSections
              tab={tab as WebsiteBuilderTab}
              onNotify={(m) => setMsg(m)}
            />
          )}
        {!initialLoading &&
          (tab === 'one-shot-seo' || tab === 'email-broadcast') && (
            <OneShotAndCommStudio
              mode={tab}
              onNotify={(m) => setMsg(m)}
            />
          )}
        {!initialLoading && tab === 'mailboxes' && (
          <MailboxesManagerTab onNotify={(m) => setMsg(m)} />
        )}
        {!initialLoading &&
          (['institution-enquiries', 'approvals', 'registered-parents', 'reviews-activity', 'duplicates', 'tickets', 'team', 'plans', 'content', 'landing-pages', 'site-control', 'master-data', 'rankings', 'logs'] as string[]).includes(tab) && (
            <SuperAdminEnterpriseTabs
              tab={tab as EnterpriseTabId}
              onNotify={(m) => setMsg(m)}
            />
          )}
        </main>
      </div>
    </div>
  );
};

