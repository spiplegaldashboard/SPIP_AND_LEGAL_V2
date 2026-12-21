import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isUnlockedReq } from '@/lib/guard';
import { isDate, jakartaToday } from '@/lib/format';
import { cleanSignature, cleanText } from '@/lib/validate';
import { PLAN_CHECK, REPORT_CHECK, calcPlan, planChecklistFlat } from '@/lib/lifting';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });
const T = (v, n = 120) => cleanText(v, n);
const N = (v) => { const x = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(x) && x >= 0 ? x : NaN; };
const NUMS = (o, keys, label) => {
  for (const k of keys) {
    const x = N(o[k]);
    if (Number.isNaN(x) || String(o[k] ?? '').trim() === '') return `${label} ${k} harus berupa angka.`;
  }
  return '';
};
const sign = (o, label, needSig) => {
  const nama = T(o && o.nama, 80);
  const jabatan = T(o && o.jabatan, 80);
  const ttd = o && o.ttd ? cleanSignature(o.ttd) : '';
  if (needSig && (nama.length < 2 || !ttd)) return { err: `${label}: nama dan tanda tangan wajib diisi.` };
  if (o && o.ttd && !ttd) return { err: `${label}: tanda tangan tidak valid.` };
  return { v: { nama, jabatan, ttd } };
};
const answers = (arr, n) => (Array.isArray(arr) && arr.length === n && arr.every((x) => ['ok', 'bad', 'na'].includes(x)) ? arr : null);

function cleanPlan(d) {
  const c = d.crane || {}; const b = d.beban || {}; const k = d.kondisi || {}; const p = d.personel || {};
  let e = NUMS(c, ['kapasitas_t', 'radius_m', 'kapasitas_radius_kg'], 'Crane:') || NUMS(b, ['berat_kg'], 'Beban:') || NUMS(k, ['angin_kmh'], 'Kondisi:');
  if (e) return { err: e };
  if (!(N(b.berat_kg) > 0)) return { err: 'Berat beban harus lebih dari 0.' };
  if (!(N(c.kapasitas_radius_kg) > 0)) return { err: 'Kapasitas pada radius (dari load chart) wajib diisi.' };
  if (T(c.unit, 40).length < 2) return { err: 'Unit crane wajib diisi.' };
  if (T(d.pekerjaan, 200).length < 3) return { err: 'Uraian pekerjaan wajib diisi.' };
  for (const [key, lab] of [['operator', 'Operator'], ['rigger', 'Rigger'], ['signalman', 'Signalman'], ['supervisor', 'Supervisor']]) {
    if (T(p[key], 80).length < 2) return { err: `Nama ${lab} wajib diisi.` };
  }
  const cek = answers(d.cek, planChecklistFlat().length);
  if (!cek) return { err: 'Semua poin checklist pra-angkat harus dijawab.' };
  const rigging = (Array.isArray(d.rigging) ? d.rigging : []).slice(0, 12).map((r) => ({ nama: T(r.nama, 60), jumlah: N(r.jumlah), swl_kg: N(r.swl_kg), berat_kg: N(r.berat_kg) })).filter((r) => r.nama);
  if (rigging.some((r) => [r.jumlah, r.swl_kg, r.berat_kg].some(Number.isNaN))) return { err: 'Jumlah, SWL, dan berat rigging harus berupa angka.' };
  const s1 = sign(d.dibuat, 'Dibuat oleh', true); if (s1.err) return s1;
  const data = {
    pekerjaan: T(d.pekerjaan, 200), lokasi: T(d.lokasi, 120), langkah: T(d.langkah, 1500),
    crane: { unit: T(c.unit, 40), merk: T(c.merk, 60), kapasitas_t: N(c.kapasitas_t), no_uji: T(c.no_uji, 60), uji_berlaku: isDate(c.uji_berlaku) ? c.uji_berlaku : '', panjang_boom_m: T(c.panjang_boom_m, 10), radius_m: N(c.radius_m), sudut_boom: T(c.sudut_boom, 10), kapasitas_radius_kg: N(c.kapasitas_radius_kg), counterweight: T(c.counterweight, 40), outrigger: T(c.outrigger, 40) },
    beban: { nama: T(b.nama, 120), berat_kg: N(b.berat_kg), hook_kg: N(b.hook_kg) || 0, dimensi: T(b.dimensi, 60), titik_berat: T(b.titik_berat, 80) },
    rigging,
    kondisi: { angin_kmh: N(k.angin_kmh) || 0, angin_batas_kmh: N(k.angin_batas_kmh) || 32, tanah: T(k.tanah, 120), cuaca: T(k.cuaca, 40) },
    personel: { operator: T(p.operator, 80), nrp_operator: T(p.nrp_operator, 20), rigger: T(p.rigger, 80), signalman: T(p.signalman, 80), supervisor: T(p.supervisor, 80), ap: T(p.ap, 80) },
    cek, dibuat: s1.v, disetujui: { nama: '', jabatan: '', ttd: '' },
  };
  data.calc = calcPlan(data);
  if (data.calc.cat === 'dilarang') return { err: 'Beban melebihi kapasitas pada radius (lebih dari 100%). Ubah konfigurasi crane atau beban terlebih dahulu.' };
  return { data };
}

