'use client';

import MBrand from './MBrand';

// Potongan bersama untuk form HP (P2H dan inspeksi).
export const Svg = ({ children, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const IcCheck = ({ size }) => <Svg size={size}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>;
export const IcAlert = ({ size }) => <Svg size={size}><path d="M12 4l9 16H3L12 4z" /><path d="M12 10v4" /><path d="M12 17.2v.1" /></Svg>;
export const IcMinus = ({ size }) => <Svg size={size}><path d="M6 12h12" /></Svg>;
export const IcPin = ({ size = 15 }) => <Svg size={size}><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></Svg>;
export const IcBack = ({ size }) => <Svg size={size}><path d="M15 6l-6 6 6 6" /></Svg>;

export const fmtD = (s) => {
  if (!s) return '–';
  const [y, m, d] = s.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};

export function goBack(fallback) {
  if (typeof window === 'undefined') return;
  if (window.history.length > 1) window.history.back();
  else window.location.href = fallback;
}

export function FormTop({ fallback = '/p2h' }) {
  return (
    <div className="mbf-top">
      <button type="button" className="mb-back" aria-label="Kembali" onClick={() => goBack(fallback)}><IcBack size={22} /></button>
      <MBrand size="sm" />
    </div>
  );
}

// Tiga tombol pilihan per poin: bagus / bermasalah / tidak berlaku.
export function Seg({ value, onPick, opts, label }) {
  return (
    <div className="mbf-seg" role="radiogroup" aria-label={label}>
      {opts.map(({ v, cls, text, Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={`${cls}${value === v ? ' on' : ''}`} onClick={() => onPick(v)}>
          <Icon size={18} /><span>{text}</span>
        </button>
      ))}
    </div>
  );
}

export function SubmitBar({ answered, total, bad, busy, err, label, onSubmit, badWord = 'bermasalah' }) {
  const pct = total ? Math.round((answered / total) * 100) : 0;
  return (
    <div className="mbf-bar">
      {err && <p className="mbf-err" role="alert">{err}</p>}
      <div className="mbf-bar-in">
        <div className="mbf-bar-meta">
          <p><b>{answered}/{total}</b> poin dijawab{bad ? <em> · {bad} {badWord}</em> : null}</p>
          <div className="mbf-meter" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
        </div>
        <button type="button" className="mb-btn" disabled={busy} onClick={onSubmit}>{busy ? 'Menyimpan…' : label}</button>
      </div>
    </div>
  );
}

export function Summary({ rows }) {
  return (
    <dl className="mbf-sum">
      {rows.map(([k, v]) => (v == null ? null : <div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
    </dl>
  );
}
