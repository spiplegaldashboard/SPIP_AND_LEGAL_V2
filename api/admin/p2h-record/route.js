import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isUnlockedReq } from '@/lib/guard';
import { isDate, jakartaToday } from '@/lib/format';
import { NRP_RE, cleanNrp, cleanText } from '@/lib/validate';
import { p2hStatus, p2hTemplate } from '@/lib/p2hTemplates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });
const SHIFT_OK = ['Shift 1', 'Shift 2'];

// Menyusun items dari template unit: checklist selalu mengikuti jenis alat unit. answers = [{r, n}] sesuai urutan template.
function buildItems(tpl, answers) {
  if (!Array.isArray(answers) || answers.length !== tpl.items.length) return { err: 'Daftar poin tidak cocok dengan jenis alat unit. Pilih unit lalu isi checklist-nya lagi.' };
  const items = [];
  for (let i = 0; i < tpl.items.length; i++) {
    const a = answers[i] || {};
    if (!['ok', 'bad', 'na'].includes(a.r)) return { err: `Poin ${i + 1} belum dijawab.` };
    const n = cleanText(a.n, 500);
    if (a.r === 'bad' && n.length < 3) return { err: `Jelaskan kerusakan pada poin ${i + 1}.` };
    items.push({ g: tpl.items[i].g, t: tpl.items[i].t, k: tpl.items[i].k, r: a.r, n: a.r === 'bad' ? n : '' });
  }
  return { items };
}

// Ubah satu hasil P2H (admin, terkunci kata sandi edit). Unit boleh diganti: checklist mengikuti template unit baru.
export async function PUT(req) {
  if (!(await isUnlockedReq(req))) return bad('Terkunci. Buka kunci terlebih dahulu.', 423);
  const b = await req.json().catch(() => null);
  const id = Number(b && b.id);
  if (!id) return bad('Data P2H tidak dikenal.');
  const sql = db();
  const cur = (await sql`SELECT id, unit_id, tpl_key FROM p2h_log WHERE id = ${id}`)[0];
  if (!cur) return bad('Data P2H tidak ditemukan.', 404);

  const unitId = Number(b.unit_id) || Number(cur.unit_id);
  const unit = (await sql`SELECT id, tpl_key FROM p2h_unit WHERE id = ${unitId}`)[0];
  if (!unit) return bad('Unit tidak ditemukan.', 404);
  const tpl = p2hTemplate(unit.tpl_key);
  if (!tpl) return bad('Jenis alat unit belum dikenal.', 409);

  const date = String(b.tanggal || '');
  const shift = String(b.shift || '');
  const nrp = cleanNrp(b.nrp);
  const nama = cleanText(b.nama, 80);
  const meter = cleanText(b.meter, 20);
  const catatan = cleanText(b.catatan, 500);
  if (!isDate(date) || date > jakartaToday()) return bad('Tanggal tidak valid atau melewati hari ini.');
  if (!SHIFT_OK.includes(shift)) return bad('Shift harus Shift 1 atau Shift 2.');
  if (!NRP_RE.test(nrp)) return bad('NRP tidak valid. Gunakan 4 sampai 15 huruf atau angka.');
  if (nama.length < 2) return bad('Nama operator wajib diisi.');
  if (tpl.meter && !/^[0-9][0-9.,]{0,18}$/.test(meter)) return bad(`${tpl.meter} wajib diisi dengan angka.`);

  const r = buildItems(tpl, b.items);
  if (r.err) return bad(r.err);
  const status = p2hStatus(r.items);

  await sql`UPDATE p2h_log SET unit_id = ${unit.id}, tanggal = ${date}::date, shift = ${shift}, nrp = ${nrp}, nama = ${nama}, meter = ${meter},
                   tpl_key = ${tpl.key}, status = ${status}, items = ${JSON.stringify(r.items)}::jsonb, catatan = ${catatan}
             WHERE id = ${id}`;
  // Nomor poin bisa bergeser bila jenis alat berubah, jadi catatan perbaikan lama dilepas.
  if (cur.tpl_key !== tpl.key) await sql`DELETE FROM p2h_finding_log WHERE fid LIKE ${`${id}:%`}`;
  return NextResponse.json({ ok: true, status });
}

// Hapus satu hasil P2H beserta catatan perbaikan temuannya.
export async function DELETE(req) {
  if (!(await isUnlockedReq(req))) return bad('Terkunci. Buka kunci terlebih dahulu.', 423);
  const b = await req.json().catch(() => null);
  const id = Number(b && b.id);
  if (!id) return bad('Data P2H tidak dikenal.');
  const sql = db();
  const del = await sql`DELETE FROM p2h_log WHERE id = ${id} RETURNING id`;
  if (!del.length) return bad('Data P2H tidak ditemukan.', 404);
  await sql`DELETE FROM p2h_finding_log WHERE fid LIKE ${`${id}:%`}`;
  return NextResponse.json({ ok: true });
}