function cleanReport(d) {
  const p = d.personel || {}; const w = d.waktu || {}; const a = d.aktual || {};
  if (T(d.pekerjaan, 200).length < 3) return { err: 'Uraian pekerjaan wajib diisi.' };
  if (T(d.crane_unit, 40).length < 2) return { err: 'Unit crane wajib diisi.' };
  for (const [key, lab] of [['operator', 'Operator'], ['rigger', 'Rigger'], ['signalman', 'Signalman'], ['supervisor', 'Supervisor']]) {
    if (T(p[key], 80).length < 2) return { err: `Nama ${lab} wajib diisi.` };
  }
  const e = NUMS(a, ['berat_kg', 'radius_m'], 'Aktual:');
  if (e) return { err: e };
  const cek = answers(d.cek, REPORT_CHECK.length);
  if (!cek) return { err: 'Semua poin checklist pelaksanaan harus dijawab.' };
  if (!['sesuai', 'sesuaikan', 'henti'].includes(d.hasil)) return { err: 'Hasil lifting belum dipilih.' };
  if (!['tidak', 'nearmiss', 'insiden'].includes(d.insiden)) return { err: 'Kolom kejadian belum dipilih.' };
  const tm = (v) => (/^\d{2}:\d{2}$/.test(String(v || '')) ? v : '');
  const s1 = sign(d.dibuat, 'Dibuat oleh', true); if (s1.err) return s1;
  return { data: {
    plan_no: T(d.plan_no, 40), pekerjaan: T(d.pekerjaan, 200), lokasi: T(d.lokasi, 120), crane_unit: T(d.crane_unit, 40),
    waktu: { mulai: tm(w.mulai), selesai: tm(w.selesai) },
    aktual: { berat_kg: N(a.berat_kg), radius_m: N(a.radius_m), angin_kmh: N(a.angin_kmh) || 0 },
    personel: { operator: T(p.operator, 80), rigger: T(p.rigger, 80), signalman: T(p.signalman, 80), supervisor: T(p.supervisor, 80) },
    hasil: d.hasil, uraian: T(d.uraian, 1500), temuan: T(d.temuan, 1000), insiden: d.insiden, tindak_lanjut: T(d.tindak_lanjut, 1000),
    cek, dibuat: s1.v, disetujui: { nama: '', jabatan: '', ttd: '' },
  } };
}

function prep(b) {
  const tipe = b && b.t;
  if (tipe !== 'plan' && tipe !== 'report') return { err: 'Jenis dokumen tidak dikenal.' };
  const tanggal = String(b.tanggal || '');
  if (!isDate(tanggal) || tanggal > jakartaToday()) return { err: 'Tanggal tidak valid atau melewati hari ini.' };
  const r = tipe === 'plan' ? cleanPlan(b.data || {}) : cleanReport(b.data || {});
  if (r.err) return r;
  return { tipe, tanggal, data: r.data };
}

async function nextNo(sql, tipe, tanggal) {
  const y = tanggal.slice(0, 4);
  const pre = tipe === 'plan' ? 'LP' : 'LR';
  const n = (await sql`SELECT count(*)::int AS n FROM lifting_doc WHERE tipe = ${tipe} AND to_char(tanggal, 'YYYY') = ${y}`)[0].n;
  return (i) => `${pre}/${y}/${tanggal.slice(5, 7)}/${String(n + 1 + i).padStart(3, '0')}`;
}

// Buat dokumen baru (admin login).
export async function POST(req) {
  const b = await req.json().catch(() => null);
  const r = prep(b);
  if (r.err) return bad(r.err);
  const sql = db();
  let planId = null;
  if (r.tipe === 'report' && b.plan_id) {
    const pl = (await sql`SELECT id, no_dok FROM lifting_doc WHERE id = ${Number(b.plan_id)} AND tipe = 'plan'`)[0];
    if (pl) { planId = Number(pl.id); r.data.plan_no = pl.no_dok; }
  }
  const mk = await nextNo(sql, r.tipe, r.tanggal);
  for (let i = 0; i < 5; i++) {
    const no = mk(i);
    try {
      const row = (await sql`INSERT INTO lifting_doc (tipe, no_dok, tanggal, plan_id, data) VALUES (${r.tipe}, ${no}, ${r.tanggal}::date, ${planId}, ${JSON.stringify(r.data)}::jsonb) RETURNING id`)[0];
      return NextResponse.json({ ok: true, id: Number(row.id), no_dok: no });
    } catch (e) {
      if (!/duplicate|unique/i.test(String(e && e.message))) return bad('Gagal menyimpan dokumen.', 500);
    }
  }
  return bad('Nomor dokumen bentrok, coba lagi.', 409);
}

// Ubah dokumen (kata sandi edit).
export async function PUT(req) {
  if (!(await isUnlockedReq(req))) return bad('Terkunci. Buka kunci terlebih dahulu.', 423);
  const b = await req.json().catch(() => null);
  const id = Number(b && b.id);
  if (!id) return bad('Dokumen tidak dikenal.');
  const r = prep(b);
  if (r.err) return bad(r.err);
  const sql = db();
  const cur = (await sql`SELECT id, tipe, data FROM lifting_doc WHERE id = ${id}`)[0];
  if (!cur) return bad('Dokumen tidak ditemukan.', 404);
  if (cur.tipe !== r.tipe) return bad('Jenis dokumen tidak cocok.');
  // Approval dibuat terpisah lewat halaman approval; ubah dokumen tidak menghapusnya.
  r.data.disetujui = (cur.data && cur.data.disetujui) || r.data.disetujui;
  await sql`UPDATE lifting_doc SET tanggal = ${r.tanggal}::date, data = ${JSON.stringify(r.data)}::jsonb, updated_at = now() WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}

// Hapus dokumen (kata sandi edit).
export async function DELETE(req) {
  if (!(await isUnlockedReq(req))) return bad('Terkunci. Buka kunci terlebih dahulu.', 423);
  const b = await req.json().catch(() => null);
  const id = Number(b && b.id);
  if (!id) return bad('Dokumen tidak dikenal.');
  const del = await db()`DELETE FROM lifting_doc WHERE id = ${id} RETURNING id`;
  if (!del.length) return bad('Dokumen tidak ditemukan.', 404);
  return NextResponse.json({ ok: true });
}
