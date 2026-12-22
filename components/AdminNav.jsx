'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Logos from '@/components/Logos';

const I = (d) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const ICON = {
  dash: I(<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>),
  ach: I(<><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>),
  his: I(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  tem: I(<><path d="M12 3l10 18H2L12 3z" /><path d="M12 10v4M12 17.5v.01" /></>),
  uji: I(<><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>),
  rec: I(<><path d="M4 13l2-5a2 2 0 0 1 2-1h8a2 2 0 0 1 2 1l2 5v4H4z" /><circle cx="8" cy="17" r="1.5" /><circle cx="16" cy="17" r="1.5" /><path d="M9 11l2 2 4-4" /></>),
  ser: I(<><rect x="4" y="3" width="16" height="13" rx="2" /><path d="M8 8h8M8 11h5M9 16l-1 5 4-2 4 2-1-5" /></>),
  kal: I(<><circle cx="12" cy="13" r="8" /><path d="M12 13l3.5-3.5M12 5V3M9 3h6" /></>),
  p2h: I(<><rect x="3" y="9" width="18" height="8" rx="2" /><circle cx="7.5" cy="17.5" r="1.5" /><circle cx="16.5" cy="17.5" r="1.5" /><path d="M7 9V5h6l2 4M11 5v4" /></>),
  leg: I(<><path d="M12 3v18M5 7h14" /><path d="M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7z" /><path d="M8 21h8" /></>),
  lift: I(<><path d="M3 21h9M6 21V10l11-6" /><path d="M17 4v9" /><path d="M14 13h6l-1 4h-4z" /></>),
  lp: I(<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 12l2 2 4-4M9 17h6" /></>),
  xls: I(<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6z" /><path d="M14 3v6h6M9 14l4 4M13 14l-4 4" /></>),
};

// Warna ikon menu HP (gaya aplikasi super-app): latar bulat berwarna per menu.
const TINT = { dash: '#0b7f77', ach: '#2563eb', his: '#7c3aed', tem: '#dc2626', uji: '#0891b2', p2h: '#ea580c', kal: '#ca8a04', rec: '#16a34a', ser: '#db2777', leg: '#0e7490', lift: '#d97706', lp: '#f59e0b', xls: '#475569' };
const DOCK = ['dash', 'tem', 'p2h', 'leg'];

const ITEMS = [
  ['/admin', 'Dashboard', 'Dashboard Summary SPIP', 'dash'],
  ['/admin/achievement', 'Achievement', 'Achievement SPIP', 'ach'],
  ['/admin/riwayat', 'Riwayat', 'Riwayat inspeksi', 'his'],
  ['/admin/temuan', 'Temuan', 'Temuan', 'tem'],
  ['/admin/p2h', 'P2H', 'P2H operator (pemeriksaan harian)', 'p2h'],
  ['/admin/lifting', 'Lifting', 'Lifting Plan dan Lifting Report mobile crane', 'lift'],
  ['/admin/kalibrasi', 'Kalibrasi', 'Data kalibrasi alat ukur', 'kal'],
  ['/admin/recom', 'Recom', 'Commissioning dan Re-commissioning unit', 'rec'],
  ['/admin/legal', 'Legal Compliance', 'Legal Compliance: Uji Riksa dan Sertifikat Keahlian', 'leg'],
  ['/admin/import', 'Data & Excel', 'Data & Excel', 'xls'],
];

// Menu aktif: Legal Compliance juga menyala di halaman Uji Riksa dan Sertifikat.
const isOn = (path, href) => (href === '/admin' ? path === href : href === '/admin/legal' ? /^\/admin\/(legal|uji-riksa|sertifikat)/.test(path) : path.startsWith(href));

// Menu Legal Compliance di bilah atas: dropdown (posisi fixed agar tidak terpotong bilah yang bisa digeser).
function LegalDrop({ on, title, path }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const ref = useRef(null);
  const menuRef = useRef(null);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return undefined;
    const f = (e) => { if ((ref.current && ref.current.contains(e.target)) || (menuRef.current && menuRef.current.contains(e.target))) return; setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') setOpen(false); };
    const c = () => setOpen(false);
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k); window.addEventListener('resize', c); window.addEventListener('scroll', c, { passive: true });
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); window.removeEventListener('resize', c); window.removeEventListener('scroll', c); };
  }, [open]);
  function toggle(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.left, window.innerWidth - 268)) });
    setOpen(!open);
  }
  return (
    <div className="tb2-dd" ref={ref}>
      <button type="button" className={on ? 'on' : ''} title={title} onClick={toggle} aria-haspopup="menu" aria-expanded={open}>
        {ICON.leg}<span>Legal Compliance</span>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && createPortal(
        <div className="tb2-ddm" ref={menuRef} style={{ top: pos.top, left: pos.left }} role="menu">
          <Link href="/admin/uji-riksa" role="menuitem" className={/^\/admin\/uji-riksa/.test(path) ? 'on' : ''}>Uji Riksa<small>Surat uji riksa peralatan</small></Link>
          <Link href="/admin/sertifikat" role="menuitem" className={/^\/admin\/sertifikat/.test(path) ? 'on' : ''}>Sertifikat Keahlian<small>Sertifikat dan SIO personel</small></Link>
        </div>,
        document.body,
      )}
    </div>
  );
}

