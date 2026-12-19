'use client';

import { useEffect, useMemo, useState } from 'react';
import { P2H_SHIFT, P2H_STATUS, p2hStatus } from '@/lib/p2hTemplates';
import SignaturePad from '@/components/SignaturePad';
import { FormTop, Seg, SubmitBar, Summary, IcCheck, IcAlert, IcMinus, IcPin, fmtD } from './MFormBits';

const OPTS = [
  { v: 'ok', cls: 'ok', text: 'Baik', Icon: IcCheck },
  { v: 'bad', cls: 'bad', text: 'Rusak', Icon: IcAlert },
  { v: 'na', cls: 'na', text: 'N/A', Icon: IcMinus },
];

// Form P2H versi HP: langsung diisi di layar, tanpa tabel.
export default function MP2hForm({ unit, tpl, today, yesterday, todayLog, base = '' }) {
  const items = tpl.items;
  const [ans, setAns] = useState({});
  const [nrp, setNrp] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [shift, setShift] = useState('');
  const [meter, setMeter] = useState('');
  const [memo, setMemo] = useState('');
  const [declare, setDeclare] = useState(false);
  const [ttd, setTtd] = useState('');
  const [padKey, setPadKey] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    try {
      setNrp(localStorage.getItem('spip_nrp') || '');
      setName(localStorage.getItem('spip_name') || '');
      setShift(localStorage.getItem('p2h_shift') || '');
    } catch {}
  }, []);

  const total = items.length;
  const answered = items.filter((_, i) => ans[i] && ans[i].r).length;
  const live = useMemo(() => p2hStatus(items.map((q, i) => ({ k: q.k, r: ans[i] && ans[i].r }))), [ans, items]);
  const badCount = items.filter((_, i) => ans[i] && ans[i].r === 'bad').length;

  const groups = useMemo(() => {
    const out = [];
    items.forEach((q, i) => {
      let g = out.find((x) => x.g === q.g);
      if (!g) { g = { g: q.g, rows: [] }; out.push(g); }
      g.rows.push({ q, i });
    });
    return out;
  }, [items]);

  const pick = (i, v) => setAns((a) => ({ ...a, [i]: { ...(a[i] || {}), r: v } }));
  const note = (i, n) => setAns((a) => ({ ...a, [i]: { ...(a[i] || {}), n } }));
  const allOk = () => setAns((a) => {
    const next = { ...a };
    items.forEach((_, i) => { if (!next[i] || !next[i].r) next[i] = { ...(next[i] || {}), r: 'ok' }; });
    return next;
  });

  function fail(msg, id) {
    setErr(msg);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function submit() {
    setErr('');
    const cleanNrp = nrp.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,15}$/.test(cleanNrp)) return fail('NRP wajib diisi: 4 sampai 15 huruf atau angka, tanpa spasi.', 'p2h-who');
    if (name.trim().length < 2) return fail('Nama operator wajib diisi.', 'p2h-who');
    if (!shift) return fail('Pilih shift.', 'p2h-who');
    if (tpl.meter && !/^[0-9][0-9.,]{0,18}$/.test(meter.trim())) return fail(`${tpl.meter} wajib diisi dengan angka.`, 'p2h-who');
    const missing = items.findIndex((_, i) => !(ans[i] && ans[i].r));
    if (missing >= 0) return fail(`Masih ada ${total - answered} poin yang belum dijawab.`, `p2h-q-${missing}`);
    const noNote = items.findIndex((_, i) => ans[i].r === 'bad' && (ans[i].n || '').trim().length < 3);
    if (noNote >= 0) return fail('Jelaskan kerusakan pada setiap poin yang berstatus Rusak.', `p2h-q-${noNote}`);
    if (!ttd) return fail('Tanda tangan operator wajib diisi.', 'p2h-ttd');
    if (!declare) return fail('Centang pernyataan di bagian bawah.', 'p2h-declare');

    setBusy(true);
    try {
      const res = await fetch('/api/p2h', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: unit.slug, nrp: cleanNrp, name: name.trim(), date, shift, meter: meter.trim(), declare: true, ttd,
          items: items.map((_, i) => ({ r: ans[i].r, n: (ans[i].n || '').trim() })),
          notes: memo.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(data.error || 'Gagal menyimpan. Coba lagi.'); setBusy(false); return; }
      try {
        localStorage.setItem('spip_nrp', cleanNrp);
        localStorage.setItem('spip_name', name.trim());
        localStorage.setItem('p2h_shift', shift);
      } catch {}
      setDone({ status: data.status, rusak: data.rusak, nrp: cleanNrp, name: name.trim(), date, shift, meter: meter.trim() });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErr('Tidak bisa terhubung. Periksa sinyal lalu coba lagi.');
    }
    setBusy(false);
  }

  function again() {
    setDone(null); setAns({}); setMemo(''); setDeclare(false); setErr(''); setMeter(''); setTtd(''); setPadKey((k) => k + 1);
    window.scrollTo({ top: 0 });
  }

  const hrRiw = base ? `${base}/unit/${unit.slug}/riwayat` : `/p2h/riwayat?u=${unit.slug}`;
  const S = done ? P2H_STATUS[done.status] : null;
  const liveCls = P2H_STATUS[live].cls;

  return (
    <div className="mb mbf">
      <FormTop fallback={`${base}/p2h`} />
      <div className="mbf-body">
        <header className="mbf-hero">
          <p className="mbf-kode"><span>Kode unit</span><b>{unit.kode}</b></p>
          <h1>{tpl.name}</h1>
          <p className="mbf-loc"><IcPin /> {unit.lokasi || 'Lokasi belum diisi'}</p>
          <a className="mbf-hlink" href={hrRiw}>Lihat riwayat P2H unit ini</a>
          {todayLog && (
            <p className={`mbf-pill ${todayLog.appr ? (todayLog.status === 'layak' ? 'ok' : 'warn') : 'red'}`}>
              P2H hari ini tercatat · {todayLog.shift}, {todayLog.jam} · {todayLog.appr ? P2H_STATUS[todayLog.status]?.label : 'Belum disetujui atasan'}
            </p>
          )}
        </header>

        {done ? (
          <section className="mbf-done">
            <div className={`mbf-doneic ${done.status === 'layak' ? 'ok' : done.status === 'catatan' ? 'warn' : 'bad'}`}>
              {done.status === 'layak' ? <IcCheck size={40} /> : <IcAlert size={40} />}
            </div>
            <h2>P2H tersimpan</h2>
            <p className={`mbf-verdict ${S.cls}`}>{S.label}</p>
            {done.status === 'tidak_layak' ? (
              <p className="mbf-stop"><b>JANGAN OPERASIKAN UNIT INI.</b> Pasang tanda unit rusak dan laporkan ke pengawas atau admin sekarang.</p>
            ) : done.status === 'catatan' ? (
              <p className="mb-note">{done.rusak} poin rusak tercatat dan menunggu perbaikan. Unit boleh dipakai dengan kewaspadaan, laporkan ke pengawas.</p>
            ) : (
              <p className="mb-note">Semua poin yang diperiksa dalam kondisi baik. Unit layak dioperasikan.</p>
            )}
            <Summary rows={[
              ['Unit', `${unit.kode} · ${tpl.name}`],
              ['Tanggal', `${fmtD(done.date)} · ${done.shift}`],
              ['Operator', done.name],
              ['NRP', done.nrp],
              tpl.meter ? [tpl.meter, done.meter || '–'] : ['', null],
            ]} />
            <p className="mbf-appr-wait"><b>Belum disetujui atasan.</b> Status P2H ini tetap merah sampai atasan approve dengan tanda tangan digital.</p>
            <button type="button" className="mb-btn block" onClick={again}>Isi P2H lagi</button>
            <a href={hrRiw} className="mb-btn ghost block">Lihat riwayat P2H</a>
            <a href={`${base}/p2h`} className="mb-btn ghost block">Pilih unit lain</a>
          </section>
        ) : (
          <>
            <section id="p2h-who" className="mbf-card">
              <h2 className="mbf-h">Operator</h2>
              <label className="mbf-f"><span>NRP</span>
                <input inputMode="text" autoCapitalize="characters" autoComplete="off" placeholder="mis. 12345678" value={nrp} maxLength={15}
                  onChange={(e) => setNrp(e.target.value.toUpperCase().replace(/\s/g, ''))} />
              </label>
              <label className="mbf-f"><span>Nama operator</span>
                <input autoComplete="name" placeholder="Nama lengkap" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
              </label>
              <div className="mbf-f"><span>Tanggal P2H</span>
                <div className="mbf-chips two">
                  <button type="button" className={date === today ? 'on' : ''} onClick={() => setDate(today)}>Hari ini<small>{fmtD(today)}</small></button>
                  <button type="button" className={date === yesterday ? 'on' : ''} onClick={() => setDate(yesterday)}>Kemarin<small>{fmtD(yesterday)} · shift malam</small></button>
                </div>
              </div>
              <div className="mbf-f"><span>Shift</span>
                <div className="mbf-chips two">
                  {P2H_SHIFT.map((s) => <button key={s} type="button" className={shift === s ? 'on' : ''} onClick={() => setShift(s)}>{s}</button>)}
                </div>
              </div>
              {tpl.meter ? (
                <label className="mbf-f"><span>{tpl.meter} saat ini</span>
                  <input inputMode="decimal" placeholder="angka pada panel" value={meter} maxLength={20} onChange={(e) => setMeter(e.target.value)} />
                </label>
              ) : null}
            </section>

            <div className="mbf-sec">
              <div>
                <h2 className="mbf-h2">Poin P2H</h2>
                <p className="mbf-ref">Dasar: {tpl.ref}</p>
              </div>
              <button type="button" className="mbf-link" onClick={allOk}>Isi sisanya Baik</button>
            </div>
            <p className="mb-note">Poin bertanda <b className="mb-crit">KRITIS</b> yang rusak berarti unit tidak boleh dioperasikan.</p>

            {groups.map((g) => (
              <section key={g.g} className="mbf-card tight">
                <h3 className="mbf-gh">{g.g}</h3>
                {g.rows.map(({ q, i }) => {
                  const val = ans[i] && ans[i].r;
                  return (
                    <div key={`${tpl.key}-${i}`} id={`p2h-q-${i}`} className={`mbf-q${val ? ` is-${val}` : ''}`}>
                      <p className="mbf-qt"><span className="mb-no">{i + 1}</span><span>{q.t}{q.k ? <b className="mb-crit">KRITIS</b> : null}</span></p>
                      <Seg value={val} onPick={(v) => pick(i, v)} opts={OPTS} label={`Poin ${i + 1}`} />
                      {val === 'bad' && (
                        <textarea className="mbf-note" rows={2} maxLength={500} placeholder="Jelaskan kerusakan: bagian yang rusak dan kondisinya"
                          value={(ans[i] && ans[i].n) || ''} onChange={(e) => note(i, e.target.value)} />
                      )}
                    </div>
                  );
                })}
              </section>
            ))}

            {answered > 0 && (
              <section className={`mbf-live ${liveCls}`} aria-live="polite">
                <b>{P2H_STATUS[live].label}</b>
                <span>{live === 'tidak_layak' ? 'Ada poin kritis rusak. Jangan operasikan unit, lapor pengawas.' : live === 'catatan' ? 'Ada poin rusak non-kritis. Laporkan untuk perbaikan.' : 'Belum ada poin rusak.'}</span>
              </section>
            )}

            <section className="mbf-card">
              <label className="mbf-f"><span>Catatan umum (opsional)</span>
                <textarea rows={3} maxLength={500} placeholder="mis. unit sudah dilaporkan ke pengawas" value={memo} onChange={(e) => setMemo(e.target.value)} />
              </label>
              <div id="p2h-ttd"><SignaturePad key={padKey} dark label="Tanda tangan operator" onChange={setTtd} /></div>
              <label id="p2h-declare" className={`mbf-declare${declare ? ' on' : ''}`}>
                <input type="checkbox" checked={declare} onChange={(e) => setDeclare(e.target.checked)} />
                <i aria-hidden="true"><IcCheck size={16} /></i>
                <span>Saya menyatakan sudah memeriksa unit ini secara langsung dan hasil di atas benar.</span>
              </label>
            </section>
          </>
        )}
      </div>
      {!done && <SubmitBar answered={answered} total={total} bad={badCount} busy={busy} err={err} label="Kirim P2H" onSubmit={submit} badWord="rusak" />}
    </div>
  );
}
