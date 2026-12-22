import { db } from '@/lib/db';
import { SLUG_RE } from '@/lib/validate';
import { MONTHS, fmtDate, jakartaToday } from '@/lib/format';
import { monthlyMap } from '@/lib/history';
import { FormTop } from '@/components/m/MFormBits';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Riwayat inspeksi' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Riwayat inspeksi satu aset: status per bulan dan daftar inspeksi. Terbuka tanpa login seperti form inspeksi.
export default async function Page({ searchParams }) {
  const slug = one(searchParams.a);
  const year = Number(jakartaToday().slice(0, 4));
  let a = null;
  let rows = [];
  let months = Array(12).fill(0);
  if (SLUG_RE.test(slug)) {
    const sql = db();
    a = (await sql`SELECT id, slug, kode_aset, kategori, jenis, detail_jenis, lokasi, distrik, periode, last_inspection::text AS last, last_inspection::text AS last_inspection, has_finding
                     FROM assets WHERE slug = ${slug}`)[0] || null;
    if (a) {
      const [r, mm] = await Promise.all([
        sql`SELECT id, inspected_on::text AS d, inspector_name, result, items FROM inspections
             WHERE asset_id = ${a.id} AND kind = 'inspeksi' ORDER BY inspected_on DESC, id DESC LIMIT 40`,
        monthlyMap([a], year),
      ]);
      rows = r;
      months = mm[a.id] || months;
      // Tanggal dari data aset (impor Excel atau edit admin) ikut ditampilkan, sama seperti di komputer.
      const ld = a.last ? String(a.last).slice(0, 10) : '';
      if (ld && !rows.some((x) => x.d === ld)) {
        rows = [...rows, { id: 'data', d: ld, inspector_name: 'Dari data aset', result: a.has_finding ? 'temuan' : 'ok', items: [], imported: true }]
          .sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : 0));
      }
    }
  }
  if (!a) {
    return (
      <div className="mb mbf"><FormTop fallback="/m/inspeksi" />
        <div className="mbf-body"><p className="mb-empty">Aset tidak ditemukan. Buka lewat QR aset.</p></div>
      </div>
    );
  }
  const nowM = Number(jakartaToday().slice(5, 7)) - 1;
  return (
    <div className="mb mbf">
      <FormTop fallback={`/i/${a.slug}`} />
      <div className="mbf-body">
        <header className="mbf-hero">
          <p className="mbf-kode"><span>Riwayat inspeksi</span><b>{a.kode_aset || a.kategori}</b></p>
          <h1>{a.detail_jenis || a.jenis}</h1>
          <p className="mbf-loc">{[a.lokasi, a.distrik, a.periode].filter(Boolean).join(' · ') || 'Lokasi belum diisi'}</p>
          <a href={`/i/${a.slug}`} className="mb-btn block">Isi inspeksi aset ini</a>
        </header>

        <section className="mbf-card">
          <h2 className="mbf-h">Status per bulan {year}</h2>
          <ol className="mbf-months">
            {MONTHS.map((mn, i) => {
              const v = months[i];
              const fut = i > nowM;
              const c = v === 2 ? 'tem' : v === 1 ? 'ok' : fut ? 'fut' : 'no';
              return <li key={mn} className={`m-${c}`}><span>{mn}</span><b>{v === 2 ? '!' : v === 1 ? '✓' : fut ? '·' : '–'}</b></li>;
            })}
          </ol>
          <p className="mb-note">Inspeksi terakhir: {a.last ? fmtDate(a.last) : 'belum ada'}.</p>
        </section>

        <h2 className="mbf-h2" style={{ padding: '4px 4px 0' }}>Daftar inspeksi</h2>
        {rows.length === 0 && <p className="mb-empty">Belum ada inspeksi tercatat.</p>}
        {rows.map((r) => {
          const tem = (Array.isArray(r.items) ? r.items : []).filter((x) => x.r === 'tem').length;
          return (
            <article key={r.id} className={`mbh-row ${r.result === 'temuan' ? 'warnrow' : ''}`}>
              <div className="mbh-date"><b>{Number(r.d.slice(8, 10))}</b><span>{MONTHS[Number(r.d.slice(5, 7)) - 1]} {r.d.slice(2, 4)}</span></div>
              <div className="mbh-main">
                <b>{r.inspector_name || 'Pemeriksa'}</b>
                <small>{fmtDate(r.d)}{tem ? ` · ${tem} poin temuan` : ''}</small>
                <span className={`mbh-chip ${r.result === 'temuan' ? 'warn' : 'ok'}`}>{r.imported ? (r.result === 'temuan' ? 'Data: ada temuan' : 'Data: sesuai') : (r.result === 'temuan' ? 'Ada temuan' : 'Sesuai')}</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