export default function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  const navRef = useRef(null);
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const lastRef = useRef(null);

  useEffect(() => { setSheet(false); }, [path]);

  // Efek 4D: tombol menjungkit mengikuti arah kursor dan kilau bergeser ke titik kursor.
  function tiltOff(el) {
    if (!el) return;
    el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.style.removeProperty('--mx');
  }
  function tilt(e) {
    let el = e.target.closest ? e.target.closest('a, button') : null;
    if (el && el.closest('.tb2-ddm')) el = null;
    if (lastRef.current && lastRef.current !== el) tiltOff(lastRef.current);
    if (!el || !navRef.current || !navRef.current.contains(el)) { lastRef.current = null; return; }
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(x * 18).toFixed(1)}deg`);
    el.style.setProperty('--rx', `${(-y * 16).toFixed(1)}deg`);
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(0)}%`);
    lastRef.current = el;
  }
  function tiltReset() { tiltOff(lastRef.current); lastRef.current = null; }
  async function copyLp() {
    const url = `${window.location.origin}/lp`;
    try { await navigator.clipboard.writeText(url); } catch {
      const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch { /* abaikan */ }
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }
  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [sheet]);

  // Menu aktif digeser ke tengah layar (penting di HP).
  useEffect(() => {
    const el = navRef.current && navRef.current.querySelector('.on');
    if (el && navRef.current.scrollWidth > navRef.current.clientWidth) {
      navRef.current.scrollTo({ left: el.offsetLeft - navRef.current.clientWidth / 2 + el.clientWidth / 2, behavior: 'auto' });
    }
  }, [path]);

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <>
    <header className="topbar tb2">
      <div className="tb2-in">
        <div className="tb2-left"><Logos size="xs" /></div>
        <nav className="tb2-nav" aria-label="Menu admin" ref={navRef} onPointerMove={tilt} onPointerLeave={tiltReset}>
          {ITEMS.map(([href, label, title, ic]) => {
            const on = isOn(path, href);
            if (href === '/admin/legal') return <LegalDrop key={href} on={on} title={title} path={path} />;
            return (
              <Link key={href} href={href} title={title} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>
                {ICON[ic]}<span>{label}</span>
              </Link>
            );
          })}
          <span className="nv-lp">
            <a href="/lp" target="_blank" rel="noopener noreferrer" title="Link khusus pengajuan Lifting Plan (tanpa login, bisa dibagikan ke pengaju)">{ICON.lp}<span>Ajukan Lifting Plan</span></a>
            <button type="button" onClick={copyLp} title="Salin link pengajuan Lifting Plan" aria-label="Salin link pengajuan Lifting Plan">{copied ? '✓' : (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
            )}</button>
            {copied ? <i className="nv-tip" role="status">Link tersalin</i> : null}
          </span>
        </nav>
        <button type="button" className="tb2-circle" onClick={logout} aria-label="Keluar" title="Keluar">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
        </button>
      </div>
    </header>
    <nav className="gj-dock noprint" aria-label="Menu utama">
      {ITEMS.filter((x) => DOCK.includes(x[3])).map(([href, label, title, ic]) => {
        const on = isOn(path, href);
        return <Link key={href} href={href} title={title} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>{ICON[ic]}<span>{label}</span></Link>;
      })}
      <button type="button" className={sheet ? 'on' : ''} onClick={() => setSheet(true)} aria-label="Semua menu" aria-expanded={sheet}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="5" r="2" /><circle cx="12" cy="5" r="2" /><circle cx="19" cy="5" r="2" /><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /><circle cx="5" cy="19" r="2" /><circle cx="12" cy="19" r="2" /><circle cx="19" cy="19" r="2" /></svg>
        <span>Menu</span>
      </button>
    </nav>
    {sheet && (
      <div className="gj-back noprint" onClick={() => setSheet(false)}>
        <div className="gj-sheet" role="dialog" aria-label="Semua menu" onClick={(e) => e.stopPropagation()}>
          <i className="gj-grab" aria-hidden="true" />
          <div className="gj-head"><b>Semua menu</b><button type="button" onClick={() => setSheet(false)} aria-label="Tutup">×</button></div>
          <div className="gj-grid">
            {ITEMS.map(([href, label, title, ic]) => {
              const on = isOn(path, href);
              return (
                <Link key={href} href={href} title={title} className={on ? 'on' : ''} onClick={() => setSheet(false)}>
                  <span className="gj-ic" style={{ background: TINT[ic] }}>{ICON[ic]}</span>
                  <em>{label}</em>
                </Link>
              );
            })}
            <a href="/lp" target="_blank" rel="noopener noreferrer" onClick={() => setSheet(false)}>
              <span className="gj-ic" style={{ background: TINT.lp }}>{ICON.lp}</span>
              <em>Ajukan LP</em>
            </a>
            <button type="button" onClick={logout}>
              <span className="gj-ic" style={{ background: '#64748b' }}>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
              </span>
              <em>Keluar</em>
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
