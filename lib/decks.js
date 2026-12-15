import QRCode from 'qrcode';
import { db } from './db';
import { parseFilters, statsBy, sumRows } from './stats';
import { loadTemuan, temuanParams } from './temuan';
import { monthlyMap } from './history';
import { loadTemplates } from './checklistStore';
import { KATEGORI_ORDER } from './spip';
import { baseUrl } from './url';
import { loadLatest, loadHistory, sisaText, SOON_DAYS } from './ujiriksa';
import { MONTHS, fmt, pct, fmtDate, jakartaToday } from './format';
import { loadSertifikat } from './sertifikat';
import { sertName, sisaText as sertSisa } from './sertShared';
import { loadRecom } from './recom';
import { tipeName } from './recomShared';
import { loadKalibrasi } from './kalibrasi';
import { sisaText as kalSisa, layakText } from './kalibrasiShared';
import { loadBoard, loadP2hTemuan, tplName } from './p2h';
import { P2H_STATUS } from './p2hTemplates';

// Setiap deck = { title, slides: [...] }. Jenis slide: cover, kpi, table, chart, bullets, qrs.
// Tabel panjang dipecah per ROWS baris supaya muat di satu slide.
const ROWS = 12;
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const stamp = () => `Dicetak ${fmtDate(jakartaToday())}`;

function cover(title, sub) {
  return { t: 'cover', title, sub: sub || stamp() };
}

function tableSlides(title, cols, rows, opt = {}) {
  const per = opt.per || ROWS;
  if (!rows.length) return [{ t: 'bullets', title, bullets: ['Tidak ada data pada filter ini.'] }];
  const n = Math.ceil(rows.length / per);
  return Array.from({ length: n }, (_, i) => ({
    t: 'table',
    title: n > 1 ? `${title} (${i + 1}/${n})` : title,
    sub: opt.sub || '',
    cols,
    widths: opt.widths || null,
    rows: rows.slice(i * per, (i + 1) * per).map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c)))),
  }));
}

const periodSub = (f) => (f.start || f.end ? `Periode ${f.start ? fmtDate(f.start) : 'awal'} s/d ${f.end ? fmtDate(f.end) : 'sekarang'}` : 'Semua periode');

async function dashboardDeck(sp) {
  const f = parseFilters(sp);
  const [tot, byKat, byJenis] = await Promise.all([statsBy(f, []), statsBy(f, ['kategori']), statsBy(f, ['kategori', 'jenis'])]);
  const t = tot[0] || sumRows([]);
  const slides = [cover('Dashboard Summary SPIP', periodSub(f))];
  slides.push({
    t: 'kpi',
    title: 'Ringkasan keseluruhan',
    sub: periodSub(f),
    kpis: [
      { l: 'Plan', v: fmt(t.plan) },
      { l: 'Sudah inspeksi', v: fmt(t.sudah) },
      { l: 'Belum inspeksi', v: fmt(t.belum) },
      { l: 'Temuan', v: fmt(t.tem) },
      { l: 'Temuan sudah follow up', v: fmt(t.fu) },
      { l: 'ACH inspeksi', v: pct(t.ach) },
    ],
  });
  const kats = KATEGORI_ORDER.map((k) => byKat.find((r) => r.kategori === k)).filter(Boolean);
  slides.push({
    t: 'chart',
    title: 'Implementasi per kelompok',
    sub: periodSub(f),
    labels: kats.map((r) => r.kategori),
    series: [
      { name: 'Plan', values: kats.map((r) => r.plan) },
      { name: 'Sudah', values: kats.map((r) => r.sudah) },
      { name: 'Temuan', values: kats.map((r) => r.tem) },
      { name: 'Follow up', values: kats.map((r) => r.fu) },
    ],
  });
  slides.push(...tableSlides('ACH per kelompok', ['Kelompok', 'Plan', 'Belum', 'Sudah', 'Temuan', 'Follow up', 'ACH'],
    kats.map((r) => [r.kategori, fmt(r.plan), fmt(r.belum), fmt(r.sudah), fmt(r.tem), fmt(r.fu), pct(r.ach)]), { sub: periodSub(f) }));
  KATEGORI_ORDER.forEach((k) => {
    const rows = byJenis.filter((r) => r.kategori === k).sort((a, b) => b.plan - a.plan);
    if (!rows.length) return;
    const top = rows.slice(0, 12);
    slides.push({
      t: 'chart',
      title: `${k}: implementasi per jenis`,
      sub: periodSub(f),
      labels: top.map((r) => r.jenis || '(tanpa jenis)'),
      series: [
        { name: 'Plan', values: top.map((r) => r.plan) },
        { name: 'Sudah', values: top.map((r) => r.sudah) },
        { name: 'Temuan', values: top.map((r) => r.tem) },
      ],
    });
    slides.push(...tableSlides(`${k}: rincian per jenis`, ['Jenis', 'Plan', 'Belum', 'Sudah', 'Temuan', 'Follow up', 'ACH'],
      rows.map((r) => [r.jenis, fmt(r.plan), fmt(r.belum), fmt(r.sudah), fmt(r.tem), fmt(r.fu), pct(r.ach)]), { sub: periodSub(f), widths: [3.4, 1, 1, 1, 1, 1, 1] }));
  });
  return { title: 'Dashboard Summary SPIP', slides };
}

