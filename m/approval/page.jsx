import Link from 'next/link';
import MHead from '@/components/m/MHead';
import P2hApproval from '@/components/P2hApproval';
import { db } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { loadPendingApproval, tplName } from '@/lib/p2h';
import { P2H_STATUS } from '@/lib/p2hTemplates';
import TabDrop from '@/components/TabDrop';
import { loadPendingLifting } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Approval P2H' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Approval P2H oleh atasan: daftar P2H yang belum disetujui, lalu tanda tangan digital.
export default async function Page({ searchParams }) {
  const tab = one(searchParams.t) === 'lifting' ? 'lifting' : 'p2h';
  const id = Number(one(searchParams.id));
  if (tab === 'p2h' && Number.isInteger(id) && id > 0) {
    let r = null;
    try {
      r = (await db()`SELECT l.id, l.tanggal::text AS tgl, l.shift, l.nrp, l.nama, l.meter, l.tpl_key, l.status, l.items, l.catatan, l.ttd_operator,
        (l.appr_at IS NOT NULL) AS appr, l.appr_nama, l.appr_jabatan,
        to_char(l.appr_at AT TIME ZONE 'Asia/Jakarta', 'DD/MM/YYYY HH24:MI') AS appr_waktu, u.kode, u.lokasi
        FROM p2h_log l JOIN p2h_unit u ON u.id = l.unit_id WHERE l.id = ${id}`)[0] || null;
    } catch { r = null; }
    if (!r) return (<><MHead title="Approval P2H" back="/m/approval" /><p className="mb-empty">P2H tidak ditemukan.</p></>);
    const items = Array.isArray(r.items) ? r.items : [];
    const bad = items.filter((x) => x.r === 'bad');
    const S = P2H_STATUS[r.status];
    return (
      <>
        <MHead title={`${r.kode} · ${tplName(r.tpl_key)}`} sub={`${fmtDate(r.tgl)} · ${r.shift}`} back="/m/approval" />
        <section className="mbf-card">
          <div className="mbf-row"><span className="mbf-lbl">Hasil pemeriksaan</span><b className={`mbf-res ${S.cls}`}>{S.label}</b></div>
          <div className="mbf-row"><span className="mbf-lbl">Pemeriksa</span><b>{r.nama} · {r.nrp}</b></div>
          <div className="mbf-row"><span className="mbf-lbl">Lokasi</span><b>{r.lokasi || '–'}</b></div>
          {r.meter ? <div className="mbf-row"><span className="mbf-lbl">HM / jam kerja</span><b>{r.meter}</b></div> : null}
          <div className="mbf-row"><span className="mbf-lbl">Poin diperiksa</span><b>{items.length} poin · {bad.length} rusak</b></div>
          {bad.length > 0 && (
            <ul className="mbf-badlist">
              {bad.map((x, i) => <li key={i}><span>{x.t}{x.k ? <b className="mb-crit">KRITIS</b> : null}</span><em>{x.n || 'Tanpa keterangan'}</em></li>)}
            </ul>
          )}
          {r.catatan ? <p className="mb-note">Catatan operator: {r.catatan}</p> : null}
          {r.ttd_operator ? <div className="mbf-sigshow"><span>Tanda tangan operator</span><img src={r.ttd_operator} alt={`Tanda tangan ${r.nama}`} /></div> : null}
        </section>
        {r.appr
          ? <p className="mbf-banner ok">Sudah disetujui oleh {r.appr_nama} ({r.appr_jabatan}) pada {r.appr_waktu} WIB.</p>
          : <P2hApproval id={r.id} mobile backTo="/m/approval" />}
      </>
    );
  }

  const tabs = <TabDrop className="mbd" label="Approval" items={[{ href: '/m/approval', label: 'Approval P2H', on: tab === 'p2h' }, { href: '/m/approval?t=lifting', label: 'Approval Lifting', on: tab === 'lifting' }]} />;
  if (tab === 'lifting') {
    let lr = [];
    try { lr = await loadPendingLifting(db(), 100); } catch { lr = []; }
    return (
      <>
        <MHead title="Approval Lifting" sub={`${lr.length} dokumen menunggu tanda tangan atasan`} />
        {tabs}
        <div className="mb-list">
          {lr.length === 0 && <p className="mb-empty">Semua dokumen lifting sudah disetujui.</p>}
          {lr.map((r) => {
            const d = r.data || {};
            return (
              <Link key={r.id} href={`/m/lifting/lihat?id=${r.id}`} className="mbf-apitem">
                <span className="mbf-apmain">
                  <b>{r.no_dok} · {r.tipe === 'plan' ? 'Lifting Plan' : 'Lifting Report'}</b>
                  <small>{fmtDate(r.tgl)} · {r.tipe === 'plan' ? (d.crane || {}).unit : d.crane_unit}</small>
                  <small>{d.pekerjaan || ''}</small>
                </span>
                <span className="mbf-apchip">Belum disetujui</span>
              </Link>
            );
          })}
        </div>
      </>
    );
  }
  let rows = [];
  try { rows = await loadPendingApproval(100); } catch { rows = []; }
  return (
    <>
      <MHead title="Approval P2H" sub={`${rows.length} P2H menunggu tanda tangan atasan`} />
      {tabs}
      <div className="mb-list">
        {rows.length === 0 && <p className="mb-empty">Semua P2H sudah disetujui.</p>}
        {rows.map((r) => {
          const S = P2H_STATUS[r.status];
          return (
            <Link key={r.id} href={`/m/approval?id=${r.id}`} className="mbf-apitem">
              <span className="mbf-apmain">
                <b>{r.kode} · {tplName(r.tpl_key)}</b>
                <small>{fmtDate(r.tgl)} · {r.shift} · {r.nama}</small>
                <small>{S.label}{r.rusak ? ` · ${r.rusak} poin rusak` : ''}</small>
              </span>
              <span className="mbf-apchip">Belum disetujui</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
