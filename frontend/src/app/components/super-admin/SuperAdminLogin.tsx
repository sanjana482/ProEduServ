'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Logo from '../Logo';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, ShieldCheck, UserRound } from 'lucide-react';
import { aqApi as api } from '../../lib/aqApi';

export const SuperAdminLogin: React.FC = () => {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login/', { username, password });
      localStorage.setItem('aq_access_token', res.data.access);
      localStorage.setItem('aq_refresh_token', res.data.refresh);
      router.push('/super-admin');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid super-admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-surface-container via-background to-primary-fixed/40 text-on-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[28px] bg-surface-container-lowest border border-outline-variant/60 p-8 shadow-2xl shadow-primary/10">
        <div className="flex items-center justify-between mb-6">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1.5 text-xs font-bold text-primary hover:bg-surface-container-high transition">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-primary-fixed border border-primary/20 text-primary font-bold">
            <ShieldCheck className="h-3.5 w-3.5 text-secondary-container" />
            Super Admin
          </span>
        </div>

        <div className="mb-5">
          <Logo animated={false} className="h-10 w-auto mb-3" />
          <h1 className="font-serif text-3xl font-bold text-primary">Super Admin Sign In</h1>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Manage institutions, approvals, RBAC team, SEO landing pages, plans &amp; site settings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-bold mb-1.5">
              Username
            </label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full h-11 bg-surface-container-low border border-outline-variant/70 rounded-xl pl-10 pr-4 text-sm text-on-surface outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 transition"
                placeholder="superadmin"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-on-surface-variant font-bold mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-outline" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-11 bg-surface-container-low border border-outline-variant/70 rounded-xl pl-10 pr-11 text-sm text-on-surface outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15 transition"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-error-container px-3.5 py-2.5 text-xs font-bold text-on-error-container">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-container hover:brightness-110 text-on-primary font-bold text-sm h-12 px-4 shadow-lg shadow-primary/20 transition cursor-pointer disabled:opacity-60"
          >
            <span>{loading ? 'Signing in...' : 'Sign In to Super Admin'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
