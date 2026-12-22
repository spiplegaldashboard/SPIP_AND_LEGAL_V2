import StatusDonut from '@/components/StatusDonut';
import { fmt, pct, achClass } from '@/lib/format';

const SEGS = [
  { key: 'sudah', label: 'Sudah inspeksi', color: '#0d9488' },
  { key: 'belum', label: 'Belum inspeksi', color: '#dc2626' },
];

// Pengganti batang horizontal: donat capaian inspeksi + tabel rinci per detail jenis.
// groups: [{ key, label, values: [plan, belum, sudah, temuan, followUp] }]
export default function DetailDonut({ groups, part = 'both' }) {
  if (!groups.length) return <p className="empty">Tidak ada data pada filter ini.</p>;
  const tot = groups.reduce((a, g) => ({ plan: a.plan + g.values[0], belum: a.belum + g.values[1], sudah: a.sudah + g.values[2], tem: a.tem + g.values[3] }), { plan: 0, belum: 0, sudah: 0, tem: 0 });
  const note = tot.tem > 0 ? `${fmt(tot.tem)} actual dengan temuan.` : undefined;
  const table = (
    <div className="tscroll">
      <table className="gt-fit">
        <thead><tr><th className="l">Detail jenis</th><th>Plan</th><th>Sudah</th><th>Belum</th><th>Temuan</th><th>Ach</th></tr></thead>
        <tbody>
          {groups.map((g) => {
            const [plan, belum, sudah, tem] = g.values;
            const ach = plan ? sudah / plan : 0;
            return (
              <tr key={g.key}>
                <td className="l">{g.label}</td><td>{fmt(plan)}</td><td>{fmt(sudah)}</td><td>{fmt(belum)}</td><td>{tem > 0 ? fmt(tem) : '–'}</td>
                <td><span className={`ach ${achClass(ach)}`}>{pct(ach)}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  // part: 'donut' = diagram bulat dan legenda saja, 'table' = tabel rinci saja, 'both' = keduanya dalam satu panel.
  if (part === 'table') return <div className="dt-wrap">{table}{note ? <p className="muted small dn-note">{note}</p> : null}</div>;
  return (
    <StatusDonut
      flat
      segs={SEGS}
      head={{ label: 'Semua detail', total: tot.sudah + tot.belum, v: { sudah: tot.sudah, belum: tot.belum } }}
      note={note}
      aside={part === 'donut' ? undefined : table}
    />
  );
}
