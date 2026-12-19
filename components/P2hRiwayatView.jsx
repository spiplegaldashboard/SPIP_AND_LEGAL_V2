import Link from 'next/link';
import { db } from '@/lib/db';
import { SLUG_RE } from '@/lib/validate';
import { jakartaToday } from '@/lib/format';
import { tplName } from '@/lib/p2h';
import { P2H_STATUS, p2hShown } from '@/lib/p2hTemplates';
import { FormTop } from '@/components/m/MFormBits';

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const RANK = { layak: 1, catatan: 2, tidak_layak: 3 };
const shiftMonth = (bln, d) => { const [y, m] = bln.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + d, 1)); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`; };

// Riwayat P2H satu unit: kalender harian berwarna dan daftar P2H bulan itu. Terbuka tanpa login seperti form P2H.
export default async function P2hRiwayatView({ searchParams, base = '' }) {
  const slug = one(searchParams.u);
  const rw = (sl, b) => (base ? `${base}/unit/${sl}/riwayat${b ? `?bln=${b}` : ''}` : `/p2h/riwayat?u=${sl}${b ? `&bln=${b}` : ''}`);
  const fm = (sl) => (base ? `${base}/unit/${sl}` : `/p2h/${sl}`);
  const listHref = `${base}/p2h`;
  const today = jakartaToday();
  const nowM = today.slice(0, 7);
  let bln = /^\d{4}-(0[1-9]|1[0-2])$/.test(one(searchParams.bln)) ? one(searchParams.bln) : nowM;
  if (bln > nowM) bln = nowM;
  let unit = null;
  let logs = [];
  if (SLUG_RE.test(slug)) {
    const sql = db();
    unit = (await sql`SELECT id, slug, kode, tpl_key, lokasi FROM p2h_unit WHERE slug = ${slug}`)[0] || null;
    if (unit) {
      const [y, m] = bln.split('-').map(Number);
      const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      logs = await sql`SELECT id, tanggal::text AS tgl, shift, nama, status, (appr_at IS NOT NULL) AS appr,
                              to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'HH24:MI') AS jam,
                              (SELECT count(*)::int FROM jsonb_array_elements(items) e WHERE e->>'r' = 'bad') AS rusak
                         FROM p2h_log WHERE unit_id = ${unit.id} AND tanggal BETWEEN ${`${bln}-01`}::date AND ${`${bln}-${String(last).padStart(2, '0')}`}::date
                        ORDER BY tanggal DESC, created_at DESC`;
    }
  }
  if (!unit) {
    return (
      <div className="mb mbf"><FormTop fallback={listHref} />
        <div className="mbf-body"><p className="mb-empty">Unit tidak ditemukan. Buka lewat QR unit atau pilih unit di halaman P2H.</p><a href={listHref} className="mb-btn block">Ke daftar unit</a></div>
      </div>
    );
  }

  const [y, m] = bln.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const byDay = {};
  logs.forEach((l) => {
    const d = Number(l.tgl.slice(8, 10));
    const c = byDay[d] || { status: l.status, appr: true, n: 0 };
    c.n += 1;
    if ((RANK[l.status] || 0) >= (RANK[c.status] || 0)) c.status = l.status;
    if (!l.appr) c.appr = false;
    byDay[d] = c;
  });
  const cls = (c) => (c.appr ? ({ layak: 'ok', catatan: 'warn', tidak_layak: 'bad' }[c.status] || 'ok') : 'wait');
  const filled = Object.keys(byDay).length;
  const waiting = logs.filter((l) => !l.appr).length;
  const lastDay = bln === nowM ? Number(today.slice(8, 10)) : days;
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="mb mbf">
      <FormTop fallback={fm(unit.slug)} />
      <div className="mbf-body">
        <header className="mbf-hero">
          <p className="mbf-kode"><span>Riwayat P2H</span><b>{unit.kode}</b></p>
          <h1>{tplName(unit.tpl_key)}</h1>
          <p className="mbf-loc">{unit.lokasi || 'Lokasi belum diisi'}</p>
          <a href={fm(unit.slug)} className="mb-btn block">Isi P2H unit ini</a>
        </header>

        <section className="mbf-card">
          <div className="mbh-nav">
            <Link href={rw(unit.slug, shiftMonth(bln, -1))} aria-label="Bulan sebelumnya">‹</Link>
            <h2 className="mbf-h">{MONTHS[m - 1]} {y}</h2>
            {bln < nowM ? <Link href={rw(unit.slug, shiftMonth(bln, 1))} aria-label="Bulan berikutnya">›</Link> : <span className="off">›</span>}
          </div>
          <div className="mbh-cal" role="grid" aria-label={`Kalender P2H ${MONTHS[m - 1]} ${y}`}>
            {HARI.map((h) => <b key={h} className="hd">{h}</b>)}
            {cells.map((d, i) => d === null ? <i key={`e${i}`} /> : (
              <span key={d} className={`dy ${byDay[d] ? cls(byDay[d]) : d > lastDay ? 'fut' : 'none'}`} title={byDay[d] ? `${d} ${MONTHS[m - 1]}: ${byDay[d].appr ? P2H_STATUS[byDay[d].status].label : 'Belum disetujui atasan'}` : `${d} ${MONTHS[m - 1]}: belum P2H`}>{d}</span>
            ))}
          </div>
          <div className="mbh-leg">
            <span><i className="ok" /> Layak, disetujui</span><span><i className="warn" /> Catatan</span><span><i className="bad" /> Tidak layak</span>
            <span><i className="wait" /> Belum disetujui atasan</span><span><i className="none" /> Belum P2H</span>
          </div>
          <p className="mb-note">{filled} dari {lastDay} hari sudah P2H{waiting ? ` · ${waiting} P2H belum disetujui atasan` : ''}.</p>
        </section>

        <h2 className="mbf-h2" style={{ padding: '4px 4px 0' }}>Daftar P2H</h2>
        {logs.length === 0 && <p className="mb-empty">Belum ada P2H pada bulan ini.</p>}
        {logs.map((l) => {
          const sh = p2hShown(l.status, l.appr);
          return (
            <article key={l.id} className={`mbh-row ${l.appr ? '' : 'wait'}`}>
              <div className="mbh-date"><b>{Number(l.tgl.slice(8, 10))}</b><span>{MONTHS[m - 1].slice(0, 3)}</span></div>
              <div className="mbh-main">
                <b>{l.nama}</b>
                <small>{l.shift} · {l.jam} WIB{l.rusak ? ` · ${l.rusak} poin rusak` : ''}</small>
                <span className={`mbh-chip ${sh.cls}`}>{sh.label}</span>
                {!l.appr ? <small className="mbh-sub">{P2H_STATUS[l.status].label}</small> : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