async function achievementDeck(sp) {
  const f = parseFilters(sp);
  const [detail, perDept] = await Promise.all([statsBy(f, ['kategori', 'distrik', 'jenis', 'detail']), statsBy(f, ['kategori', 'dept'])]);
  const grand = sumRows(detail);
  const slides = [cover('Achievement Inspeksi SPIP', periodSub(f))];
  slides.push({
    t: 'kpi',
    title: 'Achievement per kelompok',
    sub: periodSub(f),
    kpis: [
      ...KATEGORI_ORDER.map((k) => {
        const s = sumRows(detail.filter((r) => r.kategori === k));
        return { l: k, v: pct(s.ach), s: `${fmt(s.sudah)} dari ${fmt(s.plan)}` };
      }),
      { l: 'Total', v: pct(grand.ach), s: `${fmt(grand.sudah)} dari ${fmt(grand.plan)}` },
    ],
  });
  const cols = ['Distrik', 'Jenis', 'Detail jenis', 'Plan', 'Belum', 'Tanpa temuan', 'Temuan belum FU', 'Temuan sudah FU', 'ACH'];
  KATEGORI_ORDER.forEach((k) => {
    const rows = detail.filter((r) => r.kategori === k);
    if (!rows.length) return;
    const s = sumRows(rows);
    const body = rows.map((r) => [r.distrik, r.jenis, r.detail, fmt(r.plan), fmt(r.belum), fmt(r.tanpa), fmt(r.bfu), fmt(r.fu), pct(r.ach)]);
    body.push(['TOTAL', '', '', fmt(s.plan), fmt(s.belum), fmt(s.tanpa), fmt(s.bfu), fmt(s.fu), pct(s.ach)]);
    slides.push(...tableSlides(`${k}: ${pct(s.ach)}`, cols, body, { sub: periodSub(f), widths: [1.6, 2, 3, 0.8, 0.8, 1, 1.1, 1.1, 0.9] }));
    const dep = perDept.filter((r) => r.kategori === k);
    if (dep.length) {
      slides.push(...tableSlides(`${k}: per dept`, ['Dept', 'Plan', 'Belum', 'Tanpa temuan', 'Temuan belum FU', 'Temuan sudah FU', 'ACH'],
        dep.map((r) => [r.dept || '(kosong)', fmt(r.plan), fmt(r.belum), fmt(r.tanpa), fmt(r.bfu), fmt(r.fu), pct(r.ach)]), { sub: periodSub(f) }));
    }
  });
  return { title: 'Achievement Inspeksi SPIP', slides };
}

function assetFilter(sp, extra = '') {
  const conds = ['a.is_active'];
  const params = [];
  const add = (s, v) => {
    params.push(v);
    conds.push(s.replace('?', `$${params.length}`));
  };
  if (one(sp.d)) add('a.distrik = ?', one(sp.d));
  if (one(sp.p)) add('a.dept = ?', one(sp.p));
  if (one(sp.k)) add('a.kategori = ?', one(sp.k));
  if (one(sp.j)) add('a.jenis = ?', one(sp.j));
  one(sp.q).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6)
    .forEach((t) => add(`lower(a.kode_aset || ' ' || a.jenis || ' ' || a.detail_jenis || ' ' || a.lokasi${extra}) LIKE ?`, `%${t}%`));
  return { where: `WHERE ${conds.join(' AND ')}`, params };
}

async function mappingDeck(sp) {
  const { where, params } = assetFilter(sp);
  const rows = await db().query(
    `SELECT a.kode_aset, a.kategori, a.jenis, a.detail_jenis, a.lokasi, a.distrik, a.dept, a.periode, a.last_inspection::text AS last
       FROM assets a ${where} ORDER BY a.kategori, a.jenis, a.detail_jenis, a.kode_aset LIMIT 1000`, params);
  const slides = [cover('Mapping Aset SPIP', `${fmt(rows.length)} aset aktif · ${stamp()}`)];
  slides.push(...tableSlides('Mapping detail jenis dan lokasi', ['Kode unit', 'Kelompok', 'Jenis', 'Detail jenis', 'Lokasi', 'Distrik', 'Dept', 'Periode', 'Inspeksi terakhir'],
    rows.map((r) => [r.kode_aset, r.kategori, r.jenis, r.detail_jenis, r.lokasi, r.distrik, r.dept, r.periode, r.last ? fmtDate(r.last) : '–']),
    { widths: [1.3, 1.1, 1.6, 2.3, 2.3, 1.1, 0.9, 0.9, 1.1] }));
  return { title: 'Mapping Aset SPIP', slides };
}

