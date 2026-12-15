'use client';

import { useEffect, useState } from 'react';
import MIcon from './MIcon';

// Pasang ke layar utama: Android lewat tombol (beforeinstallprompt), iOS lewat petunjuk Share > Add to Home Screen.
export default function MInstall() {
  const [evt, setEvt] = useState(null);
  const [done, setDone] = useState(false);
  const [ios, setIos] = useState(false);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || '';
    setIos(/iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && 'ontouchend' in document));
    setStandalone(window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
    const on = (e) => { e.preventDefault(); setEvt(e); };
    window.addEventListener('beforeinstallprompt', on);
    window.addEventListener('appinstalled', () => setDone(true));
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);

  async function install() {
    if (!evt) return;
    evt.prompt();
    try { await evt.userChoice; } catch { /* diabaikan */ }
    setEvt(null);
  }

  if (standalone || done) return <p className="mb-note ok">Aplikasi sudah terpasang di layar utama HP ini.</p>;
  return (
    <div className="mb-install">
      {evt && <button type="button" className="mb-btn" onClick={install}><MIcon n="dl" size={18} /> Pasang aplikasi (Android)</button>}
      {ios && (
        <ol className="mb-steps">
          <li>Buka halaman ini di <b>Safari</b>.</li>
          <li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li>
          <li>Pilih <b>Tambah ke Layar Utama</b> (Add to Home Screen), lalu <b>Tambah</b>.</li>
        </ol>
      )}
      {!evt && !ios && (
        <ol className="mb-steps">
          <li>Buka halaman ini di <b>Chrome</b>.</li>
          <li>Ketuk menu <b>⋮</b> di kanan atas.</li>
          <li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</li>
        </ol>
      )}
    </div>
  );
}
