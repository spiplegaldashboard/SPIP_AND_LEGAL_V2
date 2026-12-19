import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { addDays, jakartaToday } from '@/lib/format';
import { p2hTemplate } from '@/lib/p2hTemplates';
import { SLUG_RE } from '@/lib/validate';
import MP2hForm from '@/components/m/MP2hForm';

async function loadUnit(slug) {
  if (!SLUG_RE.test(slug)) return null;
  const rows = await db()`SELECT id, slug, kode, tpl_key, lokasi, is_active FROM p2h_unit WHERE slug = ${slug}`;
  return rows[0] || null;
}

export async function generateMetadata({ params }) {
  const u = await loadUnit(params.slug);
  return { title: u ? `P2H ${u.kode}` : 'Unit tidak ditemukan' };
}

// Form P2H operator di dalam aplikasi /op.
export default async function Page({ params }) {
  const unit = await loadUnit(params.slug);
  if (!unit) notFound();
  const tpl = p2hTemplate(unit.tpl_key);
  if (!tpl || !unit.is_active) {
    return <div className="mb mbf"><div className="mbf-body"><p className="mb-empty">Unit ini tidak aktif atau jenisnya belum dikenal. Hubungi admin.</p><a href="/op/p2h" className="mb-btn block">Ke daftar unit</a></div></div>;
  }
  const today = jakartaToday();
  const last = await db()`SELECT shift, status, (appr_at IS NOT NULL) AS appr, to_char(created_at AT TIME ZONE 'Asia/Jakarta', 'HH24:MI') AS jam
    FROM p2h_log WHERE unit_id = ${unit.id} AND tanggal = ${today}::date ORDER BY created_at DESC LIMIT 1`;
  return (
    <MP2hForm
      base="/op"
      unit={{ slug: unit.slug, kode: unit.kode, lokasi: unit.lokasi }}
      tpl={{ key: tpl.key, name: tpl.name, ref: tpl.ref, meter: tpl.meter, items: tpl.items }}
      today={today}
      yesterday={addDays(today, -1)}
      todayLog={last[0] || null}
    />
  );
}