async function riwayatDeck(sp) {
  const today = jakartaToday();
  const thisYear = Number(today.slice(0, 4));
  const yr = parseInt(one(sp.y), 10);
  const year = yr >= 2000 && yr <= thisYear + 1 ? yr : thisYear;
  const { where, params } = assetFilter(sp);
  const rows = await db().query(
    `SELECT a.id, a.kode_aset, a.kategori, a.jenis, a.detail_jenis, a.lokasi, a.last_inspection::text AS last_inspection, a.has_finding
       FROM assets a ${where} ORDER BY a.kategori, a.jenis, a.detail_jenis, a.kode_aset LIMIT 1000`, params);
  const mm = await monthlyMap(rows, year);
  const idx = year === thisYear ? Number(today.slice(5, 7)) - 1 : 11;
  const sym = (v, i) => (v === 2 ? '!' : v === 1 ? '✓' : year === thisYear && i > idx ? '·' : '–');
  const body = rows.map((r) => [r.kode_aset || '–', r.detail_jenis || r.jenis, r.lokasi, ...mm[r.id].map(sym)]);
  const slides = [cover(`Riwayat Inspeksi ${year}`, `${fmt(rows.length)} unit · ✓ sudah, ! temuan, – belum · ${stamp()}`)];
  slides.push(...tableSlides(`Status inspeksi per bulan ${year}`, ['Kode unit', 'Item', 'Lokasi', ...MONTHS], body, { widths: [1.3, 2.6, 2.4, ...Array(12).fill(0.5)] }));
  return { title: `Riwayat Inspeksi ${year}`, slides };
}

async function unitDeck(sp) {
  const slug = one(sp.slug);
  const sql = db();
  const found = await sql`SELECT id, kode_aset, kategori, jenis, detail_jenis, lokasi, distrik, dept, periode, last_inspection::text AS last_inspection, has_finding FROM assets WHERE slug = ${slug}`;
  const a = found[0];
  if (!a) throw new Error('Unit tidak ditemukan');
  const year = Number(jakartaToday().slice(0, 4));
  const [rows, mm, tplAll] = await Promise.all([
    sql`SELECT kind, inspected_on::text AS d, nrp, inspector_name, template_key, result, items, notes FROM inspections WHERE asset_id = ${a.id} ORDER BY inspected_on DESC, id DESC LIMIT 100`,
    monthlyMap([a], year),
    loadTemplates({ withHidden: true }),
  ]);
  const name = `${a.kode_aset ? `${a.kode_aset} · ` : ''}${a.detail_jenis || a.jenis}`;
  const slides = [cover(`Riwayat Unit: ${name}`, [a.lokasi, a.distrik, a.dept].filter(Boolean).join(' · '))];
  const m = mm[a.id];
  slides.push(...tableSlides(`Status per bulan ${year}`, MONTHS, [m.map((v) => (v === 2 ? '!' : v === 1 ? '✓' : '–'))]));
  slides.push(...tableSlides('Daftar inspeksi dan tindak lanjut', ['Tanggal', 'Jenis', 'Hasil', 'Pemeriksa', 'NRP', 'Checklist'],
    rows.map((r) => [fmtDate(r.d), r.kind === 'followup' ? 'Tindak lanjut' : 'Inspeksi', r.kind === 'followup' ? '–' : r.result === 'temuan' ? 'Temuan' : 'Sesuai', r.inspector_name, r.nrp, (tplAll.find((t) => t.k === r.template_key) || {}).n || '–']),
    { widths: [1.3, 1.4, 1.1, 3, 1.5, 4] }));
  const tem = [];
  rows.filter((r) => r.kind === 'inspeksi').forEach((r) => (Array.isArray(r.items) ? r.items : []).filter((x) => x.r === 'tem').forEach((x) => tem.push([fmtDate(r.d), x.q, x.n || '', r.inspector_name])));
  if (tem.length) slides.push(...tableSlides('Poin temuan', ['Tanggal', 'Poin', 'Keterangan', 'Pemeriksa'], tem, { widths: [1.2, 5, 4, 2.2], per: 8 }));
  return { title: `Riwayat ${name}`, slides };
}

