'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Logos from '@/components/Logos';

const PESAN = [
  'Berhenti sejenak, periksa unit dan area sebelum mulai bekerja',
  'Laporkan kondisi tidak aman sekarang juga, jangan menunggu ada kejadian',
  'Tidak ada pekerjaan yang terlalu mendesak untuk dikerjakan dengan tidak aman',
  'Pastikan isolasi energi dan LOTO terpasang sebelum perbaikan',
  'Unit atau alat tidak layak? Jangan dioperasikan, pasang tag peringatan',
  'Gunakan APD lengkap dan sesuai dengan pekerjaan',
  'Sertifikat dan masa berlaku harus aktif sebelum bertugas',
  'Temuan baru selesai bila sudah closing',
  'Sadar, Peduli, Memiliki: safety dimulai dari saya',
];

// Teks berjalan (pita atas dan bawah). Isi digandakan agar putarannya mulus (animasi bergeser setengah lebar).
function Running({ reverse = false, label }) {
  const items = [...PESAN, ...PESAN];
  return (
    <div className={`lg-run${reverse ? ' rev' : ''}`} role="marquee" aria-label={label}>
      <div className="lg-run-track">
        {items.map((t, i) => (
          <span key={i} className="lg-run-item" aria-hidden={i >= PESAN.length ? 'true' : undefined}>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><path d="M12 10v5M12 17.6v.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

// Planet yang mengorbit mengelilingi tepi kosong di antara dua pita teks (di belakang kartu).
// Posisi dihitung di sepanjang persegi bersudut bulat, jadi jalannya sama di semua perangkat.
const PLANETS = [
  { d: 20, rev: 1 / 26, phase: 0.00, ins: 30, k: 'mer' }, // Merkurius
  { d: 34, rev: 1 / 32, phase: 0.11, ins: 4, k: 'ven' }, // Venus
  { d: 36, rev: 1 / 38, phase: 0.22, ins: 22, k: 'ear' }, // Bumi
  { d: 26, rev: 1 / 46, phase: 0.33, ins: 12, k: 'mar' }, // Mars
  { d: 62, rev: 1 / 70, phase: 0.44, ins: 0, k: 'jup' }, // Jupiter
  { d: 54, rev: 1 / 84, phase: 0.55, ins: 8, k: 'sat' }, // Saturnus
  { d: 40, rev: 1 / 100, phase: 0.66, ins: 20, k: 'ura' }, // Uranus
  { d: 40, rev: 1 / 116, phase: 0.77, ins: 2, k: 'nep' }, // Neptunus
  { d: 16, rev: 1 / 132, phase: 0.88, ins: 26, k: 'plu' }, // Pluto
];

function pointOn(u, W, H, r) {
  const sx = W - 2 * r, sy = H - 2 * r, arc = (Math.PI * r) / 2;
  const segs = [sx, arc, sy, arc, sx, arc, sy, arc];
  const per = segs.reduce((x, y) => x + y, 0);
  let d = (((u % 1) + 1) % 1) * per;
  let i = 0;
  while (i < 7 && d > segs[i]) { d -= segs[i]; i += 1; }
  const f = segs[i] ? d / segs[i] : 0, ang = (Math.PI / 2) * f;
  switch (i) {
    case 0: return [r + sx * f, 0];
    case 1: return [W - r + r * Math.sin(ang), r - r * Math.cos(ang)];
    case 2: return [W, r + sy * f];
    case 3: return [W - r + r * Math.cos(ang), H - r + r * Math.sin(ang)];
    case 4: return [W - r - sx * f, H];
    case 5: return [r - r * Math.sin(ang), H - r + r * Math.cos(ang)];
    case 6: return [0, H - r - sy * f];
    default: return [r - r * Math.cos(ang), r - r * Math.sin(ang)];
  }
}

function Planets() {
  const box = useRef(null);
  const els = useRef([]);
  useEffect(() => {
    const b = box.current;
    if (!b) return undefined;
    let calm = false;
    try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    let w = 0, h = 0, raf = 0;
    const size = () => { const r = b.getBoundingClientRect(); w = r.width; h = r.height; };
    const draw = (ms) => {
      const sc = w < 760 ? 0.6 : w < 1000 ? 0.8 : 1;
      PLANETS.forEach((p, i) => {
        const el = els.current[i];
        if (!el) return;
        const d = p.d * sc, m = 8 + p.ins * sc;
        const W = Math.max(10, w - d - 2 * m), H = Math.max(10, h - d - 2 * m);
        const [x, y] = pointOn(p.phase + (ms * p.rev) / 1000, W, H, Math.min(60 * sc, W / 2, H / 2));
        el.style.width = el.style.height = `${d}px`;
        el.style.transform = `translate3d(${x + m}px, ${y + m}px, 0)`;
        el.style.opacity = '1';
      });
    };
    const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); };
    const onSize = () => { size(); draw(performance.now()); };
    size();
    if (calm) draw(0); else raf = requestAnimationFrame(loop);
    window.addEventListener('resize', onSize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onSize); };
  }, []);
  return (
    <div className="lg-sky" ref={box} aria-hidden="true">
      {PLANETS.map((p, i) => <i key={i} className={`lg-pl ${p.k}`} ref={(e) => { els.current[i] = e; }} />)}
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [shake, setShake] = useState(0);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Gagal masuk.');
        setShake((n) => n + 1);
        setBusy(false);
        return;
      }
      const next = params.get('next');
      router.replace(next && next.startsWith('/admin') ? next : '/admin');
      router.refresh();
    } catch {
      setError('Tidak bisa terhubung ke server.');
      setShake((n) => n + 1);
      setBusy(false);
    }
  }

  return (
    <form className="lg-form" onSubmit={submit}>
      <h1>Masuk</h1>
      <p className="lg-lead">Gunakan kata sandi admin untuk membuka dashboard, impor data, dan cetak QR.</p>
      <label className="lg-field" key={shake} data-shake={shake ? '1' : undefined}>
        <span className="lg-label">Kata sandi admin</span>
        <span className="lg-input">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <input
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            aria-describedby={error ? 'lg-err' : undefined}
          />
          <button type="button" className="lg-show" onClick={() => setShow((v) => !v)} aria-pressed={show}>{show ? 'SEMBUNYIKAN' : 'TAMPILKAN'}</button>
        </span>
      </label>
      {error && <p className="lg-error" id="lg-err" role="alert">{error}</p>}
      <button className="lg-btn" disabled={busy}>
        {busy ? <><span className="lg-spin" aria-hidden="true" />Memeriksa…</> : 'Masuk'}
      </button>
      <p className="lg-foot">Lupa kata sandi? Hubungi admin aplikasi.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="lg-wrap">
      <Running label="Pesan keselamatan" />
      <Planets />
      <section className="lg-card">
        <aside className="lg-hero">
          <Logos />
          <div className="lg-copy">
            <h2>SELAMAT DATANG KEMBALI</h2>
            <p className="lg-tag">MONITORING SPIP &amp; LEGAL COMPLIANCE</p>
            <p className="lg-desc">Kondisi unit, temuan, dan masa berlaku legal tetap terpantau. Masuk dan lanjutkan tindak lanjut berikutnya.</p>
            <p className="lg-steps"><b>Sadar</b><i /> <b>Peduli</b><i /> <b>Memiliki</b></p>
          </div>
          <span className="lg-orb lg-orb-a" aria-hidden="true" />
          <span className="lg-orb lg-orb-b" aria-hidden="true" />
          <span className="lg-orb lg-orb-c" aria-hidden="true" />
        </aside>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </section>
      <Running reverse label="Pesan keselamatan" />
    </main>
  );
}
