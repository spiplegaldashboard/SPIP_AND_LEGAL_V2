import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { NRP_RE, cleanNrp, cleanSignature, cleanText } from '@/lib/validate';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Approval Lifting Plan / Lifting Report oleh atasan, terpisah dari form pengajuan (sama seperti approval P2H).
// Dilindungi login (middleware); tidak memakai kunci edit.
export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return bad('Data tidak terbaca.');
  const id = Number(body.id);
  const nrp = cleanNrp(body.nrp);
  const nama = cleanText(body.name, 80);
  const jabatan = cleanText(body.jabatan, 60);
  const catatan = cleanText(body.note, 300);
  const ttd = cleanSignature(body.ttd);
  if (!Number.isInteger(id) || id < 1) return bad('Dokumen tidak dikenal.');
  if (!NRP_RE.test(nrp)) return bad('NRP atasan tidak valid. Gunakan 4 sampai 15 huruf atau angka.');
  if (nama.length < 2) return bad('Nama atasan wajib diisi.');
  if (jabatan.length < 2) return bad('Jabatan atasan wajib diisi.');
  if (!ttd) return bad('Tanda tangan atasan wajib diisi.');

  const sql = db();
  const r = (await sql`SELECT id, data FROM lifting_doc WHERE id = ${id}`)[0];
  if (!r) return bad('Dokumen tidak ditemukan.', 404);
  const d = r.data || {};
  if (d.disetujui && d.disetujui.ttd) return bad('Dokumen ini sudah disetujui.', 409);
  if (d.dibuat && String(d.dibuat.nama || '').trim().toLowerCase() === nama.toLowerCase()) return bad('Atasan tidak boleh sama dengan pembuat dokumen.', 409);

  const waktu = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16).split(' ');
  const [y, m, dd] = waktu[0].split('-');
  const val = { nama, jabatan, nrp, ttd, catatan, waktu: `${dd}/${m}/${y} ${waktu[1]}` };
  await sql`UPDATE lifting_doc SET data = jsonb_set(data, '{disetujui}', ${JSON.stringify(val)}::jsonb), updated_at = now()
            WHERE id = ${id} AND COALESCE(data->'disetujui'->>'ttd', '') = ''`;
  return NextResponse.json({ ok: true });
}
