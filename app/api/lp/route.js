import { NextResponse } from 'next/server';
import { createLifting } from '@/lib/liftingSave';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Pengisian Lifting Plan lewat link tersendiri (/lp), tanpa login. Hanya membuat dokumen baru jenis plan;
// persetujuan atasan, ubah, dan hapus tetap lewat aplikasi SPIP.
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b || b.t !== 'plan') return NextResponse.json({ error: 'Form ini hanya untuk Lifting Plan.' }, { status: 400 });
  const r = await createLifting({ t: 'plan', tanggal: b.tanggal, data: b.data });
  if (r.err) return NextResponse.json({ error: r.err }, { status: r.status || 400 });
  return NextResponse.json({ ok: true, id: r.id, no_dok: r.no_dok });
}
