'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { API_URL } from '../lib/api';

export default function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');

  const load = async () => {
    try {
      const res = await fetch(`${API_URL}/notifications/`, { cache: 'no-store' });
      const data = await res.json();
      setItems(data.results || []);
    } catch {}
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = filter === 'all' ? items : items.filter((i) => i.type === filter);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-primary text-white flex items-center justify-center">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-primary">Notifications Center</h1>
            <p className="text-xs text-on-surface-variant">Real-time alerts for approvals, tickets, leads &amp; broadcasts</p>
          </div>
        </div>
        <div className="flex gap-2">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-outline-variant bg-white px-3 py-2 text-xs font-bold">
            <option value="all">All Types</option>
            <option value="approval">Approvals</option>
            <option value="ticket">Tickets</option>
            <option value="broadcast">Broadcasts</option>
          </select>
          <button
            type="button"
            onClick={async () => {
              await fetch(`${API_URL}/notifications/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mark_all: true }),
              });
              load();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-outline-variant/50 bg-white p-10 text-center text-sm text-on-surface-variant">
            No notifications to display.
          </div>
        ) : (
          filtered.map((n) => (
            <div key={n.id} className="flex items-start justify-between gap-4 rounded-2xl border border-outline-variant/50 bg-white p-4">
              <Link href={n.link || '/'} className="flex-1">
                <p className="text-sm font-bold text-primary">{n.title}</p>
                {n.body && <p className="mt-1 text-xs text-on-surface-variant">{n.body}</p>}
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`${API_URL}/notifications/${n.id}/`, { method: 'DELETE' });
                  load();
                }}
                className="text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
