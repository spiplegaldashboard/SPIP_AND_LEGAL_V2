'use client';

import { useEffect, useMemo, useState } from 'react';
import { MONTHS } from '@/lib/format';
import { FormTop, Seg, SubmitBar, Summary, Svg, IcCheck, IcAlert, IcMinus, IcPin, fmtD } from './MFormBits';

const KAT_ICON = {
  sarana: <><path d="M4 20V8l8-4 8 4v12" /><path d="M9 20v-6h6v6" /></>,
  prasarana: <><path d="M8 3l-3 18" /><path d="M16 3l3 18" /><path d="M12 6v2" /><path d="M12 12v2" /><path d="M12 18v2" /></>,
  instalasi: <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" />,
  peralatan: <path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2-.5-.5-2 2.5-2.5z" />,
};
const OPTS = [
  { v: 'ok', cls: 'ok', text: 'Sesuai', Icon: IcCheck },
  { v: 'tem', cls: 'bad', text: 'Temuan', Icon: IcAlert },
  { v: 'na', cls: 'na', text: 'N/A', Icon: IcMinus },
];

// Form inspeksi versi HP: langsung diisi di layar.
export default function MInspForm({ asset, kat, tplKey, templates, history, months, year, findings, hasOpenFinding, today, minDate }) {
  const [tk, setTk] = useState(tplKey);
  const tpl = useMemo(() => templates.find((t) => t.key === tk) || templates[0], [tk, templates]);
  const [ans, setAns] = useState({});
  const [nrp, setNrp] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState(today);
  const [memo, setMemo] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [fuOpen, setFuOpen] = useState(false);
  const [fuNote, setFuNote] = useState('');
  const [fuBusy, setFuBusy] = useState(false);
  const [fuDone, setFuDone] = useState(false);
  const [fuErr, setFuErr] = useState('');

  useEffect(() => {
    try { setNrp(localStorage.getItem('spip_nrp') || ''); setName(localStorage.getItem('spip_name') || ''); } catch {}
  }, []);

  const total = tpl.items.length;
  const answered = tpl.items.filter((_, i) => ans[i] && ans[i].r).length;
  const temCount = tpl.items.filter((_, i) => ans[i] && ans[i].r === 'tem').length;

  const pick = (i, v) => setAns((a) => ({ ...a, [i]: { ...(a[i] || {}), r: v } }));
  const note = (i, n) => setAns((a) => ({ ...a, [i]: { ...(a[i] || {}), n } }));
  const allOk = () => setAns((a) => {
    const next = { ...a };
    tpl.items.forEach((_, i) => { if (!next[i] || !next[i].r) next[i] = { ...(next[i] || {}), r: 'ok' }; });
    return next;
  });

  function fail(msg, id) {
    setErr(msg);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function remember(n, nm) { try { localStorage.setItem('spip_nrp', n); localStorage.setItem('spip_name', nm); } catch {} }

  async function submit() {
    setErr('');
    const cleanNrp = nrp.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,15}$/.test(cleanNrp)) return fail('NRP wajib diisi: 4 sampai 15 huruf atau angka, tanpa spasi.', 'ck-who');
    if (name.trim().length < 2) return fail('Nama pemeriksa wajib diisi.', 'ck-who');
    const missing = tpl.items.findIndex((_, i) => !(ans[i] && ans[i].r));
    if (missing >= 0) return fail(`Masih ada ${total - answered} poin yang belum dijawab.`, `ck-q-${missing}`);
    const noNote = tpl.items.findIndex((_, i) => ans[i].r === 'tem' && (ans[i].n || '').trim().length < 3);
    if (noNote >= 0) return fail('Jelaskan setiap poin yang berstatus Temuan.', `ck-q-${noNote}`);
    setBusy(true);
    try {
      const res = await fetch(`/api/i/${asset.slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nrp: cleanNrp, name: name.trim(), date, tpl: tpl.key,
          items: tpl.items.map((_, i) => ({ r: ans[i].r, n: (ans[i].n || '').trim() })),
          notes: memo.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(data.error || 'Gagal menyimpan. Coba lagi.'); setBusy(false); return; }
      remember(cleanNrp, name.trim());
      setDone({ nrp: cleanNrp, name: name.trim(), date, hasil: data.hasil, tem: data.temuan });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErr('Tidak bisa terhubung. Periksa sinyal lalu coba lagi.');
    }
    setBusy(false);
  }

  async function submitFollowup() {
    setFuErr('');
    const cleanNrp = nrp.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,15}$/.test(cleanNrp) || name.trim().length < 2) {
      setFuErr('Isi NRP dan nama pemeriksa pada bagian Pemeriksa di bawah dulu.');
      document.getElementById('ck-who')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (fuNote.trim().length < 5) return setFuErr('Jelaskan tindakan perbaikan yang sudah dilakukan.');
    setFuBusy(true);
    try {
      const res = await fetch(`/api/i/${asset.slug}/followup`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nrp: cleanNrp, name: name.trim(), note: fuNote.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setFuErr(data.error || 'Gagal menyimpan.');
      else { remember(cleanNrp, name.trim()); setFuDone(true); }
    } catch { setFuErr('Tidak bisa terhubung. Coba lagi.'); }
    setFuBusy(false);
  }

  function again() { setDone(null); setAns({}); setMemo(''); setErr(''); window.scrollTo({ top: 0 }); }

  const thisMonth = asset.last && asset.last.slice(0, 7) === today.slice(0, 7);
  const status = thisMonth ? `Sudah diinspeksi bulan ini · ${fmtD(asset.last)}` : asset.last ? `Belum diinspeksi bulan ini · terakhir ${fmtD(asset.last)}` : 'Belum pernah diinspeksi';

  return (
    <div className="mb mbf">
      <FormTop fallback="/m/inspeksi" />
      <div className="mbf-body">
        <header className="mbf-hero">
          <p className="mbf-cat"><span className="mbf-cat-ic"><Svg size={20}>{KAT_ICON[kat.key] || KAT_ICON.peralatan}</Svg></span><b>{kat.label}</b><em>{kat.short}</em></p>
          {asset.kode ? <p className="mbf-kode"><span>Kode unit</span><b>{asset.kode}</b></p> : null}
          <h1>{asset.detail || asset.jenis}</h1>
          <p className="mbf-loc"><IcPin /> {asset.lokasi || asset.distrik || 'Lokasi belum diisi'}</p>
          <p className={`mbf-pill ${thisMonth ? 'ok' : 'warn'}`}>{status}</p>
          <a className="mbf-hlink" href={`/i/riwayat?a=${asset.slug}`}>Lihat riwayat inspeksi aset ini</a>
          <dl className="mbf-meta">
            <div><dt>Distrik</dt><dd>{asset.distrik || '–'}</dd></div>
            <div><dt>Dept</dt><dd>{asset.dept || '–'}</dd></div>
            <div><dt>Jenis</dt><dd>{asset.jenis || '–'}</dd></div>
            <div><dt>Periode</dt><dd>{asset.periode || '–'}</dd></div>
          </dl>
          <details className="mbf-ket"><summary>Keterangan {kat.label}</summary><p>{kat.desc}</p></details>
        </header>

        {!asset.active && <p className="mbf-banner warn">Aset ini ditandai tidak aktif. Hubungi admin SPIP bila link ini masih perlu dipakai.</p>}

        {done ? (
          <section className="mbf-done">
            <div className={`mbf-doneic ${done.hasil === 'temuan' ? 'warn' : 'ok'}`}>{done.hasil === 'temuan' ? <IcAlert size={40} /> : <IcCheck size={40} />}</div>
            <h2>{done.hasil === 'temuan' ? 'Inspeksi tersimpan dengan temuan' : 'Inspeksi tersimpan'}</h2>
            <p className="mb-note">{done.hasil === 'temuan' ? `${done.tem} poin temuan tercatat dan menunggu tindak lanjut.` : 'Semua poin yang diperiksa sesuai.'}</p>
            <Summary rows={[
              ['Aset', `${asset.kode ? `${asset.kode} · ` : ''}${asset.detail || asset.jenis}`],
              ['Tanggal', fmtD(done.date)],
              ['Pemeriksa', `${done.name} · NRP ${done.nrp}`],
              ['Checklist', tpl.name],
            ]} />
            <button type="button" className="mb-btn block" onClick={again}>Isi inspeksi lagi</button>
            <a href={`/i/riwayat?a=${asset.slug}`} className="mb-btn ghost block">Lihat riwayat inspeksi</a>
            <a href="/m/inspeksi" className="mb-btn ghost block">Kembali ke daftar</a>
          </section>
        ) : (
          <>
            {hasOpenFinding && !fuDone && (
              <section className="mbf-banner amber">
                <p className="mbf-banner-h"><IcAlert size={18} /> Ada temuan sebelumnya yang belum ditindaklanjuti</p>
                {findings.length > 0 && (
                  <ul>{findings.map((f, i) => <li key={i}><span>{f.q}</span><em>{f.n || 'Tanpa keterangan'}</em></li>)}</ul>
                )}
                {!fuOpen ? (
                  <button type="button" className="mb-btn" onClick={() => setFuOpen(true)}>Catat tindak lanjut</button>
                ) : (
                  <div className="mbf-fu">
                    <textarea rows={3} maxLength={500} placeholder="Tindakan perbaikan yang sudah dilakukan" value={fuNote} onChange={(e) => setFuNote(e.target.value)} />
                    {fuErr && <p className="mbf-err inline" role="alert">{fuErr}</p>}
                    <button type="button" className="mb-btn" disabled={fuBusy} onClick={submitFollowup}>{fuBusy ? 'Menyimpan…' : 'Simpan tindak lanjut'}</button>
                  </div>
                )}
              </section>
            )}
            {fuDone && <p className="mbf-banner ok">Tindak lanjut tercatat. Terima kasih.</p>}

            {asset.active && (
              <>
                <section id="ck-who" className="mbf-card">
                  <h2 className="mbf-h">Pemeriksa</h2>
                  <label className="mbf-f"><span>NRP</span>
                    <input inputMode="text" autoCapitalize="characters" autoComplete="off" placeholder="mis. 12345678" value={nrp} maxLength={15}
                      onChange={(e) => setNrp(e.target.value.toUpperCase().replace(/\s/g, ''))} />
                  </label>
                  <label className="mbf-f"><span>Nama pemeriksa</span>
                    <input autoComplete="name" placeholder="Nama lengkap" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
                  </label>
                  <label className="mbf-f"><span>Tanggal inspeksi</span>
                    <input type="date" value={date} min={minDate} max={today} onChange={(e) => setDate(e.target.value)} />
                  </label>
                  {templates.length > 1 && (
                    <label className="mbf-f"><span>Jenis checklist</span>
                      <select value={tk} onChange={(e) => { setTk(e.target.value); setAns({}); }}>
                        {templates.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
                      </select>
                    </label>
                  )}
                </section>

                <div className="mbf-sec">
                  <div>
                    <h2 className="mbf-h2">{tpl.name}</h2>
                    {tpl.ref ? <p className="mbf-ref">Dasar: {tpl.ref}</p> : null}
                  </div>
                  <button type="button" className="mbf-link" onClick={allOk}>Isi sisanya Sesuai</button>
                </div>

                <section className="mbf-card tight">
                  {tpl.items.map((q, i) => {
                    const val = ans[i] && ans[i].r;
                    return (
                      <div key={`${tpl.key}-${i}`} id={`ck-q-${i}`} className={`mbf-q${val ? ` is-${val === 'tem' ? 'bad' : val}` : ''}`}>
                        <p className="mbf-qt"><span className="mb-no">{i + 1}</span><span>{q}</span></p>
                        <Seg value={val} onPick={(v) => pick(i, v)} opts={OPTS} label={`Poin ${i + 1}`} />
                        {val === 'tem' && (
                          <textarea className="mbf-note" rows={2} maxLength={500} placeholder="Jelaskan temuan: apa, di mana, dan seberapa parah"
                            value={(ans[i] && ans[i].n) || ''} onChange={(e) => note(i, e.target.value)} />
                        )}
                      </div>
                    );
                  })}
                </section>

                <section className="mbf-card">
                  <label className="mbf-f"><span>Catatan umum (opsional)</span>
                    <textarea rows={3} maxLength={500} placeholder="Catatan tambahan untuk inspeksi ini" value={memo} onChange={(e) => setMemo(e.target.value)} />
                  </label>
                </section>

                <section className="mbf-card">
                  <h2 className="mbf-h">Riwayat inspeksi {year}</h2>
                  <ol className="mbf-months" aria-label={`Status inspeksi per bulan tahun ${year}`}>
                    {MONTHS.map((m, i) => {
                      const v = months[i];
                      const future = year === Number(today.slice(0, 4)) && i > Number(today.slice(5, 7)) - 1;
                      const cls = v === 2 ? 'tem' : v === 1 ? 'ok' : future ? 'fut' : 'no';
                      return <li key={m} className={`m-${cls}`}><span>{m}</span><b>{v === 2 ? '!' : v === 1 ? '✓' : future ? '·' : '–'}</b></li>;
                    })}
                  </ol>
                  <p className="mb-note">{history.length > 0
                    ? `Terakhir: ${history.map((h) => `${fmtD(h.date)} (${h.result === 'temuan' ? 'ada temuan' : 'sesuai'})`).join(' · ')}`
                    : 'Belum ada riwayat inspeksi yang tersimpan lewat aplikasi.'}</p>
                </section>
              </>
            )}
          </>
        )}
      </div>
      {!done && asset.active && <SubmitBar answered={answered} total={total} bad={temCount} busy={busy} err={err} label="Kirim inspeksi" onSubmit={submit} badWord="temuan" />}
    </div>
  );
}
