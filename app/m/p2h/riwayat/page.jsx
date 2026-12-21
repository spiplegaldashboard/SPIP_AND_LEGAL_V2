import Link from 'next/link';
import MHead from '@/components/m/MHead';
import MRing from '@/components/m/MRing';
import { Chip } from '@/components/m/MList';
import { db } from '@/lib/db';
import { fmtDate, jakartaToday } from '@/lib/format';
import { tplName, termCond } from '@/lib/p2h';
import { P2H_STATUS, p2hShown } from '@/lib/p2hTemplates';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Riwayat P2H' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Riwayat P2H di aplikasi HP: P2H terbaru semua unit, ringkasan bulan ini, dan pilihan unit untuk kalender 1 bulan.
export default async function Page({ searchParams }) {
  const q = one(searchParams.q).trim().slice(0, 40);
  const bln = jakartaToday().slice(0, 7);
  const params = [];
  const cond = ['u.is_active'];
  q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4).forEach((t) => cond.push(termCond(params, t, "u.kode || ' ' || u.lokasi || ' ' || u.keterangan")));
  let units = null; let recent = []; let sum = { layak: 0, catatan: 0, tidak_layak: 0 };
  try {
    units = await db().query(`SELECT u.slug, u.kode, u.tpl_key, u.lokasi FROM p2h_unit u WHERE ${cond.join(' AND ')} ORDER BY u.tpl_key, u.kode LIMIT 120`, params);
    if (!q) {
      recent = await db().query(`SELECT l.id, l.tanggal::text AS tgl, l.shift, l.nama, l.status, (l.appr_at IS NOT NULL) AS appr, u.slug, u.kode, u.tpl_key,
        to_char(l.created_at AT TIME ZONE 'Asia/Jakarta', 'HH24:MI') AS jam
        FROM p2h_log l JOIN p2h_unit u ON u.id = l.unit_id ORDER BY l.tanggal DESC, l.created_at DESC LIMIT 15`);
      const rows = await db().query(`SELECT status, count(*)::int AS n FROM p2h_log WHERE to_char(tanggal, 'YYYY-MM') = $1 GROUP BY status`, [bln]);
      rows.forEach((r) => { if (sum[r.status] !== undefined) sum[r.status] = r.n; });
    }
  } catch { units = null; }
  const groups = new Map();
  (units || []).forEach((u) => { const a = groups.get(u.tpl_key) || []; a.push(u); groups.set(u.tpl_key, a); });
  const tot = sum.layak + sum.catatan + sum.tidak_layak;
  return (
    <>
      <MHead title="Riwayat P2H" sub="Kalender 1 bulan dan daftar P2H tiap unit" back="/m/p2h" />
      <form method="get" className="mb-search solo"><input type="search" name="q" defaultValue={q} placeholder="Cari kode unit atau lokasi" aria-label="Cari unit" /></form>
      {!q && tot > 0 && (
        <section className="mb-card">
          <h2 className="mb-h">Bulan ini <small>{tot} P2H</small></h2>
          <div className="mr-wrap">
            <MRing size={112} stroke={13} segs={[{ n: sum.layak, color: '#4ade80' }, { n: sum.catatan, color: '#fbbf24' }, { n: sum.tidak_layak, color: '#f87171' }]} label="Hasil P2H bulan ini">
              <b className="mr-v">{tot}</b><span className="mr-s">P2H</span>
            </MRing>
            <div className="mr-tbl">
              <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#4ade80' }} />Layak</span><b>{sum.layak}</b></div>
              <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#fbbf24' }} />Catatan</span><b>{sum.catatan}</b></div>
              <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#f87171' }} />Tidak layak</span><b>{sum.tidak_layak}</b></div>
            </div>
          </div>
        </section>
      )}
      {!q && recent.length > 0 && (
        <>
          <h2 className="mb-h" style={{ padding: '4px 4px 0' }}>P2H terbaru</h2>
          <div className="mb-list">
            {recent.map((r) => {
              const m = p2hShown(r.status, r.appr);
              return (
                <Link key={r.id} href={`/p2h/riwayat?u=${r.slug}&bln=${r.tgl.slice(0, 7)}`} className="mb-bid mr-item">
                  <span className={`mr-dotbig ${m.cls}`} aria-hidden="true" />
                  <div className="mr-item-b">
                    <div className="mb-bid-t"><b>{r.kode}</b><small>{fmtDate(r.tgl)} · {r.jam}</small></div>
                    <div className="mb-bid-c"><span className="mb-chip na">{tplName(r.tpl_key)}</span><span className="mb-chip na">{r.shift}</span><Chip k={m.cls === 'ok' ? 'ok' : m.cls === 'warn' || m.cls === 'wait' ? 'soon' : 'exp'}>{m.label}</Chip></div>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
      <h2 className="mb-h" style={{ padding: '4px 4px 0' }}>Pilih unit</h2>
      {!units && <p className="mb-empty">Data belum bisa dimuat.</p>}
      {units && units.length === 0 && <p className="mb-empty">Unit tidak ditemukan.</p>}
      {[...groups.entries()].map(([k, arr]) => (
        <section key={k} className="mb-card">
          <h2 className="mb-h">{tplName(k)} <small>{arr.length} unit</small></h2>
          <div className="mb-pills">
            {arr.map((u) => <Link key={u.slug} href={`/p2h/riwayat?u=${u.slug}`} className="mb-pill"><b>{u.kode}</b>{u.lokasi ? <small>{u.lokasi}</small> : null}</Link>)}
          </div>
        </section>
      ))}
    </>
  );
}
