'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Efek gerak ringan (60fps): angka menghitung naik dan riak sentuh pada tombol. Hanya transform dan opacity.
const COUNT = '.mbx-wv, .mb-big > b, .tile-v, .dn-c > b, .mb-sc > b, .mb-sum b';
const RIPPLE = '.mbx-b, .mb-btn, .btn, .mb-tile, .mb-bid, .mb-pill, .mb-circ, .mb-dock a, .tb2-nav a, .tb2-dd > button';

function countUp(el) {
  const n = el.firstChild;
  if (!n || n.nodeType !== 3 || el.dataset.fx) return;
  const m = n.nodeValue.match(/^(\s*)(\d{1,3}(?:[.,]\d+)?)(%?)(\s*)$/);
  if (!m) return;
  const dec = /[.,]/.test(m[2]);
  const sep = m[2].includes(',') ? ',' : '.';
  const to = parseFloat(m[2].replace(',', '.'));
  if (!Number.isFinite(to) || to === 0) return;
  el.dataset.fx = '1';
  const t0 = performance.now(); const dur = 800;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    const v = to * e;
    n.nodeValue = `${m[1]}${(dec ? v.toFixed(1) : Math.round(v).toString()).replace('.', sep)}${m[3]}${m[4]}`;
    if (k < 1) requestAnimationFrame(step); else n.nodeValue = `${m[1]}${m[2]}${m[3]}${m[4]}`;
  };
  requestAnimationFrame(step);
}

export default function FxInit() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = requestAnimationFrame(() => { document.querySelectorAll(COUNT).forEach(countUp); });
    return () => cancelAnimationFrame(id);
  }, [path]);
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const down = (e) => {
      const host = e.target && e.target.closest ? e.target.closest(RIPPLE) : null;
      if (!host || host.disabled) return;
      const r = host.getBoundingClientRect();
      const s = Math.max(r.width, r.height) * 1.6;
      const i = document.createElement('i');
      i.className = 'fx-rip';
      i.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      host.classList.add('fx-host');
      host.appendChild(i);
      setTimeout(() => { i.remove(); }, 650);
    };
    document.addEventListener('pointerdown', down, { passive: true });
    return () => document.removeEventListener('pointerdown', down);
  }, []);
  return null;
}