// Impor / update hasil P2H dari Excel. Satu baris = satu P2H: kode unit, tanggal, shift, nama, NRP, HM, nomor poin rusak, catatan.
// Checklist disusun otomatis dari jenis alat unit: nomor yang tercantum = Rusak, selebihnya = Baik. Kunci pembaruan: unit + tanggal + shift + NRP.
export async function POST(req) {
  if (!(await isUnlockedReq(req))) return bad('Terkunci. Buka kunci terlebih dahulu.', 423);
  const b = await req.json().catch(() => null);
  const rows = b && Array.isArray(b.rows) ? b.rows.slice(0, 400) : [];
  if (!rows.length) return bad('Tidak ada data.');
  const sql = db();
  const today = jakartaToday();
  const units = await sql`SELECT id, kode, tpl_key FROM p2h_unit WHERE is_active`;
  const byKode = new Map(units.map((u) => [String(u.kode).toLowerCase(), u]));
  let added = 0;
  let updated = 0;
  const errors = [];
  for (const [i, x] of rows.entries()) {
    const no = x.n || i + 1;
    const unit = byKode.get(String(x.kode || '').trim().toLowerCase());
    if (!unit) { errors.push(`Baris ${no}: unit "${x.kode || ''}" belum terdaftar.`); continue; }
    const tpl = p2hTemplate(unit.tpl_key);
    if (!tpl) { errors.push(`Baris ${no}: jenis alat unit belum dikenal.`); continue; }
    const date = String(x.tanggal || '');
    const shift = String(x.shift || '');
    const nrp = cleanNrp(x.nrp);
    const nama = cleanText(x.nama, 80);
    const meter = cleanText(x.meter, 20);
    const catatan = cleanText(x.catatan, 500);
    if (!isDate(date) || date > today) { errors.push(`Baris ${no}: tanggal tidak valid atau melewati hari ini.`); continue; }
    if (!SHIFT_OK.includes(shift)) { errors.push(`Baris ${no}: shift harus Shift 1 atau Shift 2.`); continue; }
    if (!NRP_RE.test(nrp)) { errors.push(`Baris ${no}: NRP tidak valid.`); continue; }
    if (nama.length < 2) { errors.push(`Baris ${no}: nama operator kosong.`); continue; }
    if (tpl.meter && !/^[0-9][0-9.,]{0,18}$/.test(meter)) { errors.push(`Baris ${no}: ${tpl.meter} harus angka.`); continue; }
    const rusak = new Set((Array.isArray(x.rusak) ? x.rusak : []).map(Number));
    if ([...rusak].some((k) => !Number.isInteger(k) || k < 1 || k > tpl.items.length)) { errors.push(`Baris ${no}: nomor poin rusak harus 1 sampai ${tpl.items.length}.`); continue; }
    const items = tpl.items.map((it, k) => ({ g: it.g, t: it.t, k: it.k, r: rusak.has(k + 1) ? 'bad' : 'ok', n: rusak.has(k + 1) ? (catatan || 'Dicatat dari Excel') : '' }));
    const status = p2hStatus(items);
    const ex = (await sql`SELECT id, tpl_key FROM p2h_log WHERE unit_id = ${unit.id} AND tanggal = ${date}::date AND shift = ${shift} AND nrp = ${nrp} ORDER BY id LIMIT 1`)[0];
    if (ex) {
      await sql`UPDATE p2h_log SET nama = ${nama}, meter = ${meter}, tpl_key = ${tpl.key}, status = ${status}, items = ${JSON.stringify(items)}::jsonb, catatan = ${catatan} WHERE id = ${ex.id}`;
      updated += 1;
    } else {
      await sql`INSERT INTO p2h_log (unit_id, tanggal, shift, nrp, nama, meter, tpl_key, status, items, catatan)
                VALUES (${unit.id}, ${date}::date, ${shift}, ${nrp}, ${nama}, ${meter}, ${tpl.key}, ${status}, ${JSON.stringify(items)}::jsonb, ${catatan})`;
      added += 1;
    }
  }
  if (!added && !updated) return bad(errors.slice(0, 5).join(' ') || 'Tidak ada baris yang tersimpan.', 422);
  return NextResponse.json({ ok: true, added, updated, errors: errors.slice(0, 20) });
}