async function temuanDeck(sp) {
  const f = parseFilters(sp);
  const tp = temuanParams(sp);
  const d = await loadTemuan({ start: f.from, end: f.to, ...tp });
  const sub = periodSub(f);
  const slides = [cover('Laporan Temuan Inspeksi SPIP', sub)];
  slides.push({
    t: 'kpi', title: 'Ringkasan temuan', sub,
    kpis: [
      { l: 'Total temuan', v: fmt(d.total) },
      { l: 'Unit terdampak', v: fmt(d.unitCount) },
      { l: 'Menunggu', v: fmt(d.menunggu) },
      { l: 'Progres perbaikan', v: fmt(d.progres) },
      { l: 'Closing', v: fmt(d.closing) },
      { l: 'Rata-rata lead time', v: d.lead.total == null ? '–' : `${d.lead.total} hari` },
    ],
  });
  const top = d.poinRank.slice(0, 10);
  if (top.length) {
    slides.push({ t: 'chart', title: '10 temuan terbanyak', sub, labels: top.map((g) => (g.label.length > 38 ? `${g.label.slice(0, 36)}…` : g.label)), series: [{ name: 'Jumlah', values: top.map((g) => g.jumlah) }] });
  }
  slides.push(...tableSlides('Peringkat temuan (jumlah dan keseringan)', ['#', 'Temuan', 'Jumlah', 'Unit', 'Terakhir', 'Terbuka'],
    d.poinRank.map((g) => [g.rank, g.label, g.jumlah, g.unit, fmtDate(g.terakhir), g.menunggu]), { sub, widths: [0.5, 6.5, 1, 1, 1.4, 1.2], per: 10 }));
  slides.push(...tableSlides('Peringkat jenis aset', ['#', 'Jenis aset', 'Temuan', 'Unit', 'Terakhir'], d.jenisRank.map((g) => [g.rank, g.label, g.jumlah, g.unit, fmtDate(g.terakhir)]), { sub, per: 10 }));
  slides.push(...tableSlides('Peringkat unit', ['#', 'Unit', 'Temuan', 'Terakhir'], d.unitRank.map((g) => [g.rank, g.label, g.jumlah, fmtDate(g.terakhir)]), { sub }));
  slides.push(...tableSlides('Rincian temuan dan pemeriksa', ['Tanggal', 'Kode unit', 'Item', 'Lokasi', 'Temuan', 'Pemeriksa', 'Status'],
    d.detail.slice(0, 300).map((r) => [fmtDate(r.tgl), r.kode_aset || '–', r.detail_jenis || r.jenis, r.lokasi, r.ket ? `${r.poin} (${r.ket})` : r.poin, r.pemeriksa === '–' ? '–' : `${r.pemeriksa} (${r.nrp})`, r.status === 'closing' ? 'Closing' : r.status === 'progres' ? 'Progres' : 'Menunggu']),
    { sub, widths: [1.1, 1.2, 1.8, 1.8, 3.6, 2.1, 0.9], per: 8 }));
  return { title: 'Laporan Temuan Inspeksi SPIP', slides };
}

async function qrDeck(sp) {
  const { where, params } = assetFilter(sp);
  const rows = await db().query(
    `SELECT a.slug, a.kategori, a.jenis, a.detail_jenis, a.lokasi, a.kode_aset FROM assets a ${where}
      ORDER BY a.kategori, a.jenis, a.detail_jenis, a.lokasi LIMIT 240`, params);
  const base = baseUrl();
  const items = await Promise.all(rows.map(async (r) => ({
    img: await QRCode.toDataURL(`${base}/i/${r.slug}`, { margin: 1, width: 360, errorCorrectionLevel: 'M' }),
    kode: r.kode_aset || '', name: r.detail_jenis || r.jenis || '', lokasi: r.lokasi || '',
  })));
  const slides = [cover('QR Aset SPIP', `${fmt(items.length)} QR · ${stamp()}`)];
  for (let i = 0; i < items.length; i += 6) slides.push({ t: 'qrs', title: `QR aset (${Math.floor(i / 6) + 1}/${Math.ceil(items.length / 6)})`, items: items.slice(i, i + 6) });
  if (!items.length) slides.push({ t: 'bullets', title: 'QR aset', bullets: ['Tidak ada aset pada filter ini.'] });
  return { title: 'QR Aset SPIP', slides };
}

async function checklistDeck(sp) {
  const key = one(sp.tpl);
  const all = await loadTemplates();
  const list = key ? all.filter((t) => t.k === key) : all;
  const slides = [cover('Daftar Checklist Inspeksi SPIP', `${list.length} checklist · ${stamp()}`)];
  list.forEach((t) => {
    const rows = t.q.map((q, i) => [i + 1, q]);
    const ts = tableSlides(t.n, ['No', 'Poin pemeriksaan'], rows, { sub: t.ref ? `Dasar: ${t.ref}` : '', widths: [0.6, 11.4], per: 9 });
    slides.push(...ts);
  });
  return { title: 'Daftar Checklist Inspeksi SPIP', slides };
}

async function ujiriksaDeck(sp) {
  const st = ['exp', 'soon', 'ok'].includes(one(sp.st)) ? one(sp.st) : '';
  const rows = await loadLatest({ st, q: one(sp.q), jenis: one(sp.jenis) });
  const all = st ? await loadLatest({ q: one(sp.q), jenis: one(sp.jenis) }) : rows;
  const c = { ok: 0, soon: 0, exp: 0 };
  all.forEach((r) => { c[r.st.key] += 1; });
  const slides = [cover('Status Uji Riksa Peralatan', `${fmt(all.length)} unit · ${stamp()}`)];
  slides.push({ t: 'kpi', title: 'Ringkasan masa berlaku', sub: `Segera habis = sisa ${SOON_DAYS} hari atau kurang`, kpis: [
    { l: 'Total unit', v: fmt(all.length) }, { l: 'Berlaku', v: fmt(c.ok) }, { l: 'Segera habis', v: fmt(c.soon) }, { l: 'Kedaluwarsa', v: fmt(c.exp) } ] });
  const urgent = all.filter((r) => r.st.key !== 'ok');
  if (urgent.length) {
    slides.push(...tableSlides('Perlu tindakan: kedaluwarsa dan segera habis', ['Kode unit', 'Jenis alat', 'No. seri', 'Lokasi', 'Berlaku sampai', 'Sisa', 'Status'],
      urgent.map((r) => [r.kode_unit || '–', r.jenis_alat, r.no_seri || '–', r.lokasi || '–', fmtDate(r.berlaku_sampai), sisaText(r.st.days), r.st.label]), { widths: [1.2, 2.4, 1.8, 2.2, 1.4, 1.5, 1.3], per: 10 }));
  }
  slides.push(...tableSlides('Daftar sertifikat terbaru per unit', ['Kode unit', 'Jenis alat', 'Merk / type', 'No. seri', 'Kapasitas', 'No. surat', 'Tanggal uji', 'Berlaku sampai', 'Status'],
    rows.map((r) => [r.kode_unit || '–', r.jenis_alat, r.merk_type || '–', r.no_seri || '–', r.kapasitas || '–', r.no_surat || '–', r.tanggal_uji ? fmtDate(r.tanggal_uji) : '–', fmtDate(r.berlaku_sampai), r.st.label]),
    { widths: [1.1, 1.9, 2, 1.5, 1.2, 2, 1.2, 1.3, 1.2], per: 10 }));
  return { title: 'Status Uji Riksa Peralatan', slides };
}

