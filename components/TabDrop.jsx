'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

// Dropdown pilihan halaman (pengganti deretan tab). items: [{ href, label, sub?, on?, ext? }]
export default function TabDrop({ items, label, className = '' }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const cur = items.find((x) => x.on) || items[0];
  useEffect(() => {
    if (!open) return undefined;
    const f = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', f); document.addEventListener('touchstart', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('touchstart', f); document.removeEventListener('keydown', k); };
  }, [open]);
  return (
    <div className={`lgd noprint ${className}${open ? ' open' : ''}`} ref={box}>
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label={label}>
        {cur ? cur.label : label}
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="lgd-menu" role="menu">
          {items.map((x) => (x.ext
            ? <a key={x.href} href={x.href} target="_blank" rel="noreferrer" role="menuitem" onClick={() => setOpen(false)}>{x.label}{x.sub ? <small>{x.sub}</small> : null}</a>
            : <Link key={x.href} href={x.href} role="menuitem" className={x.on ? 'on' : ''} onClick={() => setOpen(false)}>{x.label}{x.sub ? <small>{x.sub}</small> : null}</Link>))}
        </div>
      )}
    </div>
  );
}
