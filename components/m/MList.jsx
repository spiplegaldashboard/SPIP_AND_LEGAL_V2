import Link from 'next/link';

export const chipClass = (k) => (k === 'ok' ? 'ok' : k === 'soon' || k === 'breakdown' ? 'soon' : k === 'exp' || k === 'belum' ? 'exp' : 'na');

export function Chip({ k, children }) {
  return <span className={`mb-chip ${chipClass(k)}`}>{children}</span>;
}

// Baris angka ringkas yang bisa diketuk untuk menyaring (query ?st=).
export function KpiRow({ base, items, active }) {
  return (
    <div className="mb-kpis">
      {items.map(([k, label, n, cls]) => (
        <Link key={k} href={k ? `${base}${base.includes('?') ? '&' : '?'}st=${k}` : base} className={`mb-kpi ${cls || ''}${(active || '') === k ? ' on' : ''}`}>
          <b>{n}</b><span>{label}</span>
        </Link>
      ))}
    </div>
  );
}

// Kartu satu butir. Isi lengkap dilipat; yang tampil hanya poin inti.
export function Item({ title, sub, chip, meta, children }) {
  return (
    <details className="mb-item">
      <summary>
        <div className="mb-item-main">
          <b>{title}</b>
          {sub && <small>{sub}</small>}
        </div>
        <div className="mb-item-side">
          {chip}
          {meta && <small>{meta}</small>}
        </div>
      </summary>
      {children && <div className="mb-item-more">{children}</div>}
    </details>
  );
}

export function Row({ k, v }) {
  if (v == null || v === '') return null;
  return <p><span>{k}</span><b>{v}</b></p>;
}
