'use client';

import { useState } from 'react';
import Link from 'next/link';
import MIcon from './MIcon';

// Kotak cari menu: menyaring daftar menu (client side) dan menampilkan hasilnya langsung.
export default function MSearch({ menu }) {
  const [q, setQ] = useState('');
  const t = q.trim().toLowerCase();
  const hit = t ? menu.filter((m) => `${m.label} ${m.kw}`.toLowerCase().includes(t)) : [];
  return (
    <div className="mb-search-wrap">
      <label className="mb-search">
        <MIcon n="search" size={20} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu atau modul" aria-label="Cari menu" />
      </label>
      {t && (
        <ul className="mb-hits">
          {hit.length === 0 && <li className="mb-empty">Tidak ada menu yang cocok.</li>}
          {hit.map((m) => (
            <li key={m.key}>
              <Link href={m.href}><span className="mb-mini" style={{ background: `linear-gradient(145deg, ${m.c1}, ${m.c2})` }}><MIcon n={m.ic} size={18} /></span>{m.label}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
