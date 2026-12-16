'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// Kanvas tanda tangan: digambar dengan jari atau mouse. onChange(dataUrl) berisi PNG, atau '' bila kosong.
export default function SignaturePad({ label, onChange, dark = false, height = 170 }) {
  const cv = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const dirty = useRef(false);
  const [has, setHas] = useState(false);

  const setup = useCallback(() => {
    const c = cv.current;
    if (!c) return;
    const w = Math.max(240, Math.round(c.clientWidth));
    c.width = w * 2;
    c.height = height * 2;
    const g = c.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#0b1f1a';
  }, [height]);

  useEffect(() => { setup(); }, [setup]);

  const pos = (e) => {
    const r = cv.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e) => {
    e.preventDefault();
    cv.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
    const g = cv.current.getContext('2d');
    g.beginPath(); g.arc(last.current.x, last.current.y, 1.2, 0, 7); g.fillStyle = '#0b1f1a'; g.fill();
  };
  const move = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const p = pos(e);
    const g = cv.current.getContext('2d');
    g.beginPath(); g.moveTo(last.current.x, last.current.y); g.lineTo(p.x, p.y); g.stroke();
    last.current = p;
    dirty.current = true;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    if (!dirty.current) return;
    setHas(true);
    // Latar putih agar terbaca di PDF dan cetakan.
    const c = cv.current;
    const out = document.createElement('canvas');
    out.width = c.width; out.height = c.height;
    const g = out.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, out.width, out.height);
    g.drawImage(c, 0, 0);
    onChange(out.toDataURL('image/png'));
  };
  const clear = () => {
    const c = cv.current;
    c.getContext('2d').clearRect(0, 0, c.width / 2, c.height / 2);
    dirty.current = false;
    setHas(false);
    onChange('');
  };

  return (
    <div className={`sigpad${dark ? ' dark' : ''}`}>
      <div className="sigpad-top">
        <span>{label}</span>
        <button type="button" onClick={clear} disabled={!has}>Hapus</button>
      </div>
      <div className="sigpad-box" style={{ height }}>
        <canvas ref={cv} style={{ width: '100%', height }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} aria-label={label} />
        {!has && <p className="sigpad-hint">Tanda tangan di sini dengan jari</p>}
        <i className="sigpad-line" aria-hidden="true" />
      </div>
    </div>
  );
}
