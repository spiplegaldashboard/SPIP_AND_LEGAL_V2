import Link from 'next/link';
import MHead from '@/components/m/MHead';
import { db } from '@/lib/db';
import { p2hTemplate } from '@/lib/p2hTemplates';
import { tplName, termCond } from '@/lib/p2h';
import { SLUG_RE } from '@/lib/validate';

export const metadata = { title: 'P2H' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// P2H: pilih unit, lihat checklist, lalu isi P2H.
export default async function Page({ searchParams }) {
  const slug = one(searchParams.u);
  if (slug && SLUG_RE.test(slug)) {
    let unit = null;
    try { unit = (await db().query('SELECT slug, kode, tpl_key, lokasi, keterangan, is_active FROM p2h_unit WHERE slug = $1', [slug]))[0] || null; } catch { unit = null; }
    const tpl = unit ? p2hTemplate(unit.tpl_key) : null;
    if (!unit || !tpl) return (<><MHead title="P2H" back="/m/p2h" /><p className="mb-empty">Unit tidak ditemukan.</p></>);
    const groups = [];
    tpl.items.forEach((it) => {
      let g = groups.find((x) => x.g === it.g);
      if (!g) { g = { g: it.g, rows: [] }; groups.push(g); }
      g.rows.push(it);
    });
    return (
      <>
        <MHead title={unit.kode} sub={`${tplName(unit.tpl_key)}${unit.lokasi ? ` · ${unit.lokasi}` : ''}`} back="/m/p2h" />
        <p className="mb-note">{tpl.items.length} poin checklist · tanda <b className="mb-crit">KRITIS</b> bila rusak unit tidak layak operasi.</p>
        {groups.map((g) => (
          <section key={g.g} className="mb-card">
            <h2 className="mb-h">{g.g}</h2>
            <ol className="mb-check">
              {g.rows.map((it, i) => (
                <li key={i}><span className="mb-box" aria-hidden="true" /><span>{it.t}{it.k ? <b className="mb-crit">KRITIS</b> : null}</span></li>
              ))}
            </ol>
          </section>
        ))}
        {unit.is_active
          ? <Link href={`/p2h/${unit.slug}`} className="mb-btn block sticky">Isi P2H sekarang</Link>
          : <p className="mb-empty">Unit ini nonaktif.</p>}
      </>
    );
  }

  const q = one(searchParams.q).trim().slice(0, 40);
  const params = [];
  const cond = ['u.is_active'];
  q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4).forEach((t) => cond.push(termCond(params, t, "u.kode || ' ' || u.lokasi || ' ' || u.keterangan")));
  let units = null;
  try { units = await db().query(`SELECT u.slug, u.kode, u.tpl_key, u.lokasi FROM p2h_unit u WHERE ${cond.join(' AND ')} ORDER BY u.tpl_key, u.kode LIMIT 80`, params); } catch { units = null; }
  const groups = new Map();
  (units || []).forEach((u) => { const a = groups.get(u.tpl_key) || []; a.push(u); groups.set(u.tpl_key, a); });
  return (
    <>
      <MHead title="P2H" sub="Pemeriksaan dan perawatan harian" />
      <form method="get" className="mb-search solo"><input type="search" name="q" defaultValue={q} placeholder="Cari kode unit atau lokasi" aria-label="Cari unit" /></form>
      <Link href="/p2h" className="mb-btn ghost block">Scan QR unit</Link>
      {!units && <p className="mb-empty">Data belum bisa dimuat.</p>}
      {units && units.length === 0 && <p className="mb-empty">Unit tidak ditemukan.</p>}
      {[...groups.entries()].map(([k, arr]) => (
        <section key={k} className="mb-card">
          <h2 className="mb-h">{tplName(k)} <small>{arr.length} unit</small></h2>
          <div className="mb-pills">
            {arr.map((u) => <Link key={u.slug} href={`/m/p2h?u=${u.slug}`} className="mb-pill"><b>{u.kode}</b>{u.lokasi ? <small>{u.lokasi}</small> : null}</Link>)}
          </div>
        </section>
      ))}
    </>
  );
}
