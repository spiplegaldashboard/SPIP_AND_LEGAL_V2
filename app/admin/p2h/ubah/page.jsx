import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { isUnlocked } from '@/lib/guard';
import { LockScreen } from '@/components/MappingLock';
import P2hTabs from '@/components/P2hTabs';
import P2hRecordForm from '@/components/P2hRecordForm';
import { P2H_TEMPLATES } from '@/lib/p2hTemplates';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Ubah P2H' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Ubah atau hapus satu hasil P2H. Hanya admin yang sudah membuka kunci edit.
export default async function Page({ searchParams }) {
  if (!(await isUnlocked())) return <LockScreen title="Ubah P2H terkunci" hint="Masukkan kata sandi edit untuk mengubah atau menghapus data P2H." />;
  const id = Number(one(searchParams && searchParams.id));
  if (!Number.isInteger(id) || id < 1) notFound();
  const rec = (await db()`SELECT id, unit_id, tanggal::text AS tgl, shift, nrp, nama, meter, tpl_key, items, catatan FROM p2h_log WHERE id = ${id}`)[0];
  if (!rec) notFound();
  const units = (await db()`SELECT id, kode, tpl_key FROM p2h_unit WHERE is_active OR id = ${rec.unit_id} ORDER BY kode`).map((u) => ({ id: Number(u.id), kode: u.kode, tpl_key: u.tpl_key }));
  const tpls = Object.fromEntries(P2H_TEMPLATES.map((t) => [t.key, { name: t.name, meter: t.meter || '', items: t.items.map((i) => ({ g: i.g, t: i.t, k: !!i.k })) }]));
  return (
    <>
      <P2hTabs />
      <div className="row" style={{ margin: '8px 0' }}>
        <Link className="btn" href={`/admin/p2h/f/${id}`}>Kembali ke form</Link>
        <Link className="btn" href="/admin/p2h/data">Data P2H</Link>
      </div>
      <h1>Ubah P2H</h1>
      <p className="muted small">Hasil, status, dan checklist dihitung ulang saat disimpan. Tanda tangan dan approval atasan tidak berubah.</p>
      <P2hRecordForm rec={{ ...rec, id, unit_id: Number(rec.unit_id) }} units={units} tpls={tpls} />
    </>
  );
}
