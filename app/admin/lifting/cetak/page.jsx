import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { isUnlocked } from '@/lib/guard';
import LiftingDoc from '@/components/LiftingDoc';
import P2hApproval from '@/components/P2hApproval';
import PrintButton from '@/components/PrintButton';
import LiftingDelete from '@/components/LiftingDelete';
import { isApproved } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Cetak Lifting' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
// Dokumen Lifting Plan / Lifting Report yang bisa dicetak (kop berlogo KPP Mining).
export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const id = Number(one(sp.id));
  if (!Number.isInteger(id) || id < 1) notFound();
  const r = (await db()`SELECT id, tipe, no_dok, tanggal::text AS tgl, plan_id, data FROM lifting_doc WHERE id = ${id}`)[0];
  if (!r) notFound();
  const d = r.data || {};
  const plan = r.tipe === 'plan';
  const unlocked = await isUnlocked();
  const appr = isApproved(d);
  return (
    <>
      <div className="row noprint" style={{ marginBottom: 8 }}>
        <Link className="btn" href={`/admin/lifting?t=${r.tipe}`}>← Daftar</Link>
        <PrintButton label="Cetak" />
        {unlocked ? <><Link className="btn" href={`/admin/lifting/form?t=${r.tipe}&id=${r.id}`}>Ubah</Link><LiftingDelete id={Number(r.id)} label={r.no_dok} back={`/admin/lifting?t=${r.tipe}`} /></> : null}
        {!plan ? null : <Link className="btn primary" href="/admin/lifting/form?t=report">Buat Lifting Report</Link>}
      </div>
      <LiftingDoc r={r} />
      <div className="noprint" style={{ marginTop: 14 }}>
        {appr ? <p className="appr-msg ok">Sudah disetujui oleh {d.disetujui.nama} ({d.disetujui.jabatan}){d.disetujui.waktu ? ` pada ${d.disetujui.waktu} WIB` : ''}.</p> : <P2hApproval id={Number(r.id)} endpoint="/api/admin/lifting-approve" what={plan ? 'Lifting Plan' : 'Lifting Report'} backTo={`/admin/lifting/cetak?id=${r.id}`} />}
      </div>
    </>
  );
}