const STN = { menunggu: 'Menunggu', progres: 'Progres', closing: 'Closing' };

async function sertifikatDeck() {
  const [A, B] = await Promise.all([loadSertifikat({ v: 'sert' }), loadSertifikat({ v: 'sio' })]);
  const slides = [cover('Status Sertifikat Keahlian dan SIO', stamp())];
  const kp = (x, nama) => ({
    t: 'kpi', title: `Ringkasan ${nama}`, sub: `${fmt(x.kpi.orang)} orang · Akan segera habis = sisa 3 bulan (90 hari) atau kurang`,
    kpis: [
      { l: `Total ${nama}`, v: fmt(x.kpi.total), s: `${fmt(x.kpi.orang)} orang` },
      { l: 'Aktif', v: fmt(x.kpi.ok) },
      { l: 'Akan segera habis', v: fmt(x.kpi.soon) },
      { l: 'Kedaluwarsa', v: fmt(x.kpi.exp), s: `${fmt(x.kpi.orangExp)} orang perlu diperbarui` },
    ],
  });
  slides.push(kp(A, 'sertifikat'));
  if (A.chart.length) {
    slides.push({ t: 'chart', title: 'Status sertifikat per jenis', labels: A.chart.map((c) => sertName(c.key)),
      series: [{ name: 'Aktif', values: A.chart.map((c) => c.ok) }, { name: 'Akan segera habis', values: A.chart.map((c) => c.soon) }, { name: 'Kedaluwarsa', values: A.chart.map((c) => c.exp) }] });
  }
  const urgent = (x) => x.rows.filter((r) => r.latest && (r.st.key === 'exp' || r.st.key === 'soon'));
  const cols = ['Nama', 'Jabatan', 'Jenis', 'Bidang', 'No. sertifikat', 'Berlaku sampai', 'Sisa', 'Status'];
  const row = (r) => [r.nama, r.jabatan || '–', sertName(r.jenis_key), r.bidang || '–', r.no_sertifikat || '–', fmtDate(r.berlaku_sampai), sertSisa(r.st.days), r.st.label];
  const ua = urgent(A);
  slides.push(...tableSlides('Perlu diperbarui: sertifikat kedaluwarsa dan akan segera habis', cols, ua.map(row), { widths: [2.4, 2, 1.8, 2, 2, 1.3, 1.5, 1.2], per: 10 }));
  if (B.kpi.total) {
    slides.push(kp(B, 'SIO'));
    const ub = urgent(B);
    if (ub.length) slides.push(...tableSlides('SIO kedaluwarsa dan akan segera habis', cols, ub.map(row), { widths: [2.4, 2, 1.8, 2, 2, 1.3, 1.5, 1.2], per: 10 }));
  }
  return { title: 'Status Sertifikat Keahlian dan SIO', slides };
}

