import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { isUnlocked } from '@/lib/guard';
import { fmtDate } from '@/lib/format';
import PrintHead from '@/components/PrintHead';
import PrintButton from '@/components/PrintButton';
import LiftingDelete from '@/components/LiftingDelete';
import { CAT_LABEL, HASIL_LABEL, INSIDEN_LABEL, PLAN_CHECK, REPORT_CHECK, LIFT_REF, calcPlan, fmtKg, fmtPct, planChecklistFlat } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Cetak Lifting' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const A = { ok: 'Ya', bad: 'Tidak', na: 'N/A' };
const Sig = ({ s, role }) => (
  <div className="lf-p-sig">
    <b>{role}</b>
    <div className="lf-p-box">{s && s.ttd ? <img src={s.ttd} alt={`Tanda tangan ${s.nama}`} /> : null}</div>
    <span>{(s && s.nama) || '................................'}</span>
    <small>{(s && s.jabatan) || ''}</small>
  </div>
);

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
  const c = plan ? calcPlan(d) : null;
  const flat = planChecklistFlat();
  return (
    <>
      <div className="row noprint" style={{ marginBottom: 8 }}>
        <Link className="btn" href={`/admin/lifting?t=${r.tipe}`}>← Daftar</Link>
        <PrintButton label="Cetak" />
        {unlocked ? <><Link className="btn" href={`/admin/lifting/form?t=${r.tipe}&id=${r.id}`}>Ubah</Link><LiftingDelete id={Number(r.id)} label={r.no_dok} back={`/admin/lifting?t=${r.tipe}`} /></> : null}
        {!plan ? null : <Link className="btn primary" href="/admin/lifting/form?t=report">Buat Lifting Report</Link>}
      </div>
      <article className="card p2h-record lf-doc">
        <PrintHead title={plan ? 'LIFTING PLAN' : 'LIFTING REPORT'} sub={`Mobile crane · ${r.no_dok}`} />
        <h1 style={{ marginTop: 0 }}>{plan ? 'Lifting Plan' : 'Lifting Report'} mobile crane</h1>
        <table className="p2h-meta">
          <tbody>
            <tr><th>No. dokumen</th><td>{r.no_dok}</td><th>Tanggal</th><td>{fmtDate(r.tgl)}</td></tr>
            <tr><th>Pekerjaan</th><td colSpan={3}>{d.pekerjaan}</td></tr>
            <tr><th>Lokasi</th><td>{d.lokasi || '–'}</td><th>{plan ? 'Unit crane' : 'Unit crane'}</th><td>{plan ? (d.crane || {}).unit : d.crane_unit}</td></tr>
            {!plan && <tr><th>No. Lifting Plan</th><td>{d.plan_no || '–'}</td><th>Waktu</th><td>{(d.waktu || {}).mulai || '–'} s/d {(d.waktu || {}).selesai || '–'}</td></tr>}
            <tr><th>Dasar</th><td colSpan={3}>{LIFT_REF.replace('Acuan: ', '')}</td></tr>
          </tbody>
        </table>

        {plan ? (
          <>
            <h3>1. Data crane</h3>
            <table className="p2h-meta"><tbody>
              <tr><th>Merk / type</th><td>{d.crane.merk || '–'}</td><th>Kapasitas maksimum</th><td>{d.crane.kapasitas_t} ton</td></tr>
              <tr><th>No. uji riksa / SILO</th><td>{d.crane.no_uji || '–'}</td><th>Berlaku sampai</th><td>{d.crane.uji_berlaku ? fmtDate(d.crane.uji_berlaku) : '–'}</td></tr>
              <tr><th>Panjang boom</th><td>{d.crane.panjang_boom_m || '–'} m</td><th>Radius kerja</th><td>{d.crane.radius_m} m</td></tr>
              <tr><th>Sudut boom</th><td>{d.crane.sudut_boom || '–'}</td><th>Counterweight / outrigger</th><td>{d.crane.counterweight || '–'} / {d.crane.outrigger || '–'}</td></tr>
            </tbody></table>

            <h3>2. Beban dan rigging</h3>
            <table className="p2h-meta"><tbody>
              <tr><th>Nama beban</th><td>{d.beban.nama || '–'}</td><th>Dimensi</th><td>{d.beban.dimensi || '–'}</td></tr>
              <tr><th>Berat beban</th><td>{fmtKg(d.beban.berat_kg)} kg</td><th>Titik berat</th><td>{d.beban.titik_berat || '–'}</td></tr>
            </tbody></table>
            <div className="tscroll"><table className="gt-fit">
              <thead><tr><th className="l">Rigging</th><th>Jumlah</th><th>SWL (kg)</th><th>Berat (kg)</th></tr></thead>
              <tbody>{(d.rigging || []).map((g, i) => <tr key={i}><td className="l">{g.nama}</td><td>{g.jumlah}</td><td>{g.swl_kg}</td><td>{g.berat_kg}</td></tr>)}</tbody>
            </table></div>

            <h3>3. Perhitungan kapasitas</h3>
            <table className="p2h-meta"><tbody>
              <tr><th>Berat beban</th><td>{fmtKg(c.beban)} kg</td><th>Hook block / headache ball</th><td>{fmtKg(c.hook)} kg</td></tr>
              <tr><th>Berat rigging</th><td>{fmtKg(c.rig)} kg</td><th>Total beban terpasang</th><td><b>{fmtKg(c.total)} kg</b></td></tr>
              <tr><th>Kapasitas pada radius (load chart)</th><td>{fmtKg(c.kap)} kg</td><th>Pemakaian kapasitas</th><td><b>{fmtPct(c.util)}</b></td></tr>
              <tr><th>Kategori</th><td colSpan={3}><b>{CAT_LABEL[c.cat]}</b>{c.msgs.length ? ` — ${c.msgs.join(' ')}` : ''}</td></tr>
              <tr><th>Angin / batas</th><td>{c.angin} / {c.batas} km/jam</td><th>Cuaca / tanah</th><td>{(d.kondisi || {}).cuaca || '–'} / {(d.kondisi || {}).tanah || '–'}</td></tr>
            </tbody></table>

            <h3>4. Personel</h3>
            <table className="p2h-meta"><tbody>
              <tr><th>Operator</th><td>{d.personel.operator} {d.personel.nrp_operator ? `(${d.personel.nrp_operator})` : ''}</td><th>Rigger</th><td>{d.personel.rigger}</td></tr>
              <tr><th>Signalman</th><td>{d.personel.signalman}</td><th>Supervisor lifting</th><td>{d.personel.supervisor}</td></tr>
              <tr><th>Appointed person</th><td colSpan={3}>{d.personel.ap || '–'}</td></tr>
            </tbody></table>
            {d.langkah ? <><h3>5. Langkah kerja</h3><p style={{ whiteSpace: 'pre-wrap' }}>{d.langkah}</p></> : null}

            <h3>{d.langkah ? '6' : '5'}. Checklist pra-angkat</h3>
            <div className="tscroll"><table className="gt-fit">
              <thead><tr><th>No</th><th className="l">Poin</th><th>Terpenuhi</th></tr></thead>
              <tbody>{flat.map((it, i) => (
                <tr key={i}><td>{i + 1}</td><td className="l">{it.t}</td><td><b>{A[(d.cek || [])[i]] || '–'}</b></td></tr>
              ))}</tbody>
            </table></div>
          </>
        ) : (
          <>
            <h3>1. Pelaksanaan</h3>
            <table className="p2h-meta"><tbody>
              <tr><th>Berat beban aktual</th><td>{fmtKg((d.aktual || {}).berat_kg)} kg</td><th>Radius aktual</th><td>{(d.aktual || {}).radius_m} m</td></tr>
              <tr><th>Angin saat lifting</th><td>{(d.aktual || {}).angin_kmh} km/jam</td><th>Hasil</th><td><b>{HASIL_LABEL[d.hasil]}</b></td></tr>
              <tr><th>Operator</th><td>{(d.personel || {}).operator}</td><th>Rigger</th><td>{(d.personel || {}).rigger}</td></tr>
              <tr><th>Signalman</th><td>{(d.personel || {}).signalman}</td><th>Supervisor lifting</th><td>{(d.personel || {}).supervisor}</td></tr>
              <tr><th>Kejadian tidak diinginkan</th><td colSpan={3}><b>{INSIDEN_LABEL[d.insiden]}</b></td></tr>
            </tbody></table>
            <h3>2. Checklist pelaksanaan</h3>
            <div className="tscroll"><table className="gt-fit">
              <thead><tr><th>No</th><th className="l">Poin</th><th>Terpenuhi</th></tr></thead>
              <tbody>{REPORT_CHECK.map((tx, i) => <tr key={i}><td>{i + 1}</td><td className="l">{tx}</td><td><b>{A[(d.cek || [])[i]] || '–'}</b></td></tr>)}</tbody>
            </table></div>
            <h3>3. Uraian, temuan, dan tindak lanjut</h3>
            <table className="p2h-meta"><tbody>
              <tr><th>Uraian pelaksanaan</th><td style={{ whiteSpace: 'pre-wrap' }}>{d.uraian || '–'}</td></tr>
              <tr><th>Temuan / ketidaksesuaian</th><td style={{ whiteSpace: 'pre-wrap' }}>{d.temuan || '–'}</td></tr>
              <tr><th>Tindak lanjut</th><td style={{ whiteSpace: 'pre-wrap' }}>{d.tindak_lanjut || '–'}</td></tr>
            </tbody></table>
          </>
        )}

        <div className="lf-p-sigs">
          <Sig s={d.dibuat} role="Dibuat oleh" />
          <Sig s={d.disetujui} role="Disetujui oleh" />
        </div>
      </article>
    </>
  );
}
