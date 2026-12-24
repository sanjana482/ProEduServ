'use client';

import { useEffect } from 'react';
import { API_URL } from '../lib/api';

export default function DynamicThemeVars() {
  useEffect(() => {
    let active = true;

    // Load Material Symbols font non-blocking after initial paint
    if (typeof document !== 'undefined' && !document.getElementById('pro-material-symbols')) {
      const link = document.createElement('link');
      link.id = 'pro-material-symbols';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap';
      document.head.appendChild(link);
    }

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