async function recomDeck() {
  const d = await loadRecom({});
  const k = d.kpi;
  const slides = [cover('Status Commissioning dan Re-commissioning Unit', stamp())];
  slides.push({ t: 'kpi', title: 'Ringkasan recom', sub: `${fmt(k.pct)}% unit sudah recom dan berlaku`, kpis: [
    { l: 'Total unit', v: fmt(k.total) }, { l: 'Berlaku', v: fmt(k.ok) }, { l: 'Segera habis', v: fmt(k.soon) },
    { l: 'Expired', v: fmt(k.exp) }, { l: 'Belum recom', v: fmt(k.belum) }, { l: 'Temuan deviasi terbuka', v: fmt(k.open), s: `${fmt(k.prog)} progres, ${fmt(k.closed)} closing` } ] });
  if (d.areas.length) {
    slides.push({ t: 'chart', title: 'Status recom per area', labels: d.areas.map((a) => a.area || '(tanpa area)'),
      series: [{ name: 'Berlaku', values: d.areas.map((a) => a.ok) }, { name: 'Segera habis', values: d.areas.map((a) => a.soon) }, { name: 'Expired', values: d.areas.map((a) => a.exp) }, { name: 'Belum recom', values: d.areas.map((a) => a.belum) }] });
    slides.push(...tableSlides('Rekap per area', ['Area', 'Total', 'Berlaku', 'Segera habis', 'Expired', 'Belum', 'Deviasi terbuka'],
      d.areas.map((a) => [a.area, fmt(a.total), fmt(a.ok), fmt(a.soon), fmt(a.exp), fmt(a.belum), fmt(a.open)]), { widths: [3.4, 1, 1, 1.2, 1, 1, 1.4] }));
  }
  const need = d.rows.filter((r) => ['exp', 'belum', 'soon'].includes(r.st.key));
  slides.push(...tableSlides('Perlu tindakan: expired, belum recom, dan segera habis', ['Kode unit', 'Merk / model', 'Area', 'Jenis', 'Berlaku sampai', 'Sisa', 'Status', 'Deviasi terbuka'],
    need.map((r) => [r.kode, r.merk || '–', r.area || '–', r.tipe ? tipeName(r.tipe) : '–', r.berlaku_sampai ? fmtDate(r.berlaku_sampai) : '–', r.st.days == null ? '–' : sertSisa(r.st.days), r.st.label, fmt(r.open_n)]),
    { widths: [1.3, 2.2, 2.2, 1.6, 1.4, 1.4, 1.2, 1.2], per: 10 }));
  return { title: 'Status Commissioning dan Re-commissioning Unit', slides };
}

async function kalibrasiDeck() {
  const d = await loadKalibrasi({});
  const k = d.kpi;
  const slides = [cover('Status Kalibrasi Alat Ukur', stamp())];
  slides.push({ t: 'kpi', title: 'Ringkasan kalibrasi', sub: `${fmt(k.pct)}% alat layak digunakan`, kpis: [
    { l: 'Total alat', v: fmt(k.total) }, { l: 'Berlaku', v: fmt(k.ok) }, { l: 'Segera habis', v: fmt(k.soon) }, { l: 'Expired', v: fmt(k.exp) }, { l: 'Belum kalibrasi', v: fmt(k.belum) } ] });
  const by = new Map();
  d.rows.forEach((r) => { const a = by.get(r.jenis) || { j: r.jenis, ok: 0, soon: 0, exp: 0, belum: 0 }; a[r.st.key] += 1; by.set(r.jenis, a); });
  const jr = [...by.values()].sort((a, b) => (b.ok + b.soon + b.exp + b.belum) - (a.ok + a.soon + a.exp + a.belum));
  if (jr.length) {
    slides.push({ t: 'chart', title: 'Status kalibrasi per jenis alat', labels: jr.map((a) => a.j), series: [{ name: 'Berlaku', values: jr.map((a) => a.ok) }, { name: 'Segera habis', values: jr.map((a) => a.soon) }, { name: 'Expired', values: jr.map((a) => a.exp) }, { name: 'Belum', values: jr.map((a) => a.belum) }] });
  }
  const need = d.rows.filter((r) => r.st.key !== 'ok');
  slides.push(...tableSlides('Perlu tindakan: tag peringatan dan kalibrasi ulang', ['Kode alat', 'Jenis alat', 'Merk / type', 'No. seri', 'Lokasi', 'Berlaku sampai', 'Sisa', 'Status'],
    need.map((r) => [r.kode, r.jenis, r.merk || '–', r.no_seri || '–', r.lokasi || '–', r.berlaku ? fmtDate(r.berlaku) : '–', r.berlaku ? kalSisa(r.st.days) : '–', layakText(r.st)]),
    { widths: [1.2, 2.2, 1.8, 1.4, 1.8, 1.3, 1.3, 3], per: 10 }));
  return { title: 'Status Kalibrasi Alat Ukur', slides };
}

