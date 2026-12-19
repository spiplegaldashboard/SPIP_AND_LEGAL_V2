import Link from 'next/link';
import OpShell from '@/components/op/OpShell';
import OpHead from '@/components/op/OpHead';
import { Chip } from '@/components/m/MList';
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
        <b className={tone}>{p}%</b>
        <div className="mb-bar"><i className={tone} style={{ width: `${p}%` }} /></div>
        <div className="mb-sum-cols">
          <span className="mb-sc"><b>{k.total}</b><em>Unit</em></span>
          <span className="mb-sc ok"><b>{k.sudah}</b><em>Sudah</em></span>
          <span className="mb-sc exp"><b>{k.belum}</b><em>Belum</em></span>
        </div>
      </section>
      <section className="mb-card">
        <h2 className="mb-h">Hasil pemeriksaan</h2>
        <div className="mb-sum-cols">
          <span className="mb-sc ok"><b>{k.layak}</b><em>Layak</em></span>
          <span className="mb-sc soon"><b>{k.catatan}</b><em>Catatan</em></span>
          <span className="mb-sc exp"><b>{k.tidak}</b><em>Tidak layak</em></span>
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
