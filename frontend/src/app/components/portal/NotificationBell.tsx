'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Trash2, Volume2, VolumeX } from 'lucide-react';
import { API_URL } from '../../lib/api';

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // autoplay blocked before first user interaction
  }
}

export const NotificationBell: React.FC<{ darkHeader?: boolean }> = ({ darkHeader = false }) => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [muted, setMuted] = useState(false);
  const initialLoadedRef = useRef(false);
  const prevUnreadRef = useRef(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  useEffect(() => {
    try {
      setMuted(localStorage.getItem('proeduserv_notif_muted') === '1');
    } catch {}
  }, []);

  const fetchNotifs = useCallback(async () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    try {
      const tok =
        typeof window !== 'undefined'
          ? localStorage.getItem('vv_portal_token') ||
            localStorage.getItem('proeduserv_token') ||
            localStorage.getItem('portal_token')
          : null;
      const res = await fetch(`${API_URL}/notifications/`, {
        cache: 'no-store',
        headers: tok ? { Authorization: `Bearer ${tok}` } : undefined,
      });
      if (!res.ok) return;
      const data = await res.json();
      const nextUnread = Number(data.unread_count || 0);
      const nextList = data.results || [];
      setItems((prev) => (prev.length === nextList.length && prevUnreadRef.current === nextUnread ? prev : nextList));
      setUnread((prev) => (prev === nextUnread ? prev : nextUnread));

      if (initialLoadedRef.current && nextUnread > prevUnreadRef.current && !muted) {
        playChime();
      }
      initialLoadedRef.current = true;
      prevUnreadRef.current = nextUnread;
    } catch {
      // ignore polling errors
    }
  }, [muted]);

  useEffect(() => {
    fetchNotifs();
    const id = setInterval(fetchNotifs, 25000);
    const onFocus = () => fetchNotifs();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [fetchNotifs]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem('proeduserv_notif_muted', next ? '1' : '0');
    } catch {}
  };

  const markAllRead = async () => {
    await fetch(`${API_URL}/notifications/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mark_all: true }),
    });
    setUnread(0);
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
  };

  const deleteNotif = async (id: number) => {
    await fetch(`${API_URL}/notifications/${id}/`, { method: 'DELETE' });
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 hover:scale-105 active:scale-95 ${
          darkHeader
            ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
            : 'border-primary/20 bg-surface-container-low text-primary hover:bg-surface-container'
        }`}
      >
        <Bell className={`h-4 w-4 transition-transform duration-300 ${open ? 'rotate-12 scale-110' : ''}`} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-secondary-container px-1 text-[9px] font-extrabold text-white animate-pulse">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-outline-variant/60 bg-white p-3.5 text-on-surface shadow-2xl z-50 animate-fadeIn origin-top-right">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-extrabold text-primary">Notifications ({unread})</span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={toggleMute} title={muted ? 'Unmute sound' : 'Mute sound'} className="text-slate-500 hover:text-primary">
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button type="button" onClick={markAllRead} title="Mark all read" className="text-slate-500 hover:text-primary">
                <CheckCheck className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              items.slice(0, 8).map((n) => {
                let targetHref = n.link || '/notifications';
                try {
                  const raw = typeof window !== 'undefined' ? (localStorage.getItem('vv_portal_user') || localStorage.getItem('proeduserv_portal_user')) : null;
                  const role = raw ? JSON.parse(raw)?.role : null;
                  if (targetHref.startsWith('/super-admin') && role !== 'admin') {
                    targetHref = role === 'school' ? '/school' : role === 'parent' ? '/parent' : '/notifications';
                  }
                } catch {}
                return (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-2 rounded-xl p-2.5 text-xs ${
                    n.is_read ? 'bg-slate-50' : 'bg-surface-container-low border border-primary/15'
                  }`}
                >
                  <Link href={targetHref} onClick={() => setOpen(false)} className="flex-1 min-w-0">
                    <p className="font-bold text-primary truncate">{n.title}</p>
                    {n.body && <p className="text-[11px] text-slate-600 line-clamp-2">{n.body}</p>}
                  </Link>
                  <button type="button" onClick={() => deleteNotif(n.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                );
              })
            )}
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 text-center">
            <Link href="/notifications" onClick={() => setOpen(false)} className="text-[11px] font-bold text-secondary hover:underline">
              View All Notifications &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
