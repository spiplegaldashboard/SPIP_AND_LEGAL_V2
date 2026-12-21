import { fmt } from '@/lib/format';

const pc = (n, t) => (t ? (n / t) * 100 : 0);
const pt = (n, t) => `${pc(n, t).toFixed(1).replace('.', ',')}%`;

// Grafik donat persentase + legenda rapi, dan baris batang tipis per area.
// segs: [{ key, label, color }], head: { label, total, v }, rows: [{ label, total, v }]. Segmen pertama dianggap "baik" (angka di tengah).
export default function StatusDonut({ title, segs, head, rows = [], note, aside, flat = false }) {
  const R = 70; const C = 2 * Math.PI * R;
  let off = 0;
  const arcs = segs.map((s) => {
    const n = head.v[s.key] || 0;
    const len = (pc(n, head.total) / 100) * C;
    const a = { s, n, len, off };
    off += len;
    return a;
  });
  const good = head.v[segs[0].key] || 0;
  return (
    <section className={`card dn${flat ? ' flat' : ''}`} aria-label={title || head.label}>
      {title ? <h2 className="sec dn-h">{title}</h2> : null}
      <div className={`dn-main${aside ? ' has-aside' : ''}`}>
        <div className="dn-ring" role="img" aria-label={`${segs[0].label} ${pt(good, head.total)}`}>
          <svg viewBox="0 0 168 168">
            <circle className="bg" cx="84" cy="84" r={R} />
            {arcs.filter((a) => a.n > 0).map((a) => (
              <circle key={a.s.key} className="sg" cx="84" cy="84" r={R} stroke={a.s.color} strokeDasharray={`${Math.max(a.len - 1.5, 0.5)} ${C}`} strokeDashoffset={-a.off} />
            ))}
          </svg>
          <div className="dn-c"><b>{pt(good, head.total).replace(',0%', '%')}</b><span>{segs[0].label}</span></div>
        </div>
        <ul className="dn-leg">
          {arcs.map((a) => (
            <li key={a.s.key}><i style={{ background: a.s.color }} /><span>{a.s.label}</span><span className="n">{fmt(a.n)}</span><span className="p">{pt(a.n, head.total)}</span></li>
          ))}
          <li><i style={{ background: 'transparent', border: '1px solid #9db3af' }} /><span><b>{head.label}</b></span><span className="n">{fmt(head.total)}</span><span className="p">100%</span></li>
        </ul>
        {aside ? <div className="dn-aside">{aside}</div> : null}
      </div>
      {rows.length > 0 && (
        <ul className="dn-rows">
          {rows.map((r) => (
            <li key={r.label} className="dn-row">
              <div className="t"><span>{r.label}</span><span>{fmt(r.total)} unit, {pt(r.v[segs[0].key] || 0, r.total)}</span></div>
              <div className="dn-bar" role="img" aria-label={`${r.label}: ${segs.map((s) => `${s.label} ${pt(r.v[s.key] || 0, r.total)}`).join(', ')}`}>
                {segs.map((s) => (r.v[s.key] ? <span key={s.key} style={{ width: `${pc(r.v[s.key], r.total)}%`, background: s.color }} title={`${s.label}: ${fmt(r.v[s.key])}`} /> : null))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="muted small dn-note">{note}</p>}
    </section>
  );
}
