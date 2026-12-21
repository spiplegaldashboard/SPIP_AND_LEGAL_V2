import Link from 'next/link';
import OpShell from '@/components/op/OpShell';
import OpHead from '@/components/op/OpHead';
import { Chip } from '@/components/m/MList';
import MRing from '@/components/m/MRing';
import { loadOpBoard } from '@/lib/opData';
import { tplName } from '@/lib/p2h';
import { fmtDate } from '@/lib/format';
import { P2H_STATUS, p2hShown } from '@/lib/p2hTemplates';

export const metadata = { title: 'Dashboard P2H' };

const chipOf = (r) => {
  if (r.status === 'belum') return ['exp', 'Belum P2H'];
  const m = p2hShown(r.status, r.appr);
  return [m.cls === 'ok' ? 'ok' : m.cls === 'warn' || m.cls === 'wait' ? 'soon' : 'exp', m.label];
};

// Dashboard P2H hari ini untuk unit alat angkat: persen sudah P2H, hasil pemeriksaan, dan status tiap unit.
export default async function Page() {
  let b = null;
  try { b = await loadOpBoard(); } catch { b = null; }
  if (!b) return <OpShell><OpHead title="Dashboard P2H" back="/op" /><p className="mb-empty">Data belum bisa dimuat.</p></OpShell>;
  const k = b.kpi;
  const p = k.total ? Math.round((k.sudah / k.total) * 100) : 0;
  const tone = p >= 100 ? 'ok' : p >= 70 ? 'soon' : 'exp';
  const rows = [...b.rows].sort((x, y) => (x.status === 'belum' ? 0 : 1) - (y.status === 'belum' ? 0 : 1) || x.kode.localeCompare(y.kode));
  return (
    <OpShell>
      <OpHead title="Dashboard P2H" sub={`Alat angkat, ${fmtDate(b.tgl)}`} back="/op" />
      <section className="mb-card mb-big">
        <small>Sudah P2H hari ini</small>
        <div className="mr-wrap">
          <MRing size={142} stroke={13} segs={[{ n: k.sudah, color: '#4ade80' }, { n: k.belum, color: '#f87171' }]} total={k.total || 1} label={`Sudah P2H ${p}%`}>
            <b className={`mr-v ${tone}`}>{p}%</b><span className="mr-s">sudah P2H</span>
          </MRing>
          <div className="mr-tbl">
            <div className="mbf-row"><span className="mbf-lbl">Unit</span><b>{k.total}</b></div>
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#4ade80' }} />Sudah</span><b>{k.sudah}</b></div>
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#f87171' }} />Belum</span><b>{k.belum}</b></div>
          </div>
        </div>
      </section>
      <section className="mb-card">
        <h2 className="mb-h">Hasil pemeriksaan</h2>
        <div className="mr-wrap">
          <MRing size={112} stroke={13} segs={[{ n: k.layak, color: '#4ade80' }, { n: k.catatan, color: '#fbbf24' }, { n: k.tidak, color: '#f87171' }]} label="Hasil pemeriksaan">
            <b className="mr-v">{k.layak + k.catatan + k.tidak}</b><span className="mr-s">diperiksa</span>
          </MRing>
          <div className="mr-tbl">
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#4ade80' }} />Layak</span><b>{k.layak}</b></div>
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#fbbf24' }} />Catatan</span><b>{k.catatan}</b></div>
            <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#f87171' }} />Tidak layak</span><b>{k.tidak}</b></div>
          </div>
        </div>
        <p className="mb-note">{k.belumAppr} P2H masih menunggu persetujuan atasan.</p>
      </section>
      <h2 className="mb-h" style={{ padding: '4px 4px 0' }}>Status unit</h2>
      <div className="mb-list">
        {rows.length === 0 && <p className="mb-empty">Belum ada unit alat angkat terdaftar.</p>}
        {rows.map((r) => {
          const [ck, cl] = chipOf(r);
          return (
            <Link key={r.slug} href={r.status === 'belum' ? `/op/unit/${r.slug}` : `/op/unit/${r.slug}/riwayat`} className="mb-bid op-menu">
              <span><b>{r.kode}</b><small>{tplName(r.tpl_key)}{r.status !== 'belum' ? ` · ${r.shift} · ${r.jam} WIB${r.rusak ? ` · ${r.rusak} poin rusak` : ''}` : ''}</small></span>
              <Chip k={ck}>{cl}</Chip>
            </Link>
          );
        })}
      </div>
    </OpShell>
  );
}