async function p2hDeck(sp) {
  const today = jakartaToday();
  const f = parseFilters(sp);
  const [board, tem] = await Promise.all([loadBoard({ tgl: today }), loadP2hTemuan({ start: f.from, end: f.to })]);
  const k = board.kpi;
  const slides = [cover('Laporan P2H Operator', `${fmtDate(today)} · ${stamp()}`)];
  slides.push({ t: 'kpi', title: `Status P2H ${fmtDate(today)}`, sub: `${k.total ? Math.round((k.sudah / k.total) * 100) : 0}% unit sudah mengisi P2H hari ini`, kpis: [
    { l: 'Unit aktif', v: fmt(k.total) }, { l: 'Sudah P2H', v: fmt(k.sudah) }, { l: 'Belum P2H', v: fmt(k.belum) },
    { l: 'Layak operasi', v: fmt(k.layak) }, { l: 'Layak dengan catatan', v: fmt(k.catatan) }, { l: 'Tidak layak', v: fmt(k.tidak) } ] });
  slides.push({ t: 'chart', title: 'Status P2H hari ini', labels: ['Layak', 'Catatan', 'Tidak layak', 'Belum P2H'], series: [{ name: 'Unit', values: [k.layak, k.catatan, k.tidak, k.belum] }] });
  const lab = (st) => (st === 'belum' ? 'Belum P2H' : (P2H_STATUS[st] && P2H_STATUS[st].label) || st);
  const perlu = board.rows.filter((r) => r.status === 'belum' || r.status === 'tidak_layak' || r.status === 'catatan');
  slides.push(...tableSlides('Unit belum P2H dan bermasalah hari ini', ['Kode unit', 'Jenis alat', 'Lokasi', 'Status', 'Operator', 'Poin rusak'],
    perlu.map((r) => [r.kode, tplName(r.tpl_key), r.lokasi || '–', lab(r.status), r.nama || '–', r.lid ? r.rusak : '–']), { widths: [1.6, 3.4, 2.6, 2.2, 2.2, 1], per: 10 }));
  slides.push({ t: 'kpi', title: 'Ringkasan temuan P2H', sub: periodSub(f), kpis: [
    { l: 'Total temuan', v: fmt(tem.total) }, { l: 'Menunggu', v: fmt(tem.menunggu) }, { l: 'Progres', v: fmt(tem.progres) }, { l: 'Closing', v: fmt(tem.closing) } ] });
  slides.push(...tableSlides('Poin rusak P2H terbanyak', ['#', 'Poin rusak', 'Jenis alat', 'Jumlah', 'Unit', 'Terbuka'], tem.poinRank.map((g) => [g.rank, g.label, g.item, g.jumlah, g.unit, g.terbuka]), { sub: periodSub(f), widths: [0.5, 6, 3, 1, 1, 1.2], per: 10 }));
  const open = tem.detail.filter((r) => r.status !== 'closing').slice(0, 120);
  if (open.length) slides.push(...tableSlides('Temuan P2H belum closing', ['Tanggal', 'Unit', 'Poin rusak', 'Keterangan', 'Status', 'Umur (hari)'],
    open.map((r) => [fmtDate(r.tgl), r.kode, r.poin, r.ket || '–', STN[r.status] || r.status, r.umur == null ? '–' : r.umur]), { sub: periodSub(f), widths: [1.2, 1.5, 4, 3.2, 1.2, 1.2], per: 10 }));
  return { title: 'Laporan P2H Operator', slides };
}

