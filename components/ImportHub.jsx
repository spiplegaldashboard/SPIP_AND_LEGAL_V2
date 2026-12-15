'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

// Pusat impor data berbentuk tabel: satu baris per jenis data.
// Baris dengan panel membuka area impornya tepat di bawah barisnya; baris lain langsung menuju halamannya.
// Panel yang sudah dibuka tetap terpasang (hanya disembunyikan) supaya file yang sudah dipilih tidak hilang.
export default function ImportHub({ items, footer }) {
  const [cur, setCur] = useState('');

  // Alamat dengan #impor-<jenis> (mis. #impor-kalibrasi) langsung membuka panel yang sesuai.
  useEffect(() => {
    const open = () => {
      const h = (window.location.hash || '').replace(/^#impor-/, '');
      if (h && items.some((x) => x.key === h && x.node)) setCur(h);
    };
    open();
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, [items]);

  return (
    <div className="tscroll">
      <table className="gt-fit ih-table">
        <thead><tr><th className="l">Data</th><th className="l">Cara impor</th><th>Template</th></tr></thead>
        <tbody>
          {items.map((x) => {
            const open = cur === x.key;
            return [
              <tr key={x.key} id={`impor-${x.key}`} className={open ? 'ih-on' : ''}>
                <td className="l"><b>{x.label}</b></td>
                <td className="l">
                  {x.info ? <span className="muted">{x.info}</span>
                    : x.node ? (
                      <button type="button" className="ih-link" aria-expanded={open} aria-controls={`ih-${x.key}`} onClick={() => setCur(open ? '' : x.key)}>
                        {x.how} {open ? '▴' : '▾'}
                      </button>
                    ) : <Link href={x.href}>{x.how}</Link>}
                  {x.extra ? <> {x.extra}</> : null}
                </td>
                <td>{x.tpl ? <a href={x.tpl}>Unduh</a> : x.tplText || '–'}</td>
              </tr>,
              x.node ? (
                <tr key={`${x.key}-p`} id={`ih-${x.key}`} className="ih-row" hidden={!open}>
                  <td colSpan={3}>
                    {x.desc ? <p className="muted ih-desc">{x.desc}</p> : null}
                    {x.node}
                  </td>
                </tr>
              ) : null,
            ];
          })}
        </tbody>
      </table>
      {footer}
    </div>
  );
}
