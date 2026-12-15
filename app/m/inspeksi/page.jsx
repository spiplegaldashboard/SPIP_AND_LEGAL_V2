import Link from 'next/link';
import MHead from '@/components/m/MHead';
import { db } from '@/lib/db';
import { publicTemplatesAsync, templateForAsset } from '@/lib/checklistStore';
import { SLUG_RE } from '@/lib/validate';

export const metadata = { title: 'Inspeksi' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

function Items({ items, refText }) {
  return (
    <section className="mb-card">
      <h2 className="mb-h">Item yang diinspeksi <small>{items.length} poin</small></h2>
      <ol className="mb-check num">
        {items.map((t, i) => <li key={i}><span className="mb-no">{i + 1}</span><span>{t}</span></li>)}
      </ol>
      {refText ? <p className="mb-note">Acuan: {refText}</p> : null}
    </section>
  );
}

// Inspeksi: cari aset atau pilih jenis, lihat item yang harus diperiksa, lalu mulai inspeksi.
export default async function Page({ searchParams }) {
  const a = one(searchParams.a);
  const t = one(searchParams.t);
  const q = one(searchParams.q).trim().slice(0, 40);

  if (a && SLUG_RE.test(a)) {
    let asset = null; let tpl = null;
    try {
      asset = (await db().query('SELECT id, slug, distrik, kategori, jenis, detail_jenis, lokasi, kode_aset, is_active FROM assets WHERE slug = $1', [a]))[0] || null;
      tpl = asset ? await templateForAsset(asset) : null;
    } catch { asset = null; }
    if (!asset || !tpl) return (<><MHead title="Inspeksi" back="/m/inspeksi" /><p className="mb-empty">Aset tidak ditemukan.</p></>);
    return (
      <>
        <MHead title={asset.detail_jenis || asset.jenis} sub={`${asset.kategori} · ${asset.lokasi || asset.distrik}${asset.kode_aset ? ` · ${asset.kode_aset}` : ''}`} back="/m/inspeksi" />
        <Items items={tpl.q} refText={tpl.ref} />
        <Link href={`/i/${asset.slug}`} className="mb-btn block sticky">Mulai inspeksi</Link>
      </>
    );
  }

  let tpls = [];
  try { tpls = await publicTemplatesAsync(); } catch { tpls = []; }
  if (t) {
    const tpl = tpls.find((x) => x.key === t);
    if (tpl) return (<><MHead title={tpl.name} sub="Checklist inspeksi" back="/m/inspeksi" /><Items items={tpl.items} refText={tpl.ref} /></>);
  }

  let found = null;
  if (q) {
    const params = []; const cond = ['is_active'];
    q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4).forEach((w) => { params.push(`%${w}%`); cond.push(`lower(coalesce(kode_aset,'') || ' ' || coalesce(lokasi,'') || ' ' || coalesce(jenis,'') || ' ' || coalesce(detail_jenis,'')) LIKE $${params.length}`); });
    try { found = await db().query(`SELECT slug, kategori, jenis, detail_jenis, lokasi, kode_aset FROM assets WHERE ${cond.join(' AND ')} ORDER BY kategori, jenis LIMIT 30`, params); } catch { found = []; }
  }
  return (
    <>
      <MHead title="Inspeksi" sub="Item yang mau diinspeksi" />
      <form method="get" className="mb-search solo"><input type="search" name="q" defaultValue={q} placeholder="Cari aset (kode, lokasi, jenis)" aria-label="Cari aset" /></form>
      <p className="mb-note">Punya QR aset? Scan dengan kamera HP, halaman inspeksi akan terbuka langsung.</p>
      {found && (
        <section className="mb-card">
          <h2 className="mb-h">Hasil pencarian <small>{found.length} aset</small></h2>
          {found.length === 0 && <p className="mb-empty">Aset tidak ditemukan.</p>}
          <div className="mb-links">
            {found.map((x) => <Link key={x.slug} href={`/m/inspeksi?a=${x.slug}`}><b>{x.detail_jenis || x.jenis}</b><small>{x.kategori} · {x.lokasi || '–'}{x.kode_aset ? ` · ${x.kode_aset}` : ''}</small></Link>)}
          </div>
        </section>
      )}
      <section className="mb-card">
        <h2 className="mb-h">Daftar checklist <small>{tpls.length} jenis</small></h2>
        <div className="mb-links">
          {tpls.map((x) => <Link key={x.key} href={`/m/inspeksi?t=${x.key}`}><b>{x.name}</b><small>{x.items.length} poin</small></Link>)}
        </div>
      </section>
    </>
  );
}
