'use client';

import { useEffect, useRef, useState } from 'react';

// Angka yang menghitung naik. Awalnya sama dengan nilai akhir (aman untuk hydration), lalu dianimasikan setelah terpasang.
export default function CountNum({ value }) {
  const [v, setV] = useState(value);
  const done = useRef(false);
  useEffect(() => {
    const to = Number(value);
    if (done.current || !Number.isFinite(to) || to < 1) return undefined;
    done.current = true;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0; let t0 = 0;
    const step = (t) => {
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / 800);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    setV(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{v}</>;
}
