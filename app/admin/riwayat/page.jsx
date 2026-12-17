import Link from 'next/link';
import FilterForm from '@/components/FilterForm';
import KatBadge from '@/components/KatBadge';
import { db } from '@/lib/db';
import { filterOptions } from '@/lib/stats';
import { monthlyMap, inspectionDates } from '@/lib/history';
import { jakartaToday, fmtDate, fmt } from '@/lib/format';
import { FREQ_TABS, FREQ_EXPR, FREQ_NAME, freqCols, windowStart } from '@/lib/freq';
import { qs } from '@/lib/qs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Riwayat inspeksi' };

const PAGE = 50;
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

const SYM = { no: ['–', 'no'], ok: ['✓', 'ok'], tem: ['!', 'tem'] };
const TILE = { total: 'var(--c-plan)', sudah: '#0d9488', belum: '#dc2626', tem: '#f59e0b' };

// Riwayat inspeksi SPIP dipisah per frekuensi (harian, mingguan, bulanan, 3 bulanan, semester/tahunan), tampilan seperti papan P2H.
export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const today = jakartaToday();
  const thisYear = Number(today.slice(0, 4));
  const f = { d: one(sp.d), p: one(sp.p), k: one(sp.k), j: one(sp.j) };
  const q = one(sp.q).trim();
  const yr = parseInt(one(sp.y), 10);
  const year = yr >= 2000 && yr <= thisYear + 1 ? yr : thisYear;
  const fr = FREQ_TABS.some((t) => t[0] === one(sp.fr)) ? one(sp.fr) : 'm';
  const bln = /^\d{4}-(0[1-9]|1[0-2])$/.test(one(sp.bln)) ? one(sp.bln) : today.slice(0, 7);
  const page = Math.max(1, parseInt(one(sp.page), 10) || 1);
  const perMonth = fr === 'h' || fr === 'w';
  const gridYear = perMonth ? Number(bln.slice(0, 4)) : year;

  const conds = ['a.is_active'];
  const params = [];
  const add = (sql, v) => {
    params.push(v);
    conds.push(sql.replace('?', `$${params.length}`));
  };
  if (f.d) add('a.distrik = ?', f.d);
  if (f.p) add('a.dept = ?', f.p);
  if (f.k) add('a.kategori = ?', f.k);
  if (f.j) add('a.jenis = ?', f.j);
  q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)
    .forEach((t) => add("lower(a.kode_aset || ' ' || a.jenis || ' ' || a.detail_jenis || ' ' || a.lokasi) LIKE ?", `%${t}%`));
  const baseWhere = `WHERE ${conds.join(' AND ')}`;
  const frParams = [...params, fr];
  const where = `${baseWhere} AND ${FREQ_EXPR} = $${frParams.length}`;
  const wStart = windowStart(fr, today);
  const kpiParams = [...frParams, wStart];

  const sql = db();
  const [options, counts, kpiRows, rows] = await Promise.all([
    filterOptions(),
    sql.query(`SELECT ${FREQ_EXPR} AS fr, COUNT(*)::int AS n FROM assets a ${baseWhere} GROUP BY 1`, params),
    sql.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE done)::int AS sudah,
              COUNT(*) FILTER (WHERE tem)::int AS tem
         FROM (SELECT (a.last_inspection >= $${kpiParams.length}::date
                       OR EXISTS (SELECT 1 FROM inspections i WHERE i.asset_id = a.id AND i.kind = 'inspeksi' AND i.inspected_on >= $${kpiParams.length}::date)) AS done,
                      (EXISTS (SELECT 1 FROM inspections i WHERE i.asset_id = a.id AND i.kind = 'inspeksi' AND i.result = 'temuan' AND i.inspected_on >= $${kpiParams.length}::date)
                       OR (a.has_finding AND a.last_inspection >= $${kpiParams.length}::date)) AS tem
                 FROM assets a ${where}) x`,
      kpiParams
    ),
    sql.query(
      `SELECT a.id, a.slug, a.kode_aset, a.kategori, a.jenis, a.detail_jenis, a.lokasi, a.periode,
              a.last_inspection::text AS last_inspection, a.has_finding
         FROM assets a ${where}
        ORDER BY a.kategori, a.jenis, a.detail_jenis, a.kode_aset, a.lokasi
        LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`,
      frParams
    ),
  ]);
  const cnt = Object.fromEntries(counts.map((c) => [c.fr, c.n]));
  const kpi = kpiRows[0] || { total: 0, sudah: 0, tem: 0 };
  const total = kpi.total;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const dates = await inspectionDates(rows, gridYear);
  const cols = freqCols(fr, gridYear, bln);
  const keep = { ...f, q, y: year, fr, bln };
  const tiles = [
    ['Unit terdaftar', total, `frekuensi ${FREQ_TABS.find((t) => t[0] === fr)[1].toLowerCase()}`, TILE.total],
    [`Sudah ${FREQ_NAME[fr]}`, kpi.sudah, total ? `${((kpi.sudah / total) * 100).toFixed(1).replace('.', ',')}% dari unit` : '0%', TILE.sudah],
    [`Belum ${FREQ_NAME[fr]}`, Math.max(total - kpi.sudah, 0), 'perlu diinspeksi', TILE.belum],
    ['Ada temuan', kpi.tem, `pada periode ${FREQ_NAME[fr]}`, TILE.tem],
  ];

  return (
    <>
      <nav className="p2h-tabs noprint" aria-label="Frekuensi inspeksi">
        {FREQ_TABS.map(([k, label]) => (
          <Link key={k} href={`/admin/riwayat${qs({ ...keep, fr: k, page: '' })}`} className={fr === k ? 'on' : ''} aria-current={fr === k ? 'page' : undefined}>
            {label} <span className="muted small">({fmt(cnt[k] || 0)})</span>
          </Link>
        ))}
      </nav>

      <FilterForm f={f} options={options} action="/admin/riwayat" period={false}>
        <input type="hidden" name="fr" value={fr} />
        <label className="field">
          <span>Cari</span>
          <input type="search" name="q" defaultValue={q} placeholder="kode unit, jenis, detail, lokasi…" />
        </label>
        {perMonth ? (
          <label className="field"><span>Bulan</span><input type="month" name="bln" defaultValue={bln} max={today.slice(0, 7)} /></label>
        ) : (
          <label className="field">
            <span>Tahun</span>
            <select name="y" defaultValue={String(year)}>
              {[thisYear, thisYear - 1, thisYear - 2].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        )}
      </FilterForm>

      <div className="kpis">
        {tiles.map(([l, v, s, c]) => (
          <div key={l} className="tile" style={{ '--tc': c }}>
            <div className="tile-l">{l}</div>
            <div className="tile-v">{fmt(v)}</div>
            <div className="tile-s">{s}</div>
          </div>
        ))}
      </div>

      <p className="muted small rw-legend">
        {fr === 'h' ? <><span className="rw-cell ok">✓</span> sudah diinspeksi <span className="rw-cell tem">!</span> ada temuan </> : <><span className="rw-cell ok dt">10/12</span> tanggal inspeksi (terakhir pada periode itu) <span className="rw-cell tem dt">10/12</span> ada temuan </>}
        <span className="rw-cell no">–</span> belum diinspeksi <span className="rw-cell fut">·</span> belum waktunya
      </p>

      <div className="tscroll">
        <table className="rw-table">
          <thead>
            <tr>
              <th className="l">Kode unit</th>
              <th className="l">Item</th>
              <th className="l">Lokasi</th>
              {cols.map((c) => <th key={c.label + c.from} className="c">{c.label}{c.sub ? <><br /><span className="muted small">{c.sub}</span></> : null}</th>)}
              <th>Terisi</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const ds = dates[r.id];
              let n = 0;
              let due = 0;
              const cells = cols.map((c) => {
                const inr = ds.filter((x) => x.d >= c.from && x.d <= c.to);
                const future = c.from > today;
                if (!future) due += 1;
                if (inr.length) {
                  n += 1;
                  const tem = inr.some((x) => x.tem);
                  const latest = inr[0].d;
                  return { key: c.from, cls: `${tem ? 'tem' : 'ok'}${fr === 'h' ? '' : ' dt'}`, sym: fr === 'h' ? (tem ? '!' : '✓') : fmtDate(latest).slice(0, 5), title: `${c.label}: ${inr.map((x) => fmtDate(x.d)).join(', ')}` };
                }
                return future ? { key: c.from, cls: 'fut', sym: '·', title: 'Belum waktunya' } : { key: c.from, cls: 'no', sym: '–', title: `${c.label}: belum diinspeksi` };
              });
              return (
                <tr key={r.slug}>
                  <td className="l nowrap"><strong>{r.kode_aset || <span className="muted">–</span>}</strong></td>
                  <td className="l"><KatBadge kategori={r.kategori} /> <span className="cellname">{r.detail_jenis || r.jenis}</span></td>
                  <td className="l">{r.lokasi}</td>
                  {cells.map((c) => <td key={c.key} className="c"><span className={`rw-cell ${c.cls}`} title={c.title}>{c.sym}</span></td>)}
                  <td>{n}/{due}</td>
                  <td><Link className="btn sm" href={`/admin/riwayat/${r.slug}`}>Detail</Link></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td className="l muted" colSpan={cols.length + 5} style={{ padding: 18 }}>Tidak ada unit dengan frekuensi ini pada filter yang dipilih. Frekuensi dibaca dari kolom Periode aset (Daily, Weekly, Monthly, Every 3 Months, dst.).</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="pager">
        {page > 1 ? <Link className="btn" href={`/admin/riwayat${qs({ ...keep, page: page - 1 })}`}>Sebelumnya</Link> : <span />}
        <span className="muted small">Halaman {page} dari {pages}</span>
        {page < pages ? <Link className="btn" href={`/admin/riwayat${qs({ ...keep, page: page + 1 })}`}>Berikutnya</Link> : <span />}
      </div>
    </>
  );
}
