import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { isUnlocked } from '@/lib/guard';
import { jakartaToday } from '@/lib/format';
import { LockScreen } from '@/components/MappingLock';
import LiftingForm from '@/components/LiftingForm';
import { emptyPlan, emptyReport } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Form Lifting' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const mergeDeep = (base, over) => {
  if (Array.isArray(base) || typeof base !== 'object' || base === null) return over === undefined || over === null ? base : over;
  const out = { ...base };
  Object.keys(over || {}).forEach((k) => { out[k] = k in base ? mergeDeep(base[k], over[k]) : over[k]; });
  return out;
};

// Buat atau ubah Lifting Plan / Lifting Report. Membuat baru cukup login admin; mengubah butuh kata sandi edit.
export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const t = one(sp.t) === 'report' ? 'report' : 'plan';
  const id = Number(one(sp.id)) || 0;
  if (id && !(await isUnlocked())) return <LockScreen title="Ubah Lifting terkunci" hint="Masukkan kata sandi edit untuk mengubah dokumen lifting." />;
  const today = jakartaToday();
  let initial = { tanggal: today, data: t === 'plan' ? emptyPlan() : emptyReport() };
  if (id) {
    const r = (await db()`SELECT id, tipe, tanggal::text AS tanggal, plan_id, data FROM lifting_doc WHERE id = ${id}`)[0];
    if (!r || r.tipe !== t) notFound();
    initial = { tanggal: r.tanggal, plan_id: r.plan_id, data: mergeDeep(t === 'plan' ? emptyPlan() : emptyReport(), r.data) };
  }
  let planOptions = [];
  let cranes = [];
  try {
    if (t === 'report' && !id) {
      const rows = await db()`SELECT id, no_dok, data FROM lifting_doc WHERE tipe = 'plan' ORDER BY tanggal DESC, id DESC LIMIT 60`;
      planOptions = rows.map((r) => ({ id: Number(r.id), no_dok: r.no_dok, pekerjaan: r.data.pekerjaan || '', lokasi: r.data.lokasi || '', crane_unit: (r.data.crane || {}).unit || '', personel: { operator: (r.data.personel || {}).operator || '', rigger: (r.data.personel || {}).rigger || '', signalman: (r.data.personel || {}).signalman || '', supervisor: (r.data.personel || {}).supervisor || '' } }));
    }
    if (t === 'plan') cranes = (await db()`SELECT kode FROM p2h_unit WHERE is_active AND tpl_key = 'crane-truck' ORDER BY kode`).map((x) => x.kode);
  } catch { /* opsional */ }
  return (
    <>
      <div className="row noprint" style={{ marginBottom: 8 }}><Link className="btn sm" href="/admin/lifting">← Daftar Lifting</Link></div>
      <h1>{id ? 'Ubah' : 'Buat'} {t === 'plan' ? 'Lifting Plan' : 'Lifting Report'} (mobile crane)</h1>
      <LiftingForm t={t} id={id || undefined} initial={initial} planOptions={planOptions} cranes={cranes} today={today} />
    </>
  );
}
