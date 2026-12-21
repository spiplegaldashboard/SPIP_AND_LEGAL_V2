'use client';

import { Fragment, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import SignaturePad from '@/components/SignaturePad';
import { PLAN_CHECK, REPORT_CHECK, calcPlan, CAT_LABEL, fmtKg, fmtPct, planChecklistFlat, LIFT_REF } from '@/lib/lifting';

const Inp = ({ label, v, on, type = 'text', ph, wide, ...r }) => (
  <label className={`field${wide ? ' wide' : ''}`}><span>{label}</span><input type={type} value={v ?? ''} onChange={(e) => on(e.target.value)} placeholder={ph} {...r} /></label>
);
const Radio = ({ name, v, set }) => (
  <span className="nowrap">
    {[['ok', 'Ya'], ['bad', 'Tidak'], ['na', 'N/A']].map(([k, l]) => (
      <label key={k} style={{ marginRight: 8 }}><input type="radio" name={name} checked={v === k} onChange={() => set(k)} /> {l}</label>
    ))}
  </span>
);

// Checklist versi HP: satu kartu per poin dengan tiga tombol besar.
const MbCheck = ({ items, vals, set, pre }) => (
  <div className="lf-mbq">
    {items.map((it, i) => (
      <Fragment key={i}>
        {it.g && (i === 0 || items[i - 1].g !== it.g) ? <p className="lf-mbg">{it.g}</p> : null}
        <div className="mbf-q">
          <div className="mbf-qt"><span className="lf-no">{i + 1}</span><span>{it.t}</span></div>
          <div className="mbf-seg" role="radiogroup" aria-label={`${pre} ${i + 1}`}>
            {[['ok', 'Ya'], ['bad', 'Tidak'], ['na', 'N/A']].map(([k, l]) => (
              <button key={k} type="button" role="radio" aria-checked={vals[i] === k} className={`${k}${vals[i] === k ? ' on' : ''}`} onClick={() => set(i, k)}>{l}</button>
            ))}
          </div>
        </div>
      </Fragment>
    ))}
  </div>
);

// Form Lifting Plan / Lifting Report (mobile crane). t = 'plan' | 'report'.
export default function LiftingForm({ t, initial, id, planOptions = [], cranes = [], today, mb = false, pub = false }) {
  const router = useRouter();
  const [tgl, setTgl] = useState(initial.tanggal || today);
  const [d, setD] = useState(initial.data);
  const [planId, setPlanId] = useState(initial.plan_id ? String(initial.plan_id) : '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (path) => (val) => setD((x) => {
    const n = JSON.parse(JSON.stringify(x));
    const ks = path.split('.');
    let o = n;
    ks.slice(0, -1).forEach((k) => { o = o[k]; });
    o[ks[ks.length - 1]] = val;
    return n;
  });
  const calc = useMemo(() => (t === 'plan' ? calcPlan(d) : null), [t, d]);
  const flat = planChecklistFlat();

  function pickPlan(v) {
    setPlanId(v);
    const p = planOptions.find((x) => String(x.id) === v);
    if (p) setD((x) => ({ ...x, pekerjaan: p.pekerjaan, lokasi: p.lokasi, crane_unit: p.crane_unit, personel: { ...x.personel, ...p.personel } }));
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const body = { t, id, tanggal: tgl, data: d, plan_id: planId || undefined };
      const res = await fetch(pub ? '/api/lp' : '/api/admin/lifting', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await res.json().catch(() => ({}));
      if (res.status === 423) { router.refresh(); return; }
      if (!res.ok) setMsg({ t: 'err', m: j.error || 'Gagal menyimpan.' });
      else if (pub) { window.location.href = `/lp?ok=${encodeURIComponent(j.no_dok || '')}`; return; }
      else { setMsg({ t: 'ok', m: 'Tersimpan.' }); router.push(`/admin/lifting/cetak?t=${t}&id=${id || j.id}`); }
    } catch { setMsg({ t: 'err', m: 'Tidak bisa terhubung. Coba lagi.' }); }
    setBusy(false);
  }

  const sigBlock = (key, title) => (
    <div className="lf-sig">
      <h4>{title}</h4>
      <Inp label="Nama" v={d[key].nama} on={set(`${key}.nama`)} />
      <Inp label="Jabatan" v={d[key].jabatan} on={set(`${key}.jabatan`)} />
      <SignaturePad label="Tanda tangan" dark={mb} onChange={set(`${key}.ttd`)} height={130} />
      {d[key].ttd && initial.data[key] && initial.data[key].ttd === d[key].ttd ? <p className="muted small">Tanda tangan tersimpan (gambar ulang untuk mengganti).</p> : null}
    </div>
  );

  return (
    <form className={mb ? 'mbf-card lf-mb' : 'card filters lf-form'} onSubmit={save}>
      <p className="muted small">{LIFT_REF}</p>
      <div className="filter-grid">
        <label className="field"><span>Tanggal {t === 'plan' ? 'lifting' : 'pelaksanaan'}</span><input type="date" value={tgl} max={today} onChange={(e) => setTgl(e.target.value)} required /></label>
        {t === 'report' && !id && (
          <label className="field"><span>Berdasarkan Lifting Plan</span>
            <select value={planId} onChange={(e) => pickPlan(e.target.value)}>
              <option value="">(tanpa Lifting Plan)</option>
              {planOptions.map((p) => <option key={p.id} value={p.id}>{p.no_dok} · {p.pekerjaan}</option>)}
            </select>
          </label>
        )}
        {t === 'report' && d.plan_no ? <Inp label="No. Lifting Plan" v={d.plan_no} on={() => {}} readOnly /> : null}
        <Inp wide label="Uraian pekerjaan" v={d.pekerjaan} on={set('pekerjaan')} ph="mis. Pemasangan motor pompa 2,5 ton ke base frame" />
        <Inp label="Lokasi" v={d.lokasi} on={set('lokasi')} />
      </div>

      {t === 'plan' ? (
        <>
          <h3>Data crane</h3>
          <div className="filter-grid">
            <label className="field"><span>Unit crane</span><input list="lf-cranes" value={d.crane.unit} onChange={(e) => set('crane.unit')(e.target.value)} required /><datalist id="lf-cranes">{cranes.map((c) => <option key={c} value={c} />)}</datalist></label>
            <Inp label="Merk / type" v={d.crane.merk} on={set('crane.merk')} />
            <Inp label="Kapasitas maksimum (ton)" v={d.crane.kapasitas_t} on={set('crane.kapasitas_t')} inputMode="decimal" />
            <Inp label="No. uji riksa / SILO" v={d.crane.no_uji} on={set('crane.no_uji')} />
            <Inp label="Uji riksa berlaku sampai" type="date" v={d.crane.uji_berlaku} on={set('crane.uji_berlaku')} />
            <Inp label="Panjang boom (m)" v={d.crane.panjang_boom_m} on={set('crane.panjang_boom_m')} inputMode="decimal" />
            <Inp label="Radius kerja (m)" v={d.crane.radius_m} on={set('crane.radius_m')} inputMode="decimal" />
            <Inp label="Sudut boom (derajat)" v={d.crane.sudut_boom} on={set('crane.sudut_boom')} inputMode="decimal" />
            <Inp label="Kapasitas pada radius itu (kg, dari load chart)" v={d.crane.kapasitas_radius_kg} on={set('crane.kapasitas_radius_kg')} inputMode="decimal" />
            <Inp label="Counterweight" v={d.crane.counterweight} on={set('crane.counterweight')} />
            <Inp label="Outrigger" v={d.crane.outrigger} on={set('crane.outrigger')} />
          </div>

          <h3>Beban</h3>
          <div className="filter-grid">
            <Inp label="Nama beban" v={d.beban.nama} on={set('beban.nama')} />
            <Inp label="Berat beban (kg)" v={d.beban.berat_kg} on={set('beban.berat_kg')} inputMode="decimal" />
            <Inp label="Berat hook block / headache ball (kg)" v={d.beban.hook_kg} on={set('beban.hook_kg')} inputMode="decimal" />
            <Inp label="Dimensi (P x L x T)" v={d.beban.dimensi} on={set('beban.dimensi')} />
            <Inp label="Titik berat" v={d.beban.titik_berat} on={set('beban.titik_berat')} />
          </div>

          <h3>Rigging</h3>
          {mb ? (
            <div className="lf-rg">
              {d.rigging.map((r, i) => (
                <div key={i} className="lf-rgc">
                  <Inp label={`Perlengkapan ${i + 1}`} v={r.nama} on={set(`rigging.${i}.nama`)} />
                  <div className="lf-rg3">
                    <Inp label="Jumlah" v={r.jumlah} on={set(`rigging.${i}.jumlah`)} inputMode="decimal" />
                    <Inp label="SWL (kg)" v={r.swl_kg} on={set(`rigging.${i}.swl_kg`)} inputMode="decimal" />
                    <Inp label="Berat (kg)" v={r.berat_kg} on={set(`rigging.${i}.berat_kg`)} inputMode="decimal" />
                  </div>
                  <button type="button" className="mb-btn ghost danger" onClick={() => setD((x) => ({ ...x, rigging: x.rigging.filter((_, k) => k !== i) }))}>Hapus baris</button>
                </div>
              ))}
            </div>
          ) : (
          <div className="tscroll">
            <table className="gt-fit">
              <thead><tr><th className="l">Perlengkapan</th><th>Jumlah</th><th>SWL (kg)</th><th>Berat (kg)</th><th /></tr></thead>
              <tbody>
                {d.rigging.map((r, i) => (
                  <tr key={i}>
                    <td className="l"><input value={r.nama} onChange={(e) => set(`rigging.${i}.nama`)(e.target.value)} /></td>
                    <td><input inputMode="decimal" value={r.jumlah} onChange={(e) => set(`rigging.${i}.jumlah`)(e.target.value)} style={{ width: 70 }} /></td>
                    <td><input inputMode="decimal" value={r.swl_kg} onChange={(e) => set(`rigging.${i}.swl_kg`)(e.target.value)} style={{ width: 90 }} /></td>
                    <td><input inputMode="decimal" value={r.berat_kg} onChange={(e) => set(`rigging.${i}.berat_kg`)(e.target.value)} style={{ width: 90 }} /></td>
                    <td><button type="button" className="btn sm" onClick={() => setD((x) => ({ ...x, rigging: x.rigging.filter((_, k) => k !== i) }))}>Hapus</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          <button type="button" className={mb ? 'mb-btn ghost block' : 'btn sm'} onClick={() => setD((x) => ({ ...x, rigging: [...x.rigging, { nama: '', jumlah: '1', swl_kg: '', berat_kg: '' }] }))}>+ Tambah rigging</button>

          <h3>Kondisi lapangan</h3>
          <div className="filter-grid">
            <Inp label="Kecepatan angin (km/jam)" v={d.kondisi.angin_kmh} on={set('kondisi.angin_kmh')} inputMode="decimal" />
            <Inp label="Batas angin (km/jam)" v={d.kondisi.angin_batas_kmh} on={set('kondisi.angin_batas_kmh')} inputMode="decimal" />
            <Inp label="Cuaca" v={d.kondisi.cuaca} on={set('kondisi.cuaca')} />
            <Inp label="Kondisi tanah / alas outrigger" v={d.kondisi.tanah} on={set('kondisi.tanah')} />
          </div>

          <div className={`lf-calc ${calc.cat}`} role="status">
            <div><span>Total beban terpasang</span><b>{fmtKg(calc.total)} kg</b><small>beban + hook + rigging</small></div>
            <div><span>Kapasitas pada radius</span><b>{fmtKg(calc.kap)} kg</b></div>
            <div><span>Pemakaian kapasitas</span><b>{fmtPct(calc.util)}</b></div>
            <div><span>Kategori</span><b>{CAT_LABEL[calc.cat]}</b></div>
            {calc.msgs.length > 0 && <ul>{calc.msgs.map((m) => <li key={m}>{m}</li>)}</ul>}
          </div>

          <h3>Personel</h3>
          <div className="filter-grid">
            <Inp label="Operator crane" v={d.personel.operator} on={set('personel.operator')} />
            <Inp label="NRP operator" v={d.personel.nrp_operator} on={set('personel.nrp_operator')} />
            <Inp label="Rigger" v={d.personel.rigger} on={set('personel.rigger')} />
            <Inp label="Signalman" v={d.personel.signalman} on={set('personel.signalman')} />
            <Inp label="Supervisor lifting" v={d.personel.supervisor} on={set('personel.supervisor')} />
            <Inp label="Appointed person (bila ada)" v={d.personel.ap} on={set('personel.ap')} />
          </div>

          <label className="field"><span>Langkah kerja lifting</span><textarea rows={3} value={d.langkah} onChange={(e) => set('langkah')(e.target.value)} placeholder="1) Setup crane dan outrigger 2) Pasang rigging 3) Test lift 4) Angkat dan posisikan 5) Lepas rigging" /></label>

          <h3>Checklist pra-angkat</h3>
          {mb ? <MbCheck items={flat} vals={d.cek} set={(i, v) => set(`cek.${i}`)(v)} pre="pra-angkat" /> : (
          <div className="tscroll">
            <table className="gt-fit">
              <thead><tr><th>No</th><th className="l">Poin</th><th>Terpenuhi</th></tr></thead>
              <tbody>
                {flat.map((it, i) => (
                  <Fragment key={i}>
                    {(i === 0 || flat[i - 1].g !== it.g) && <tr><td colSpan={3} className="l"><b>{it.g}</b></td></tr>}
                    <tr><td>{i + 1}</td><td className="l">{it.t}</td><td><Radio name={`c${i}`} v={d.cek[i]} set={(v) => set(`cek.${i}`)(v)} /></td></tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </>
      ) : (
        <>
          <div className="filter-grid">
            <Inp label="Unit crane" v={d.crane_unit} on={set('crane_unit')} />
            <Inp label="Jam mulai" type="time" v={d.waktu.mulai} on={set('waktu.mulai')} />
            <Inp label="Jam selesai" type="time" v={d.waktu.selesai} on={set('waktu.selesai')} />
            <Inp label="Berat beban aktual (kg)" v={d.aktual.berat_kg} on={set('aktual.berat_kg')} inputMode="decimal" />
            <Inp label="Radius aktual (m)" v={d.aktual.radius_m} on={set('aktual.radius_m')} inputMode="decimal" />
            <Inp label="Angin saat lifting (km/jam)" v={d.aktual.angin_kmh} on={set('aktual.angin_kmh')} inputMode="decimal" />
            <Inp label="Operator crane" v={d.personel.operator} on={set('personel.operator')} />
            <Inp label="Rigger" v={d.personel.rigger} on={set('personel.rigger')} />
            <Inp label="Signalman" v={d.personel.signalman} on={set('personel.signalman')} />
            <Inp label="Supervisor lifting" v={d.personel.supervisor} on={set('personel.supervisor')} />
          </div>
          <h3>Checklist pelaksanaan</h3>
          {mb ? <MbCheck items={REPORT_CHECK.map((tx) => ({ t: tx }))} vals={d.cek} set={(i, v) => set(`cek.${i}`)(v)} pre="pelaksanaan" /> : (
          <div className="tscroll">
            <table className="gt-fit">
              <thead><tr><th>No</th><th className="l">Poin</th><th>Terpenuhi</th></tr></thead>
              <tbody>
                {REPORT_CHECK.map((tx, i) => (
                  <tr key={i}><td>{i + 1}</td><td className="l">{tx}</td><td><Radio name={`r${i}`} v={d.cek[i]} set={(v) => set(`cek.${i}`)(v)} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          <div className="filter-grid">
            <label className="field"><span>Hasil lifting</span>
              <select value={d.hasil} onChange={(e) => set('hasil')(e.target.value)}>
                <option value="sesuai">Selesai sesuai rencana</option><option value="sesuaikan">Selesai dengan penyesuaian</option><option value="henti">Dihentikan / dibatalkan</option>
              </select>
            </label>
            <label className="field"><span>Kejadian tidak diinginkan</span>
              <select value={d.insiden} onChange={(e) => set('insiden')(e.target.value)}>
                <option value="tidak">Tidak ada</option><option value="nearmiss">Near miss</option><option value="insiden">Insiden / kerusakan</option>
              </select>
            </label>
          </div>
          <label className="field"><span>Uraian pelaksanaan</span><textarea rows={3} value={d.uraian} onChange={(e) => set('uraian')(e.target.value)} /></label>
          <label className="field"><span>Temuan / ketidaksesuaian terhadap plan</span><textarea rows={2} value={d.temuan} onChange={(e) => set('temuan')(e.target.value)} /></label>
          <label className="field"><span>Tindak lanjut</span><textarea rows={2} value={d.tindak_lanjut} onChange={(e) => set('tindak_lanjut')(e.target.value)} /></label>
        </>
      )}

      <p className={mb ? 'mb-note' : 'muted small'}>Persetujuan atasan (Disetujui oleh) dilakukan terpisah lewat halaman Approval setelah form ini dikirim, sama seperti approval P2H.</p>
      <div className="lf-sigs">
        {sigBlock('dibuat', t === 'plan' ? 'Dibuat oleh (Supervisor / Appointed Person)' : 'Dibuat oleh (Supervisor lifting)')}
      </div>

      {msg && <p className={msg.t === 'ok' ? 'uji-ok' : 'ck-err'} role="status">{msg.m}</p>}
      <div className="row">
        <button className={mb ? 'mb-btn block' : 'btn primary'} disabled={busy}>{busy ? 'Menyimpan…' : id ? 'Simpan perubahan' : t === 'plan' ? 'Simpan Lifting Plan' : 'Simpan Lifting Report'}</button>
        {pub ? null : <button type="button" className={mb ? 'mb-btn ghost block' : 'btn'} disabled={busy} onClick={() => router.push(mb ? '/m/lifting' : '/admin/lifting')}>Batal</button>}
      </div>
    </form>
  );
}
