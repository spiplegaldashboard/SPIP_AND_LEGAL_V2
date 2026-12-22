import Link from 'next/link';
import MHead from '@/components/m/MHead';
import MRing from '@/components/m/MRing';
import MPrint from '@/components/m/MPrint';
import MApprove from '@/components/m/MApprove';
import LiftingDoc from '@/components/LiftingDoc';
import { db } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { CAT_LABEL, HASIL_LABEL, INSIDEN_LABEL, REPORT_CHECK, calcPlan, fmtKg, fmtPct, isApproved, planChecklistFlat } from '@/lib/lifting';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Lihat Lifting' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

const R = ({ k, v }) => <div className="mbf-row"><span className="mbf-lbl">{k}</span><b>{v === 0 || v ? v : '–'}</b></div>;

// Lihat dan cetak Lifting Plan / Report di HP: ringkasan kartu rapi di layar, dokumen A4 satu lembar saat dicetak.
export default async function Page({ searchParams }) {
  const id = Number(one(searchParams.id));
  let r = null;
  if (Number.isInteger(id) && id > 0) {
    try { r = (await db()`SELECT id, tipe, no_dok, tanggal::text AS tgl, plan_id, data FROM lifting_doc WHERE id = ${id}`)[0] || null; } catch { r = null; }
  }
  if (!r) return (<><MHead title="Lifting" back="/m/lifting" /><p className="mb-empty">Dokumen tidak ditemukan.</p></>);
  const d = r.data || {};
  const plan = r.tipe === 'plan';
  const c = plan ? calcPlan(d) : null;
  const appr = isApproved(d);
  const what = plan ? 'Lifting Plan' : 'Lifting Report';
  const items = plan ? planChecklistFlat().map((x) => x.t) : REPORT_CHECK;
  const cek = d.cek || [];
  const nOk = cek.filter((x) => x === 'ok').length; const nBad = cek.filter((x) => x === 'bad').length; const nNa = cek.filter((x) => x === 'na').length;
  const badItems = items.map((t, i) => [t, cek[i]]).filter((x) => x[1] === 'bad');
  const util = c ? Math.min(100, c.util) : 0;
  const utilColor = !c ? '#4ade80' : c.cat === 'kritis' ? '#fbbf24' : c.cat === 'dilarang' ? '#f87171' : '#4ade80';
  const here = `/m/lifting/lihat?id=${r.id}`;
  return (
    <>
      <div className="mb-screen">
        <MHead title={r.no_dok} sub={`${what} mobile crane · ${fmtDate(r.tgl)}`} back={`/m/lifting?t=${r.tipe}`} />
        <section className="mbf-card">
          <R k="Pekerjaan" v={d.pekerjaan} />
          <R k="Lokasi" v={d.lokasi} />
          <R k="Unit crane" v={plan ? (d.crane || {}).unit : d.crane_unit} />
          {!plan && <R k="No. Lifting Plan" v={d.plan_no} />}
          {!plan && <R k="Waktu" v={`${(d.waktu || {}).mulai || '–'} s/d ${(d.waktu || {}).selesai || '–'}`} />}
          <div className="mbf-row"><span className="mbf-lbl">Approval atasan</span><b className={`mbf-res ${appr ? 'ok' : 'bad'}`}>{appr ? 'Sudah disetujui' : 'Belum disetujui'}</b></div>
        </section>

        {plan && (
          <section className="mbf-card">
            <h2 className="mbf-h">Pemakaian kapasitas</h2>
            <div className="mr-wrap">
              <MRing size={132} stroke={13} segs={[{ n: util, color: utilColor }, { n: 100 - util, color: 'rgba(255,255,255,0.1)' }]} total={100} label={`Pemakaian kapasitas ${fmtPct(c.util)}`}>
                <b className="mr-v">{fmtPct(c.util)}</b><span className="mr-s">dari kapasitas</span>
              </MRing>
              <div className="mr-tbl">
                <R k="Berat beban" v={`${fmtKg(c.beban)} kg`} />
                <R k="Rigging" v={`${fmtKg(c.rig)} kg`} />
                <R k="Hook block" v={`${fmtKg(c.hook)} kg`} />
                <R k="Total terpasang" v={`${fmtKg(c.total)} kg`} />
                <R k="Kapasitas radius" v={`${fmtKg(c.kap)} kg`} />
              </div>
            </div>
            <div className={`mbf-banner ${c.cat === 'rutin' ? 'ok' : 'warn'}`}><b>{CAT_LABEL[c.cat]}</b>{c.msgs.length ? <span>{c.msgs.join(' ')}</span> : null}</div>
          </section>
        )}

        {plan && (
          <section className="mbf-card">
            <h2 className="mbf-h">Crane dan beban</h2>
            <R k="Merk / type" v={d.crane.merk} />
            <R k="Kapasitas maksimum" v={`${d.crane.kapasitas_t} ton`} />
            <R k="No. uji riksa / SILO" v={d.crane.no_uji} />
            <R k="Berlaku sampai" v={d.crane.uji_berlaku ? fmtDate(d.crane.uji_berlaku) : ''} />
            <R k="Boom / radius / sudut" v={`${d.crane.panjang_boom_m || '–'} m / ${d.crane.radius_m} m / ${d.crane.sudut_boom || '–'}`} />
            <R k="Counterweight / outrigger" v={`${d.crane.counterweight || '–'} / ${d.crane.outrigger || '–'}`} />
            <R k="Nama beban" v={d.beban.nama} />
            <R k="Dimensi / titik berat" v={`${d.beban.dimensi || '–'} / ${d.beban.titik_berat || '–'}`} />
            <R k="Angin / batas" v={`${c.angin} / ${c.batas} km/jam`} />
            <R k="Cuaca / tanah" v={`${(d.kondisi || {}).cuaca || '–'} / ${(d.kondisi || {}).tanah || '–'}`} />
            {(d.rigging || []).length > 0 && (
              <div className="mr-rig">
                <span className="mbf-lbl">Rigging</span>
                {d.rigging.map((g, i) => <div key={i} className="mr-rig-r"><b>{g.nama}</b><span>{g.jumlah} pcs · SWL {g.swl_kg} kg · {g.berat_kg} kg</span></div>)}
              </div>
            )}
          </section>
        )}

        {!plan && (
          <section className="mbf-card">
            <h2 className="mbf-h">Pelaksanaan</h2>
            <R k="Berat beban aktual" v={`${fmtKg((d.aktual || {}).berat_kg)} kg`} />
            <R k="Radius aktual" v={`${(d.aktual || {}).radius_m} m`} />
            <R k="Angin saat lifting" v={`${(d.aktual || {}).angin_kmh} km/jam`} />
            <R k="Hasil" v={HASIL_LABEL[d.hasil]} />
            <R k="Kejadian" v={INSIDEN_LABEL[d.insiden]} />
            {d.uraian ? <p className="mb-note">Uraian: {d.uraian}</p> : null}
            {d.temuan ? <p className="mb-note">Temuan: {d.temuan}</p> : null}
            {d.tindak_lanjut ? <p className="mb-note">Tindak lanjut: {d.tindak_lanjut}</p> : null}
          </section>
        )}

        <section className="mbf-card">
          <h2 className="mbf-h">Personel</h2>
          <R k="Operator" v={(d.personel || {}).operator} />
          <R k="Rigger" v={(d.personel || {}).rigger} />
          <R k="Signalman" v={(d.personel || {}).signalman} />
          <R k="Supervisor lifting" v={(d.personel || {}).supervisor} />
          {plan && <R k="Appointed person" v={(d.personel || {}).ap} />}
        </section>

        <section className="mbf-card">
          <h2 className="mbf-h">Checklist {plan ? 'pra-angkat' : 'pelaksanaan'}</h2>
          <div className="mr-wrap">
            <MRing size={112} stroke={13} segs={[{ n: nOk, color: '#4ade80' }, { n: nBad, color: '#f87171' }, { n: nNa, color: '#94a3b8' }]} label={`Terpenuhi ${nOk} dari ${items.length}`}>
              <b className="mr-v">{nOk}/{items.length}</b><span className="mr-s">terpenuhi</span>
            </MRing>
            <div className="mr-tbl">
              <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#4ade80' }} />Ya</span><b>{nOk}</b></div>
              <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#f87171' }} />Tidak</span><b>{nBad}</b></div>
              <div className="mbf-row"><span className="mbf-lbl"><i className="mr-dot" style={{ background: '#94a3b8' }} />N/A</span><b>{nNa}</b></div>
            </div>
          </div>
          {badItems.length > 0 && (
            <ul className="mbf-badlist">{badItems.map(([t], i) => <li key={i}><span>{t}</span></li>)}</ul>
          )}
        </section>

        <section className="mbf-card">
          <h2 className="mbf-h">Tanda tangan</h2>
          <div className="mbf-sigshow"><span>Dibuat oleh: {(d.dibuat || {}).nama} {(d.dibuat || {}).jabatan ? `(${d.dibuat.jabatan})` : ''}</span>{(d.dibuat || {}).ttd ? <img src={d.dibuat.ttd} alt="Tanda tangan pembuat" /> : null}</div>
          {appr
            ? <div className="mbf-sigshow"><span>Disetujui oleh: {d.disetujui.nama} ({d.disetujui.jabatan}){d.disetujui.waktu ? ` · ${d.disetujui.waktu} WIB` : ''}</span><img src={d.disetujui.ttd} alt="Tanda tangan atasan" /></div>
            : <p className="mbf-banner warn">Belum disetujui atasan. Tanda tangan atasan ditambahkan lewat form approval di bawah.</p>}
        </section>

        {!appr && <MApprove id={Number(r.id)} what={what} backTo={here} />}

        <MPrint label={appr ? 'Cetak / simpan PDF (1 lembar)' : 'Cetak / simpan PDF'} />
        {plan && <Link href="/m/lifting/form?t=report" className="mb-btn ghost block">Buat Lifting Report</Link>}
        <Link href={`/m/lifting?t=${r.tipe}`} className="mb-btn ghost block">Kembali ke daftar</Link>
      </div>
      <div className="lf-printonly"><LiftingDoc r={r} /></div>
    </>
  );
}
