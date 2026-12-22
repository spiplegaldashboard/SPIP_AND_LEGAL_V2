import { FREQ_EXPR, FREQ_NAME, doneSql } from '@/lib/freq';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import MHead from '@/components/m/MHead';
import { db } from '@/lib/db';
import { jakartaToday } from '@/lib/format';
import { SLUG_RE } from '@/lib/validate';

export const metadata = { title: 'Inspeksi' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Inspeksi: pilih kategori atau cari aset, lalu langsung isi form inspeksi.
export default async function Page({ searchParams }) {
  const a = one(searchParams.a);
  const q = one(searchParams.q).trim().slice(0, 40);

  if (a && SLUG_RE.test(a)) {
    let asset = null;
    try { asset = (await db().query('SELECT slug FROM assets WHERE slug = $1', [a]))[0] || null; } catch { asset = null; }
    if (asset) redirect(`/i/${asset.slug}`);
    return (<><MHead title="Inspeksi" back="/m/inspeksi" /><p className="mb-empty">Aset tidak ditemukan.</p></>);
  }

  const k = one(searchParams.k).trim().slice(0, 40);
  const today = jakartaToday();
  let cats = null;
  let list = null;
  if (q || k) {
    const params = [today]; const cond = ['a.is_active'];
    if (k) { params.push(k); cond.push(`a.kategori = $${params.length}`); }
    q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4).forEach((w) => { params.push(`%${w}%`); cond.push(`lower(coalesce(a.kode_aset,'') || ' ' || coalesce(a.lokasi,'') || ' ' || coalesce(a.jenis,'') || ' ' || coalesce(a.detail_jenis,'')) LIKE $${params.length}`); });
    try { list = await db().query(`SELECT a.slug, a.kategori, a.jenis, a.detail_jenis, a.lokasi, a.kode_aset, a.last_inspection::text AS last, ${FREQ_EXPR} AS fr, ${doneSql('$1')} AS done FROM assets a WHERE ${cond.join(' AND ')} ORDER BY a.kategori, a.jenis, a.kode_aset LIMIT 80`, params); } catch { list = []; }
  } else {
    try { cats = await db().query(`SELECT a.kategori, count(*)::int AS n, count(*) FILTER (WHERE ${doneSql('$1')})::int AS done FROM assets a WHERE a.is_active GROUP BY a.kategori ORDER BY a.kategori`, [today]); } catch { cats = []; }
  }
  return (
    <>
      <MHead title="Inspeksi" sub={k ? k : 'Pilih aset yang mau diinspeksi'} back={k || q ? '/m/inspeksi' : '/m'} />
      <form method="get" className="mb-search solo">
        {k ? <input type="hidden" name="k" value={k} /> : null}
        <input type="search" name="q" defaultValue={q} placeholder="Cari aset (kode, lokasi, jenis)" aria-label="Cari aset" />
      </form>
      {list && (
        <section className="mb-card">
          <h2 className="mb-h">{k || 'Hasil pencarian'} <small>{list.length} aset</small></h2>
          {list.length === 0 && <p className="mb-empty">Aset tidak ditemukan.</p>}
          <div className="mb-links">
            {list.map((x) => {
              const done = !!x.done;
              return (
                <Link key={x.slug} href={`/i/${x.slug}`}>
                  <b>{x.detail_jenis || x.jenis}</b>
                  <small>{x.lokasi || '–'}{x.kode_aset ? ` · ${x.kode_aset}` : ''} · <span className={done ? 'mb-ok' : 'mb-todo'}>{done ? `sudah ${FREQ_NAME[x.fr] || 'bulan ini'}` : `belum ${FREQ_NAME[x.fr] || 'bulan ini'}`}</span></small>
                </Link>
              );
            })}
          </div>
        </section>
      )}
      {cats && (
        <section className="mb-card">
          <h2 className="mb-h">Kategori aset <small>ketuk untuk memilih</small></h2>
          {cats.length === 0 && <p className="mb-empty">Belum ada aset.</p>}
          <div className="mb-links">
            {cats.map((c) => (
              <Link key={c.kategori} href={`/m/inspeksi?k=${encodeURIComponent(c.kategori)}`}>
                <b>{c.kategori}</b><small>{c.n} aset · {c.done} sudah diinspeksi pada periodenya</small>
              </Link>
            ))}
          </div>
        </section>
      )}
      <p className="mb-note">Punya QR aset? Scan dengan kamera HP, form inspeksi langsung terbuka.</p>
    </>
  );
}
