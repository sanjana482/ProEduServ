'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { aqApi as api } from '../../lib/aqApi';
import { API_URL } from '../../lib/api';
import { RichTextEditor } from './RichTextEditor';
import legacyExactSeoMapJson from '../../data/legacyExactSeoMap.json';
import {
  CheckCircle2,
  Download,
  History,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Shield,
  Ticket,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';

export type EnterpriseTabId =
  | 'institution-enquiries'
  | 'approvals'
  | 'registered-parents'
  | 'reviews-activity'
  | 'duplicates'
  | 'tickets'
  | 'team'
  | 'plans'
  | 'content'
  | 'landing-pages'
  | 'site-control'
  | 'master-data'
  | 'rankings'
  | 'logs';

export const SuperAdminEnterpriseTabs: React.FC<{
  tab: EnterpriseTabId;
  onNotify: (msg: string) => void;
}> = ({ tab, onNotify }) => {
  const [loading, setLoading] = useState(false);

  // Institution Enquiries (separate from Counselling Leads)
  const [instEnquiries, setInstEnquiries] = useState<any[]>([]);

  // Approvals & Registered Owners/Parents
  const [approvals, setApprovals] = useState<any[]>([]);
  const [portalOwners, setPortalOwners] = useState<any[]>([]);
  const [portalParents, setPortalParents] = useState<any[]>([]);
  // VidyaVista-style Editable Owners & Parents Modals
  const [ownerSearch, setOwnerSearch] = useState('');
  const [parentSearch, setParentSearch] = useState('');
  const [editUserModal, setEditUserModal] = useState<any | null>(null);
  const [addUserRole, setAddUserRole] = useState<'school' | 'parent' | null>(null);
  const [addUserForm, setAddUserForm] = useState<any>({
    full_name: '', student_name: '', designation: 'Founder / Principal', institution_name: '',
    email: '', mobile: '', city: '', state: '', password: '', admission_type: 'Engineering', looking_for_class: '', status: 'approved',
  });
  const [planModalOwner, setPlanModalOwner] = useState<any | null>(null);
  const [planForm, setPlanForm] = useState({ plan_name: 'Featured Annual Plan', leads_total: 100, days_valid: 365, amount: 0 });
  const [editInstModal, setEditInstModal] = useState<any | null>(null);
  const [savingCrud, setSavingCrud] = useState(false);

  const openQuickEditInstitution = async (kind: string, instId: number) => {
    try {
      const res: any = await api.get(`/superadmin/institutions/${kind}/${instId}/quick-edit/`);
      setEditInstModal(res?.data || res);
    } catch (e: any) {
      onNotify(e?.message || 'Could not load institution details.');
    }
  };

  const [couponsList, setCouponsList] = useState<any[]>([]);
  const [newCoupon, setNewCoupon] = useState({ code: '', discount_percent: '10', max_discount_inr: '5000' });
  const [selectedOwner, setSelectedOwner] = useState<any | null>(null);
  const [selectedParent, setSelectedParent] = useState<any | null>(null);
  const [pwResetInput, setPwResetInput] = useState<Record<number, string>>({});
  const [pwResetShown, setPwResetShown] = useState<Record<number, string>>({});
  const [decisionReason, setDecisionReason] = useState('');
  const [reasonMap, setReasonMap] = useState<Record<number, string>>({});

  // Duplicates
  const [duplicates, setDuplicates] = useState<any[]>([]);

  // Tickets
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketReply, setTicketReply] = useState<Record<number, string>>({});

  // Team & Permission Requests
  const [team, setTeam] = useState<any[]>([]);
  const [permRequests, setPermRequests] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ username: '', email: '', password: '' });

  // Plans & Subscriptions
  const [plansData, setPlansData] = useState<any>({ plans: [], subscriptions: [], invoices: [], coupons: [] });
  const [newPlan, setNewPlan] = useState({ name: '', price: '9999', leads_included: '100', validity_days: '365', grants_featured: true, grants_recommended: false });

  // Content / Blog CMS
  const [contentList, setContentList] = useState<any[]>([]);
  const [contentType, setContentType] = useState('blog');
  const [editingContentId, setEditingContentId] = useState<number | null>(null);
  const [contentEditorMode, setContentEditorMode] = useState<'toolbar' | 'html' | 'preview'>('toolbar');
  const [selectedContentIds, setSelectedContentIds] = useState<number[]>([]);
  const [bulkPublishDate, setBulkPublishDate] = useState('');
  const [inlinePhotoUrl, setInlinePhotoUrl] = useState('');
  const [newContent, setNewContent] = useState({
    title: '',
    category: '',
    author_name: 'ProEduServ Editorial',
    excerpt: '',
    image_url: '',
    body: '',
    seo_title: '',
    seo_description: '',
    status: 'published',
    scheduled_at: '',
    extra_views: 0,
    view_count: 0,
  });

  // Landing Pages & Redirects
  const [landingPages, setLandingPages] = useState<any[]>([]);
  const [redirects, setRedirects] = useState<any[]>([]);
  const [newLp, setNewLp] = useState({ urlPath: '/engineering-colleges', h1: '', introText: '', overviewText: '', whyPopularText: '', faqsText: '', city: '', state: '', metaTitle: '', metaDescription: '', rankingMode: 'weighted' });
  const [newRedirect, setNewRedirect] = useState({ source_path: '', target_url: '', status_code: 301 });
  const [lpCategoryFilter, setLpCategoryFilter] = useState<'all' | 'boarding' | 'engineering' | 'management' | 'affiliated' | 'other'>('all');
  const [lpSearchQuery, setLpSearchQuery] = useState('');
  const [lpShowCount, setLpShowCount] = useState(25);

  const legacySeoMap = legacyExactSeoMapJson as Record<string, { t: string; d: string; k?: string }>;
  const classifyLpCategory = (urlPath: string): 'boarding' | 'engineering' | 'management' | 'affiliated' | 'other' => {
    const p = (urlPath || '').toLowerCase();
    if (p.startsWith('/affilated/')) return 'affiliated';
    if (p.includes('boarding-school')) return 'boarding';
    if (p.includes('engineering-college')) return 'engineering';
    if (p.includes('management-college')) return 'management';
    return 'other';
  };

  const mergedLandingRows = useMemo(() => {
    const dbByPath = new Map<string, any>();
    for (const lp of landingPages) {
      const p = String(lp.urlPath || '').trim();
      if (p) dbByPath.set(p, lp);
    }
    const allPaths = Array.from(new Set([...Object.keys(legacySeoMap), ...Array.from(dbByPath.keys())]));
    return allPaths.map((urlPath) => {
      const dbRow = dbByPath.get(urlPath);
      const liveRow = legacySeoMap[urlPath];
      return {
        urlPath,
        category: classifyLpCategory(urlPath),
        isEditedInAdmin: Boolean(dbRow),
        dbRow,
        metaTitle: (dbRow?.metaTitle || liveRow?.t || ''),
        metaDescription: (dbRow?.metaDescription || liveRow?.d || ''),
        metaKeywords: liveRow?.k || '',
        h1: dbRow?.h1 || '',
        rankingMode: dbRow?.rankingMode || 'weighted',
        institutionCount: dbRow?.institutionCount ?? null,
      };
    });
  }, [landingPages, legacySeoMap]);

  const selectUrlForEdit = (urlPath: string) => {
    const cleanPath = urlPath.trim();
    const dbRow = landingPages.find((lp) => lp.urlPath === cleanPath);
    const liveRow = legacySeoMap[cleanPath];
    setNewLp({
      urlPath: cleanPath,
      h1: dbRow?.h1 || '',
      introText: dbRow?.introText || '',
      overviewText: dbRow?.overviewText || '',
      whyPopularText: dbRow?.whyPopularText || '',
      faqsText: Array.isArray(dbRow?.customFaqs) ? dbRow.customFaqs.map((f: any) => `${f.q || ''} | ${f.a || ''}`).join('\n') : '',
      city: dbRow?.city || '',
      state: dbRow?.state || '',
      metaTitle: dbRow?.metaTitle || liveRow?.t || '',
      metaDescription: dbRow?.metaDescription || liveRow?.d || '',
      rankingMode: dbRow?.rankingMode || 'weighted',
    });
  };

  // Site Control & Email
  const [siteConfigs, setSiteConfigs] = useState<any>({});
  const [emailState, setEmailState] = useState<any>({ config: {}, templates: [] });
  const [testEmailAddr, setTestEmailAddr] = useState('');
  const [viewCountSettings, setViewCountSettings] = useState<{ ip_daily_limit: number; updated_at: string | null; updated_by: string }>({ ip_daily_limit: 20, updated_at: null, updated_by: '' });
  const [viewLimitInput, setViewLimitInput] = useState('20');
  const [viewLimitSaving, setViewLimitSaving] = useState(false);
  const [viewLimitError, setViewLimitError] = useState('');
  const [broadcastForm, setBroadcastForm] = useState({ segment: 'all', title: '', body: '' });

  // Master Data
  const [masterItems, setMasterItems] = useState<any[]>([]);
  const [newMaster, setNewMaster] = useState({ kind: 'synonym', name: '', aliases: '' });

  // Rankings
  const [rankings, setRankings] = useState<any[]>([]);
  const [newRank, setNewRank] = useState({ institution_id: '', institution_name: '', scope: 'global', scope_value: '', rank_position: '1', is_pinned: false });

  // Logs & Snapshots
  const [logKind, setLogKind] = useState<'audit' | 'snapshots' | 'email' | 'search' | 'trash'>('audit');
  const [logs, setLogs] = useState<any[]>([]);
  const [revertReason, setRevertReason] = useState('');
  const [reviewsActivity, setReviewsActivity] = useState<{ counts: any; reviews: any[]; shortlists: any[] }>({
    counts: {},
    reviews: [],
    shortlists: [],
  });
  const [activitySubTab, setActivitySubTab] = useState<'reviews' | 'shortlists'>('reviews');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'institution-enquiries') {
        const res = await api.get('/superadmin/enquiries/');
        setInstEnquiries(res.data.institution_enquiries || []);
      } else if (tab === 'approvals') {
        const [appRes, ownRes] = await Promise.all([
          api.get('/superadmin/approvals/'),
          api.get('/superadmin/portal-users/?role=school'),
        ]);
        setApprovals(appRes.data.results || []);
        setPortalOwners(ownRes.data || []);
      } else if (tab === 'registered-parents') {
        const pRes = await api.get('/superadmin/portal-users/?role=parent');
        setPortalParents(pRes.data || []);
      } else if (tab === 'reviews-activity') {
        const rRes = await api.get('/superadmin/reviews-activity/');
        setReviewsActivity(rRes.data || { counts: {}, reviews: [], shortlists: [] });
      } else if (tab === 'duplicates') {
        const res = await api.get('/superadmin/duplicates/');
        setDuplicates(res.data.results || []);
      } else if (tab === 'tickets') {
        const res = await api.get('/superadmin/tickets/');
        setTickets(res.data.results || []);
      } else if (tab === 'team') {
        const [tRes, prRes] = await Promise.all([api.get('/superadmin/team/'), api.get('/superadmin/permission-requests/')]);
        setTeam(tRes.data.results || []);
        setPermRequests(prRes.data.results || []);
      } else if (tab === 'plans') {
        const [res, cRes] = await Promise.all([
          api.get('/superadmin/plans/'),
          api.get('/superadmin/coupons/').catch(() => ({ data: { coupons: [] } })),
        ]);
        setPlansData(res.data);
        setCouponsList(cRes.data?.coupons || []);
      } else if (tab === 'content') {
        const res = await api.get(`/superadmin/content/?type=${contentType}`);
        setContentList(res.data.results || []);
      } else if (tab === 'landing-pages') {
        const [lpRes, rdRes] = await Promise.all([api.get('/superadmin/landing-pages/'), api.get('/superadmin/redirects/')]);
        setLandingPages(lpRes.data.results || []);
        setRedirects(rdRes.data.results || []);
      } else if (tab === 'site-control') {
        const [scRes, emRes, vcRes] = await Promise.all([
          api.get('/superadmin/site-config/'),
          api.get('/superadmin/email-settings/'),
          api.get('/superadmin/view-count-settings/').catch(() => ({ data: { ip_daily_limit: 10, updated_at: null, updated_by: '' } })),
        ]);
        setSiteConfigs(scRes.data || {});
        setEmailState(emRes.data || { config: {}, templates: [] });
        const vc = vcRes.data || { ip_daily_limit: 20, updated_at: null, updated_by: '' };
        setViewCountSettings(vc);
        setViewLimitInput(String(vc.ip_daily_limit ?? 20));
      } else if (tab === 'master-data') {
        const res = await api.get('/superadmin/master-data/');
        setMasterItems(res.data.results || []);
      } else if (tab === 'rankings') {
        const res = await api.get('/superadmin/rankings/');
        setRankings(res.data.results || []);
      } else if (tab === 'logs') {
        const res = await api.get(`/superadmin/logs/?kind=${logKind}`);
        setLogs(res.data.results || []);
      }
    } catch (err: any) {
      onNotify(err?.response?.data?.error || 'Could not load module data.');
    } finally {
      setLoading(false);
    }
  }, [tab, contentType, logKind, onNotify]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleDecision = async (id: number, decision: 'approve' | 'reject') => {
    const reason = decisionReason.trim() || window.prompt(`Enter mandatory reason to ${decision}:`) || '';
    if (!reason.trim()) return onNotify('Reason is mandatory.');
    await api.post(`/superadmin/approvals/${id}/decide/`, { decision, reason });
    setDecisionReason('');
    onNotify(`Submission ${decision === 'approve' ? 'approved' : 'rejected'}.`);
    loadTab();
  };

  const handleRevert = async (snapId: number) => {
    const reason = revertReason.trim() || window.prompt('Enter mandatory reason for Revert:') || '';
    if (!reason.trim()) return onNotify('Revert reason is mandatory.');
    await api.post(`/superadmin/revert/${snapId}/`, { reason });
    setRevertReason('');
    onNotify('Change reverted and logged.');
    loadTab();
  };

  const downloadExport = (kind: string, fmt: 'csv' | 'json') => {
    window.open(`${API_URL}/superadmin/export/${kind}/?format=${fmt}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {loading && <div className="text-xs font-semibold text-primary">Syncing live data...</div>}

      {/* 0. INSTITUTION ENQUIRIES (SEPARATE FROM COUNSELLING LEADS) */}
      {tab === 'institution-enquiries' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-primary">Institution Enquiries ({instEnquiries.length})</h2>
              <p className="text-xs text-slate-500">
                Direct 3-step admission enquiries submitted from institution pages (separate from Counselling Leads).
              </p>
            </div>
            <button onClick={loadTab} className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container px-3 py-2 text-xs font-bold text-primary">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          {instEnquiries.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No institution enquiries received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b uppercase text-slate-500">
                    <th className="py-2.5 pr-3">Student &amp; Class</th>
                    <th className="py-2.5 pr-3">Institution</th>
                    <th className="py-2.5 pr-3">Parent &amp; Contact</th>
                    <th className="py-2.5 pr-3">Note</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {instEnquiries.map((e) => (
                    <tr key={e.id}>
                      <td className="py-3 pr-3">
                        <p className="font-bold text-primary">{e.child_name}</p>
                        <p className="text-slate-500">{e.class_name} ({e.session})</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-bold">{e.institution_name}</p>
                        <p className="text-slate-500">{e.institution_city || e.user_city}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold">{e.parent_name} ({e.relation})</p>
                        <p className="text-primary font-mono">+91 {e.mobile}</p>
                        {e.email && <p className="text-slate-500">{e.email}</p>}
                      </td>
                      <td className="py-3 pr-3 max-w-[200px] text-slate-600">{e.note || '—'}</td>
                      <td className="py-3">
                        <select
                          value={e.status}
                          onChange={async (ev) => {
                            await api.post(`/superadmin/enquiries/${e.id}/status/`, { status: ev.target.value });
                            onNotify('Enquiry status updated.');
                            loadTab();
                          }}
                          className="rounded-lg border px-2.5 py-1 text-xs font-bold bg-surface-container-low text-primary"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="unlocked">Shared with School</option>
                          <option value="converted">Admitted / Converted</option>
                          <option value="rejected">Closed / Rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 1. REGISTERED OWNERS, INSTITUTIONS & APPROVALS (VIDYAVISTA-STYLE FULL EDITABLE TABLE) */}
      {tab === 'approvals' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-primary">School &amp; College Owners &amp; Approvals ({portalOwners.length})</h2>
              <p className="text-xs text-slate-500">
                Edit owner info, edit linked schools directly, assign plans &amp; credits, review pending edits or delete requests, reset passwords, or remove accounts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={ownerSearch}
                onChange={(e) => setOwnerSearch(e.target.value)}
                placeholder="Search owner, email, school..."
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs w-56"
              />
              <button
                type="button"
                onClick={() => {
                  setAddUserForm({ full_name: '', student_name: '', designation: 'Founder / Principal', institution_name: '', email: '', mobile: '', city: '', state: '', password: '', admission_type: 'Engineering', looking_for_class: '', status: 'approved' });
                  setAddUserRole('school');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                + Add School Owner
              </button>
              <button onClick={loadTab} className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container px-3 py-2 text-xs font-bold text-primary cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
          </div>

          {/* PES_PLAN_APPROVAL_V12_SA */}
          {approvals.some((a) => a.request_type === 'plan_purchase' && a.status === 'pending') && (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-amber-900">
                    Pending Plan Purchase Approvals ({approvals.filter((a) => a.request_type === 'plan_purchase' && a.status === 'pending').length})
                  </h3>
                  <p className="text-[11px] text-amber-800">
                    Owners will NOT receive plan credits or Featured badges until you click Approve below.
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                {approvals
                  .filter((a) => a.request_type === 'plan_purchase' && a.status === 'pending')
                  .map((req) => {
                    const nd = req.new_data || {};
                    return (
                      <div key={req.id} className="rounded-xl border border-amber-200 bg-white p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-0.5 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-primary text-sm">{nd.planName || req.title}</span>
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 uppercase">Pending Approval</span>
                          </div>
                          <p className="text-slate-700">
                            <strong>{req.owner_name}</strong> ({req.owner_email})
                          </p>
                          <p className="text-slate-500 text-[11px]">
                            Amount: <strong>Rs. {Number(nd.totalAmount || 0).toLocaleString('en-IN')}</strong> &bull; Leads: <strong>+{nd.leadsIncluded || 0}</strong> &bull; Mode: {nd.paymentMode || '—'} {nd.paymentNote ? `• Ref: ${nd.paymentNote}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            value={reasonMap[req.id] || ''}
                            onChange={(e) => setReasonMap({ ...reasonMap, [req.id]: e.target.value })}
                            placeholder="Approval / rejection reason..."
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs w-52"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const reason = (reasonMap[req.id] || '').trim() || 'Plan payment verified & approved by Super Admin';
                              await api.post(`/superadmin/approvals/${req.id}/decide/`, { decision: 'approve', reason });
                              onNotify(`Approved & activated ${nd.planName || 'plan'} for ${req.owner_name}!`);
                              loadTab();
                            }}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Approve &amp; Activate
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const reason = (reasonMap[req.id] || '').trim() || window.prompt('Enter mandatory reason to reject this plan:') || '';
                              if (!reason.trim()) return onNotify('Rejection reason is mandatory.');
                              await api.post(`/superadmin/approvals/${req.id}/decide/`, { decision: 'reject', reason });
                              onNotify(`Rejected plan request from ${req.owner_name}.`);
                              loadTab();
                            }}
                            className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Reject Plan
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {portalOwners.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No institution owners registered yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="uppercase text-[11px] font-extrabold text-teal-800">
                    <th className="py-3 px-3">Owner / Contact Person</th>
                    <th className="py-3 px-3">All Schools Managed by Owner</th>
                    <th className="py-3 px-3">Official Mobile</th>
                    <th className="py-3 px-3">Official Email</th>
                    <th className="py-3 px-3">1. Owner Status</th>
                    <th className="py-3 px-3">Account Actions</th>
                    <th className="py-3 px-3">Created At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {portalOwners
                    .filter((o) => {
                      const q = ownerSearch.trim().toLowerCase();
                      if (!q) return true;
                      return [o.full_name, o.email, o.mobile, o.institution_name, o.city].some((v) => String(v || '').toLowerCase().includes(q));
                    })
                    .map((owner) => {
                      const ownerReqs = approvals.filter((a) => a.owner_email === owner.email);
                      const requestsToShow = ownerReqs.length > 0 ? ownerReqs : (owner.requests || []);
                      const pendingReqs = requestsToShow.filter((r: any) => r.status === 'pending');
                      const deleteReq = pendingReqs.find((r: any) => r.request_type === 'school_delete');
                      const editReq = pendingReqs.find((r: any) => r.request_type === 'profile_edit');
                      const planReq = pendingReqs.find((r: any) => r.request_type === 'plan_purchase');
                      const linkedList = owner.linked_colleges || [];
                      return (
                        <tr key={owner.id} className="hover:bg-slate-50/70 align-top">
                          <td className="py-3.5 px-3 min-w-[165px]">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-slate-900 text-sm">{owner.full_name}</span>
                              {pendingReqs.length > 0 && (
                                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-extrabold text-white">
                                  {pendingReqs.length}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">{owner.designation || 'Founder / Principal'}</p>
                            <button
                              type="button"
                              onClick={() => setEditUserModal({ ...owner })}
                              className="mt-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-800 cursor-pointer"
                            >
                              Edit Owner Info
                            </button>
                          </td>

                          <td className="py-3.5 px-3 min-w-[290px] space-y-2">
                            {linkedList.length > 0 ? (
                              linkedList.map((c: any) => (
                                <div key={`${c.kind}-${c.id}`} className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-sky-800 text-xs">{c.name}</span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => openQuickEditInstitution(c.kind || 'college', c.id)}
                                        className="rounded-md bg-sky-600 hover:bg-sky-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                      >
                                        Edit School
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPlanForm({ plan_name: owner.active_plan?.plan_name || 'Featured Annual Plan', leads_total: 100, days_valid: 365, amount: 0 });
                                          setPlanModalOwner(owner);
                                        }}
                                        className="rounded-md bg-emerald-600 hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                      >
                                        + Plan
                                      </button>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                                    <span>{c.city || owner.city || '—'} (Live ID: {c.id})</span>
                                    <span className="rounded bg-sky-50 px-1.5 py-0.5 font-bold text-sky-700">
                                      {owner.school_link_status === 'approved' ? 'Active School' : 'Pending Approval'}
                                    </span>
                                    {owner.active_plan ? (
                                      <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-bold text-emerald-700">
                                        {owner.active_plan.plan_name} ({owner.active_plan.days_remaining}d) &bull; {owner.active_plan.leads_remaining} Credits
                                      </span>
                                    ) : (
                                      <span className="text-slate-400">No Paid Plan &bull; 0 Credits</span>
                                    )}
                                  </div>
                                </div>
                              ))
                            ) : (
                              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-800">{owner.institution_name || 'No school linked yet'}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPlanForm({ plan_name: 'Featured Annual Plan', leads_total: 100, days_valid: 365, amount: 0 });
                                      setPlanModalOwner(owner);
                                    }}
                                    className="rounded-md bg-emerald-600 hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                  >
                                    + Plan
                                  </button>
                                </div>
                                <p className="text-[10px] text-slate-500">{[owner.city, owner.state].filter(Boolean).join(', ') || '—'}</p>
                              </div>
                            )}

                            <div className="flex flex-wrap gap-1.5">
                              {deleteReq && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOwner(owner)}
                                  className="rounded-md border border-rose-300 bg-rose-600 px-2 py-1 text-[10px] font-extrabold text-white cursor-pointer"
                                >
                                  Delete Requested — Review Approve/Reject
                                </button>
                              )}
                              {editReq && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOwner(owner)}
                                  className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-700 cursor-pointer"
                                >
                                  Review Edits (Pending)
                                </button>
                              )}
                              {owner.school_link_status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.post(`/superadmin/portal-users/${owner.id}/approve-stage/`, { stage: 'school', decision: 'approve', reason: 'School listing approved by Admin' });
                                    onNotify(`Approved school listing for ${owner.full_name}`);
                                    loadTab();
                                  }}
                                  className="rounded-md bg-indigo-600 hover:bg-indigo-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                >
                                  Approve School Link
                                </button>
                              )}
                              {planReq && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOwner(owner)}
                                  className="rounded-md border border-amber-300 bg-amber-500 px-2 py-1 text-[10px] font-extrabold text-white cursor-pointer"
                                >
                                  Plan Request Pending — Approve / Reject
                                </button>
                              )}
                              {pendingReqs.length > 0 && !deleteReq && !editReq && !planReq && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedOwner(owner)}
                                  className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800 cursor-pointer"
                                >
                                  Review {pendingReqs.length} Pending Request(s)
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-3 font-medium text-slate-700 whitespace-nowrap">{owner.mobile || '—'}</td>
                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-slate-800">{owner.email}</p>
                            {owner.current_password && (
                              <p className="text-[10px] font-mono text-slate-500 mt-0.5">PW: {owner.current_password}</p>
                            )}
                          </td>

                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              owner.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : owner.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {owner.status === 'approved' ? 'Owner Approved' : owner.status === 'rejected' ? 'Rejected' : 'Pending Review'}
                            </span>
                            {owner.status !== 'approved' && (
                              <div className="mt-1.5 flex gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.post(`/superadmin/portal-users/${owner.id}/approve-stage/`, { stage: 'owner', decision: 'approve', reason: 'Owner approved by Super Admin' });
                                    onNotify(`Approved owner ${owner.full_name}`);
                                    loadTab();
                                  }}
                                  className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.post(`/superadmin/portal-users/${owner.id}/approve-stage/`, { stage: 'owner', decision: 'reject', reason: 'Owner rejected by Super Admin' });
                                    onNotify(`Rejected owner ${owner.full_name}`);
                                    loadTab();
                                  }}
                                  className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-3">
                            <div className="flex flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedOwner(owner)}
                                className="rounded-lg bg-sky-600 hover:bg-sky-700 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer text-center"
                              >
                                Password / Review
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!window.confirm(`Delete owner "${owner.full_name}" (${owner.email}) permanently? This also frees their email so they can register again.`)) return;
                                  await api.delete(`/superadmin/portal-users/${owner.id}/`);
                                  onNotify(`Deleted owner ${owner.email} cleanly.`);
                                  loadTab();
                                }}
                                className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white px-2.5 py-1 text-[11px] font-bold text-rose-700 cursor-pointer text-center transition"
                              >
                                Delete Owner
                              </button>
                            </div>
                          </td>

                          <td className="py-3.5 px-3 text-[11px] text-slate-500 whitespace-nowrap">
                            {owner.created_at ? new Date(owner.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}

          {/* Review / Password Modal for Selected Owner */}
          {selectedOwner && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn"
              onClick={(e) => { if (e.target === e.currentTarget) setSelectedOwner(null); }}
            >
              <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl space-y-4 border border-purple-200">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-primary">{selectedOwner.full_name}</h3>
                    <p className="text-xs text-slate-600">{selectedOwner.email} &middot; {selectedOwner.mobile || '—'}</p>
                    <p className="text-xs text-slate-500">{selectedOwner.institution_name} ({selectedOwner.city || '—'})</p>
                  </div>
                  <button type="button" onClick={() => setSelectedOwner(null)} className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                    Close
                  </button>
                </div>

                {/* Reset Password */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                  <p className="text-xs font-bold text-primary">Reset Account Password</p>
                  {pwResetShown[selectedOwner.id] && (
                    <p className="text-xs text-emerald-700 font-mono font-bold">New Password: {pwResetShown[selectedOwner.id]}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={pwResetInput[selectedOwner.id] || ''}
                      onChange={(e) => setPwResetInput({ ...pwResetInput, [selectedOwner.id]: e.target.value })}
                      placeholder="Enter new password (min 6 chars)..."
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const pw = (pwResetInput[selectedOwner.id] || '').trim();
                        if (pw.length < 6) return onNotify('Password must be at least 6 characters.');
                        await api.post(`/superadmin/portal-users/${selectedOwner.id}/reset-password/`, { password: pw });
                        setPwResetShown({ ...pwResetShown, [selectedOwner.id]: pw });
                        setPwResetInput({ ...pwResetInput, [selectedOwner.id]: '' });
                        onNotify(`Updated password for ${selectedOwner.email}`);
                      }}
                      className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                    >
                      Update Password
                    </button>
                  </div>
                </div>

                {/* Pending Edits & Delete Requests */}
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Approval, Edit &amp; Delete Requests</p>
                  {(() => {
                    const reqs = approvals.filter((a) => a.owner_email === selectedOwner.email);
                    const list = reqs.length > 0 ? reqs : (selectedOwner.requests || []);
                    if (list.length === 0) return <p className="text-xs text-slate-500">No pending requests.</p>;
                    return list.map((req: any) => (
                      <div key={req.id} className={`rounded-xl border p-4 space-y-2 ${req.request_type === 'school_delete' ? 'border-rose-300 bg-rose-50/50' : 'border-slate-200 bg-white'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs text-slate-900">{req.title || req.request_type}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            req.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : req.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                          }`}>{req.status}</span>
                        </div>
                        {req.request_type === 'plan_purchase' && req.new_data && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 text-xs space-y-1">
                            <p className="font-bold text-amber-900">
                              Plan: {req.new_data.planName} &bull; Rs. {Number(req.new_data.totalAmount || 0).toLocaleString('en-IN')} (+{req.new_data.leadsIncluded || 0} Leads)
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Payment Mode: {req.new_data.paymentMode || '—'} &bull; Ref/Note: {req.new_data.paymentNote || '—'}
                              {req.new_data.couponCode ? ` • Coupon: ${req.new_data.couponCode}` : ''}
                            </p>
                          </div>
                        )}
                        {req.request_type === 'school_delete' && (
                          <p className="text-xs text-rose-800 font-semibold">
                            Owner verified OTP and requested permanent deletion. Reason: {req.new_data?.reason || 'Not specified'}
                          </p>
                        )}
                        {req.request_type === 'profile_edit' && req.new_data && (
                          <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px] space-y-1">
                            {Object.entries(req.new_data).map(([k, v]) => (
                              <div key={k} className="grid grid-cols-3 gap-2 border-b border-slate-100 pb-1">
                                <span className="font-bold text-slate-700">{k}</span>
                                <span className="text-rose-700 truncate">{String((req.old_data || {})[k] ?? '—')}</span>
                                <span className="text-emerald-700 font-semibold truncate">{String(v ?? '—')}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {req.status === 'pending' && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              value={reasonMap[req.id] || ''}
                              onChange={(e) => setReasonMap({ ...reasonMap, [req.id]: e.target.value })}
                              placeholder="Admin note / reason..."
                              className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const reason = (reasonMap[req.id] || '').trim() || (req.request_type === 'school_delete' ? 'Approved school deletion by Admin' : 'Approved by Super Admin');
                                await api.post(`/superadmin/approvals/${req.id}/decide/`, { decision: 'approve', reason });
                                onNotify(req.request_type === 'school_delete' ? 'School deletion approved & removed!' : 'Request approved!');
                                setSelectedOwner(null);
                                loadTab();
                              }}
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer ${req.request_type === 'school_delete' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                            >
                              {req.request_type === 'school_delete' ? 'Approve Permanent Delete' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const reason = (reasonMap[req.id] || '').trim() || 'Declined by Super Admin';
                                await api.post(`/superadmin/approvals/${req.id}/decide/`, { decision: 'reject', reason });
                                onNotify('Request rejected.');
                                setSelectedOwner(null);
                                loadTab();
                              }}
                              className="rounded-lg bg-slate-700 hover:bg-slate-800 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 1B. REGISTERED PARENTS & STUDENTS (VIDYAVISTA-STYLE FULL EDITABLE TABLE) */}
      {tab === 'registered-parents' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-primary">Registered Parents &amp; Students ({portalParents.length})</h2>
              <p className="text-xs text-slate-500">Add, edit parent/student details, reset passwords, or delete accounts cleanly.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={parentSearch}
                onChange={(e) => setParentSearch(e.target.value)}
                placeholder="Search parent, email, city..."
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs w-56"
              />
              <button
                type="button"
                onClick={() => {
                  setAddUserForm({ full_name: '', student_name: '', designation: '', institution_name: '', email: '', mobile: '', city: '', state: '', password: '', admission_type: 'Engineering', looking_for_class: 'B.Tech / B.E.', status: 'approved' });
                  setAddUserRole('parent');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
              >
                + Add Parent
              </button>
              <button onClick={loadTab} className="inline-flex items-center gap-1.5 rounded-xl bg-surface-container px-3 py-2 text-xs font-bold text-primary cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
          </div>

          {portalParents.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No parents registered yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="uppercase text-[11px] font-extrabold text-teal-800">
                    <th className="py-3 px-3">Parent / Student</th>
                    <th className="py-3 px-3">Mobile</th>
                    <th className="py-3 px-3">Email</th>
                    <th className="py-3 px-3">Stream &amp; Course / Class</th>
                    <th className="py-3 px-3">City / State</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {portalParents
                    .filter((p) => {
                      const q = parentSearch.trim().toLowerCase();
                      if (!q) return true;
                      return [p.full_name, p.student_name, p.email, p.mobile, p.city].some((v) => String(v || '').toLowerCase().includes(q));
                    })
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">{p.full_name}</p>
                          {p.student_name && <p className="text-[11px] text-slate-500">Student: {p.student_name}</p>}
                        </td>
                        <td className="py-3 px-3">{p.mobile || '—'}</td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-800">{p.email}</p>
                          {p.current_password && <p className="text-[10px] font-mono text-slate-500">PW: {p.current_password}</p>}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-primary">{p.admission_type || 'Engineering'}</span>
                          <p className="text-slate-500">{p.looking_for_class || '—'}</p>
                        </td>
                        <td className="py-3 px-3">{[p.city, p.state].filter(Boolean).join(', ') || '—'}</td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditUserModal({ ...p })}
                              className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-800 cursor-pointer"
                            >
                              Edit Info
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedParent(p)}
                              className="rounded-lg bg-sky-600 hover:bg-sky-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Password
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`Delete parent "${p.full_name}" (${p.email}) permanently? This frees the email for re-registration.`)) return;
                                await api.delete(`/superadmin/portal-users/${p.id}/`);
                                onNotify(`Deleted parent ${p.email} cleanly.`);
                                loadTab();
                              }}
                              className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white px-2.5 py-1 text-[11px] font-bold text-rose-700 cursor-pointer transition"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          {selectedParent && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
              onClick={(e) => { if (e.target === e.currentTarget) setSelectedParent(null); }}
            >
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-purple-200">
                <div className="flex items-start justify-between border-b pb-3">
                  <div>
                    <h3 className="text-base font-bold text-primary">{selectedParent.full_name}</h3>
                    <p className="text-xs text-slate-500">{selectedParent.email}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedParent(null)} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold">Close</button>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-bold text-primary">Set New Password</p>
                  {pwResetShown[selectedParent.id] && <p className="text-xs font-mono font-bold text-emerald-700">New PW: {pwResetShown[selectedParent.id]}</p>}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pwResetInput[selectedParent.id] || ''}
                      onChange={(e) => setPwResetInput({ ...pwResetInput, [selectedParent.id]: e.target.value })}
                      placeholder="New password (min 6 chars)"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const pw = (pwResetInput[selectedParent.id] || '').trim();
                        if (pw.length < 6) return onNotify('Password must be at least 6 characters.');
                        await api.post(`/superadmin/portal-users/${selectedParent.id}/reset-password/`, { password: pw });
                        setPwResetShown({ ...pwResetShown, [selectedParent.id]: pw });
                        setPwResetInput({ ...pwResetInput, [selectedParent.id]: '' });
                        onNotify(`Password updated for ${selectedParent.email}`);
                      }}
                      className="rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SHARED MODALS: EDIT OWNER/PARENT, ADD OWNER/PARENT, ASSIGN PLAN, QUICK-EDIT SCHOOL */}
      {editUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={(e) => { if (e.target === e.currentTarget) setEditUserModal(null); }}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-purple-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-extrabold text-primary">
                Edit {editUserModal.role === 'parent' ? 'Parent / Student' : 'School Owner'} Info
              </h3>
              <button type="button" onClick={() => setEditUserModal(null)} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.full_name || ''} onChange={(e) => setEditUserModal({ ...editUserModal, full_name: e.target.value })} />
              </div>
              {editUserModal.role === 'parent' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Student Name</label>
                  <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.student_name || ''} onChange={(e) => setEditUserModal({ ...editUserModal, student_name: e.target.value })} />
                </div>
              ) : (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Designation / Role</label>
                  <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.designation || ''} onChange={(e) => setEditUserModal({ ...editUserModal, designation: e.target.value })} />
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.email || ''} onChange={(e) => setEditUserModal({ ...editUserModal, email: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mobile Number</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.mobile || ''} onChange={(e) => setEditUserModal({ ...editUserModal, mobile: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">City</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.city || ''} onChange={(e) => setEditUserModal({ ...editUserModal, city: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">State</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.state || ''} onChange={(e) => setEditUserModal({ ...editUserModal, state: e.target.value })} />
              </div>
              {editUserModal.role === 'school' ? (
                <>
                  <div className="col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Institution / School Name</label>
                    <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.institution_name || ''} onChange={(e) => setEditUserModal({ ...editUserModal, institution_name: e.target.value })} />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner Status</label>
                    <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.status || 'pending'} onChange={(e) => setEditUserModal({ ...editUserModal, status: e.target.value })}>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">School Link Status</label>
                    <select className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.school_link_status || 'none'} onChange={(e) => setEditUserModal({ ...editUserModal, school_link_status: e.target.value })}>
                      <option value="none">None</option>
                      <option value="pending_claim">Pending Claim</option>
                      <option value="pending_new">Pending New</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Admission Stream</label>
                    <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.admission_type || ''} onChange={(e) => setEditUserModal({ ...editUserModal, admission_type: e.target.value })} />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Target Course / Class</label>
                    <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editUserModal.looking_for_class || ''} onChange={(e) => setEditUserModal({ ...editUserModal, looking_for_class: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditUserModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button
                type="button"
                disabled={savingCrud}
                onClick={async () => {
                  setSavingCrud(true);
                  try {
                    await api.patch(`/superadmin/portal-users/${editUserModal.id}/`, editUserModal);
                    onNotify('Account info updated!');
                    setEditUserModal(null);
                    loadTab();
                  } catch (e: any) {
                    onNotify(e?.message || 'Failed to update account.');
                  } finally {
                    setSavingCrud(false);
                  }
                }}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {savingCrud ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {addUserRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={(e) => { if (e.target === e.currentTarget) setAddUserRole(null); }}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-purple-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-extrabold text-primary">
                Add New {addUserRole === 'school' ? 'School / College Owner' : 'Parent / Student'}
              </h3>
              <button type="button" onClick={() => setAddUserRole(null)} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.full_name} onChange={(e) => setAddUserForm({ ...addUserForm, full_name: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email *</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.email} onChange={(e) => setAddUserForm({ ...addUserForm, email: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Mobile</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.mobile} onChange={(e) => setAddUserForm({ ...addUserForm, mobile: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Initial Password *</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.password} onChange={(e) => setAddUserForm({ ...addUserForm, password: e.target.value })} placeholder="Min 6 characters" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">City</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.city} onChange={(e) => setAddUserForm({ ...addUserForm, city: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">State</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.state} onChange={(e) => setAddUserForm({ ...addUserForm, state: e.target.value })} />
              </div>
              {addUserRole === 'school' ? (
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">School / Institution Name</label>
                  <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.institution_name} onChange={(e) => setAddUserForm({ ...addUserForm, institution_name: e.target.value })} />
                </div>
              ) : (
                <div className="col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Student Name</label>
                  <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={addUserForm.student_name} onChange={(e) => setAddUserForm({ ...addUserForm, student_name: e.target.value })} />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddUserRole(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button
                type="button"
                disabled={savingCrud}
                onClick={async () => {
                  setSavingCrud(true);
                  try {
                    await api.post('/superadmin/portal-users/create/', { ...addUserForm, role: addUserRole });
                    onNotify('Account created successfully!');
                    setAddUserRole(null);
                    loadTab();
                  } catch (e: any) {
                    onNotify(e?.message || 'Could not create account.');
                  } finally {
                    setSavingCrud(false);
                  }
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {savingCrud ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {planModalOwner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={(e) => { if (e.target === e.currentTarget) setPlanModalOwner(null); }}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-emerald-200">
            <h3 className="text-base font-extrabold text-primary">Assign Plan &amp; Lead Credits — {planModalOwner.full_name}</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Plan Name</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={planForm.plan_name} onChange={(e) => setPlanForm({ ...planForm, plan_name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Lead Credits</label>
                  <input type="number" className="w-full rounded-lg border border-slate-300 px-3 py-2" value={planForm.leads_total} onChange={(e) => setPlanForm({ ...planForm, leads_total: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Validity (Days)</label>
                  <input type="number" className="w-full rounded-lg border border-slate-300 px-3 py-2" value={planForm.days_valid} onChange={(e) => setPlanForm({ ...planForm, days_valid: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPlanModalOwner(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button
                type="button"
                disabled={savingCrud}
                onClick={async () => {
                  setSavingCrud(true);
                  try {
                    await api.post(`/superadmin/portal-users/${planModalOwner.id}/assign-plan/`, planForm);
                    onNotify(`Assigned "${planForm.plan_name}" to ${planModalOwner.full_name}!`);
                    setPlanModalOwner(null);
                    loadTab();
                  } catch (e: any) {
                    onNotify(e?.message || 'Failed to assign plan.');
                  } finally {
                    setSavingCrud(false);
                  }
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Assign Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {editInstModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4" onClick={(e) => { if (e.target === e.currentTarget) setEditInstModal(null); }}>
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl space-y-4 border border-sky-200">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-extrabold text-primary">Edit School / Institution — {editInstModal.name}</h3>
              <button type="button" onClick={() => setEditInstModal(null)} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Institution Name</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.name || ''} onChange={(e) => setEditInstModal({ ...editInstModal, name: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">City</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.city || ''} onChange={(e) => setEditInstModal({ ...editInstModal, city: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">State</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.state || ''} onChange={(e) => setEditInstModal({ ...editInstModal, state: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Phone</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.phone || ''} onChange={(e) => setEditInstModal({ ...editInstModal, phone: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Email</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.email || ''} onChange={(e) => setEditInstModal({ ...editInstModal, email: e.target.value })} />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Website</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.website || ''} onChange={(e) => setEditInstModal({ ...editInstModal, website: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Min Annual Fee (INR)</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.annual_fee_min || ''} onChange={(e) => setEditInstModal({ ...editInstModal, annual_fee_min: e.target.value })} />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Max Annual Fee (INR)</label>
                <input className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.annual_fee_max || ''} onChange={(e) => setEditInstModal({ ...editInstModal, annual_fee_max: e.target.value })} />
              </div>
              <div className="col-span-2">
                <label className="block font-bold text-slate-700 mb-1">About / Description</label>
                <textarea rows={4} className="w-full rounded-lg border border-slate-300 px-3 py-2" value={editInstModal.description || ''} onChange={(e) => setEditInstModal({ ...editInstModal, description: e.target.value })} />
              </div>
              <label className="col-span-2 inline-flex items-center gap-2 font-bold text-slate-700">
                <input type="checkbox" checked={Boolean(editInstModal.is_verified)} onChange={(e) => setEditInstModal({ ...editInstModal, is_verified: e.target.checked })} />
                Verified Institution Badge
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditInstModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button
                type="button"
                disabled={savingCrud}
                onClick={async () => {
                  setSavingCrud(true);
                  try {
                    await api.patch(`/superadmin/institutions/${editInstModal.kind}/${editInstModal.id}/quick-edit/`, editInstModal);
                    onNotify(`Saved changes to ${editInstModal.name}!`);
                    setEditInstModal(null);
                    loadTab();
                  } catch (e: any) {
                    onNotify(e?.message || 'Failed to save institution.');
                  } finally {
                    setSavingCrud(false);
                  }
                }}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {savingCrud ? 'Saving...' : 'Save School Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. DUPLICATES DETECTOR */}
      {tab === 'duplicates' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
          <h2 className="text-xl font-bold text-primary">Duplicates Detector</h2>
          {duplicates.length === 0 ? (
            <p className="text-sm text-emerald-700 py-8 text-center">No duplicate institutions detected in database.</p>
          ) : (
            duplicates.map((g, i) => (
              <div key={i} className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <p className="font-bold text-sm text-primary">{g.name} ({g.city}) — {g.count} matches</p>
                <div className="mt-2 space-y-1 text-xs">
                  {g.items.map((it: any) => (
                    <div key={it.id} className="flex justify-between bg-white p-2 rounded-lg border">
                      <span>ID #{it.id} &middot; {it.slug} &middot; {it.phone || 'No phone'}</span>
                      <span className="text-slate-500">{it.website || ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. ENQUIRY TICKETS INBOX */}
      {tab === 'tickets' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
          <h2 className="text-xl font-bold text-primary flex items-center gap-2"><Ticket className="w-5 h-5" /> Enquiry Tickets Inbox</h2>
          {tickets.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No support tickets yet.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-primary text-sm">{t.ticket_no}: {t.subject}</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-container font-bold text-primary uppercase">{t.status} &middot; {t.priority}</span>
                </div>
                <p className="text-xs text-slate-600">{t.sender_name} ({t.sender_email}) &middot; Source: {t.source}</p>
                <p className="text-sm">{t.message}</p>
                {t.replies?.map((r: any) => (
                  <div key={r.id} className="rounded-lg bg-surface-container-low p-2.5 text-xs">
                    <strong>{r.author} ({r.role}):</strong> {r.message}
                  </div>
                ))}
                <div className="flex gap-2 pt-2">
                  <input
                    value={ticketReply[t.id] || ''}
                    onChange={(e) => setTicketReply({ ...ticketReply, [t.id]: e.target.value })}
                    placeholder="Write official reply (sends email + alert)..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={async () => {
                      await api.post(`/superadmin/tickets/${t.id}/reply/`, { message: ticketReply[t.id] || '', status: 'resolved' });
                      setTicketReply({ ...ticketReply, [t.id]: '' });
                      onNotify('Ticket reply sent.');
                      loadTab();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-white"
                  >
                    <Send className="w-3.5 h-3.5" /> Reply &amp; Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 4. TEAM & RBAC PERMISSIONS */}
      {tab === 'team' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2"><Users className="w-5 h-5" /> Sub-Admins &amp; Granular RBAC Matrix</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/superadmin/team/', {
                  ...newStaff,
                  permissions: {
                    colleges: { view: true, create: true, edit: true, delete: false, approve: false, export: true, revert: false },
                    tickets: { view: true, create: true, edit: true, delete: false, approve: false, export: true, revert: false },
                  },
                });
                setNewStaff({ username: '', email: '', password: '' });
                onNotify('Staff account created with RBAC permissions.');
                loadTab();
              }}
              className="grid grid-cols-1 md:grid-cols-4 gap-3"
            >
              <input required value={newStaff.username} onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value })} placeholder="Staff username" className="rounded-lg border px-3 py-2 text-xs" />
              <input required type="email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} placeholder="Staff email" className="rounded-lg border px-3 py-2 text-xs" />
              <input required type="password" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} placeholder="Temporary password" className="rounded-lg border px-3 py-2 text-xs" />
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">+ Create Staff</button>
            </form>

            <div className="divide-y">
              {team.map((u) => (
                <div key={u.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-primary">{u.username}</span> ({u.email})
                    {u.is_superuser && <span className="ml-2 rounded bg-primary-fixed px-2 py-0.5 text-[10px] font-bold text-primary">SUPER ADMIN</span>}
                  </div>
                  {!u.is_superuser && (
                    <button onClick={async () => { await api.delete(`/superadmin/team/${u.id}/`); onNotify('Staff deactivated.'); loadTab(); }} className="text-rose-600 font-bold">
                      Deactivate
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-3">
            <h3 className="text-lg font-bold text-primary flex items-center gap-2"><Shield className="w-4 h-4" /> Staff Permission Requests</h3>
            {permRequests.length === 0 ? <p className="text-xs text-slate-500">No permission requests.</p> : permRequests.map((pr) => (
              <div key={pr.id} className="flex justify-between items-center rounded-xl border p-3 text-xs">
                <div>
                  <strong>{pr.staff_username}</strong> requested <code>{pr.module}</code> ({(pr.requested_actions || []).join(', ')}) — {pr.reason}
                </div>
                {pr.status === 'pending' ? (
                  <div className="flex gap-2">
                    <button onClick={async () => { await api.post(`/superadmin/permission-requests/${pr.id}/decide/`, { decision: 'approve', reason: 'Approved by Super Admin' }); loadTab(); }} className="rounded bg-emerald-600 px-3 py-1 text-white font-bold">Approve</button>
                    <button onClick={async () => { await api.post(`/superadmin/permission-requests/${pr.id}/decide/`, { decision: 'reject', reason: 'Rejected by Super Admin' }); loadTab(); }} className="rounded bg-rose-600 px-3 py-1 text-white font-bold">Reject</button>
                  </div>
                ) : <span className="font-bold uppercase">{pr.status}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. PLANS, SUBSCRIPTIONS, INVOICES */}
      {tab === 'plans' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-6">
          <h2 className="text-xl font-bold text-primary">Plans CRUD, Subscriptions &amp; GST Invoices</h2>
          {(plansData.plan_requests || []).filter((pr: any) => pr.status === 'pending').length > 0 && (
            <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/70 p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-amber-900">
                Pending Plan Purchase Approvals ({(plansData.plan_requests || []).filter((pr: any) => pr.status === 'pending').length})
              </h3>
              <div className="space-y-2.5">
                {(plansData.plan_requests || [])
                  .filter((pr: any) => pr.status === 'pending')
                  .map((req: any) => {
                    const nd = req.new_data || {};
                    return (
                      <div key={req.id} className="rounded-xl border border-amber-200 bg-white p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="text-xs space-y-0.5">
                          <p className="font-extrabold text-primary text-sm">
                            {nd.planName || req.title} &mdash; Rs. {Number(nd.totalAmount || 0).toLocaleString('en-IN')} (+{nd.leadsIncluded || 0} Leads)
                          </p>
                          <p className="text-slate-700">
                            {req.institution_name || 'Institution'} &bull; {req.owner_name} ({req.owner_email})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Mode: {nd.paymentMode || '—'} {nd.paymentNote ? `• Ref: ${nd.paymentNote}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            value={reasonMap[req.id] || ''}
                            onChange={(e) => setReasonMap({ ...reasonMap, [req.id]: e.target.value })}
                            placeholder="Approval / rejection reason..."
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs w-48"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const reason = (reasonMap[req.id] || '').trim() || 'Plan verified & approved by Super Admin';
                              await api.post(`/superadmin/approvals/${req.id}/decide/`, { decision: 'approve', reason });
                              onNotify(`Approved & activated ${nd.planName || 'plan'}!`);
                              loadTab();
                            }}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Approve &amp; Activate
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const reason = (reasonMap[req.id] || '').trim() || window.prompt('Enter mandatory reason to reject this plan:') || '';
                              if (!reason.trim()) return onNotify('Rejection reason is mandatory.');
                              await api.post(`/superadmin/approvals/${req.id}/decide/`, { decision: 'reject', reason });
                              onNotify('Plan request rejected.');
                              loadTab();
                            }}
                            className="rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            Reject Plan
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/superadmin/plans/', newPlan);
              setNewPlan({ name: '', price: '9999', leads_included: '100', validity_days: '365', grants_featured: true, grants_recommended: false });
              onNotify('Plan created.');
              loadTab();
            }}
            className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center"
          >
            <input required value={newPlan.name} onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })} placeholder="Plan Name" className="rounded-lg border px-3 py-2 text-xs" />
            <input required type="number" value={newPlan.price} onChange={(e) => setNewPlan({ ...newPlan, price: e.target.value })} placeholder="Price (INR)" className="rounded-lg border px-3 py-2 text-xs" />
            <input required type="number" value={newPlan.leads_included} onChange={(e) => setNewPlan({ ...newPlan, leads_included: e.target.value })} placeholder="Leads Included" className="rounded-lg border px-3 py-2 text-xs" />
            <input required type="number" value={newPlan.validity_days} onChange={(e) => setNewPlan({ ...newPlan, validity_days: e.target.value })} placeholder="Days" className="rounded-lg border px-3 py-2 text-xs" />
            <div className="flex flex-col gap-1 text-[11px] font-semibold text-gray-700">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPlan.grants_featured}
                  onChange={(e) => setNewPlan({ ...newPlan, grants_featured: e.target.checked })}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                Include Featured Listing
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPlan.grants_recommended}
                  onChange={(e) => setNewPlan({ ...newPlan, grants_recommended: e.target.checked })}
                  className="rounded border-gray-300 text-primary focus:ring-primary"
                />
                Include Recommended Listing
              </label>
            </div>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">+ Add Plan</button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(plansData.plans || []).map((p: any) => (
              <div key={p.id} className="rounded-xl border p-4 space-y-2">
                <div className="flex justify-between font-bold text-primary">
                  <span>{p.name}</span>
                  <span>Rs. {p.price}</span>
                </div>
                <p className="text-xs text-slate-500">{p.leads_included} leads &middot; {p.validity_days} days</p>
                <div className="flex gap-2 pt-2">
                  <button onClick={async () => { await api.put(`/superadmin/plans/${p.id}/`, { is_active: !p.is_active }); loadTab(); }} className="rounded border px-2.5 py-1 text-xs font-bold">
                    {p.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={async () => { await api.delete(`/superadmin/plans/${p.id}/`); onNotify('Moved to Trash.'); loadTab(); }} className="rounded bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* School / Institution Memberships */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-base font-extrabold text-primary">School / Institution Memberships ({(plansData.subscriptions || []).length})</h3>
            {(plansData.subscriptions || []).length === 0 ? (
              <p className="text-xs text-slate-500">No active memberships purchased yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-slate-500 uppercase">
                      <th className="py-2 pr-3">School / Institution</th>
                      <th className="py-2 pr-3">Owner</th>
                      <th className="py-2 pr-3">Plan Purchased</th>
                      <th className="py-2 pr-3">Leads (Used / Total)</th>
                      <th className="py-2 pr-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(plansData.subscriptions || []).map((s: any) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-bold text-slate-800">{s.institution_name}</td>
                        <td className="py-2.5 pr-3">{s.owner_name} ({s.owner_email})</td>
                        <td className="py-2.5 pr-3 font-semibold text-primary">{s.plan_name}</td>
                        <td className="py-2.5 pr-3">{s.leads_used} / {s.leads_allocated}</td>
                        <td className="py-2.5 pr-3"><span className={`rounded-full px-2 py-0.5 font-bold uppercase text-[10px] ${s.status === 'active' ? 'bg-emerald-100 text-emerald-800' : s.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>{s.status === 'pending' ? 'Pending Approval' : s.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Coupons CRUD */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-base font-extrabold text-primary">Coupons ({couponsList.length})</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/superadmin/coupons/', newCoupon);
                setNewCoupon({ code: '', discount_percent: '10', max_discount_inr: '5000' });
                onNotify('Coupon created!');
                loadTab();
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2"
            >
              <input required value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} placeholder="Coupon Code (e.g. SAVE20)" className="rounded-lg border px-3 py-2 text-xs uppercase font-bold" />
              <input required type="number" min="1" max="100" value={newCoupon.discount_percent} onChange={(e) => setNewCoupon({ ...newCoupon, discount_percent: e.target.value })} placeholder="Discount %" className="rounded-lg border px-3 py-2 text-xs" />
              <input required type="number" min="0" value={newCoupon.max_discount_inr} onChange={(e) => setNewCoupon({ ...newCoupon, max_discount_inr: e.target.value })} placeholder="Max Discount (INR)" className="rounded-lg border px-3 py-2 text-xs" />
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">+ Add Coupon</button>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {couponsList.map((cp: any) => (
                <div key={cp.id} className="rounded-xl border p-3 flex items-center justify-between text-xs bg-slate-50">
                  <div>
                    <div className="font-extrabold text-primary">{cp.code}</div>
                    <div className="text-slate-500">{cp.discount_percent}% off (up to Rs. {cp.max_discount_inr})</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={async () => { await api.put(`/superadmin/coupons/${cp.id}/`, { is_active: !cp.is_active }); loadTab(); }} className="rounded border bg-white px-2 py-1 font-bold">
                      {cp.is_active ? 'Active' : 'Off'}
                    </button>
                    <button type="button" onClick={async () => { await api.delete(`/superadmin/coupons/${cp.id}/`); onNotify('Coupon deleted.'); loadTab(); }} className="rounded bg-rose-50 text-rose-600 px-2 py-1 font-bold">
                      Del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. RICH BLOG & HTML CONTENT MANAGER */}
      {tab === 'content' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-5 animate-fadeIn">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-xl font-bold text-primary">Blogs, Articles &amp; Rich HTML Editor</h2>
              <p className="text-xs text-slate-500">
                Create or edit blogs with Hero Title, Excerpt, Cover Photo, SEO Meta, Headings (H1–H3), Tables, Colors, Raw HTML, Drafts &amp; Scheduled Dates.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {editingContentId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingContentId(null);
                    setNewContent({ title: '', category: '', author_name: 'ProEduServ Editorial', excerpt: '', image_url: '', body: '', seo_title: '', seo_description: '', status: 'published', scheduled_at: '', extra_views: 0, view_count: 0 });
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700"
                >
                  + New Post
                </button>
              )}
              <select value={contentType} onChange={(e) => setContentType(e.target.value)} className="rounded-lg border px-3 py-1.5 text-xs font-bold">
                {['blog', 'news', 'guide', 'video', 'story', 'faq', 'why_us', 'our_story', 'career', 'top_list', 'custom_page', 'static_page'].map((t) => (
                  <option key={t} value={t}>{t.toUpperCase()}</option>
                ))}
              </select>
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = {
                ...newContent,
                content_type: contentType,
                scheduled_at: newContent.scheduled_at || null,
                extra_views: Math.max(0, Number(newContent.extra_views || 0)),
              };
              if (editingContentId) {
                await api.put(`/superadmin/content/${editingContentId}/`, payload);
                onNotify('Blog updated successfully!');
              } else {
                await api.post('/superadmin/content/', payload);
                onNotify('Blog saved successfully!');
              }
              setEditingContentId(null);
              setNewContent({ title: '', category: '', author_name: 'ProEduServ Editorial', excerpt: '', image_url: '', body: '', seo_title: '', seo_description: '', status: 'published', scheduled_at: '', extra_views: 0, view_count: 0 });
              loadTab();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input required value={newContent.title} onChange={(e) => setNewContent({ ...newContent, title: e.target.value })} placeholder="Blog / Hero Title *" className="md:col-span-2 rounded-lg border px-3 py-2 text-xs font-semibold" />
              <input value={newContent.category} onChange={(e) => setNewContent({ ...newContent, category: e.target.value })} placeholder="Category (e.g. Engineering, MBA, Boarding)" className="rounded-lg border px-3 py-2 text-xs" />
              <input value={newContent.author_name} onChange={(e) => setNewContent({ ...newContent, author_name: e.target.value })} placeholder="Author Name" className="rounded-lg border px-3 py-2 text-xs" />
              <input value={newContent.image_url} onChange={(e) => setNewContent({ ...newContent, image_url: e.target.value })} placeholder="Cover Photo URL (https://...)" className="md:col-span-2 rounded-lg border px-3 py-2 text-xs" />
              <textarea value={newContent.excerpt} onChange={(e) => setNewContent({ ...newContent, excerpt: e.target.value })} placeholder="Hero Description / Short Excerpt..." rows={2} className="md:col-span-3 rounded-lg border px-3 py-2 text-xs" />
              <input value={newContent.seo_title} onChange={(e) => setNewContent({ ...newContent, seo_title: e.target.value })} placeholder="SEO Title (Google Search Title)" className="rounded-lg border px-3 py-2 text-xs" />
              <input value={newContent.seo_description} onChange={(e) => setNewContent({ ...newContent, seo_description: e.target.value })} placeholder="SEO Meta Description" className="md:col-span-2 rounded-lg border px-3 py-2 text-xs" />
              <select value={newContent.status} onChange={(e) => setNewContent({ ...newContent, status: e.target.value })} className="rounded-lg border px-3 py-2 text-xs font-bold">
                <option value="published">Published (Live Now)</option>
                <option value="draft">Save as Draft</option>
                <option value="scheduled">Scheduled (Future / Custom Date)</option>
              </select>
              <div className="md:col-span-2 flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">Publish / Schedule Date:</span>
                <input
                  type="datetime-local"
                  value={newContent.scheduled_at}
                  onChange={(e) => setNewContent({ ...newContent, scheduled_at: e.target.value })}
                  className="flex-1 rounded-lg border px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-3 flex flex-wrap items-center gap-3 rounded-xl bg-purple-50/70 border border-purple-200/70 px-3.5 py-2.5 text-xs">
                <label className="font-bold text-primary whitespace-nowrap">Extra Views (Manual Boost):</label>
                <input
                  type="number"
                  min={0}
                  value={newContent.extra_views ?? 0}
                  onChange={(e) => setNewContent({ ...newContent, extra_views: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-28 rounded-lg border bg-white px-3 py-1.5 text-xs font-bold text-primary"
                />
                <span className="text-slate-600">
                  Real views: <strong className="text-primary">{Number(newContent.view_count || 0).toLocaleString('en-IN')}</strong>
                  {" + "}Extra views: <strong className="text-primary">{Number(newContent.extra_views || 0).toLocaleString('en-IN')}</strong>
                  {" = "}Total shown: <strong className="text-secondary">{(Number(newContent.view_count || 0) + Number(newContent.extra_views || 0)).toLocaleString('en-IN')}</strong>
                </span>
              </div>
            </div>

            {/* Visual WYSIWYG Rich Text Editor (with optional HTML Code toggle, Color Picker, Table & Drag-Drop Photo) */}
            <RichTextEditor
              value={newContent.body}
              onChange={(html) => setNewContent({ ...newContent, body: html })}
            />

            <button type="submit" className="w-fit rounded-xl bg-primary hover:bg-primary-container px-5 py-2.5 text-xs font-bold text-white cursor-pointer">
              <Plus className="w-3.5 h-3.5 inline mr-1" />
              {editingContentId ? 'Update Blog Post' : `Save ${newContent.status === 'draft' ? 'Draft' : newContent.status === 'scheduled' ? 'Scheduled Post' : ' & Publish'}`}
            </button>
          </form>

          {/* Bulk Publish Bar */}
          {contentList.length > 0 && (
            <div className="rounded-xl bg-surface-container-low border border-purple-100 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedContentIds.length === contentList.length && contentList.length > 0}
                  onChange={(e) => setSelectedContentIds(e.target.checked ? contentList.map((c) => c.id) : [])}
                />
                <span className="font-bold text-primary">Select All ({selectedContentIds.length} selected)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="datetime-local"
                  value={bulkPublishDate}
                  onChange={(e) => setBulkPublishDate(e.target.value)}
                  className="rounded-lg border bg-white px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={selectedContentIds.length === 0}
                  onClick={async () => {
                    await api.post('/superadmin/content/', {
                      action: 'bulk_publish',
                      ids: selectedContentIds,
                      scheduled_at: bulkPublishDate || null,
                    });
                    setSelectedContentIds([]);
                    onNotify('Bulk published selected posts!');
                    loadTab();
                  }}
                  className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  Bulk Publish Selected {bulkPublishDate ? 'with Date' : 'Now'}
                </button>
              </div>
            </div>
          )}

          <div className="divide-y">
            {contentList.map((c) => (
              <div key={c.id} className="py-3 flex flex-wrap justify-between items-center gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={selectedContentIds.includes(c.id)}
                    onChange={(e) =>
                      setSelectedContentIds(
                        e.target.checked ? [...selectedContentIds, c.id] : selectedContentIds.filter((x) => x !== c.id)
                      )
                    }
                  />
                  <div>
                    <strong className="text-primary">{c.title}</strong>{' '}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      c.status === 'published' ? 'bg-emerald-100 text-emerald-800' : c.status === 'scheduled' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {c.status}
                    </span>
                    {c.scheduled_at && <span className="ml-2 text-slate-500">({new Date(c.scheduled_at).toLocaleString('en-IN')})</span>}
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200/70 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      Views: {Number(c.view_count || 0).toLocaleString('en-IN')} real + {Number(c.extra_views || 0).toLocaleString('en-IN')} extra = <strong>{Number(c.total_views ?? (Number(c.view_count || 0) + Number(c.extra_views || 0))).toLocaleString('en-IN')} total</strong>
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingContentId(c.id);
                      setNewContent({
                        title: c.title || '',
                        category: c.category || '',
                        author_name: c.author_name || 'ProEduServ Editorial',
                        excerpt: c.excerpt || '',
                        image_url: c.image_url || '',
                        body: c.body || '',
                        seo_title: c.seo_title || '',
                        seo_description: c.seo_description || '',
                        status: c.status || 'published',
                        scheduled_at: c.scheduled_at ? String(c.scheduled_at).slice(0, 16) : '',
                        extra_views: Number(c.extra_views || 0),
                        view_count: Number(c.view_count || 0),
                      });
                    }}
                    className="rounded bg-primary/10 px-2.5 py-1 font-bold text-primary hover:bg-primary/20 cursor-pointer"
                  >
                    Edit
                  </button>
                  <button onClick={async () => { await api.delete(`/superadmin/content/${c.id}/`); loadTab(); }} className="text-rose-600 font-bold cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. FULL SEO SUITE (LANDING PAGES & REDIRECTS) */}
      {tab === 'landing-pages' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-primary">Listing &amp; Below-Listing SEO Landing Pages</h2>
              <p className="text-xs text-slate-500">
                Customize Hero Title (H1), Hero Description, Meta Title/Description, and About text for any Category, State, or City URL.
              </p>
            </div>

            {/* Quick Category / State / City Preset Pills */}
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-bold text-slate-500 uppercase">Quick Select URL:</span>
              {[
                { label: 'All Engineering (India)', path: '/engineering-colleges' },
                { label: 'All Management (India)', path: '/management-colleges' },
                { label: 'All Boarding (India)', path: '/boarding-schools' },
                { label: 'Management Wardha (City)', path: '/management-college-in-wardha' },
                { label: 'Boarding Allahabad (City)', path: '/boarding-school-in-allahabad' },
                { label: 'Engineering Maharashtra (State)', path: '/engineering-college-available-in-maharashtra' },
                { label: 'Management Maharashtra (State)', path: '/management-college-available-in-maharashtra' },
                { label: 'Boarding Uttarakhand (State)', path: '/boarding-school-available-in-uttarakhand' },
              ].map((preset) => (
                <button
                  key={preset.path}
                  type="button"
                  onClick={() => selectUrlForEdit(preset.path)}
                  className={`px-3 py-1 rounded-full border font-bold transition cursor-pointer ${
                    newLp.urlPath === preset.path ? 'bg-primary text-white border-primary' : 'bg-surface-container-low text-primary border-purple-200 hover:bg-purple-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const parsedFaqs = String(newLp.faqsText || '')
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter((line) => line.includes('|'))
                  .map((line) => {
                    const [q, ...rest] = line.split('|');
                    return { q: q.trim(), a: rest.join('|').trim() };
                  });
                await api.post('/superadmin/landing-pages/', { ...newLp, customFaqs: parsedFaqs });
                onNotify(`Saved listing page SEO, Highlights & FAQs for ${newLp.urlPath}!`);
                loadTab();
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <input required value={newLp.urlPath} onChange={(e) => setNewLp({ ...newLp, urlPath: e.target.value })} placeholder="URL Path (e.g. /engineering-colleges or /engineering-colleges/karnataka/bengaluru)" className="rounded-lg border px-3 py-2 text-xs" />
              <input value={newLp.h1} onChange={(e) => setNewLp({ ...newLp, h1: e.target.value })} placeholder="Hero Title (H1 Heading)" className="rounded-lg border px-3 py-2 text-xs" />
              <select value={newLp.rankingMode} onChange={(e) => setNewLp({ ...newLp, rankingMode: e.target.value })} className="rounded-lg border px-3 py-2 text-xs">
                <option value="weighted">weighted</option>
                <option value="rating_desc">rating_desc</option>
                <option value="fee_asc">fee_asc</option>
                <option value="manual_rank">manual_rank</option>
              </select>
              <input value={newLp.metaTitle} onChange={(e) => setNewLp({ ...newLp, metaTitle: e.target.value })} placeholder="SEO Meta Title (Browser Tab)" className="rounded-lg border px-3 py-2 text-xs" />
              <input value={newLp.metaDescription} onChange={(e) => setNewLp({ ...newLp, metaDescription: e.target.value })} placeholder="SEO Meta Description" className="md:col-span-2 rounded-lg border px-3 py-2 text-xs" />
              <textarea value={newLp.introText} onChange={(e) => setNewLp({ ...newLp, introText: e.target.value })} placeholder="Hero Description (shown right under H1 in purple banner)..." className="md:col-span-3 rounded-lg border px-3 py-2 text-xs" rows={2} />
              <textarea value={newLp.overviewText} onChange={(e) => setNewLp({ ...newLp, overviewText: e.target.value })} placeholder="About Section (shown below the institution cards)..." className="md:col-span-3 rounded-lg border px-3 py-2 text-xs" rows={2} />
              <textarea value={newLp.whyPopularText} onChange={(e) => setNewLp({ ...newLp, whyPopularText: e.target.value })} placeholder="Key Highlights (format: Label | Value, one per line, e.g. Verified Campuses | 335+)" className="md:col-span-3 rounded-lg border px-3 py-2 text-xs" rows={3} />
              <textarea value={newLp.faqsText} onChange={(e) => setNewLp({ ...newLp, faqsText: e.target.value })} placeholder="Custom FAQs (format: Question | Answer, one per line)" className="md:col-span-3 rounded-lg border px-3 py-2 text-xs" rows={3} />
              {legacySeoMap[newLp.urlPath]?.k && (
                <div className="md:col-span-3 rounded-lg border border-purple-200 bg-purple-50/50 px-3 py-2 text-[11px] text-slate-700">
                  <strong className="text-primary">Live Meta Keywords (proeduserv.com):</strong> {legacySeoMap[newLp.urlPath].k}
                </div>
              )}
              <button type="submit" className="w-fit rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white cursor-pointer">Save &amp; Publish Page SEO</button>
            </form>

            {/* Category-wise Live SEO Directory (2,441+ URLs + Admin Overrides) */}
            <div className="pt-4 border-t border-purple-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-primary">Category-Wise Live SEO Title, Description &amp; Keywords ({mergedLandingRows.length} URLs)</h3>
                  <p className="text-[11px] text-slate-500">Har URL ka live Title, Description &amp; Keyword yahan dikhta hai. Kisi bhi URL par &quot;Edit&quot; click karke upar form me badal sakte hain.</p>
                </div>
                <input
                  type="text"
                  value={lpSearchQuery}
                  onChange={(e) => { setLpSearchQuery(e.target.value); setLpShowCount(25); }}
                  placeholder="Search URL, title, or description..."
                  className="rounded-lg border px-3 py-1.5 text-xs w-full sm:w-72"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {([
                  ['all', 'All URLs'],
                  ['boarding', 'Boarding Schools'],
                  ['engineering', 'Engineering Colleges'],
                  ['management', 'Management Colleges'],
                  ['affiliated', 'Affiliated Boards'],
                  ['other', 'Other / Vendor / Explore'],
                ] as const).map(([catKey, catLabel]) => {
                  const cnt = catKey === 'all' ? mergedLandingRows.length : mergedLandingRows.filter((r) => r.category === catKey).length;
                  const active = lpCategoryFilter === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => { setLpCategoryFilter(catKey); setLpShowCount(25); }}
                      className={`px-3 py-1 rounded-full border font-bold cursor-pointer transition ${
                        active ? 'bg-primary text-white border-primary' : 'bg-white text-slate-700 border-purple-200 hover:bg-purple-50'
                      }`}
                    >
                      {catLabel} ({cnt})
                    </button>
                  );
                })}
              </div>

              {(() => {
                const q = lpSearchQuery.trim().toLowerCase();
                const filtered = mergedLandingRows.filter((r) => {
                  if (lpCategoryFilter !== 'all' && r.category !== lpCategoryFilter) return false;
                  if (!q) return true;
                  return (
                    r.urlPath.toLowerCase().includes(q) ||
                    r.metaTitle.toLowerCase().includes(q) ||
                    r.metaDescription.toLowerCase().includes(q) ||
                    r.metaKeywords.toLowerCase().includes(q)
                  );
                });
                const visible = filtered.slice(0, lpShowCount);
                return (
                  <div className="space-y-2">
                    <div className="divide-y rounded-xl border border-purple-100 bg-slate-50/40">
                      {visible.map((row) => (
                        <div key={row.urlPath} className="p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="text-primary break-all">{row.urlPath}</strong>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 text-primary">
                                {row.category}
                              </span>
                              {row.isEditedInAdmin ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  Edited in Super Admin
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                                  Live SEO (proeduserv.com)
                                </span>
                              )}
                              {row.institutionCount !== null && (
                                <span className="text-[11px] text-slate-500">Count: <b>{row.institutionCount}</b></span>
                              )}
                            </div>
                            <div className="text-slate-800"><span className="font-semibold text-slate-500">Title:</span> {row.metaTitle || '—'}</div>
                            <div className="text-slate-600 line-clamp-2"><span className="font-semibold text-slate-500">Description:</span> {row.metaDescription || '—'}</div>
                            {row.metaKeywords && (
                              <div className="text-[11px] text-slate-500 line-clamp-1"><span className="font-semibold">Keywords:</span> {row.metaKeywords}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                selectUrlForEdit(row.urlPath);
                                if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="rounded bg-primary/10 px-3 py-1.5 font-bold text-primary hover:bg-primary/20 cursor-pointer"
                            >
                              Edit
                            </button>
                            {row.dbRow && (
                              <button
                                type="button"
                                onClick={async () => { await api.post(`/superadmin/landing-pages/${row.dbRow.id}/recalculate/`, {}); onNotify('Recalculated from DB.'); loadTab(); }}
                                className="rounded bg-surface-container px-3 py-1.5 font-bold text-primary cursor-pointer"
                              >
                                Recalculate
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                      {visible.length === 0 && (
                        <div className="p-6 text-center text-xs text-slate-500">No matching SEO URLs found.</div>
                      )}
                    </div>
                    {filtered.length > lpShowCount && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => setLpShowCount((c) => c + 25)}
                          className="rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 px-4 py-1.5 text-xs font-bold text-primary cursor-pointer"
                        >
                          Show 25 More ({filtered.length - lpShowCount} remaining)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-3">
            <h3 className="text-lg font-bold text-primary">301 / 410 Redirect Manager</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/superadmin/redirects/', newRedirect);
                setNewRedirect({ source_path: '', target_url: '', status_code: 301 });
                loadTab();
              }}
              className="grid grid-cols-1 md:grid-cols-4 gap-2"
            >
              <input required value={newRedirect.source_path} onChange={(e) => setNewRedirect({ ...newRedirect, source_path: e.target.value })} placeholder="/old-url" className="rounded-lg border px-3 py-2 text-xs" />
              <input value={newRedirect.target_url} onChange={(e) => setNewRedirect({ ...newRedirect, target_url: e.target.value })} placeholder="/new-url" className="rounded-lg border px-3 py-2 text-xs" />
              <select value={newRedirect.status_code} onChange={(e) => setNewRedirect({ ...newRedirect, status_code: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-xs">
                <option value={301}>301 Permanent</option>
                <option value={410}>410 Gone</option>
              </select>
              <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">+ Add Redirect</button>
            </form>
            {redirects.map((r) => (
              <div key={r.id} className="flex justify-between text-xs border-b py-2">
                <span><code>{r.source_path}</code> &rarr; <code>{r.target_url}</code> ({r.status_code})</span>
                <button onClick={async () => { await api.delete(`/superadmin/redirects/${r.id}/`); loadTab(); }} className="text-rose-600 font-bold">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. SITE CONTROL, SMTP EMAIL SETTINGS & BROADCASTS */}
      {tab === 'site-control' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2"><Mail className="w-5 h-5" /> Provider-Agnostic Django SMTP &amp; Templates</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <input value={emailState.config?.host || ''} onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, host: e.target.value } })} placeholder="SMTP Host (e.g. smtp.gmail.com)" className="rounded-lg border px-3 py-2" />
              <input value={emailState.config?.port || 587} onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, port: e.target.value } })} placeholder="SMTP Port" className="rounded-lg border px-3 py-2" />
              <input value={emailState.config?.username || ''} onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, username: e.target.value } })} placeholder="SMTP Username" className="rounded-lg border px-3 py-2" />
              <input type="password" value={emailState.config?.password_masked || ''} onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, password: e.target.value, password_masked: e.target.value } })} placeholder="SMTP Password" className="rounded-lg border px-3 py-2" />
              <input value={emailState.config?.from_name || 'ProEduServ'} onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, from_name: e.target.value } })} placeholder="From Name" className="rounded-lg border px-3 py-2" />
              <input value={emailState.config?.from_email || ''} onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, from_email: e.target.value } })} placeholder="From Email" className="rounded-lg border px-3 py-2" />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={emailState.config?.use_tls ?? true}
                  onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, use_tls: e.target.checked, ...(e.target.checked ? { use_ssl: false } : {}) } })}
                />
                Use STARTTLS (Port 587)
              </label>
              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(emailState.config?.use_ssl)}
                  onChange={(e) => setEmailState({ ...emailState, config: { ...emailState.config, use_ssl: e.target.checked, ...(e.target.checked ? { use_tls: false } : {}) } })}
                />
                Use SSL (Port 465)
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.post('/superadmin/email-settings/', emailState.config);
                    onNotify('SMTP settings saved.');
                    loadTab();
                  } catch (err: any) {
                    onNotify(err?.response?.data?.error || 'Failed to save SMTP settings.');
                  }
                }}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save SMTP Settings
              </button>
              <div className="flex gap-2">
                <input value={testEmailAddr} onChange={(e) => setTestEmailAddr(e.target.value)} placeholder="test@example.com" className="rounded-lg border px-3 py-1.5 text-xs" />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.post('/superadmin/send-test-email/', { email: testEmailAddr });
                      onNotify(`Test Email: ${res.data.info}`);
                    } catch (err: any) {
                      onNotify(`Test Email Failed: ${err?.response?.data?.error || err?.response?.data?.info || 'Check SMTP settings'}`);
                    }
                  }}
                  className="rounded-lg border border-primary px-3 py-1.5 text-xs font-bold text-primary cursor-pointer"
                >
                  Send Test Email
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <h3 className="text-lg font-bold text-primary">Entry Popup, Security &amp; Site Config</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={Boolean(siteConfigs.popup_config?.enabled)}
                  onChange={(e) => setSiteConfigs({ ...siteConfigs, popup_config: { ...(siteConfigs.popup_config || {}), enabled: e.target.checked } })}
                />
                Enable Entry Counselling Popup
              </label>
              <input
                value={siteConfigs.popup_config?.heading || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, popup_config: { ...(siteConfigs.popup_config || {}), heading: e.target.value } })}
                placeholder="Popup Heading"
                className="rounded-lg border px-3 py-2"
              />
            </div>
            <button onClick={async () => { await api.post('/superadmin/site-config/', { key: 'popup_config', value: siteConfigs.popup_config }); onNotify('Popup settings saved (snapshot stored).'); }} className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">Save Popup Settings</button>
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <h3 className="text-lg font-bold text-primary">Support Contact &amp; Homepage SEO / FAQs</h3>
            <p className="text-xs text-slate-500">Update live Helpline Phone, Support Email, Homepage Meta Title/Description, About, Highlights &amp; FAQs.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input
                value={siteConfigs.contact_settings?.support_phone || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, contact_settings: { ...(siteConfigs.contact_settings || {}), support_phone: e.target.value } })}
                placeholder="Support Helpline Number (e.g. +91 98765 43210)"
                className="rounded-lg border px-3 py-2"
              />
              <input
                value={siteConfigs.contact_settings?.support_email || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, contact_settings: { ...(siteConfigs.contact_settings || {}), support_email: e.target.value } })}
                placeholder="Support Email (e.g. counselor@proeduserv.com)"
                className="rounded-lg border px-3 py-2"
              />
            </div>
            <button
              onClick={async () => {
                await api.post('/superadmin/site-config/', { key: 'contact_settings', value: siteConfigs.contact_settings || {} });
                onNotify('Support contact phone & email updated live!');
              }}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white"
            >
              Save Support Contact
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
              <input
                value={siteConfigs.home_seo?.seo_title || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, home_seo: { ...(siteConfigs.home_seo || {}), seo_title: e.target.value } })}
                placeholder="Homepage SEO Title"
                className="rounded-lg border px-3 py-2"
              />
              <input
                value={siteConfigs.home_seo?.seo_description || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, home_seo: { ...(siteConfigs.home_seo || {}), seo_description: e.target.value } })}
                placeholder="Homepage Meta Description"
                className="rounded-lg border px-3 py-2"
              />
              <textarea
                value={siteConfigs.home_seo?.about_text || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, home_seo: { ...(siteConfigs.home_seo || {}), about_text: e.target.value } })}
                placeholder="Homepage About / Overview text..."
                className="rounded-lg border px-3 py-2"
                rows={2}
              />
              <textarea
                value={siteConfigs.home_seo?.highlights_text || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, home_seo: { ...(siteConfigs.home_seo || {}), highlights_text: e.target.value } })}
                placeholder="Homepage Highlights (one per line)..."
                className="rounded-lg border px-3 py-2"
                rows={2}
              />
              <textarea
                value={siteConfigs.home_seo?.faqs_text || ''}
                onChange={(e) => setSiteConfigs({ ...siteConfigs, home_seo: { ...(siteConfigs.home_seo || {}), faqs_text: e.target.value } })}
                placeholder="Homepage FAQs (format: Question | Answer, one per line)"
                className="md:col-span-2 rounded-lg border px-3 py-2"
                rows={3}
              />
            </div>
            <button
              onClick={async () => {
                await api.post('/superadmin/site-config/', { key: 'home_seo', value: siteConfigs.home_seo || {} });
                onNotify('Homepage SEO, About, Highlights & FAQs saved!');
              }}
              className="rounded-lg bg-secondary-container px-4 py-2 text-xs font-bold text-white"
            >
              Save Homepage SEO &amp; FAQs
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-primary">View Count &amp; Anti-Spam IP Limit Settings</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Each visitor gets a 1-year httpOnly <code>vid</code> cookie (max 1 view/post/day). Control the max daily counted views allowed from a single IP per post below (takes effect immediately without server restart).
                </p>
              </div>
              <div className="rounded-xl bg-purple-50 border border-purple-200 px-3.5 py-2 text-right text-xs">
                <div className="font-bold text-primary">Current Limit: {viewCountSettings.ip_daily_limit} views / IP / post / day</div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Last Updated:{' '}
                  {viewCountSettings.updated_at
                    ? new Date(viewCountSettings.updated_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                    : 'Default (Not modified yet)'}
                  {viewCountSettings.updated_by ? ` · by ${viewCountSettings.updated_by}` : ''}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Max Daily Views per IP per Post (1 – 1000)</label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={viewLimitInput}
                  onChange={(e) => {
                    setViewLimitInput(e.target.value);
                    setViewLimitError('');
                  }}
                  className="w-48 rounded-lg border px-3 py-2 text-sm font-semibold"
                />
              </div>
              <button
                type="button"
                disabled={viewLimitSaving}
                onClick={async () => {
                  const trimmed = String(viewLimitInput).trim();
                  if (!/^\d+$/.test(trimmed)) {
                    setViewLimitError('Please enter a whole number between 1 and 1000.');
                    return;
                  }
                  const num = Number(trimmed);
                  if (num < 1 || num > 1000) {
                    setViewLimitError('Limit must be between 1 and 1000.');
                    return;
                  }
                  setViewLimitSaving(true);
                  setViewLimitError('');
                  try {
                    const res = await api.put('/superadmin/view-count-settings/', { ip_daily_limit: num });
                    setViewCountSettings(res.data);
                    setViewLimitInput(String(res.data.ip_daily_limit));
                    onNotify(`View count IP daily limit updated to ${res.data.ip_daily_limit} (live immediately).`);
                  } catch (err: any) {
                    const msg = err?.response?.data?.error || 'Failed to update IP limit.';
                    setViewLimitError(msg);
                    onNotify(msg);
                  } finally {
                    setViewLimitSaving(false);
                  }
                }}
                className="rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {viewLimitSaving ? 'Saving...' : 'Save IP Limit'}
              </button>
            </div>
            {viewLimitError && <p className="text-xs font-semibold text-rose-600">{viewLimitError}</p>}
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-3">
            <h3 className="text-lg font-bold text-primary">Broadcast Email &amp; In-App Alert</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <select value={broadcastForm.segment} onChange={(e) => setBroadcastForm({ ...broadcastForm, segment: e.target.value })} className="rounded-lg border px-3 py-2 text-xs">
                <option value="all">All Users</option>
                <option value="parents">Parents / Students</option>
                <option value="owners">School Owners</option>
              </select>
              <input value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} placeholder="Announcement Title" className="md:col-span-2 rounded-lg border px-3 py-2 text-xs" />
            </div>
            <textarea value={broadcastForm.body} onChange={(e) => setBroadcastForm({ ...broadcastForm, body: e.target.value })} placeholder="Broadcast message..." className="w-full rounded-lg border px-3 py-2 text-xs" rows={2} />
            <button onClick={async () => { const r = await api.post('/superadmin/broadcast/', broadcastForm); onNotify(`Broadcast sent to ${r.data.sent} user(s).`); }} className="rounded-lg bg-secondary-container px-4 py-2 text-xs font-bold text-white">Send Broadcast</button>
          </div>
        </div>
      )}

      {/* 9. MASTER DATA & SYNONYMS */}
      {tab === 'master-data' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
          <h2 className="text-xl font-bold text-primary">Master Data &amp; Multilingual Search Synonyms</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/superadmin/master-data/', {
                kind: newMaster.kind,
                name: newMaster.name,
                aliases: newMaster.aliases.split(',').map((s) => s.trim()).filter(Boolean),
              });
              setNewMaster({ kind: 'synonym', name: '', aliases: '' });
              onNotify('Master data item added.');
              loadTab();
            }}
            className="grid grid-cols-1 md:grid-cols-4 gap-2"
          >
            <select value={newMaster.kind} onChange={(e) => setNewMaster({ ...newMaster, kind: e.target.value })} className="rounded-lg border px-3 py-2 text-xs">
              {['synonym', 'state', 'city', 'board', 'stream', 'course', 'facility', 'exam', 'badge'].map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <input required value={newMaster.name} onChange={(e) => setNewMaster({ ...newMaster, name: e.target.value })} placeholder="Name (e.g. engineering)" className="rounded-lg border px-3 py-2 text-xs" />
            <input value={newMaster.aliases} onChange={(e) => setNewMaster({ ...newMaster, aliases: e.target.value })} placeholder="Aliases (comma separated)" className="rounded-lg border px-3 py-2 text-xs" />
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">+ Add Item</button>
          </form>
          <div className="divide-y">
            {masterItems.map((m) => (
              <div key={m.id} className="py-2 flex justify-between items-center text-xs">
                <span><code className="bg-surface-container px-1.5 py-0.5 rounded">{m.kind}</code> <strong>{m.name}</strong> {(m.aliases || []).length > 0 && `→ ${(m.aliases || []).join(', ')}`}</span>
                <button onClick={async () => { await api.delete(`/superadmin/master-data/${m.id}/`); loadTab(); }} className="text-rose-600 font-bold">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. RANKINGS CONTROL */}
      {tab === 'rankings' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
          <h2 className="text-xl font-bold text-primary">Institution Ranking Control</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/superadmin/rankings/', newRank);
              onNotify('Rank updated and snapshot saved.');
              loadTab();
            }}
            className="grid grid-cols-1 md:grid-cols-6 gap-2"
          >
            <input required type="number" value={newRank.institution_id} onChange={(e) => setNewRank({ ...newRank, institution_id: e.target.value })} placeholder="College ID" className="rounded-lg border px-3 py-2 text-xs" />
            <input required value={newRank.institution_name} onChange={(e) => setNewRank({ ...newRank, institution_name: e.target.value })} placeholder="Name" className="rounded-lg border px-3 py-2 text-xs" />
            <select value={newRank.scope} onChange={(e) => setNewRank({ ...newRank, scope: e.target.value })} className="rounded-lg border px-3 py-2 text-xs">
              <option value="global">Global</option>
              <option value="category">Category</option>
              <option value="city">City</option>
              <option value="state">State</option>
            </select>
            <input value={newRank.scope_value} onChange={(e) => setNewRank({ ...newRank, scope_value: e.target.value })} placeholder="Scope Value" className="rounded-lg border px-3 py-2 text-xs" />
            <input required type="number" value={newRank.rank_position} onChange={(e) => setNewRank({ ...newRank, rank_position: e.target.value })} placeholder="Rank #" className="rounded-lg border px-3 py-2 text-xs" />
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white">Save Rank</button>
          </form>
          <div className="divide-y">
            {rankings.map((r) => (
              <div key={r.id} className="py-2 flex justify-between text-xs">
                <span><strong>#{r.rank_position}</strong> {r.institution_name} ({r.scope}: {r.scope_value || 'All'})</span>
                <span>ID: {r.institution_id}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. LOGS, REVERT SYSTEM & EXPORTS */}
      {tab === 'logs' && (
        <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h2 className="text-xl font-bold text-primary flex items-center gap-2"><History className="w-5 h-5" /> Logs, Version Snapshots &amp; Revert System</h2>
            <div className="flex flex-wrap gap-2">
              {(['audit', 'snapshots', 'email', 'search', 'trash'] as const).map((k) => (
                <button key={k} onClick={() => setLogKind(k)} className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${logKind === k ? 'bg-primary text-white' : 'bg-surface-container text-primary'}`}>
                  {k}
                </button>
              ))}
              <button onClick={() => downloadExport('audit', 'csv')} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold"><Download className="w-3.5 h-3.5" /> CSV</button>
              <button onClick={() => downloadExport('audit', 'json')} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold"><Download className="w-3.5 h-3.5" /> JSON</button>
            </div>
          </div>

          {logKind === 'snapshots' && (
            <input value={revertReason} onChange={(e) => setRevertReason(e.target.value)} placeholder="Mandatory reason for reverting any snapshot..." className="w-full rounded-lg border px-3 py-2 text-xs" />
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b uppercase text-slate-500">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Details</th>
                  <th className="py-2 pr-3">Info</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {logs.map((row: any) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-3 font-bold">#{row.id}</td>
                    <td className="py-2.5 pr-3">
                      {row.module ? `${row.module}:${row.action} — ${row.object_label}` : row.query || row.subject || row.object_label}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">
                      {row.actor_name || row.recipient || row.deleted_by || `Results: ${row.results_count ?? ''}`}
                    </td>
                    <td className="py-2.5">
                      {logKind === 'snapshots' && !row.is_reverted && (
                        <button onClick={() => handleRevert(row.id)} className="inline-flex items-center gap-1 rounded bg-amber-100 px-2.5 py-1 font-bold text-amber-900">
                          <RotateCcw className="w-3 h-3" /> Revert
                        </button>
                      )}
                      {row.is_reverted && <span className="text-emerald-700 font-bold">Reverted</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REVIEWS, SCHOOL REPLIES & PARENT SHORTLISTS */}
      {tab === 'reviews-activity' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-primary-container/15 p-4">
              <div className="text-[11px] font-bold uppercase text-slate-400">Pending Reviews</div>
              <div className="text-2xl font-extrabold text-amber-600 mt-1">{reviewsActivity.counts?.pendingReviews ?? 0}</div>
            </div>
            <div className="bg-white rounded-2xl border border-primary-container/15 p-4">
              <div className="text-[11px] font-bold uppercase text-slate-400">Approved Reviews</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">{reviewsActivity.counts?.approvedReviews ?? 0}</div>
            </div>
            <div className="bg-white rounded-2xl border border-primary-container/15 p-4">
              <div className="text-[11px] font-bold uppercase text-slate-400">Pending School Replies</div>
              <div className="text-2xl font-extrabold text-purple-700 mt-1">{reviewsActivity.counts?.pendingReplies ?? 0}</div>
            </div>
            <div className="bg-white rounded-2xl border border-primary-container/15 p-4">
              <div className="text-[11px] font-bold uppercase text-slate-400">Parent Shortlists</div>
              <div className="text-2xl font-extrabold text-primary mt-1">{reviewsActivity.counts?.totalShortlists ?? 0}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-primary-container/15 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActivitySubTab('reviews')}
                  className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                    activitySubTab === 'reviews' ? 'bg-primary text-white' : 'bg-surface-container text-primary'
                  }`}
                >
                  Parent Reviews &amp; School Replies ({reviewsActivity.reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActivitySubTab('shortlists')}
                  className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                    activitySubTab === 'shortlists' ? 'bg-primary text-white' : 'bg-surface-container text-primary'
                  }`}
                >
                  Parent Shortlists ({reviewsActivity.shortlists.length})
                </button>
              </div>
              {activitySubTab === 'reviews' && (
                <div className="flex gap-1.5 text-xs">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReviewFilter(st)}
                      className={`rounded-full px-3 py-1 font-bold capitalize cursor-pointer ${
                        reviewFilter === st ? 'bg-[#fc6a1f] text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activitySubTab === 'reviews' ? (
              <div className="space-y-4">
                {reviewsActivity.reviews
                  .filter((r) => reviewFilter === 'all' || r.status === reviewFilter)
                  .map((r) => (
                    <div key={r.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-primary text-sm">{r.parentName}</span>
                            <span className="text-xs text-slate-500">({r.parentEmail})</span>
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
                              {r.rating} ★
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                r.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : r.status === 'rejected'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {r.status}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-purple-800 mt-1">
                            Institution: {r.institutionName} {r.institutionSlug ? `(${r.institutionSlug})` : ''} &bull; {r.createdAt}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.post(`/superadmin/reviews/${r.id}/decide/`, { target: 'review', decision: 'approve' });
                              onNotify(`Review #${r.id} approved and published!`);
                              loadTab();
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve Review
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.post(`/superadmin/reviews/${r.id}/decide/`, { target: 'review', decision: 'reject' });
                              onNotify(`Review #${r.id} rejected.`);
                              loadTab();
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-3">{r.text}</p>

                      {r.schoolReply && (
                        <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-bold text-primary">
                              School Official Reply ({r.schoolReplyBy || r.institutionName}) &mdash;{' '}
                              <span
                                className={`uppercase ${
                                  r.schoolReplyStatus === 'approved'
                                    ? 'text-emerald-700'
                                    : r.schoolReplyStatus === 'rejected'
                                    ? 'text-rose-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {r.schoolReplyStatus || 'pending'}
                              </span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.post(`/superadmin/reviews/${r.id}/decide/`, { target: 'reply', decision: 'approve' });
                                  onNotify(`Official reply for review #${r.id} approved & live!`);
                                  loadTab();
                                }}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                              >
                                Approve Reply
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await api.post(`/superadmin/reviews/${r.id}/decide/`, { target: 'reply', decision: 'reject' });
                                  onNotify(`Official reply for review #${r.id} rejected.`);
                                  loadTab();
                                }}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                              >
                                Reject Reply
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-slate-700">{r.schoolReply}</p>
                        </div>
                      )}
                    </div>
                  ))}
                {reviewsActivity.reviews.filter((r) => reviewFilter === 'all' || r.status === reviewFilter).length === 0 && (
                  <p className="text-xs text-slate-500 py-6 text-center">No reviews matching this filter.</p>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-[11px] uppercase text-slate-400">
                      <th className="py-2 pr-3">Parent</th>
                      <th className="py-2 pr-3">Institution Shortlisted</th>
                      <th className="py-2 pr-3">Location</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {reviewsActivity.shortlists.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-bold text-primary">{s.parentName}</div>
                          <div className="text-[11px] text-slate-500">{s.parentEmail}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-semibold text-purple-800">{s.institutionName}</td>
                        <td className="py-2.5 pr-3 text-slate-600">{[s.city, s.state].filter(Boolean).join(', ') || 'India'}</td>
                        <td className="py-2.5 text-slate-500">{s.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {reviewsActivity.shortlists.length === 0 && (
                  <p className="text-xs text-slate-500 py-6 text-center">No parent shortlists recorded yet.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
