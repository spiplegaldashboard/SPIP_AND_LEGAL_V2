import { redirect } from 'next/navigation';
import MHead from '@/components/m/MHead';
import { db } from '@/lib/db';
import { jakartaToday } from '@/lib/format';
import LiftingForm from '@/components/LiftingForm';
import { emptyPlan, emptyReport } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Form Lifting' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
// Buat atau ubah Lifting Plan / Lifting Report. Membuat baru cukup login admin; mengubah butuh kata sandi edit.
// Buat Lifting Plan / Report di HP. Mengubah dokumen lama dilakukan lewat tampilan komputer.
export default async function Page({ searchParams }) {
  const sp = searchParams || {};
  const t = one(sp.t) === 'report' ? 'report' : 'plan';
  const id = Number(one(sp.id)) || 0;
  if (id) redirect(`/admin/lifting/form?t=${t}&id=${id}`);
  const today = jakartaToday();
  const initial = { tanggal: today, data: t === 'plan' ? emptyPlan() : emptyReport() };
  let planOptions = [];
  let cranes = [];
  try {
    if (t === 'report') {
      const rows = await db()`SELECT id, no_dok, data FROM lifting_doc WHERE tipe = 'plan' ORDER BY tanggal DESC, id DESC LIMIT 60`;
      planOptions = rows.map((r) => ({ id: Number(r.id), no_dok: r.no_dok, pekerjaan: r.data.pekerjaan || '', lokasi: r.data.lokasi || '', crane_unit: (r.data.crane || {}).unit || '', personel: { operator: (r.data.personel || {}).operator || '', rigger: (r.data.personel || {}).rigger || '', signalman: (r.data.personel || {}).signalman || '', supervisor: (r.data.personel || {}).supervisor || '' } }));
    }
    if (t === 'plan') cranes = (await db()`SELECT kode FROM p2h_unit WHERE is_active AND tpl_key = 'crane-truck' ORDER BY kode`).map((x) => x.kode);
  } catch { /* opsional */ }
  return (
    <>
      <MHead title={t === 'plan' ? 'Lifting Plan' : 'Lifting Report'} sub="Mobile crane" back={`/m/lifting?t=${t}`} />
      <LiftingForm mb t={t} initial={initial} planOptions={planOptions} cranes={cranes} today={today} />
    </>
  );
}