// Laporan lengkap: urutan dan judul mengikuti laporan "Plant Safety Implementasi" (PDF acuan).
// Bagian yang datanya ada di aplikasi diisi otomatis; sisanya berupa slide dengan kotak kosong untuk ditempel di PowerPoint.
const KAT_JUDUL = { Sarana: 'SARANA WORKSHOP', Prasarana: 'PRASARANA WORKSHOP', Instalasi: 'INSTALASI WORKSHOP', Peralatan: 'PERALATAN WORKSHOP' };
const bulanTahun = () => { const [y, m] = jakartaToday().split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const L = (title, sub, x) => ({ ...x, boxed: true, title, sub });
const blank = (title, sub, boxes, catatan) => L(title, sub, { t: 'blank', boxes, catatan });

async function lengkapDeck(sp) {
  const f = parseFilters(sp);
  const [byKat, byJenis, kal, rec, uji, sert, tem, p2h] = await Promise.all([
    statsBy(f, ['kategori']), statsBy(f, ['kategori', 'jenis']), kalibrasiDeck(), recomDeck(), ujiriksaDeck({}), sertifikatDeck(), temuanDeck(sp), p2hDeck(sp),
  ]);
  const pick = (d, t, nth = 0) => d.slides.filter((x) => x.t === t)[nth];
  const bt = bulanTahun();
  const judul = `Plant Safety Implementasi ${bt}`;
  const slides = [{ t: 'cover', title: judul, sub: `Departemen Plant · ${stamp()}` }];

  slides.push(blank('ACHIEVEMENT SAP SITE', `SAP Power BI Bulan ${bt}`, ['Tempel tabel / capture Power BI: Poor Contribution'], ''));
  slides.push(blank('ACHIEVEMENT SAP NASIONAL', `Green Card ${bt}`, ['Total Closed / Open dan Ach. GC (%)', 'Temuan berdasarkan departemen'], ''));
  slides.push(blank('MONITORING PELAKSANAAN TRAINING DAN REFRESH MATERI SAFETY', 'Program training dan peserta', ['Tabel program dan peserta per perusahaan', 'Foto dokumentasi training'], ''));

  // Inspeksi dan perawatan workshop: dari data inspeksi SPIP (Sarana, Prasarana, Instalasi, Peralatan).
  KATEGORI_ORDER.forEach((k) => {
    const r = byKat.find((x) => x.kategori === k);
    if (!r) return;
    const ttl = `MONITORING INSPEKSI DAN PERAWATAN ${KAT_JUDUL[k]}`;
    slides.push(L(ttl, `Ach. Inspeksi ${k} ${bt}: ${pct(r.ach)}`, { t: 'kpi', kpis: [
      { l: 'Plan', v: fmt(r.plan) }, { l: 'Sudah inspeksi', v: fmt(r.sudah) }, { l: 'Belum inspeksi', v: fmt(r.belum) },
      { l: 'Temuan', v: fmt(r.tem) }, { l: 'Temuan sudah follow up', v: fmt(r.fu) }, { l: 'ACH inspeksi', v: pct(r.ach) } ] }));
    const top = byJenis.filter((x) => x.kategori === k).sort((a, b) => b.plan - a.plan).slice(0, 10);
    if (top.length) slides.push(L(ttl, `Ach. Inspeksi ${k} per jenis`, { t: 'chart', labels: top.map((x) => x.jenis || '(tanpa jenis)'),
      series: [{ name: 'Plan', values: top.map((x) => x.plan) }, { name: 'Sudah', values: top.map((x) => x.sudah) }, { name: 'Temuan', values: top.map((x) => x.tem) }] }));
    if (k === 'Sarana') {
      const tb = tem.slides.find((x) => x.t === 'table');
      if (tb) slides.push(L(ttl, 'Temuan inspeksi (peringkat jumlah dan keseringan)', { ...tb }));
      slides.push(blank(ttl, 'Foto temuan inspeksi dan Need Support', ['Foto temuan 1', 'Foto temuan 2'], 'Need Support: '));
    }
  });

  // Kalibrasi
  const ttlK = 'MONITORING PERALATAN TOOLS KALIBRASI';
  const kk = pick(kal, 'kpi'); const kc = pick(kal, 'chart'); const kt = pick(kal, 'table');
  if (kk) slides.push(L(ttlK, 'Data kalibrasi alat ukur', { ...kk }));
  if (kc) slides.push(L(ttlK, 'Status kalibrasi per jenis alat', { ...kc }));
  if (kt) slides.push(L(ttlK, 'Alat yang perlu kalibrasi ulang', { ...kt }));
  slides.push(blank(ttlK, 'Foto dokumentasi kalibrasi', ['Foto kalibrasi 1', 'Foto kalibrasi 2'], ''));

  // Recommissioning
  const ttlR = 'MONITORING RECOMISIONING UNIT';
  const rk = pick(rec, 'kpi'); const rc = pick(rec, 'chart'); const rt = pick(rec, 'table', 1) || pick(rec, 'table');
  if (rk) slides.push(L(ttlR, 'Ach. Preparation Recomisioning Unit', { ...rk }));
  if (rc) slides.push(L(ttlR, 'Status recom per area', { ...rc }));
  if (rt) slides.push(L(ttlR, 'Unit yang perlu tindakan', { ...rt }));

  // P2H (ada di aplikasi, tidak ada di PDF acuan)
  const pk = pick(p2h, 'kpi');
  if (pk) slides.push(L('MONITORING P2H OPERATOR', pk.sub || 'Status P2H hari ini', { ...pk }));

  slides.push(blank('MONITORING INSPEKSI WASHING UNIT', 'Ach. Washing Unit Hauling', ['Grafik Ach. Washing per distrik', 'Tabel washing unit'], 'Catatan: '));

  // Legal compliance
  const ttlL = 'PEMENUHAN LEGAL COMPLIANCE';
  const uk = pick(uji, 'kpi'); const ut = pick(uji, 'table');
  if (uk) slides.push(L(ttlL, 'Uji riksa peralatan: ringkasan masa berlaku', { ...uk }));
  if (ut) slides.push(L(ttlL, 'Uji riksa peralatan: perlu tindakan', { ...ut }));
  slides.push(blank(ttlL, 'Plan budget sertifikasi peralatan 2027', ['Tabel budget sertifikasi peralatan', 'Tabel budget uji riksa / kalibrasi'], ''));
  const sk = pick(sert, 'kpi'); const sc = pick(sert, 'chart'); const st = pick(sert, 'table');
  if (sk) slides.push(L(ttlL, 'Sertifikasi keahlian karyawan Plant', { ...sk }));
  if (sc) slides.push(L(ttlL, 'Status sertifikat per jenis', { ...sc }));
  if (st) slides.push(L(ttlL, 'Sertifikat yang kedaluwarsa dan akan segera habis', { ...st }));

  slides.push(blank('MONITORING PENYAKIT KRITIS DAN KRONIS', 'Monitoring follow up MCU, fit to work, dan karyawan sakit', ['Tabel follow up MCU', 'Tabel fit to work dan karyawan sakit'], ''));
  slides.push(blank('MONITORING BMI', 'Ach. Index BMI karyawan Plant', ['Grafik index BMI', 'Tabel karyawan perlu pembinaan'], ''));
  slides.push({ t: 'thanks', sub: 'Plant Safety · Monitoring SPIP & Legal Compliance' });
  return { title: judul, slides };
}

export const DECKS = { sertifikat: sertifikatDeck, recom: recomDeck, kalibrasi: kalibrasiDeck, p2h: p2hDeck, lengkap: lengkapDeck, ujiriksa: ujiriksaDeck, dashboard: dashboardDeck, achievement: achievementDeck, mapping: mappingDeck, riwayat: riwayatDeck, unit: unitDeck, temuan: temuanDeck, qr: qrDeck, checklist: checklistDeck };
