import TabDrop from '@/components/TabDrop';
import Link from 'next/link';
import { baseUrl } from '@/lib/url';
import { db } from '@/lib/db';
import { isUnlocked } from '@/lib/guard';
import { fmtDate, jakartaToday } from '@/lib/format';
import LiftingDelete from '@/components/LiftingDelete';
import CopyButton from '@/components/CopyButton';
import AutoFilter from '@/components/AutoFilter';
import { CAT_LABEL, HASIL_LABEL, INSIDEN_LABEL, fmtPct, LIFT_REF, isApproved } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Lifting Plan dan Lifting Report' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Daftar Lifting Plan / Lifting Report mobile crane. Cetak untuk semua admin; ubah dan hapus perlu kata sandi edit.
export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const t = one(sp.t) === 'report' ? 'report' : 'plan';
  const today = jakartaToday();
  const bln = /^\d{4}-(0[1-9]|1[0-2])$/.test(one(sp.bln)) ? one(sp.bln) : '';
  const q = one(sp.q).trim().toLowerCase();
  const unlocked = await isUnlocked();
  const params = [t];
  let cond = '';
  if (bln) { params.push(`${bln}-01`); cond += ` AND tanggal >= $${params.length}::date AND tanggal < ($${params.length}::date + interval '1 month')`; }
  if (q) { params.push(`%${q}%`); cond += ` AND lower(no_dok || ' ' || (data->>'pekerjaan') || ' ' || coalesce(data->'crane'->>'unit', data->>'crane_unit', '')) LIKE $${params.length}`; }
  let rows = [];
  let err = false;
  try {
    rows = await db().query(`SELECT id, no_dok, tanggal::text AS tgl, data FROM lifting_doc WHERE tipe = $1 ${cond} ORDER BY tanggal DESC, id DESC LIMIT 200`, params);
  } catch { err = true; }
  return (
    <>
      <TabDrop label="Lifting" items={[{ href: '/admin/lifting?t=plan', label: 'Lifting Plan', on: t === 'plan' }, { href: '/admin/lifting?t=report', label: 'Lifting Report', on: t === 'report' }]} />
      <div className="page-h row spread noprint">
        <h1>{t === 'plan' ? 'Lifting Plan' : 'Lifting Report'} mobile crane</h1>
        <Link className="btn primary" href={`/admin/lifting/form?t=${t}`}>+ Buat {t === 'plan' ? 'Lifting Plan' : 'Lifting Report'}</Link>
      </div>
      <p className="muted small">{LIFT_REF}</p>
      <p className="muted small noprint">Link form Lifting Plan tersendiri untuk diisi dari HP tanpa login: <b>{`${baseUrl()}/lp`}</b> <CopyButton text={`${baseUrl()}/lp`} label="Salin link" /></p>
      {err && <div className="card empty"><p className="muted">Tabel lifting belum siap. Muat ulang setelah aplikasi dijalankan ulang, atau jalankan db/migrations/014-lifting.sql.</p></div>}
      <form className="card filters noprint" method="get" action="/admin/lifting">
        <input type="hidden" name="t" value={t} />
        <div className="filter-grid">
          <label className="field"><span>Bulan</span><input type="month" name="bln" defaultValue={bln} max={today.slice(0, 7)} /></label>
          <label className="field"><span>Cari</span><input type="search" name="q" defaultValue={one(sp.q)} placeholder="no. dokumen, pekerjaan, unit crane…" /></label>
        </div>
        <AutoFilter />
        <noscript><button className="btn primary">Terapkan</button></noscript>
      </form>
      {!unlocked && <p className="muted small noprint">Mengubah atau menghapus dokumen memerlukan kata sandi edit (buka kunci di menu Data &amp; Excel).</p>}
      {rows.length ? (
        <div className="tscroll">
          <table className="gt-fit">
            <thead>
              {t === 'plan'
                ? <tr><th className="l">No. dokumen</th><th className="l">Tanggal</th><th className="l">Pekerjaan</th><th className="l">Crane</th><th>Beban (kg)</th><th>Pemakaian kapasitas</th><th>Kategori</th><th>Approval</th><th>Aksi</th></tr>
                : <tr><th className="l">No. dokumen</th><th className="l">Tanggal</th><th className="l">Pekerjaan</th><th className="l">Crane</th><th>Hasil</th><th>Kejadian</th><th>Approval</th><th>Aksi</th></tr>}
            </thead>
            <tbody>
              {rows.map((r) => {
                const d = r.data || {};
                const c = d.calc || {};
                return (
                  <tr key={r.id}>
                    <td className="l nowrap"><b>{r.no_dok}</b></td>
                    <td className="l nowrap">{fmtDate(r.tgl)}</td>
                    <td className="l">{d.pekerjaan}</td>
                    <td className="l nowrap">{t === 'plan' ? (d.crane || {}).unit : d.crane_unit}</td>
                    {t === 'plan'
                      ? <><td>{(d.beban || {}).berat_kg}</td><td>{fmtPct(c.util)}</td><td><span className={`pill ${c.cat === 'kritis' ? 'warn' : 'ok'}`}>{CAT_LABEL[c.cat] || '–'}</span></td></>
                      : <><td>{HASIL_LABEL[d.hasil] || '–'}</td><td><span className={`pill ${d.insiden === 'tidak' ? 'ok' : 'bad'}`}>{INSIDEN_LABEL[d.insiden] || '–'}</span></td></>}
                    <td><span className={`pill ${isApproved(d) ? 'ok' : 'bad'}`}>{isApproved(d) ? 'Disetujui' : 'Belum disetujui'}</span></td>
                    <td className="nowrap">
                      <Link className="btn sm" href={`/admin/lifting/cetak?t=${t}&id=${r.id}`}>Lihat / cetak</Link>
                      {unlocked ? <>{' '}<Link className="btn sm" href={`/admin/lifting/form?t=${t}&id=${r.id}`}>Ubah</Link>{' '}<LiftingDelete id={Number(r.id)} label={r.no_dok} /></> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : !err && <div className="card empty"><p className="muted">Belum ada {t === 'plan' ? 'Lifting Plan' : 'Lifting Report'}. Klik tombol Buat di atas.</p></div>}
    </>
  );
}
