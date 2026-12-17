'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { P2H_SHIFT } from '@/lib/p2hTemplates';

// Ubah satu hasil P2H (admin). Memilih unit lain otomatis mengganti checklist sesuai jenis alat unit itu.
export default function P2hRecordForm({ rec, units, tpls }) {
  const router = useRouter();
  const [unitId, setUnitId] = useState(String(rec.unit_id));
  const [f, setF] = useState({ tanggal: rec.tgl, shift: rec.shift, nama: rec.nama, nrp: rec.nrp, meter: rec.meter || '', catatan: rec.catatan || '' });
  const unit = units.find((u) => String(u.id) === unitId) || units[0];
  const tpl = tpls[unit.tpl_key];
  const same = unit.tpl_key === rec.tpl_key;
  const init = () => (same && Array.isArray(rec.items) && rec.items.length === tpl.items.length ? rec.items.map((x) => ({ r: x.r, n: x.n || '' })) : tpl.items.map(() => ({ r: '', n: '' })));
  const [ans, setAns] = useState(init);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  function pickUnit(e) {
    const v = e.target.value;
    const u = units.find((x) => String(x.id) === v);
    setUnitId(v);
    const t = tpls[u.tpl_key];
    // Jenis alat sama: jawaban dipertahankan. Jenis alat beda: checklist diganti dan jawaban diisi ulang.
    setAns(u.tpl_key === rec.tpl_key && rec.items.length === t.items.length ? rec.items.map((x) => ({ r: x.r, n: x.n || '' })) : t.items.map(() => ({ r: '', n: '' })));
  }
  const pick = (i, r) => setAns((a) => a.map((x, k) => (k === i ? { r, n: r === 'bad' ? x.n : '' } : x)));
  const note = (i, n) => setAns((a) => a.map((x, k) => (k === i ? { ...x, n } : x)));

  async function save(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/admin/p2h-record', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: rec.id, unit_id: Number(unitId), ...f, items: ans }) });
      const d = await res.json().catch(() => ({}));
      if (res.status === 423) { router.refresh(); return; }
      if (!res.ok) setMsg({ t: 'err', m: d.error || 'Gagal menyimpan.' });
      else { setMsg({ t: 'ok', m: 'Tersimpan.' }); router.refresh(); setTimeout(() => router.push('/admin/import?tab=p2h'), 600); }
    } catch { setMsg({ t: 'err', m: 'Tidak bisa terhubung. Coba lagi.' }); }
    setBusy(false);
  }

  async function del() {
    if (!window.confirm('Hapus hasil P2H ini? Tindakan ini tidak bisa dibatalkan.')) return;
    setBusy(true);
    const res = await fetch('/api/admin/p2h-record', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: rec.id }) });
    setBusy(false);
    if (res.ok) router.push('/admin/import?tab=p2h'); else setMsg({ t: 'err', m: 'Gagal menghapus.' });
  }

  let lastG = null;
  return (
    <form className="card filters" onSubmit={save}>
      <div className="filter-grid">
        <label className="field"><span>Unit</span>
          <select value={unitId} onChange={pickUnit}>{units.map((u) => <option key={u.id} value={u.id}>{u.kode} · {tpls[u.tpl_key] ? tpls[u.tpl_key].name : u.tpl_key}</option>)}</select>
        </label>
        <label className="field"><span>Tanggal</span><input type="date" value={f.tanggal} onChange={set('tanggal')} required /></label>
        <label className="field"><span>Shift</span><select value={f.shift} onChange={set('shift')}>{P2H_SHIFT.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field"><span>Nama operator</span><input value={f.nama} onChange={set('nama')} required /></label>
        <label className="field"><span>NRP</span><input value={f.nrp} onChange={(e) => setF((x) => ({ ...x, nrp: e.target.value.toUpperCase() }))} required /></label>
        <label className="field"><span>{tpl.meter || 'HM / jam kerja'}</span><input inputMode="decimal" value={f.meter} onChange={set('meter')} /></label>
      </div>
      {!same && <p className="muted small">Jenis alat unit ini berbeda ({tpl.name}), jadi checklist diganti dan semua poin perlu dijawab ulang.</p>}
      <h3 style={{ marginTop: 14 }}>Checklist {tpl.name}</h3>
      <div className="tscroll">
        <table className="gt-fit">
          <thead><tr><th>No</th><th className="l">Poin pemeriksaan</th><th>Hasil</th><th className="l">Keterangan bila rusak</th></tr></thead>
          <tbody>
            {tpl.items.map((it, i) => {
              const head = it.g !== lastG; lastG = it.g;
              return (
                <Fragment key={i}>
                  {head && <tr><td colSpan={4} className="l"><b>{it.g}</b></td></tr>}
                  <tr>
                    <td>{i + 1}</td>
                    <td className="l">{it.t}{it.k ? <span className="muted small"> (kritis)</span> : null}</td>
                    <td className="nowrap">
                      {[['ok', 'Baik'], ['bad', 'Rusak'], ['na', 'N/A']].map(([v, l]) => (
                        <label key={v} style={{ marginRight: 8 }}><input type="radio" name={`r${i}`} checked={ans[i].r === v} onChange={() => pick(i, v)} /> {l}</label>
                      ))}
                    </td>
                    <td className="l">{ans[i].r === 'bad' ? <input value={ans[i].n} onChange={(e) => note(i, e.target.value)} placeholder="Jelaskan kerusakan" /> : '–'}</td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <label className="field"><span>Catatan</span><textarea rows={2} value={f.catatan} onChange={set('catatan')} /></label>
      {msg && <p className={msg.t === 'ok' ? 'uji-ok' : 'ck-err'} role="status">{msg.m}</p>}
      <div className="row">
        <button className="btn primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan perubahan'}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => router.push('/admin/import?tab=p2h')}>Batal</button>
        <button type="button" className="btn danger" disabled={busy} onClick={del} style={{ marginLeft: 'auto' }}>Hapus P2H ini</button>
      </div>
    </form>
  );
}
