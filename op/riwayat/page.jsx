import OpShell from '@/components/op/OpShell';
import OpHead from '@/components/op/OpHead';
import UnitPicker from '@/components/op/UnitPicker';
import { loadOpUnits } from '@/lib/opData';

export const metadata = { title: 'Riwayat P2H' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

export default async function Page({ searchParams }) {
  const q = one((searchParams || {}).q).trim().slice(0, 40);
  let units = [];
  try { units = await loadOpUnits(q); } catch { units = []; }
  return (
    <OpShell>
      <OpHead title="Riwayat P2H" sub="Pilih unit untuk melihat kalender dan daftar P2H" back="/op" />
      <UnitPicker units={units} q={q} action="/op/riwayat" mk={(u) => `/op/unit/${u.slug}/riwayat`} />
    </OpShell>
  );
}
