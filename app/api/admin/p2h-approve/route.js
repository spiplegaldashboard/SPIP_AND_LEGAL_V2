import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { NRP_RE, cleanNrp, cleanSignature, cleanText } from '@/lib/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Approval P2H oleh atasan (pengawas / foreman / superintendent) dengan tanda tangan digital.
// Dilindungi login (middleware), tidak memakai kunci edit supaya atasan tidak perlu kata sandi edit.
export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return bad('Data tidak terbaca.');
  const id = Number(body.id);
  const nrp = cleanNrp(body.nrp);
  const nama = cleanText(body.name, 80);
  const jabatan = cleanText(body.jabatan, 60);
  const catatan = cleanText(body.note, 300);
  const ttd = cleanSignature(body.ttd);
  if (!Number.isInteger(id) || id < 1) return bad('P2H tidak dikenal.');
  if (!NRP_RE.test(nrp)) return bad('NRP atasan tidak valid. Gunakan 4 sampai 15 huruf atau angka.');
  if (nama.length < 2) return bad('Nama atasan wajib diisi.');
  if (jabatan.length < 2) return bad('Jabatan atasan wajib diisi.');
  if (!ttd) return bad('Tanda tangan atasan wajib diisi.');

  const sql = db();
  const r = await sql`SELECT id, nrp, appr_at FROM p2h_log WHERE id = ${id}`;
  if (!r[0]) return bad('P2H tidak ditemukan.', 404);
  if (r[0].appr_at) return bad('P2H ini sudah disetujui.', 409);
  if (r[0].nrp === nrp) return bad('Atasan tidak boleh sama dengan pemeriksa (NRP sama).', 409);

  await sql`UPDATE p2h_log SET appr_at = now(), appr_nrp = ${nrp}, appr_nama = ${nama}, appr_jabatan = ${jabatan}, appr_ttd = ${ttd}, appr_catatan = ${catatan}
            WHERE id = ${id} AND appr_at IS NULL`;
  return NextResponse.json({ ok: true });
}
