import { fmt } from '@/lib/format';

const pc = (n, t) => (t ? (n / t) * 100 : 0);
const pt = (n, t) => `${pc(n, t).toFixed(1).replace('.', ',')}%`;

// Grafik batang persentase (100%): satu batang total besar dan satu batang per baris.
// segs: [{ key, label, color }], rows: [{ label, total, v: { [key]: angka } }], head: { label, total, v }
export default function StatusBars({ title, segs, head, rows = [], note }) {
  const bar = (r, big) => (
    <div className={`sb-track${big ? ' big' : ''}`} role="img" aria-label={`${r.label}: ${segs.map((s) => `${s.label} ${pt(r.v[s.key] || 0, r.total)}`).join(', ')}`}>
      {segs.map((s) => {
        const n = r.v[s.key] || 0;
        const w = pc(n, r.total);
        if (!n) return null;
        return <span key={s.key} className="sb-seg" style={{ width: `${w}%`, background: s.color }} title={`${s.label}: ${fmt(n)} (${pt(n, r.total)})`}>{w >= (big ? 6 : 9) ? pt(n, r.total) : ''}</span>;
      })}
    </div>
  );
  return (
    <section className="card sb" aria-label={title}>
      <div className="sb-top">
        <h2 className="sec" style={{ margin: 0 }}>{title}</h2>
        <ul className="sb-leg">{segs.map((s) => <li key={s.key}><i style={{ background: s.color }} />{s.label}</li>)}</ul>
      </div>
      <div className="sb-head">
        <div className="sb-name"><b>{head.label}</b><span>{fmt(head.total)} unit</span></div>
        {bar(head, true)}
      </div>
      {rows.length > 0 && (
        <ol className="sb-rows">
          {rows.map((r) => (
            <li key={r.label} className="sb-row">
              <div className="sb-name">{r.label}<span>{fmt(r.total)}</span></div>
              {bar(r, false)}
            </li>
          ))}
        </ol>
      )}
      {note && <p className="muted small" style={{ margin: '8px 0 0' }}>{note}</p>}
    </section>
  );
}
