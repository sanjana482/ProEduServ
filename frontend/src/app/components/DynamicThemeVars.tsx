'use client';

import { useEffect, useState } from 'react';
import { API_URL } from '../lib/api';

const DEFAULT_PALETTE = {
  primary: '#4F1D85',
  secondary: '#0A5C91',
  accent: '#EC0E58',
  navbarBg: '#FFFFFF',
  footerBg: '#0B2A47',
  buttonBg: '#4F1D85',
  buttonText: '#FFFFFF',
  pageBg: '#FFFFFF',
};

export default function DynamicThemeVars() {
  const [pal, setPal] = useState(DEFAULT_PALETTE);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/site-config/`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!active || !j?.color_palette) return;
        setPal((p) => ({ ...p, ...j.color_palette }));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <style
      id="pro-dynamic-palette"
      dangerouslySetInnerHTML={{
        __html: `
          :root {
            --color-primary: ${pal.primary};
            --color-secondary: ${pal.secondary};
            --color-accent: ${pal.accent};
            --vv-navbar-bg: ${pal.navbarBg};
            --vv-footer-bg: ${pal.footerBg};
            --vv-btn-bg: ${pal.buttonBg};
            --vv-btn-text: ${pal.buttonText};
            --vv-page-bg: ${pal.pageBg};
          }
          body { background-color: ${pal.pageBg}; }
          header { background-color: ${pal.navbarBg}; }
          footer { background-color: ${pal.footerBg}; }
        `,
      }}
    />
  );
}
