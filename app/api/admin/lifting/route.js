import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isUnlockedReq } from '@/lib/guard';
import { createLifting, prep } from '@/lib/liftingSave';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Buat dokumen baru (admin login).
export async function POST(req) {
  const b = await req.json().catch(() => null);
  const r = await createLifting(b);
  if (r.err) return bad(r.err, r.status);
  return NextResponse.json({ ok: true, id: r.id, no_dok: r.no_dok });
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
