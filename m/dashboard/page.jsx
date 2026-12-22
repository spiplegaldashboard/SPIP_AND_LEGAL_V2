import Link from 'next/link';
import MHead from '@/components/m/MHead';
import MRing from '@/components/m/MRing';
import { parseFilters, statsBy } from '@/lib/stats';
import { fmt, pct } from '@/lib/format';
import { KATEGORI_ORDER } from '@/lib/spip';

export const metadata = { title: 'Dashboard' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const COL = { Sarana: '#fbbf24', Prasarana: '#22d3ee', Instalasi: '#a78bfa', Peralatan: '#4ade80' };
const tone = (a) => (a >= 1 ? 'ok' : a >= 0.8 ? 'soon' : 'exp');

const RingFor = ({ r, size = 62 }) => (
  <MRing size={size} stroke={15} segs={[{ n: r.sudah, color: '#4ade80' }, { n: r.belum, color: '#fbbf24' }]} total={r.plan || r.sudah + r.belum || 1} label={`Capaian ${pct(r.ach)}`}>
    <b className="mr-vs">{pct(r.ach)}</b>
  </MRing>
);

// Dashboard SPIP versi HP: capaian inspeksi per kategori, ketuk kategori untuk melihat per jenis.
export default async function Page({ searchParams }) {
  const f = parseFilters({});
  const k = one(searchParams.k);
  let byKat = null; let byJenis = null;
  try { [byKat, byJenis] = await Promise.all([statsBy(f, ['kategori']), statsBy(f, ['kategori', 'jenis'])]); } catch { byKat = null; }
  if (!byKat) return (<><MHead title="Dashboard" /><p className="mb-empty">Data belum bisa dimuat.</p></>);

  if (k && KATEGORI_ORDER.includes(k)) {
    const rows = byJenis.filter((x) => x.kategori === k).sort((a, b) => b.plan - a.plan);
    return (
      <>
        <MHead title={k} sub="Capaian inspeksi per jenis" back="/m/dashboard" />
        <div className="mb-list">
          {rows.length === 0 && <p className="mb-empty">Belum ada data.</p>}
          {rows.map((r) => (
            <div key={r.jenis} className="mb-bid mr-item">
              <RingFor r={r} />
              <div className="mr-item-b">
              <div className="mb-bid-t"><b>{r.jenis || '(tanpa jenis)'}</b><small>{pct(r.ach)}</small></div>
              <div className="mb-bid-c">
                <span className="mb-chip na">Plan {fmt(r.plan)}</span>
                <span className="mb-chip ok">Sudah {fmt(r.sudah)}</span>
                {r.belum > 0 && <span className="mb-chip soon">Belum {fmt(r.belum)}</span>}
                {r.tem > 0 && <span className="mb-chip exp">Temuan {fmt(r.tem)}</span>}
              </div>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  const tot = byKat.reduce((a, r) => ({ plan: a.plan + r.plan, sudah: a.sudah + r.sudah, belum: a.belum + r.belum, tem: a.tem + r.tem, fu: a.fu + r.fu }), { plan: 0, sudah: 0, belum: 0, tem: 0, fu: 0 });
  const ach = tot.plan ? tot.sudah / tot.plan : 0;
  return (
    <>
      <MHead title="Dashboard" sub="Capaian inspeksi SPIP" />
      <section className="mb-card mb-big">
        <small>ACH inspeksi</small>
        <div className="mr-wrap">
          <MRing size={142} stroke={13} segs={[{ n: tot.sudah, color: '#4ade80' }, { n: tot.belum, color: '#fbbf24' }]} total={tot.plan || 1} label={`Capaian inspeksi ${pct(ach)}`}>
            <b className={`mr-v ${tone(ach)}`}>{pct(ach)}</b><span className="mr-s">tercapai</span>
          </MRing>
          <div className="mr-tbl">
            <div className="mbf-row"><span className="mbf-lbl">Plan</span><b>{fmt(tot.plan)}</b></div>
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#4ade80' }} />Sudah</span><b>{fmt(tot.sudah)}</b></div>
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#fbbf24' }} />Belum</span><b>{fmt(tot.belum)}</b></div>
          </div>
        </div>
      </section>
      <div className="mb-kpis">
        <div className="mb-kpi exp"><b>{fmt(tot.tem)}</b><span>Temuan</span></div>
        <div className="mb-kpi ok"><b>{fmt(tot.fu)}</b><span>Sudah follow up</span></div>
        <div className="mb-kpi soon"><b>{fmt(Math.max(0, tot.tem - tot.fu))}</b><span>Belum follow up</span></div>
      </div>
      <div className="mb-list">
        {KATEGORI_ORDER.map((name) => {
          const r = byKat.find((x) => x.kategori === name);
          if (!r) return null;
          return (
            <Link key={name} href={`/m/dashboard?k=${name}`} className="mb-bid mr-item">
              <RingFor r={r} />
              <div className="mr-item-b">
              <div className="mb-bid-t"><b><i className="mb-sw" style={{ background: COL[name] }} />{name}</b><small>{pct(r.ach)}</small></div>
              <div className="mb-bid-c">
                <span className="mb-chip na">Plan {fmt(r.plan)}</span>
                <span className="mb-chip ok">Sudah {fmt(r.sudah)}</span>
                {r.belum > 0 && <span className="mb-chip soon">Belum {fmt(r.belum)}</span>}
                {r.tem > 0 && <span className="mb-chip exp">Temuan {fmt(r.tem)}</span>}
              </div>
              </div>
            </Link>
          );
        })}
      </div>
      <Link href="/admin?full=1" className="mb-btn ghost block">Buka dashboard lengkap (versi komputer)</Link>
    </>
  );
}
