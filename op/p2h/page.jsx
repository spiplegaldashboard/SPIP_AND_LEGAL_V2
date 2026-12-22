import OpShell from '@/components/op/OpShell';
import OpHead from '@/components/op/OpHead';
import UnitPicker from '@/components/op/UnitPicker';
import P2hScanner from '@/components/P2hScanner';
import { loadOpUnits } from '@/lib/opData';

export const metadata = { title: 'P2H' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

export default async function Page({ searchParams }) {
  const q = one((searchParams || {}).q).trim().slice(0, 40);
  let units = [];
  try { units = await loadOpUnits(q); } catch { units = []; }
  return (
    <OpShell>
      <OpHead title="P2H" sub="Pilih unit lalu isi checklist" back="/op" />
      <P2hScanner mb base="/op" />
      <UnitPicker units={units} q={q} action="/op/p2h" mk={(u) => `/op/unit/${u.slug}`} />
    </OpShell>
  );
}
