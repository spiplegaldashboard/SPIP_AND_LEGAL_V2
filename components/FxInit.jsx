'use client';

import { useEffect } from 'react';

// Riak sentuh: lapisan tetap di luar elemen aplikasi, aktif setelah halaman selesai dimuat (tidak menyentuh elemen React).
const RIPPLE = '.mbx-b, .mb-btn, .btn, .mb-tile, .mb-bid, .mb-pill, .mb-circ, .mb-dock a, .tb2-nav a, .tb2-dd > button';

export default function FxInit() {
  useEffect(() => {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      let ready = false;
      const arm = () => { setTimeout(() => { ready = true; }, 1500); };
      if (document.readyState === 'complete') arm(); else window.addEventListener('load', arm, { once: true });
      const down = (e) => {
        try {
          if (!ready || !e.target || !e.target.closest) return;
          const host = e.target.closest(RIPPLE);
          if (!host) return;
          const r = host.getBoundingClientRect();
          const s = Math.min(Math.max(r.width, r.height) * 1.6, 420);
          const i = document.createElement('i');
          i.className = 'fx-rip';
          i.style.cssText = `position:fixed;z-index:9999;width:${s}px;height:${s}px;left:${e.clientX - s / 2}px;top:${e.clientY - s / 2}px;clip-path:inset(${r.top - (e.clientY - s / 2)}px ${(e.clientX + s / 2) - r.right}px ${(e.clientY + s / 2) - r.bottom}px ${r.left - (e.clientX - s / 2)}px round 14px)`;
          document.body.appendChild(i);
          setTimeout(() => { i.remove(); }, 650);
        } catch { /* efek saja */ }
      };
      document.addEventListener('pointerdown', down, { passive: true });
      return () => document.removeEventListener('pointerdown', down);
    } catch { return undefined; }
  }, []);
  return null;
}
