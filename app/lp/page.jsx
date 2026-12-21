import MBrand from '@/components/m/MBrand';
import OsAttr from '@/components/m/OsAttr';
import LiftingForm from '@/components/LiftingForm';
import { db } from '@/lib/db';
import { jakartaToday } from '@/lib/format';
import { emptyPlan } from '@/lib/lifting';

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Form pengisian Lifting Plan mobile crane, tampilan menyesuaikan HP (iOS / Android).
export default async function Page({ searchParams }) {
  const ok = one((searchParams || {}).ok).replace(/[^A-Za-z0-9/_-]/g, '').slice(0, 30);
  const today = jakartaToday();
  let cranes = [];
  try { cranes = (await db()`SELECT kode FROM p2h_unit WHERE is_active AND tpl_key = 'crane-truck' ORDER BY kode`).map((x) => x.kode); } catch { cranes = []; }
  return (
    <div className="mb">
      <OsAttr />
      <div className="mb-body lp-body">
        <header className="mb-head2">
          <div className="mb-head-top"><span className="lp-tag">Lifting Plan</span><MBrand size="sm" /></div>
          <h1>Form Lifting Plan</h1>
          <p>Mobile crane · isi dari HP, kirim, lalu atasan menyetujui lewat aplikasi SPIP</p>
        </header>
        {ok ? (
          <section className="mbf-card lp-ok">
            <div className="lp-check" aria-hidden="true">✓</div>
            <h2 className="mbf-h">Lifting Plan terkirim</h2>
            <p className="mb-note">Nomor dokumen <b>{ok}</b>. Atasan akan menyetujui lewat menu Approval di aplikasi SPIP, lalu dokumen bisa dicetak satu lembar.</p>
            <a href="/lp" className="mb-btn block">Isi Lifting Plan lain</a>
          </section>
        ) : (
          <LiftingForm mb pub t="plan" initial={{ tanggal: today, data: emptyPlan() }} planOptions={[]} cranes={cranes} today={today} />
        )}
      </div>
    </div>
  );
}
