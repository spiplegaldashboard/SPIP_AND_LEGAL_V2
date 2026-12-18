'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const OPTS = [
  ['/admin/uji-riksa', 'Uji Riksa', 'Surat uji riksa peralatan'],
  ['/admin/sertifikat', 'Sertifikat Keahlian', 'Sertifikat dan SIO personel'],
];

// Dropdown Legal Compliance: klik, lalu pilih Uji Riksa atau Sertifikat Keahlian.
export default function LegalTabs() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const cur = OPTS.find(([h]) => path.startsWith(h));
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return undefined;
    const f = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, [open]);
  return (
    <div className={`lgd noprint${open ? ' open' : ''}`} ref={box}>
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        {cur ? cur[1] : 'Legal Compliance'}
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="lgd-menu" role="menu">
          {OPTS.map(([href, label, sub]) => (
            <Link key={href} href={href} role="menuitem" className={cur && cur[0] === href ? 'on' : ''}>{label}<small>{sub}</small></Link>
          ))}
        </div>
      )}
    </div>
  );
}
