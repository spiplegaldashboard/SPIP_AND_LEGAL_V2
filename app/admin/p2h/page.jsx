import Link from 'next/link';
import AutoFilter from '@/components/AutoFilter';
import P2hTabs from '@/components/P2hTabs';
import { jakartaToday, fmtDate } from '@/lib/format';
import { loadBoard, loadHistory, loadMonthGrid, p2hParams, tplName } from '@/lib/p2h';
import MonthGrid from '@/components/P2hMonthGrid';
import PrintHead from '@/components/PrintHead';
import { P2H_STATUS, P2H_TEMPLATES, p2hShown } from '@/lib/p2hTemplates';
import { db } from '@/lib/db';
import { qs } from '@/lib/qs';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Hasil P2H' };

// Merah sampai atasan approve. Hasil pemeriksaan tampil kecil di bawahnya.
const pill = (s, appr) => {
  if (s === 'belum') return <span className="pill bad">Belum P2H</span>;
  const m = p2hShown(s, appr);
  return (
    <>
      <span className={`pill ${m.cls}`}>{m.label}</span>
      {!appr ? <><br /><span className="muted small">{P2H_STATUS[s].label}</span></> : null}
    </>
  );
};

export default async function Page({ searchParams }) {
  const p = p2hParams(searchParams || {});
  const today = jakartaToday();
  const day = p.tgl || today;
  let board = { rows: [], kpi: { total: 0, sudah: 0, belum: 0, layak: 0, catatan: 0, tidak: 0, belumAppr: 0 } };
  let hist = [];
  let grid = null;
  const bln = p.bln || today.slice(0, 7);
  let unit = null;
  let setupErr = false;
  try {
    if (p.unit) {
      const [ur, hh] = await Promise.all([db()`SELECT id, slug, kode, tpl_key, lokasi FROM p2h_unit WHERE slug = ${p.unit}`, loadHistory({ unit: p.unit, limit: 1000 })]);
      unit = ur[0] || null;
      hist = hh;
    } else {
      [board, grid] = await Promise.all([
        loadBoard({ tgl: day, j: p.j, h: p.h, q: p.q }),
        loadMonthGrid({ bln, j: p.j, q: p.q }),
      ]);
    }
  } catch (e) {
    setupErr = true;
  }
  const k = board.kpi;
  const patuh = k.total ? Math.round((k.sudah / k.total) * 100) : 0;

  return (
    <>
      <P2hTabs />
      <PrintHead title="REKAP P2H" sub={unit ? `${unit.kode} · ${tplName(unit.tpl_key)}` : `Tanggal ${fmtDate(day)} dan riwayat harian`} />
      {setupErr && <div className="card empty"><p className="muted">Tabel P2H belum siap. Muat ulang halaman ini setelah aplikasi dijalankan ulang, atau jalankan db/migrations/008-p2h.sql.</p></div>}

      {unit ? (
        <>
          <div className="card">
            <div className="row spread">
              <div>
                <h2 style={{ margin: 0 }}>{unit.kode} · {tplName(unit.tpl_key)}</h2>
                <p className="muted small">{unit.lokasi || 'Lokasi belum diisi'} · {hist.length} P2H tercatat</p>
              </div>
              <div className="row">
                <Link className="btn" href="/admin/p2h">Kembali ke papan</Link>
                <Link className="btn" href={`/p2h/${unit.slug}`} target="_blank">Buka form P2H</Link>
              </div>
            </div>
          </div>
          <form className="card filters" method="get" action="/admin/p2h">
            <input type="hidden" name="unit" value={unit.slug} />
            <div className="filter-grid">
              <label className="field"><span>Bulan riwayat</span><input type="month" name="bln" defaultValue={bln} max={today.slice(0, 7)} /></label>
            </div>
            <AutoFilter />
            <noscript><button className="btn primary">Tampilkan</button></noscript>
          </form>
          <UnitMonthTable rows={hist} bln={bln} today={today} unit={unit} />
        </>
      ) : (
        <>
          <form className="card filters" method="get" action="/admin/p2h">
            <div className="filter-grid">
              <label className="field"><span>Tanggal papan status (kosong = hari ini)</span><input type="date" name="tgl" defaultValue={p.tgl} max={today} /></label>
              <label className="field"><span>Jenis alat</span>
                <select name="j" defaultValue={p.j}>
                  <option value="">(Semua)</option>
                  {P2H_TEMPLATES.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
                </select>
              </label>
              <label className="field"><span>Status</span>
                <select name="h" defaultValue={p.h}>
                  <option value="">(Semua)</option>
                  <option value="belum">Belum P2H</option>
                  <option value="layak">Layak operasi</option>
                  <option value="catatan">Layak dengan catatan</option>
                  <option value="tidak_layak">Tidak layak operasi</option>
                  <option value="appr">Belum disetujui atasan</option>
                </select>
              </label>
              <label className="field"><span>Bulan riwayat</span><input type="month" name="bln" defaultValue={bln} max={today.slice(0, 7)} /></label>
              <label className="field"><span>Cari</span><input type="search" name="q" defaultValue={p.q} placeholder="kode unit, lokasi, operator…" /></label>
            </div>
            <AutoFilter />
            <noscript><button className="btn primary">Terapkan</button></noscript>
          </form>

          <section className="kpis kpis5">
            <div className="tile" style={{ '--tc': 'var(--c-plan)' }}><div className="tile-l">Unit terdaftar</div><div className="tile-v">{k.total}</div><div className="tile-s">{fmtDate(day)}</div></div>
            <div className="tile" style={{ '--tc': '#0d9488' }}><div className="tile-l">Sudah P2H</div><div className="tile-v">{k.sudah}<span className="tile-pct">{patuh}%</span></div><div className="tile-s">kepatuhan hari ini</div><div className="fu-meter" aria-hidden="true"><i style={{ width: `${patuh}%` }} /></div></div>
            <div className="tile" style={{ '--tc': 'var(--c-belum)' }}><div className="tile-l">Belum P2H</div><div className="tile-v">{k.belum}</div><div className="tile-s">perlu dihubungi</div></div>
            <div className="tile" style={{ '--tc': '#f59e0b' }}><div className="tile-l">Layak dengan catatan</div><div className="tile-v">{k.catatan}</div><div className="tile-s">ada poin rusak ringan</div></div>
            <div className="tile" style={{ '--tc': '#c62828' }}><div className="tile-l">Tidak layak operasi</div><div className="tile-v">{k.tidak}</div><div className="tile-s">poin kritis rusak</div></div>
            <Link href="/admin/p2h?h=appr" className="tile" style={{ '--tc': '#b91c1c' }}><div className="tile-l">Menunggu approval</div><div className="tile-v">{k.belumAppr}</div><div className="tile-s">belum ditandatangani atasan</div></Link>
          </section>

          <h2 className="sec">Status unit {fmtDate(day)}</h2>
          {board.rows.length ? (
            <div className="tscroll">
              <table className="gt-fit">
                <thead>
                  <tr><th className="l">Kode unit</th><th className="l">Jenis alat</th><th className="l">Lokasi</th><th>Status</th><th className="l">Nama operator</th><th>NRP</th><th>HM / jam kerja</th><th>Shift</th><th>Jam</th><th>Poin rusak</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {board.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="l nowrap"><b>{r.kode}</b></td>
                      <td className="l">{tplName(r.tpl_key)}</td>
                      <td className="l">{r.lokasi || '–'}</td>
                      <td>{pill(r.status, r.appr)}</td>
                      <td className="l">{r.nama ? <b>{r.nama}</b> : '–'}</td>
                      <td className="nowrap">{r.nrp || '–'}</td>
                      <td className="nowrap">{r.meter || '–'}</td>
                      <td>{r.shift || '–'}{r.kali > 1 ? <><br /><span className="muted small">{r.kali}× kirim</span></> : null}</td>
                      <td>{r.jam || '–'}</td>
                      <td>{r.status === 'belum' ? '–' : r.rusak}</td>
                      <td className="nowrap">
                        {r.lid ? <Link className="btn sm" href={`/admin/p2h/f/${r.lid}`}>Form</Link> : null}{' '}
                        <Link className="btn sm" href={`/admin/p2h${qs({ unit: r.slug })}`}>Riwayat</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card empty"><p className="muted">Belum ada unit P2H. Daftarkan unit di tab <Link href="/admin/p2h/unit">Unit dan QR P2H</Link>.</p></div>
          )}

          <h2 className="sec">Riwayat P2H harian</h2>
          {grid && <MonthGrid grid={grid} bln={bln} j={p.j} q={p.q} today={today} />}
        </>
      )}
    </>
  );
}

function HistoryTable({ rows, showUnit }) {
  if (!rows.length) return <div className="card empty"><p className="muted">Belum ada P2H yang tercatat.</p></div>;
  return (
    <div className="tscroll">
      <table className="gt-fit">
        <thead>
          <tr><th className="l">Tanggal</th><th>Shift</th><th>Jam</th>{showUnit ? <><th className="l">Kode unit</th><th className="l">Jenis alat</th></> : null}<th className="l">Nama operator</th><th>NRP</th><th>HM / jam kerja</th><th>Status</th><th>Poin rusak</th><th className="l">Catatan</th><th>Aksi</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="l nowrap">{fmtDate(r.tgl)}</td>
              <td>{r.shift}</td>
              <td>{r.jam}</td>
              {showUnit ? <><td className="l nowrap"><b>{r.kode}</b></td><td className="l">{tplName(r.tpl_key)}</td></> : null}
              <td className="l"><b>{r.nama}</b></td>
              <td className="nowrap">{r.nrp}</td>
              <td className="nowrap">{r.meter || '–'}</td>
              <td>{pill(r.status, r.appr)}</td>
              <td>{r.rusak}</td>
              <td className="l">{r.catatan || '–'}</td>
              <td className="nowrap"><Link className="btn sm" href={`/admin/p2h/f/${r.id}`}>Form</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Riwayat P2H satu unit selama satu bulan: satu baris per hari, hari tanpa P2H tampil "Belum P2H".
function UnitMonthTable({ rows, bln, today, unit }) {
  const [y, m] = bln.split('-').map(Number);
  const last = bln === today.slice(0, 7) ? Number(today.slice(8, 10)) : new Date(Date.UTC(y, m, 0)).getUTCDate();
  const by = {};
  rows.filter((r) => r.tgl.slice(0, 7) === bln).forEach((r) => { (by[Number(r.tgl.slice(8, 10))] ||= []).push(r); });
  const sudah = Object.keys(by).length;
  const list = [];
  for (let d = last; d >= 1; d -= 1) {
    const tgl = `${bln}-${String(d).padStart(2, '0')}`;
    const items = (by[d] || []).slice().sort((a, b) => (a.jam < b.jam ? -1 : 1));
    if (items.length) items.forEach((r, i) => list.push({ tgl, r, first: i === 0 }));
    else list.push({ tgl, r: null, first: true });
  }
  return (
    <>
      <h2 className="sec">Riwayat P2H {BULAN[m - 1]} {y} · {sudah} dari {last} hari terisi</h2>
      <div className="tscroll">
        <table className="gt-fit">
          <thead>
            <tr><th className="l">Tanggal</th><th>Status</th><th className="l">Nama operator</th><th>NRP</th><th>HM / jam kerja</th><th>Shift</th><th>Jam</th><th>Poin rusak</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            {list.map(({ tgl, r, first }) => (
              <tr key={r ? r.id : tgl}>
                <td className="l nowrap">{first ? fmtDate(tgl) : ''}</td>
                {r ? (
                  <>
                    <td>{pill(r.status, r.appr)}</td>
                    <td className="l"><b>{r.nama}</b></td>
                    <td className="nowrap">{r.nrp || '–'}</td>
                    <td className="nowrap">{r.meter || '–'}</td>
                    <td>{r.shift || '–'}</td>
                    <td>{r.jam || '–'}</td>
                    <td>{r.rusak}</td>
                    <td className="nowrap"><Link className="btn sm" href={`/admin/p2h/f/${r.id}`}>Form</Link>{' '}<Link className="btn sm" href={`/admin/p2h/ubah?id=${r.id}`}>Ubah</Link></td>
                  </>
                ) : (
                  <>
                    <td>{pill('belum', false)}</td>
                    <td className="l">–</td><td>–</td><td>–</td><td>–</td><td>–</td><td>–</td><td></td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
