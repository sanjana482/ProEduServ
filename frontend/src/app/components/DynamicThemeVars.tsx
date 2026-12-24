'use client';

import { useEffect } from 'react';
import { API_URL } from '../lib/api';

export default function DynamicThemeVars() {
  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/site-config/`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!active || !j?.color_palette || typeof document === 'undefined') return;
        const p = j.color_palette;
        const root = document.documentElement.style;
        if (p.primary) root.setProperty('--color-primary', p.primary);
        if (p.secondary) root.setProperty('--color-secondary', p.secondary);
        if (p.accent) root.setProperty('--color-accent', p.accent);
        if (p.navbarBg) root.setProperty('--vv-navbar-bg', p.navbarBg);
        if (p.footerBg) root.setProperty('--vv-footer-bg', p.footerBg);
        if (p.buttonBg) root.setProperty('--vv-btn-bg', p.buttonBg);
        if (p.buttonText) root.setProperty('--vv-btn-text', p.buttonText);
        if (p.pageBg) root.setProperty('--vv-page-bg', p.pageBg);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return null;
}
