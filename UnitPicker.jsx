import Link from 'next/link';
import { tplName } from '@/lib/p2h';

// Daftar unit alat angkat per jenis. mk(unit) = alamat tujuan tiap unit.
export default function UnitPicker({ units, q, mk, action }) {
  const groups = new Map();
  units.forEach((u) => { const a = groups.get(u.tpl_key) || []; a.push(u); groups.set(u.tpl_key, a); });
  return (
    <>
      <form method="get" action={action} className="mb-search solo">
        <input type="search" name="q" defaultValue={q} placeholder="Cari kode unit atau lokasi" aria-label="Cari unit" maxLength={40} />
      </form>
      {units.length === 0 && <p className="mb-empty">{q ? 'Unit tidak ditemukan.' : 'Belum ada unit alat angkat terdaftar. Hubungi admin.'}</p>}
      {[...groups.entries()].map(([k, arr]) => (
        <section key={k} className="mb-card">
          <h2 className="mb-h">{tplName(k)} <small>{arr.length} unit</small></h2>
          <div className="mb-pills">
            {arr.map((u) => <Link key={u.slug} href={mk(u)} className="mb-pill"><b>{u.kode}</b>{u.lokasi ? <small>{u.lokasi}</small> : null}</Link>)}
          </div>
        </section>
      ))}
    </>
  );
}
