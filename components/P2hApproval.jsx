'use client';

import { useEffect, useState } from 'react';
import SignaturePad from '@/components/SignaturePad';

// Approval P2H oleh atasan: identitas + tanda tangan digital. mobile = gaya aplikasi HP.
export default function P2hApproval({ id, mobile = false, backTo = '', endpoint = '/api/admin/p2h-approve', what = 'P2H' }) {
  const [nrp, setNrp] = useState('');
  const [name, setName] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [note, setNote] = useState('');
  const [ttd, setTtd] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    try {
      setNrp(localStorage.getItem('appr_nrp') || '');
      setName(localStorage.getItem('appr_name') || '');
      setJabatan(localStorage.getItem('appr_jab') || '');
    } catch {}
  }, []);

  async function submit() {
    setErr('');
    const n = nrp.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,15}$/.test(n)) return setErr('NRP atasan wajib diisi: 4 sampai 15 huruf atau angka.');
    if (name.trim().length < 2) return setErr('Nama atasan wajib diisi.');
    if (jabatan.trim().length < 2) return setErr('Jabatan atasan wajib diisi.');
    if (!ttd) return setErr('Tanda tangan atasan wajib diisi.');
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, nrp: n, name: name.trim(), jabatan: jabatan.trim(), note: note.trim(), ttd }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(data.error || 'Gagal menyimpan approval.'); setBusy(false); return; }
      try { localStorage.setItem('appr_nrp', n); localStorage.setItem('appr_name', name.trim()); localStorage.setItem('appr_jab', jabatan.trim()); } catch {}
      setOk(true);
      setTimeout(() => { window.location.href = backTo || window.location.href; }, 900);
    } catch { setErr('Tidak bisa terhubung. Coba lagi.'); }
    setBusy(false);
  }

  if (ok) return <p className={mobile ? 'mbf-banner ok' : 'appr-msg ok'}>Approval tersimpan. {what} ini sudah disetujui.</p>;

  const F = mobile ? 'mbf-f' : 'field';
  return (
    <section className={mobile ? 'mbf-card' : 'card appr-card'}>
      <h2 className={mobile ? 'mbf-h' : ''} style={mobile ? undefined : { marginTop: 0 }}>Approval atasan</h2>
      <p className={mobile ? 'mb-note' : 'muted small'}>{what === 'P2H' ? 'Periksa hasil P2H di atas. Setelah ditandatangani, status P2H berubah dari merah menjadi hasil pemeriksaannya.' : `Periksa dokumen ${what} di atas. Tanda tangan atasan akan muncul pada kolom Disetujui oleh saat dokumen dicetak.`}</p>
      <div className={mobile ? 'mbf-grid' : 'appr-grid'}>
        <label className={F}><span>NRP atasan</span><input autoCapitalize="characters" autoComplete="off" value={nrp} maxLength={15} placeholder="mis. 12345678" onChange={(e) => setNrp(e.target.value.toUpperCase().replace(/\s/g, ''))} /></label>
        <label className={F}><span>Nama atasan</span><input value={name} maxLength={80} placeholder="Nama lengkap" onChange={(e) => setName(e.target.value)} /></label>
        <label className={F}><span>Jabatan</span><input value={jabatan} maxLength={60} placeholder="mis. Foreman / Supervisor Plant" onChange={(e) => setJabatan(e.target.value)} /></label>
      </div>
      <label className={F}><span>Catatan atasan (opsional)</span><textarea rows={2} maxLength={300} value={note} placeholder="mis. unit boleh jalan setelah perbaikan selesai" onChange={(e) => setNote(e.target.value)} /></label>
      <SignaturePad dark={mobile} label="Tanda tangan atasan" onChange={setTtd} />
      {err && <p className={mobile ? 'mbf-err inline' : 'appr-msg bad'} role="alert">{err}</p>}
      <button type="button" className={mobile ? 'mb-btn block' : 'btn primary'} disabled={busy} onClick={submit}>{busy ? 'Menyimpan…' : `Setujui ${what}`}</button>
    </section>
  );
}
