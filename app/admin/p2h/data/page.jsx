import Link from 'next/link';
import { db } from '@/lib/db';
import { isUnlocked } from '@/lib/guard';
import { LockScreen, RelockButton } from '@/components/MappingLock';
import P2hTabs from '@/components/P2hTabs';
import P2hDeleteButton from '@/components/P2hDeleteButton';
import { P2hHasilImport } from '@/components/KalP2hImport';
import AutoFilter from '@/components/AutoFilter';
import { jakartaToday, fmtDate } from '@/lib/format';
import { tplName } from '@/lib/p2h';
import { P2H_STATUS, p2hShown } from '@/lib/p2hTemplates';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Data P2H' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Data P2H untuk admin: ubah, hapus, dan impor / unduh Excel. Terkunci kata sandi edit.
export default async function Page({ searchParams }) {
  if (!(await isUnlocked())) return <LockScreen title="Data P2H terkunci" hint="Masukkan kata sandi edit untuk mengubah, menghapus, atau mengimpor data P2H." />;
  const sp = searchParams || {};
  const today = jakartaToday();
  const bln = /^\d{4}-(0[1-9]|1[0-2])$/.test(one(sp.bln)) ? one(sp.bln) : today.slice(0, 7);
  const q = one(sp.q).trim().toLowerCase();
  const [y, m] = bln.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const params = [`${bln}-01`, `${bln}-${String(last).padStart(2, '0')}`];
  let cond = '';
  if (q) { params.push(`%${q}%`); cond = `AND lower(u.kode || ' ' || u.lokasi || ' ' || l.nama || ' ' || l.nrp) LIKE $3`; }
  let rows = [];
  let err = false;
  try {
    rows = await db().query(
      `SELECT l.id, l.tanggal::text AS tgl, l.shift, l.nama, l.nrp, l.meter, l.status, (l.appr_at IS NOT NULL) AS appr, u.kode, u.tpl_key,
              (SELECT count(*)::int FROM jsonb_array_elements(l.items) e WHERE e->>'r' = 'bad') AS rusak
         FROM p2h_log l JOIN p2h_unit u ON u.id = l.unit_id
        WHERE l.tanggal BETWEEN $1::date AND $2::date ${cond}
        ORDER BY l.tanggal DESC, u.kode LIMIT 500`, params);
  } catch { err = true; }
  const kodes = await db()`SELECT kode FROM p2h_unit WHERE is_active`.then((r) => r.map((x) => x.kode)).catch(() => []);

  return (
    <>
      <P2hTabs />
      <div className="page-h row spread noprint"><h1>Data P2H</h1><RelockButton /></div>
      {err && <div className="card empty"><p className="muted">Tabel P2H belum siap.</p></div>}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Excel</h3>
        <p className="muted small">Unduh riwayat P2H (kolom No. poin rusak ikut), ubah di Excel, lalu impor kembali. Baris dengan unit, tanggal, shift, dan NRP yang sama diperbarui; selebihnya ditambahkan. Checklist otomatis mengikuti jenis alat unit.</p>
        <div className="row" style={{ marginBottom: 8 }}>
          <a className="btn" href="/api/admin/export?type=p2h">Unduh Excel P2H</a>
          <a className="btn" href="/api/admin/export?type=p2h-hasil-template">Template impor hasil P2H</a>
        </div>
        <P2hHasilImport kodes={kodes} />
      </div>

      <form className="card filters" method="get" action="/admin/p2h/data">
        <div className="filter-grid">
          <label className="field"><span>Bulan</span><input type="month" name="bln" defaultValue={bln} max={today.slice(0, 7)} /></label>
          <label className="field"><span>Cari</span><input type="search" name="q" defaultValue={one(sp.q)} placeholder="kode unit, operator, NRP…" /></label>
        </div>
        <AutoFilter />
        <noscript><button className="btn primary">Terapkan</button></noscript>
      </form>

      <h2 className="sec">{rows.length} hasil P2H bulan {bln}</h2>
      {rows.length ? (
        <div className="tscroll">
          <table className="gt-fit">
            <thead><tr><th className="l">Tanggal</th><th className="l">Unit</th><th className="l">Jenis alat</th><th>Shift</th><th className="l">Operator</th><th>NRP</th><th>HM</th><th>Status</th><th>Poin rusak</th><th>Aksi</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const sh = p2hShown(r.status, r.appr);
                return (
                  <tr key={r.id}>
                    <td className="l nowrap">{fmtDate(r.tgl)}</td>
                    <td className="l nowrap"><b>{r.kode}</b></td>
                    <td className="l">{tplName(r.tpl_key)}</td>
                    <td>{r.shift}</td>
                    <td className="l">{r.nama}</td>
                    <td className="nowrap">{r.nrp}</td>
                    <td className="nowrap">{r.meter || '–'}</td>
                    <td><span className={`pill ${sh.cls}`}>{sh.label}</span>{!r.appr ? <><br /><span className="muted small">{P2H_STATUS[r.status].label}</span></> : null}</td>
                    <td>{r.rusak}</td>
                    <td className="nowrap">
                      <Link className="btn sm" href={`/admin/p2h/f/${r.id}`}>Form</Link>{' '}
                      <Link className="btn sm" href={`/admin/p2h/ubah?id=${r.id}`}>Ubah</Link>{' '}
                      <P2hDeleteButton id={r.id} label={`${r.kode} ${fmtDate(r.tgl)}`} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <div className="card empty"><p className="muted">Tidak ada P2H pada bulan ini.</p></div>}
    </>
  );
}
