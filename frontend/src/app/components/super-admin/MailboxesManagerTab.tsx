'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Mail,
  PlusCircle,
  KeyRound,
  Trash2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Power,
  Eye,
  EyeOff,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { aqApi as api } from '../../lib/aqApi';

interface MailboxItem {
  email: string;
  local_part: string;
  domain: string;
  name: string;
  quota_mb: number;
  used_mb: number;
  percent_in_use: number;
  active: boolean;
  messages: number;
}

interface AliasItem {
  id: string;
  address: string;
  goto: string;
  active: boolean;
  domain: string;
}

interface Props {
  onNotify: (msg: string) => void;
}

export const MailboxesManagerTab: React.FC<Props> = ({ onNotify }) => {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [domain, setDomain] = useState('proeduserv.com');
  const [webmailUrl, setWebmailUrl] = useState('');
  const [domainQuotaMb, setDomainQuotaMb] = useState(1024);
  const [allocatedMb, setAllocatedMb] = useState(0);
  const [totalUsedMb, setTotalUsedMb] = useState(0);
  const [remainingQuotaMb, setRemainingQuotaMb] = useState(1024);
  const [mailboxes, setMailboxes] = useState<MailboxItem[]>([]);
  const [aliases, setAliases] = useState<AliasItem[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Create mailbox form state (ephemeral password, cleared immediately after submit)
  const [newName, setNewName] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newQuotaMb, setNewQuotaMb] = useState('1024');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [creatingMb, setCreatingMb] = useState(false);

  // Create alias form state
  const [aliasLocal, setAliasLocal] = useState('');
  const [aliasGoto, setAliasGoto] = useState('');
  const [creatingAlias, setCreatingAlias] = useState(false);

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<string | null>(null);
  const [resetPw, setResetPw] = useState('');
  const [resetPwConfirm, setResetPwConfirm] = useState('');
  const [showResetPw, setShowResetPw] = useState(false);
  const [savingReset, setSavingReset] = useState(false);

  // Delete confirmation modal state
  const [deleteConfirm, setDeleteConfirm] = useState<
    | { kind: 'mailbox'; email: string }
    | { kind: 'alias'; id: string; address: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingEmail, setTogglingEmail] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [mbRes, alRes] = await Promise.all([
        api.get('/superadmin/mailboxes/'),
        api.get('/superadmin/mailboxes/aliases/'),
      ]);
      const d = mbRes.data || {};
      setConfigured(Boolean(d.configured));
      setDomain(d.domain || 'proeduserv.com');
      setWebmailUrl(d.webmail_url || '');
      setDomainQuotaMb(Number(d.domain_quota_mb || 1024));
      setAllocatedMb(Number(d.allocated_mb || 0));
      setTotalUsedMb(Number(d.total_used_mb || 0));
      setRemainingQuotaMb(Number(d.remaining_quota_mb ?? 1024));
      setMailboxes(Array.isArray(d.mailboxes) ? d.mailboxes : []);
      setAliases(Array.isArray(alRes.data?.aliases) ? alRes.data.aliases : []);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'Failed to load mailboxes.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateMailbox = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreatingMb(true);
    try {
      const res = await api.post('/superadmin/mailboxes/', {
        name: newName.trim().toLowerCase(),
        display_name: newDisplayName.trim(),
        password: newPassword,
        quota_mb: Number(newQuotaMb) || 100,
      });
      setNewName('');
      setNewDisplayName('');
      setNewPassword('');
      setNewQuotaMb('100');
      onNotify(`Created mailbox ${res.data?.mailbox?.email || ''}`);
      await loadAll();
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Could not create mailbox.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setCreatingMb(false);
    }
  };

  const handleToggleStatus = async (mb: MailboxItem) => {
    setTogglingEmail(mb.email);
    setErrorMsg('');
    try {
      await api.post('/superadmin/mailboxes/toggle-status/', {
        email: mb.email,
        active: !mb.active,
      });
      onNotify(`${mb.email} ${!mb.active ? 'enabled' : 'disabled'}.`);
      await loadAll();
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Could not update mailbox status.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setTogglingEmail(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPw !== resetPwConfirm) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setSavingReset(true);
    setErrorMsg('');
    try {
      await api.post('/superadmin/mailboxes/reset-password/', {
        email: resetTarget,
        password: resetPw,
      });
      const doneEmail = resetTarget;
      setResetTarget(null);
      setResetPw('');
      setResetPwConfirm('');
      onNotify(`Password updated for ${doneEmail}.`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Could not reset password.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setSavingReset(false);
    }
  };

  const handleCreateAlias = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAlias(true);
    setErrorMsg('');
    try {
      const res = await api.post('/superadmin/mailboxes/aliases/', {
        address: aliasLocal.trim().toLowerCase(),
        goto: aliasGoto.trim(),
      });
      setAliasLocal('');
      setAliasGoto('');
      onNotify(`Created alias ${res.data?.alias?.address || ''}`);
      await loadAll();
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Could not create alias.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setCreatingAlias(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      if (deleteConfirm.kind === 'mailbox') {
        await api.post('/superadmin/mailboxes/delete/', { email: deleteConfirm.email });
        onNotify(`Deleted mailbox ${deleteConfirm.email}.`);
      } else {
        await api.post('/superadmin/mailboxes/aliases/delete/', { id: deleteConfirm.id });
        onNotify(`Deleted alias ${deleteConfirm.address}.`);
      }
      setDeleteConfirm(null);
      await loadAll();
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Delete failed.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setDeleting(false);
    }
  };

  const domainPct = domainQuotaMb > 0 ? Math.min(100, Math.round((allocatedMb / domainQuotaMb) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Summary Card */}
      <div className="bg-white rounded-2xl border border-primary-container/15 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-700">
              <Mail className="w-4 h-4" />
              Domain Mailcow Administration
            </div>
            <h2 className="mt-1 text-xl font-bold text-primary">
              Mailboxes &amp; Aliases (@{domain})
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Create domain mailboxes, reset passwords, manage quota ({domainQuotaMb} MB domain budget), and configure forwarding aliases.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {webmailUrl ? (
              <a
                href={webmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Webmail (SOGo)
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500">
                Webmail URL unavailable until configured
              </span>
            )}
          </div>
        </div>

        {/* Quota Stats */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-500">Active / Total Mailboxes</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">
              {mailboxes.filter((m) => m.active).length} / {mailboxes.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-500">Allocated Quota ({domainPct}%)</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">
              {allocatedMb} MB <span className="text-xs font-semibold text-slate-500">/ {domainQuotaMb} MB</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full ${domainPct > 90 ? 'bg-rose-500' : 'bg-purple-600'}`}
                style={{ width: `${domainPct}%` }}
              />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-500">Storage Used / Remaining Budget</div>
            <div className="mt-1 text-lg font-extrabold text-slate-900">
              {totalUsedMb} MB <span className="text-xs font-semibold text-emerald-700">({remainingQuotaMb} MB free to allocate)</span>
            </div>
          </div>
        </div>

        {!loading && !configured && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <strong>Mailcow server not connected yet.</strong> Add <code>MAILCOW_URL</code>, <code>MAILCOW_API_KEY</code>, and <code>MAIL_DOMAIN</code> in the backend environment variables and restart the backend service.
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Create Mailbox Card */}
      <div className="bg-white rounded-2xl border border-primary-container/15 p-6 shadow-sm">
        <h3 className="text-base font-bold text-primary flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-[#fc7129]" />
          Create New Mailbox
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Default quota is 100 MB (domain total cap: {domainQuotaMb} MB). Passwords are sent directly to Mailcow over HTTPS and never stored in ProEduServ.
        </p>
        <form onSubmit={handleCreateMailbox} className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Mailbox Name *</label>
            <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden bg-white focus-within:border-primary">
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value.replace(/@.*/g, ''))}
                placeholder="admissions"
                className="w-full px-3 py-2 text-xs outline-none"
              />
              <span className="bg-slate-100 px-2.5 py-2 text-[11px] font-semibold text-slate-600 border-l border-slate-200 shrink-0">
                @{domain}
              </span>
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Display Name</label>
            <input
              type="text"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="ProEduServ Admissions"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Strong Password *</label>
            <div className="relative">
              <input
                type={showNewPw ? 'text' : 'password'}
                required
                minLength={10}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 10 chars, A-z, 0-9, !@#"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-8 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                title={showNewPw ? 'Hide password' : 'Show password'}
              >
                {showNewPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div className="md:col-span-1">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Quota (MB)</label>
            <input
              type="number"
              min={10}
              max={domainQuotaMb}
              value={newQuotaMb}
              onChange={(e) => setNewQuotaMb(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creatingMb || !configured}
              className="w-full rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
            >
              {creatingMb ? 'Creating...' : 'Create Mailbox'}
            </button>
          </div>
        </form>
      </div>

      {/* Mailboxes Table */}
      <div className="bg-white rounded-2xl border border-primary-container/15 p-6 shadow-sm">
        <h3 className="text-base font-bold text-primary mb-3">Existing Mailboxes</h3>
        {loading ? (
          <p className="text-xs text-slate-500 py-4">Loading mailboxes...</p>
        ) : mailboxes.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No mailboxes found for @{domain}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-2.5 pr-4">Address</th>
                  <th className="py-2.5 pr-4">Used / Quota</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {mailboxes.map((mb) => {
                  const pct = mb.quota_mb > 0 ? Math.min(100, Math.round((mb.used_mb / mb.quota_mb) * 100)) : 0;
                  return (
                    <tr key={mb.email} className="border-b border-slate-100 hover:bg-slate-50/70">
                      <td className="py-3 pr-4">
                        <div className="font-bold text-slate-900">{mb.email}</div>
                        {mb.name && <div className="text-[11px] text-slate-500">{mb.name}</div>}
                      </td>
                      <td className="py-3 pr-4 min-w-[160px]">
                        <div className="font-semibold text-slate-700">
                          {mb.used_mb} MB / {mb.quota_mb} MB ({pct}%)
                        </div>
                        <div className="mt-1 h-1.5 w-36 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct > 85 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            mb.active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          {mb.active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(mb.email);
                              setResetPw('');
                              setResetPwConfirm('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            Reset Password
                          </button>
                          <button
                            type="button"
                            disabled={togglingEmail === mb.email}
                            onClick={() => handleToggleStatus(mb)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                              mb.active
                                ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            {togglingEmail === mb.email ? 'Saving...' : mb.active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm({ kind: 'mailbox', email: mb.email })}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Aliases Section */}
      <div className="bg-white rounded-2xl border border-primary-container/15 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-primary">Email Aliases &amp; Forwarding</h3>
          <p className="mt-1 text-xs text-slate-500">
            Route addresses like <code>hello@{domain}</code> or <code>support@{domain}</code> to one or more existing mailboxes.
          </p>
        </div>
        <form onSubmit={handleCreateAlias} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Alias Name *</label>
            <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden bg-white">
              <input
                type="text"
                required
                value={aliasLocal}
                onChange={(e) => setAliasLocal(e.target.value.replace(/@.*/g, ''))}
                placeholder="hello"
                className="w-full px-3 py-2 text-xs outline-none"
              />
              <span className="bg-slate-100 px-2.5 py-2 text-[11px] font-semibold text-slate-600 border-l border-slate-200 shrink-0">
                @{domain}
              </span>
            </div>
          </div>
          <div className="md:col-span-6">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">Forward To (comma-separated emails) *</label>
            <input
              type="text"
              required
              value={aliasGoto}
              onChange={(e) => setAliasGoto(e.target.value)}
              placeholder={`admissions@${domain}, info@${domain}`}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creatingAlias || !configured}
              className="w-full rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
            >
              {creatingAlias ? 'Adding...' : 'Add Alias'}
            </button>
          </div>
        </form>

        {aliases.length === 0 ? (
          <p className="text-xs text-slate-500 pt-2">No aliases configured for @{domain}.</p>
        ) : (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-4">Alias</th>
                  <th className="py-2 pr-4">Forwards To</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {aliases.map((al) => (
                  <tr key={al.id || al.address} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-bold text-slate-900">{al.address}</td>
                    <td className="py-2.5 pr-4 text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        {al.goto}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${al.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {al.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteConfirm({ kind: 'alias', id: al.id, address: al.address })}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <h4 className="text-base font-bold text-primary flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#fc7129]" />
              Reset Password: {resetTarget}
            </h4>
            <p className="mt-1 text-xs text-slate-500">
              Minimum 10 characters with uppercase, lowercase, digit, and special character.
            </p>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">New Password *</label>
                <div className="relative">
                  <input
                    type={showResetPw ? 'text' : 'password'}
                    required
                    minLength={10}
                    value={resetPw}
                    onChange={(e) => setResetPw(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-8 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPw((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showResetPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Confirm Password *</label>
                <input
                  type={showResetPw ? 'text' : 'password'}
                  required
                  minLength={10}
                  value={resetPwConfirm}
                  onChange={(e) => setResetPwConfirm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setResetTarget(null);
                    setResetPw('');
                    setResetPwConfirm('');
                  }}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReset}
                  className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
                >
                  {savingReset ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-rose-200">
            <h4 className="text-base font-bold text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Confirm Permanent Deletion
            </h4>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              {deleteConfirm.kind === 'mailbox'
                ? `Are you sure you want to delete mailbox ${deleteConfirm.email}? All stored emails in this mailbox will be permanently removed from Mailcow.`
                : `Are you sure you want to delete alias ${deleteConfirm.address}?`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
