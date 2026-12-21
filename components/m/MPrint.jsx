'use client';

export default function MPrint({ label = 'Cetak / simpan PDF' }) {
  return <button type="button" className="mb-btn block" onClick={() => window.print()}>{label}</button>;
}
